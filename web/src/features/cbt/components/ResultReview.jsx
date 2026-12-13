'use client';

import Link from 'next/link';
import { attemptPath, examUrl } from '../api';
import { LoadStatus, useRemote } from './RemoteData';
import styles from '../cbt.module.css';

function displayAnswer(q, value) {
  if (Array.isArray(value)) return value.map(i => q.options[i]).join(', ');
  if (typeof value === 'number') return q.options[value];
  return value ?? 'Tidak dijawab';
}

/** Kunci dan pembahasan hanya berasal dari respons attempt yang sudah selesai. */
export function ResultReview({ attemptId }) {
  const resource = useRemote(attemptPath(attemptId));
  const row = resource.data;
  return <section className={`page-content ${styles.screenStack}`}><Link href="/student/history">← Riwayat ujian</Link><h1>Hasil dan pembahasan</h1>
    {!row ? <LoadStatus resource={resource} /> : !row.submittedAt ? <p>Ujian belum selesai. <Link href={examUrl(row)}>Lanjutkan ujian</Link></p> : <>
      <header className="panel"><h2>{row.title}</h2>
        <p>{row.pending ? 'Nilai sementara' : 'Nilai final'}: <strong>{row.score ?? 'Belum tersedia'}</strong></p>
        <p>{row.objective.correct} benar · {row.objective.wrong} salah · {row.objective.empty} kosong</p>
        {row.pending > 0 && <p>{row.pending} esai menunggu penilaian.</p>}
      </header>
      {row.review.map(q => <article className="panel" key={q.number}><h2>{q.number}. {q.prompt}</h2>
        <p>Jawaban Anda: {displayAnswer(q, q.answer)}</p>
        {q.type !== 'essay' && <p>Kunci jawaban: {displayAnswer(q, q.correctIndices ?? q.correctIndex ?? q.correctAnswer)}</p>}
        <p>{q.points === null ? 'Menunggu penilaian' : `Poin: ${q.points} / ${q.weight}`}</p>
        {q.explanation && <p>Pembahasan: {q.explanation}</p>}</article>)}
    </>}
  </section>;
}
