
'use client';

import { useEffect, useMemo, useState } from 'react';
import { saveQuestion } from '@/src/features/tryout-management/actions';

const createEmptyForm = () => ({
  type: 'multiple_choice',
  prompt: '',
  tryoutId: '',
  options: ['', '', '', ''],
  correctIndex: 0,
  correctIndices: [],
  weight: 1,
  explanation: '',
});

export default function QuestionsPage() {
  const [questions, setQuestions] = useState([]);
  const [tryouts, setTryouts] = useState([]);
  const [subtests, setSubtests] = useState([]);
  const [selectedSubtestIds, setSelectedSubtestIds] = useState([]);
  const [selectedTryoutId, setSelectedTryoutId] = useState('');
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [tryoutFilter, setTryoutFilter] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(createEmptyForm);
  const [error, setError] = useState('');

  const filteredQuestions = useMemo(
    () =>
      questions.filter((question) => {
        const matchesSearch = question.prompt
          .toLowerCase()
          .includes(search.toLowerCase());

        const matchesTryout =
          tryoutFilter === 'all' ||
          question.subtests?.some(
            (subtest) =>
              String(subtest.tryoutId) === String(tryoutFilter)
          );

        return matchesSearch && matchesTryout;
      }),
    [questions, search, tryoutFilter]
  );


  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);

        const baseUrl = process.env.NEXT_PUBLIC_API_URL;

        // Ambil seluruh soal dan paket tryout.
        const [questionsResponse, tryoutsResponse] = await Promise.all([
          fetch(`${baseUrl}/api/questions`),
          fetch(`${baseUrl}/api/tryouts`),
        ]);

        if (!questionsResponse.ok || !tryoutsResponse.ok) {
          throw new Error('Gagal mengambil data dari server.');
        }

        const questionsData = await questionsResponse.json();
        const tryoutsData = await tryoutsResponse.json();

        const questionList = Array.isArray(questionsData)
          ? questionsData
          : questionsData.data ?? [];

        const tryoutList = Array.isArray(tryoutsData)
          ? tryoutsData
          : tryoutsData.data ?? [];

        setQuestions(questionList);
        setTryouts(tryoutList);

        // Ambil subtes dari setiap paket.
        const subtestGroups = await Promise.all(
          tryoutList.map(async (test) => {
            const response = await fetch(
              `${baseUrl}/api/tryouts/${test.id}/subtests`
            );

            if (!response.ok) {
              throw new Error(`Gagal mengambil subtes paket ${test.title}`);
            }

            const data = await response.json();

            const items = Array.isArray(data) ? data : data.data ?? [];

            return items.map((subtest) => ({
              ...subtest,
              tryoutId: test.id,
              tryoutTitle: test.title,
            }));
          })
        );

        const subtestList = subtestGroups.flat();

        // Ambil soal yang terhubung dengan setiap subtes.
        const relationGroups = await Promise.all(
          subtestList.map(async (subtest) => {
            const response = await fetch(
              `${baseUrl}/api/questions/subtests/${subtest.id}`
            );

            if (!response.ok) {
              throw new Error(`Gagal mengambil relasi subtes ${subtest.title}`);
            }

            const data = await response.json();

            return {
              subtestId: subtest.id,
              questionIds: (Array.isArray(data) ? data : data.data ?? [])
                .map((item) => Number(item.id)),
            };
          })
        );

        // Tempelkan informasi subtes ke setiap soal.
        const questionsWithSubtests = questionList.map((question) => {
          const relatedSubtests = relationGroups
            .filter((relation) =>
              relation.questionIds.includes(Number(question.id))
            )
            .map((relation) =>
              subtestList.find(
                (subtest) => Number(subtest.id) === relation.subtestId
              )
            )
            .filter(Boolean);

          return {
            ...question,
            subtests: relatedSubtests,
          };
        });

        setSubtests(subtestList);
        setQuestions(questionsWithSubtests);
      } catch (error) {
        setError(error.message);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);


  function openCreateForm() {
    setEditingId(null);
    setForm(createEmptyForm());
    setSelectedSubtestIds([]);
    setError('');
    setShowForm(true);
    setSelectedTryoutId('');
  }

  function openEditForm(question) {
    setEditingId(question.id);

    setForm({
      ...createEmptyForm(),
      ...question,
      type: question.type ?? 'multiple_choice',
      options: Array.isArray(question.options)
        ? [...question.options]
        : ['', '', '', ''],
      correctIndices: Array.isArray(question.correctIndices)
        ? [...question.correctIndices]
        : [],
    });

    setSelectedSubtestIds(
      (question.subtests ?? []).map((subtest) => Number(subtest.id))
    );

    setSelectedTryoutId(
      String(question.subtests?.[0]?.tryoutId ?? '')
    );

    setError('');
    setShowForm(true);
  }

  function updateForm(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function updateOption(index, value) {
    setForm((current) => ({
      ...current,
      options: current.options.map((option, i) =>
        i === index ? value : option
      ),
    }));
  }


  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (selectedSubtestIds.length === 0) {
      setError('Pilih minimal satu subtes untuk soal ini.');
      return;
    }

    const questionData = {
      ...form,
      prompt: form.prompt.trim(),
      options:
        form.type === 'essay' ? undefined :
          form.type === 'true_false' ? ['Benar', 'Salah'] :
            form.options.map((option) => option.trim()),
      correctIndex: Number(form.correctIndex),
      correctIndices: form.correctIndices,
      weight: Number(form.weight),
      explanation: form.explanation.trim(),
    };

    // Validasi berdasarkan tipe soal.
    const validation = saveQuestion(questionData);

    if (validation.status !== 'success') {
      setError(validation.message ?? 'Soal tidak valid.');
      return;
    }

    const baseUrl = process.env.NEXT_PUBLIC_API_URL;

    const payload = {
      type: questionData.type,
      prompt: questionData.prompt,
      options: questionData.options,
      correctIndex:
        questionData.type === 'multiple_choice' ||
          questionData.type === 'true_false'
          ? questionData.correctIndex
          : undefined,
      correctIndices:
        questionData.type === 'multiple_select'
          ? questionData.correctIndices
          : undefined,
      weight: questionData.weight,
      explanation: questionData.explanation,
    };

    try {
      // Buat soal baru atau perbarui soal lama.
      const response = await fetch(
        editingId
          ? `${baseUrl}/api/questions/${editingId}`
          : `${baseUrl}/api/questions`,
        {
          method: editingId ? 'PATCH' : 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Gagal menyimpan soal.');
      }

      const savedQuestion = result.data;

      // Ambil relasi subtes yang sebelumnya dimiliki soal.
      const previousSubtestIds = editingId
        ? (questions.find(
          (question) => question.id === editingId
        )?.subtests ?? []).map((item) => Number(item.id))
        : [];

      // Tambahkan soal ke subtes yang baru dipilih.
      for (const subtestId of selectedSubtestIds) {
        if (!previousSubtestIds.includes(Number(subtestId))) {
          const relationResponse = await fetch(
            `${baseUrl}/api/questions/subtests/${subtestId}`,
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                questionIds: [savedQuestion.id],
              }),
            }
          );

          if (!relationResponse.ok) {
            throw new Error('Gagal menghubungkan soal ke subtes.');
          }
        }
      }

      // Lepaskan relasi subtes yang tidak lagi dipilih.
      for (const subtestId of previousSubtestIds) {
        if (!selectedSubtestIds.includes(Number(subtestId))) {
          const relationResponse = await fetch(
            `${baseUrl}/api/questions/subtests/${subtestId}/${savedQuestion.id}`,
            { method: 'DELETE' }
          );

          if (!relationResponse.ok) {
            throw new Error('Gagal melepaskan soal dari subtes.');
          }
        }
      }

      // Ambil ulang data soal dan relasinya dari server.
      const updatedQuestionsResponse = await fetch(
        `${baseUrl}/api/questions`
      );

      if (!updatedQuestionsResponse.ok) {
        throw new Error('Gagal memuat ulang data soal.');
      }

      const updatedQuestions = await updatedQuestionsResponse.json();

      const questionList = Array.isArray(updatedQuestions)
        ? updatedQuestions
        : updatedQuestions.data ?? [];

      const relationGroups = await Promise.all(
        subtests.map(async (subtest) => {
          const relationResponse = await fetch(
            `${baseUrl}/api/questions/subtests/${subtest.id}`
          );

          if (!relationResponse.ok) {
            throw new Error('Gagal memuat relasi subtes.');
          }

          const data = await relationResponse.json();

          return {
            subtestId: Number(subtest.id),
            questionIds: (Array.isArray(data) ? data : data.data ?? [])
              .map((item) => Number(item.id)),
          };
        })
      );

      const questionsWithSubtests = questionList.map((question) => ({
        ...question,
        subtests: relationGroups
          .filter((relation) =>
            relation.questionIds.includes(Number(question.id))
          )
          .map((relation) =>
            subtests.find(
              (item) => Number(item.id) === relation.subtestId
            )
          )
          .filter(Boolean),
      }));

      setQuestions(questionsWithSubtests);
      setShowForm(false);
      setEditingId(null);
      setForm(createEmptyForm());
      setSelectedSubtestIds([]);
      setError('');
    } catch (error) {
      setError(error.message);
    }
  }

  async function handleDelete(question) {
    const confirmed = window.confirm(
      `Yakin ingin menghapus soal "${question.prompt}"?`
    );

    if (!confirmed) return;

    try {
      setError('');

      const baseUrl = process.env.NEXT_PUBLIC_API_URL;

      const response = await fetch(
        `${baseUrl}/api/questions/${question.id}`,
        {
          method: 'DELETE',
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Gagal menghapus soal.');
      }

      // Hapus soal dari tampilan setelah API berhasil.
      setQuestions((current) =>
        current.filter((item) => item.id !== question.id)
      );

      // Jika soal yang sedang diedit dihapus, tutup form.
      if (editingId === question.id) {
        setShowForm(false);
        setEditingId(null);
        setForm(createEmptyForm());
        setSelectedSubtestIds([]);
      }
    } catch (error) {
      setError(error.message);
    }
  }

  return (
    <main className="page-content questions-page">
      <header className="questions-header">
        <div>
          <h1>Bank Soal</h1>
          <p className="lead">
            Kelola soal pilihan ganda untuk paket tryout.
          </p>
        </div>

        <button
          type="button"
          className="questions-add-button"
          onClick={openCreateForm}
        >
          + Tambah Soal
        </button>
      </header>

      <section className="questions-toolbar">
        <input
          className="questions-search"
          type="search"
          placeholder="Cari teks soal..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          aria-label="Cari soal"
        />

        <select
          className="questions-filter"
          value={tryoutFilter}
          onChange={(event) => setTryoutFilter(event.target.value)}
          aria-label="Filter paket tryout"
        >
          <option value="all">Semua paket</option>
          {tryouts.map((test) => (
            <option key={test.id} value={test.id}>
              {test.title}
            </option>
          ))}
        </select>
      </section>

      {error && (
        <p className="questions-error" role="alert">
          {error}
        </p>
      )}

      {showForm && (
        <form className="question-form" onSubmit={handleSubmit}>
          <h2>{editingId ? 'Edit Soal' : 'Tambah Soal'}</h2>

          <fieldset className="question-options subtest-picker">
            <legend>Pilih Subtes</legend>

            {/* Subtes yang sudah dipilih */}
            <div className="selected-subtests">
              <strong>Subtes yang dipilih</strong>

              <div className="selected-subtest-list">
                {subtests
                  .filter((subtest) =>
                    selectedSubtestIds.includes(Number(subtest.id))
                  )
                  .map((subtest) => (
                    <span key={subtest.id} className="selected-subtest-chip">
                      {subtest.title}

                      <button
                        type="button"
                        aria-label={`Hapus ${subtest.title}`}
                        onClick={() =>
                          setSelectedSubtestIds((current) =>
                            current.filter(
                              (id) => id !== Number(subtest.id)
                            )
                          )
                        }
                      >
                        ×
                      </button>
                    </span>
                  ))}

                {selectedSubtestIds.length === 0 && (
                  <small>Belum ada subtes yang dipilih.</small>
                )}
              </div>
            </div>

            {/* Dropdown paket tryout */}
            <label className="question-field">
              Paket Tryout

              <select
                value={selectedTryoutId}
                onChange={(event) =>
                  setSelectedTryoutId(event.target.value)
                }
              >
                <option value="">Pilih paket tryout</option>

                {tryouts.map((test) => (
                  <option key={test.id} value={test.id}>
                    {test.title}
                  </option>
                ))}
              </select>
            </label>

            {/* Daftar subtes berdasarkan paket */}
            {selectedTryoutId && (
              <div className="subtest-selection-group">
                <strong>
                  Subtes dalam{' '}
                  {tryouts.find(
                    (test) => String(test.id) === selectedTryoutId
                  )?.title}
                </strong>

                {subtests
                  .filter(
                    (subtest) =>
                      String(subtest.tryoutId) === selectedTryoutId
                  )
                  .map((subtest) => (
                    <label key={subtest.id} className="option-row">
                      <input
                        type="checkbox"
                        checked={selectedSubtestIds.includes(
                          Number(subtest.id)
                        )}
                        onChange={(event) => {
                          const subtestId = Number(subtest.id);

                          setSelectedSubtestIds((current) =>
                            event.target.checked
                              ? [...current, subtestId]
                              : current.filter((id) => id !== subtestId)
                          );
                        }}
                      />

                      <span>{subtest.title}</span>
                    </label>
                  ))}
              </div>
            )}
          </fieldset>

          <select
            className="question-type-select"
            id="question-type"
            value={form.type}
            onChange={(e) => updateForm('type', e.target.value)}
          >
            <option value="multiple_choice">Pilihan Ganda</option>
            <option value="multiple_select">Pilihan Ganda Kompleks</option>
            <option value="true_false">Benar/Salah</option>
            <option value="essay">Esai</option>
          </select>

          <label className="question-field">
            Teks soal
            <textarea
              value={form.prompt}
              onChange={(event) => updateForm('prompt', event.target.value)}
              placeholder="Masukkan pertanyaan..."
              required
            />
          </label>

          {form.type === 'multiple_choice' && (
            <fieldset className="question-options">
              <legend>Pilihan Jawaban</legend>

              {form.options.map((option, index) => (
                <div key={index} className="option-row">
                  <input
                    type="radio"
                    name="correct-answer"
                    checked={form.correctIndex === index}
                    onChange={() => updateForm('correctIndex', index)}
                  />

                  <input
                    type="text"
                    value={option}
                    placeholder={`Pilihan ${index + 1}`}
                    onChange={(e) => updateOption(index, e.target.value)}
                  />
                </div>
              ))}
            </fieldset>
          )}

          {form.type === 'multiple_select' && (
            <fieldset className="question-options">
              <legend>Pilihan Jawaban (Bisa lebih dari satu)</legend>

              {form.options.map((option, index) => (
                <div key={index} className="option-row">
                  <input
                    type="checkbox"
                    checked={form.correctIndices.includes(index)}
                    onChange={(e) => {
                      const updated = e.target.checked
                        ? [...form.correctIndices, index]
                        : form.correctIndices.filter((item) => item !== index);

                      updateForm('correctIndices', updated);
                    }}
                  />

                  <input
                    type="text"
                    value={option}
                    placeholder={`Pilihan ${index + 1}`}
                    onChange={(e) => updateOption(index, e.target.value)}
                  />
                </div>
              ))}
            </fieldset>
          )}

          {form.type === 'true_false' && (
            <fieldset className="question-options">
              <legend>Kunci Jawaban</legend>

              {['Benar', 'Salah'].map((option, index) => (
                <label key={option} className="option-row">
                  <input
                    type="radio"
                    name="true-false-answer"
                    checked={form.correctIndex === index}
                    onChange={() => updateForm('correctIndex', index)}
                  />
                  {option}
                </label>
              ))}
            </fieldset>
          )}

          {form.type === 'essay' && (
            <div className="form-group">
              <p>Soal Esai</p>
              <small>
                Jawaban akan diperiksa dan dinilai secara manual oleh pengajar.
              </small>
            </div>
          )}

          <label className="question-field">
            Bobot nilai
            <input
              type="number"
              min="0.1"
              step="0.1"
              value={form.weight}
              onChange={(event) => updateForm('weight', event.target.value)}
              required
            />
          </label>

          <label className="question-field">
            Pembahasan
            <textarea
              value={form.explanation}
              onChange={(event) =>
                updateForm('explanation', event.target.value)
              }
              placeholder="Jelaskan jawaban yang benar..."
            />
          </label>

          <div className="question-form-actions">
            <button type="submit">Simpan Soal</button>
            <button
              type="button"
              className="question-cancel-button"
              onClick={() => {
                setShowForm(false);
                setError('');
              }}
            >
              Batal
            </button>
          </div>
        </form>
      )}

      {loading && <p>Memuat data Bank Soal...</p>}

      <p className="questions-count">
        Menampilkan {filteredQuestions.length} dari {questions.length} soal
      </p>

      <div className="questions-table-wrapper">
        <table className="questions-table">
          <thead>
            <tr>
              <th>No.</th>
              <th>Jenis</th>
              <th>Soal</th>
              <th>Subtes</th>
              <th>Bobot</th>
              <th>Aksi</th>
            </tr>
          </thead>


          <tbody>
            {filteredQuestions.map((question, index) => {
              const typeLabels = {
                multiple_choice: 'Pilihan Ganda',
                multiple_select: 'Pilihan Ganda Kompleks',
                true_false: 'Benar/Salah',
                essay: 'Esai',
              };

              let answerLabel = '-';

              if (question.type === 'multiple_choice') {
                answerLabel =
                  question.options?.[question.correctIndex] ?? '-';
              } else if (question.type === 'multiple_select') {
                answerLabel =
                  question.correctIndices
                    ?.map((i) => question.options?.[i])
                    .filter(Boolean)
                    .join(', ') || '-';
              } else if (question.type === 'true_false') {
                answerLabel =
                  question.options?.[question.correctIndex] ??
                  (question.correctIndex === 0 ? 'Benar' : 'Salah');
              } else if (question.type === 'essay') {
                answerLabel = 'Dinilai manual';
              }

              return (
                <tr key={question.id}>
                  <td>{index + 1}</td>

                  <td>
                    <span className="question-type-badge">
                      {typeLabels[question.type] ?? 'Tidak diketahui'}
                    </span>
                  </td>

                  <td>
                    <div className="question-prompt">
                      <strong>{question.prompt}</strong>

                      {question.options?.length > 0 && (
                        <div className="question-options-preview">
                          {question.options.map((option, optionIndex) => (
                            <span key={optionIndex}>
                              {String.fromCharCode(65 + optionIndex)}. {option}
                              {optionIndex < question.options.length - 1 ? ' · ' : ''}
                            </span>
                          ))}
                        </div>
                      )}

                      <small className="question-key">
                        Kunci: {answerLabel}
                      </small>
                    </div>
                  </td>

                  <td>
                    {question.subtests?.length > 0 ? (
                      <div className="question-subtests">
                        {question.subtests.map((subtest) => (
                          <span
                            key={subtest.id}
                            className="question-subtest-badge"
                          >
                            {subtest.title}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="question-subtest-empty">
                        Belum terhubung
                      </span>
                    )}
                  </td>

                  <td>{question.weight}</td>

                  <td>
                    <div className="question-actions">
                      <button
                        type="button"
                        onClick={() => openEditForm(question)}
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(question)}
                      >
                        Hapus
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}

            {filteredQuestions.length === 0 && (
              <tr>
                <td className="questions-empty" colSpan={6}>
                  Tidak ada soal yang cocok dengan pencarian.
                </td>
              </tr>
            )}
          </tbody>

        </table>
      </div>
    </main>
  );
}
