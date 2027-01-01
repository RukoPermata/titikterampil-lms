'use client';

import { useEffect, useMemo, useState } from 'react';

const createEmptyForm = () => ({
  title: '',
  level: 'SMA',
  grade: 12,
  subject: '',
  category: '',
  description: '',
  activePeriod: '',
  durationMinutes: 30,
  price: 0,
  isFree: true,
});

const TRYOUT_CATEGORIES = [
  'Tryout UTBK',
  'Ujian Sekolah',
  'Ujian Harian',
  'Ujian Akhir Semester',
  'Latihan Mandiri',
  'Lainnya',
];

export default function TryoutsPage() {
  const [tryouts, setTryouts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(createEmptyForm);
  const [error, setError] = useState('');
  const [selectedTryout, setSelectedTryout] = useState(null);
  const [subtests, setSubtests] = useState([]);
  const [subtestsLoading, setSubtestsLoading] = useState(false);

  const createEmptySubtestForm = () => ({
    title: '',
    description: '',
    durationMinutes: 30,
    sortOrder: 1,
  });

  const [showSubtestForm, setShowSubtestForm] = useState(false);
  const [editingSubtestId, setEditingSubtestId] = useState(null);

  const [subtestForm, setSubtestForm] = useState(
    createEmptySubtestForm()
  );

  useEffect(() => {
    async function fetchTryouts() {
      try {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/tryouts`
        );

        if (!response.ok) {
          throw new Error('Gagal mengambil data paket tryout');
        }

        const data = await response.json();
        setTryouts(data);
      } catch (error) {
        setError(error.message);
      } finally {
        setLoading(false);
      }
    }

    fetchTryouts();
  }, []);

  const filteredTryouts = useMemo(
    () =>
      tryouts.filter((test) => {
        const keyword = search.toLowerCase();

        const matchesSearch = [
          test.title,
          test.subject,
          test.category,
          test.description,
          test.activePeriod,
        ].some((value) =>
          String(value ?? '').toLowerCase().includes(keyword)
        );

        const matchesLevel =
          levelFilter === 'all' || test.level === levelFilter;

        const matchesStatus =
          statusFilter === 'all' || test.status === statusFilter;

        return matchesSearch && matchesLevel && matchesStatus;
      }),
    [tryouts, search, levelFilter, statusFilter]
  );

  function openCreateForm() {
    setEditingId(null);
    setForm(createEmptyForm());
    setError('');
    setShowForm(true);
  }

  function openEditForm(test) {
    setEditingId(test.id);

    setForm({
      ...createEmptyForm(),
      ...test,
      grade: String(test.grade),
      category: test.category ?? '',
      description: test.description ?? '',
      activePeriod: test.activePeriod ?? '',
      price: test.price ?? 0,
      isFree: test.isFree ?? true,
    });

    setError('');
    setShowForm(true);
  }

  function updateForm(field, value) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const title = form.title.trim();
    const subject = form.subject.trim();
    const grade = Number(form.grade);
    const durationMinutes = Number(form.durationMinutes);
    const price = form.isFree ? 0 : Number(form.price);

    if (!title || !subject) {
      setError('Nama paket dan mata pelajaran wajib diisi.');
      return;
    }

    const validLevels = ['SD', 'SMP', 'SMA'];

    if (!validLevels.includes(form.level)) {
      setError('Pilih jenjang pendidikan yang valid.');
      return;
    }

    if (
      !Number.isInteger(grade) ||
      (form.level === 'SD' && (grade < 1 || grade > 6)) ||
      (form.level === 'SMP' && (grade < 7 || grade > 9)) ||
      (form.level === 'SMA' && (grade < 10 || grade > 12))
    ) {
      setError('Tingkat kelas tidak sesuai dengan jenjang pendidikan.');
      return;
    }

    if (!Number.isInteger(durationMinutes) || durationMinutes <= 0) {
      setError('Durasi harus berupa bilangan bulat lebih dari 0.');
      return;
    }

    if (!Number.isInteger(price) || price < 0) {
      setError('Harga harus berupa bilangan bulat minimal 0.');
      return;
    }

    const tryoutData = {
      title,
      level: form.level,
      grade: String(grade),
      subject,
      category: form.category.trim() || null,
      description: form.description.trim() || null,
      activePeriod: form.activePeriod.trim() || null,
      durationMinutes,
      price,
      isFree: form.isFree,
    };

    // Status Draft hanya diberikan ketika membuat paket baru.
    if (!editingId) {
      tryoutData.status = 'draft';
    }

    try {
      const url = editingId
        ? `${process.env.NEXT_PUBLIC_API_URL}/api/tryouts/${editingId}`
        : `${process.env.NEXT_PUBLIC_API_URL}/api/tryouts`;

      const response = await fetch(url, {
        method: editingId ? 'PATCH' : 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(tryoutData),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          Array.isArray(result.message)
            ? result.message.join(', ')
            : result.message || 'Gagal menyimpan paket tryout.'
        );
      }

      if (editingId) {
        setTryouts((current) =>
          current.map((test) =>
            test.id === editingId ? result : test
          )
        );
      } else {
        setTryouts((current) => [...current, result]);
      }

      setShowForm(false);
      setEditingId(null);
      setForm(createEmptyForm());
      setError('');
    } catch (error) {
      setError(error.message);
    }
  }

  async function handleDelete(test) {
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/tryouts/${test.id}`,
        {
          method: 'DELETE',
        }
      );

      if (!response.ok) {
        const result = await response.json();
        throw new Error(
          result.message || 'Gagal menghapus paket tryout'
        );
      }

      setTryouts((current) =>
        current.filter((item) => item.id !== test.id)
      );

      setError('');
    } catch (error) {
      setError(error.message);
    }
  }

  async function handleTogglePublish(test) {
    const isPublished = test.status === 'published';

    const action = isPublished ? 'unpublish' : 'publish';

    const confirmed = window.confirm(
      isPublished
        ? `Kembalikan paket "${test.title}" menjadi Draft?`
        : `Publikasikan paket "${test.title}"?`
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/tryouts/${test.id}/${action}`,
        {
          method: 'PATCH',
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || 'Gagal mengubah status paket.'
        );
      }

      const updatedTryout = result.data;

      setTryouts((current) =>
        current.map((item) =>
          item.id === test.id ? updatedTryout : item
        )
      );

      setError('');
    } catch (error) {
      setError(error.message);
    }
  }

  async function handleManageSubtests(test) {
    setSelectedTryout(test);
    setSubtests([]);
    setSubtestsLoading(true);
    setError('');

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/tryouts/${test.id}/subtests`
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || 'Gagal mengambil data subtes.'
        );
      }

      setSubtests(result);
    } catch (error) {
      setError(error.message);
    } finally {
      setSubtestsLoading(false);
    }
  }

  function openEditSubtestForm(subtest) {
    setEditingSubtestId(subtest.id);

    setSubtestForm({
      title: subtest.title,
      description: subtest.description || '',
      durationMinutes: subtest.durationMinutes,
      sortOrder: subtest.sortOrder,
    });

    setShowSubtestForm(true);
    setError('');
  }

  async function handleSubmitSubtest(event) {
    event.preventDefault();

    if (!selectedTryout) return;

    const title = subtestForm.title.trim();
    const durationMinutes = Number(subtestForm.durationMinutes);
    const sortOrder = Number(subtestForm.sortOrder);

    if (!title) {
      setError('Nama subtes wajib diisi.');
      return;
    }

    if (!Number.isInteger(durationMinutes) || durationMinutes <= 0) {
      setError('Durasi harus lebih dari 0 menit.');
      return;
    }

    if (!Number.isInteger(sortOrder) || sortOrder <= 0) {
      setError('Urutan subtes harus berupa bilangan bulat positif.');
      return;
    }

    const subtestData = {
      title,
      description: subtestForm.description.trim(),
      durationMinutes,
      sortOrder,
    };

    try {
      const url = editingSubtestId
        ? `${process.env.NEXT_PUBLIC_API_URL}/api/tryouts/${selectedTryout.id}/subtests/${editingSubtestId}`
        : `${process.env.NEXT_PUBLIC_API_URL}/api/tryouts/${selectedTryout.id}/subtests`;

      const response = await fetch(url, {
        method: editingSubtestId ? 'PATCH' : 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(subtestData),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || 'Gagal menyimpan subtes.'
        );
      }

      if (editingSubtestId) {
        setSubtests((current) =>
          current
            .map((item) =>
              item.id === editingSubtestId ? result : item
            )
            .sort((a, b) => Number(a.sortOrder) - Number(b.sortOrder))
        );
      } else {
        setSubtests((current) =>
          [...current, result].sort(
            (a, b) => Number(a.sortOrder) - Number(b.sortOrder)
          )
        );
      }

      setShowSubtestForm(false);
      setEditingSubtestId(null);
      setSubtestForm(createEmptySubtestForm());
      setError('');
    } catch (error) {
      setError(error.message);
    }
  }

  async function handleDeleteSubtest(subtest) {
    const confirmed = window.confirm(
      `Yakin ingin menghapus subtes "${subtest.title}"?`
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/tryouts/${selectedTryout.id}/subtests/${subtest.id}`,
        {
          method: 'DELETE',
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || 'Gagal menghapus subtes.'
        );
      }

      setSubtests((current) =>
        current.filter((item) => item.id !== subtest.id)
      );

      if (editingSubtestId === subtest.id) {
        setShowSubtestForm(false);
        setEditingSubtestId(null);
        setSubtestForm(createEmptySubtestForm());
      }

      setError('');
    } catch (error) {
      setError(error.message);
    }
  }

  return (
    <main className="page-content tryouts-page">
      <header className="tryouts-header">
        <div>
          <h1>Paket Tryout</h1>
          <p className="lead">
            Kelola paket tryout berdasarkan jenjang dan mata pelajaran.
          </p>
        </div>

        <button
          type="button"
          className="tryouts-add-button"
          onClick={openCreateForm}
        >
          + Tambah Paket
        </button>
      </header>

      <section className="tryouts-toolbar questions-toolbar">
        <input
          className="tryouts-search questions-search"
          type="search"
          placeholder="Cari nama paket atau mata pelajaran..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          aria-label="Cari paket tryout"
        />

        <select
          className="tryouts-filter questions-filter"
          value={levelFilter}
          onChange={(event) => setLevelFilter(event.target.value)}
          aria-label="Filter jenjang"
        >
          <option value="all">Semua jenjang</option>
          <option value="SD">SD</option>
          <option value="SMP">SMP</option>
          <option value="SMA">SMA</option>
        </select>

        <select
          className="tryouts-filter questions-filter"
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          aria-label="Filter status"
        >
          <option value="all">Semua status</option>
          <option value="draft">Draft</option>
          <option value="published">Published</option>
        </select>
      </section>

      {error && (
        <p className="tryouts-error" role="alert">
          {error}
        </p>
      )}

      {showForm && (
        <form className="tryout-form" onSubmit={handleSubmit}>
          <h2>{editingId ? 'Edit Paket Tryout' : 'Tambah Paket Tryout'}</h2>

          <label className="tryout-field">
            Nama paket
            <input
              type="text"
              value={form.title}
              onChange={(event) => updateForm('title', event.target.value)}
              placeholder="Contoh: Tryout Matematika SMA"
              required
            />
          </label>

          <label className="tryout-field">
            Jenjang pendidikan
            <select
              value={form.level}
              onChange={(event) => {
                const level = event.target.value;
                const defaultGrade = { SD: 6, SMP: 9, SMA: 12 };

                setForm((current) => ({
                  ...current,
                  level,
                  grade: defaultGrade[level],
                }));
              }}
            >
              <option value="SD">SD</option>
              <option value="SMP">SMP</option>
              <option value="SMA">SMA</option>
            </select>
          </label>

          <label className="tryout-field">
            Tingkat kelas
            <select
              value={form.grade}
              onChange={(event) =>
                updateForm('grade', event.target.value)
              }
            >
              {(form.level === 'SD'
                ? [1, 2, 3, 4, 5, 6]
                : form.level === 'SMP'
                  ? [7, 8, 9]
                  : [10, 11, 12]
              ).map((grade) => (
                <option key={grade} value={grade}>
                  Kelas {grade}
                </option>
              ))}
            </select>
          </label>

          <label className="tryout-field">
            Mata pelajaran
            <input
              type="text"
              value={form.subject}
              onChange={(event) => updateForm('subject', event.target.value)}
              placeholder="Contoh: Matematika"
              required
            />
          </label>

          {/* Kategori */}
          <label className="tryout-field">
            Kategori
            <select
              value={
                TRYOUT_CATEGORIES.includes(form.category)
                  ? form.category
                  : form.category
                    ? 'Lainnya'
                    : ''
              }
              onChange={(event) => {
                updateForm(
                  'category',
                  event.target.value === 'Lainnya'
                    ? ''
                    : event.target.value
                );
              }}
            >
              <option value="">Pilih kategori</option>
              {TRYOUT_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </label>

          {/* Input kategori khusus */}
          {(!TRYOUT_CATEGORIES.includes(form.category) ||
            form.category === '') && (
              <label className="tryout-field">
                {form.category === '' ? 'Kategori lainnya (opsional)' : 'Kategori lainnya'}
                <input
                  type="text"
                  value={form.category}
                  onChange={(event) =>
                    updateForm('category', event.target.value)
                  }
                  placeholder="Masukkan kategori..."
                />
              </label>
            )}

          {/* Deskripsi */}
          <label className="tryout-field">
            Deskripsi
            <textarea
              value={form.description}
              onChange={(event) =>
                updateForm('description', event.target.value)
              }
              placeholder="Masukkan deskripsi paket tryout..."
              rows={4}
            />
          </label>

          {/* Periode aktif */}
          <label className="tryout-field">
            Periode aktif
            <input
              type="text"
              value={form.activePeriod}
              onChange={(event) =>
                updateForm('activePeriod', event.target.value)
              }
              placeholder="Contoh: Januari 2027 atau Sepanjang Tahun"
            />
          </label>

          {/* Harga */}
          <label className="tryout-field">
            Harga (Rp)
            <input
              type="number"
              min="0"
              value={form.price}
              onChange={(event) =>
                updateForm('price', Number(event.target.value))
              }
              placeholder="Contoh: 50000"
              disabled={form.isFree}
            />
          </label>

          {/* Paket Gratis */}
          <div className="tryout-free-option">
            <label>
              <input
                type="checkbox"
                checked={form.isFree}
                onChange={(event) => {
                  const isFree = event.target.checked;

                  setForm((prev) => ({
                    ...prev,
                    isFree,
                    price: isFree ? 0 : prev.price,
                  }));
                }}
              />
              <span>Paket gratis</span>
            </label>
          </div>

          <label className="tryout-field">
            Durasi pengerjaan (menit)
            <input
              type="number"
              min="1"
              step="1"
              value={form.durationMinutes}
              onChange={(event) =>
                updateForm('durationMinutes', event.target.value)
              }
              required
            />
          </label>

          <div className="tryout-form-actions">
            <button type="submit">Simpan Paket</button>

            <button
              type="button"
              className="tryout-cancel-button"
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

      <p className="tryouts-count">
        Menampilkan {filteredTryouts.length} dari {tryouts.length} paket
      </p>

      <div className="tryouts-table-wrapper">
        <table className="tryouts-table">
          <thead>
            <tr>
              <th>No.</th>
              <th>Nama Paket</th>
              <th>Mata Pelajaran</th>
              <th>Kategori</th>
              <th>Durasi</th>
              <th>Harga</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>

          <tbody>
            {filteredTryouts.map((test, index) => (
              <tr key={test.id}>
                <td>{index + 1}</td>

                <td>
                  <div className="tryout-title">
                    <strong>{test.title}</strong>
                    <small>
                      {test.level} · Kelas {test.grade}
                    </small>
                    <small>
                      Periode: {test.activePeriod || '-'}
                    </small>
                  </div>
                </td>

                <td>{test.subject}</td>
                <td>{test.category || '-'}</td>
                <td>{test.durationMinutes} menit</td>

                <td>
                  {test.isFree
                    ? 'Gratis'
                    : `Rp ${Number(test.price).toLocaleString('id-ID')}`}
                </td>

                <td>
                  <span
                    className={
                      test.status === 'published'
                        ? 'tryout-status published'
                        : 'tryout-status draft'
                    }
                  >
                    {test.status === 'published' ? 'Published' : 'Draft'}
                  </span>
                </td>

                <td>
                  <div className="tryout-actions">
                    <button type="button" onClick={() => openEditForm(test)}>
                      Edit
                    </button>

                    <button type="button" onClick={() => handleManageSubtests(test)}>
                      Kelola Subtes
                    </button>

                    <button type="button" onClick={() => handleTogglePublish(test)}>
                      {test.status === 'published' ? 'Jadikan Draft' : 'Publikasikan'}
                    </button>

                    <button type="button" onClick={() => handleDelete(test)}>
                      Hapus
                    </button>
                  </div>
                </td>
              </tr>
            ))}

            {filteredTryouts.length === 0 && (
              <tr>
                <td className="tryouts-empty" colSpan={8}>
                  Tidak ada paket yang cocok dengan pencarian.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {selectedTryout && (
        <section className="tryout-subtests-section">
          <h2>Subtes: {selectedTryout.title}</h2>

          <div className="subtests-header-actions">
            <button
              type="button"
              onClick={() => setSelectedTryout(null)}
            >
              Tutup
            </button>

            <button
              type="button"
              onClick={() => setShowSubtestForm(true)}
            >
              + Tambah Subtes
            </button>
          </div>

          {showSubtestForm && (
            <form
              className="tryout-form"
              onSubmit={handleSubmitSubtest}
            >
              <h2>
                {editingSubtestId ? 'Edit Subtes' : 'Tambah Subtes'}
              </h2>

              <label className="tryout-field">
                Nama subtes
                <input
                  type="text"
                  value={subtestForm.title}
                  onChange={(event) =>
                    setSubtestForm((current) => ({
                      ...current,
                      title: event.target.value,
                    }))
                  }
                  placeholder="Contoh: Penalaran Umum"
                  required
                />
              </label>

              <label className="tryout-field">
                Deskripsi subtes
                <textarea
                  value={subtestForm.description}
                  onChange={(event) =>
                    setSubtestForm((current) => ({
                      ...current,
                      description: event.target.value,
                    }))
                  }
                  placeholder="Masukkan deskripsi subtes"
                  rows={3}
                />
              </label>

              <label className="tryout-field">
                Durasi pengerjaan (menit)
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={subtestForm.durationMinutes}
                  onChange={(event) =>
                    setSubtestForm((current) => ({
                      ...current,
                      durationMinutes: event.target.value,
                    }))
                  }
                  required
                />
              </label>

              <label className="tryout-field">
                Urutan subtes
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={subtestForm.sortOrder}
                  onChange={(event) =>
                    setSubtestForm((current) => ({
                      ...current,
                      sortOrder: event.target.value,
                    }))
                  }
                  required
                />
              </label>

              <div className="tryout-form-actions">
                <button type="submit">
                  {editingSubtestId ? 'Simpan Perubahan' : 'Simpan Subtes'}
                </button>

                <button
                  type="button"
                  className="tryout-cancel-button"
                  onClick={() => {
                    setShowSubtestForm(false);
                    setEditingSubtestId(null);
                    setSubtestForm(createEmptySubtestForm());
                    setError('');
                  }}
                >
                  Batal
                </button>
              </div>
            </form>
          )}

          {subtestsLoading ? (
            <p>Memuat subtes...</p>
          ) : subtests.length > 0 ? (
            <ul className="subtests-list">
              {subtests.map((subtest) => (
                <li key={subtest.id}>
                  <div className="subtest-info">
                    <strong>{subtest.title}</strong>

                    <span>
                      {subtest.durationMinutes} menit
                      {' · '}
                      Urutan {subtest.sortOrder}
                    </span>
                  </div>

                  <div className="subtest-actions">
                    <button
                      type="button"
                      onClick={() => openEditSubtestForm(subtest)}
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteSubtest(subtest)}
                    >
                      Hapus
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p>Belum ada subtes untuk paket ini.</p>
          )}
        </section>
      )}
    </main>
  );
}