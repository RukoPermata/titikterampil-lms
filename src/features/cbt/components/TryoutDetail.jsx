'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useDemo } from '@/src/components/DemoProvider';
import { request, examUrl, visiblePackages } from '../api';
import { formatPrice } from '../actions';
import { useRemote, LoadStatus } from './RemoteData';
import styles from '../cbt.module.css';

/** Petunjuk memakai paket yang sama dengan katalog. Hak mulai diputuskan server. */
export function TryoutDetail({ tryoutId, instructions = false }) {
  const router = useRouter();
  const { user } = useDemo();
  const valid = /^[1-9]\d*$/.test(tryoutId);
  const resource = useRemote(valid ? `/tryouts/${tryoutId}` : null);
  const item = resource.data;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  async function start() {
    setBusy(true);
    setError(null);
    try {
      const attempt = await request(`/cbt/tryouts/${tryoutId}/attempts`, { method: 'POST' });
      router.push(examUrl(attempt));
    } catch (e) { setError(e); setBusy(false); }
  }
  return <section className={`page-content ${styles.screenStack}`}>
    <Link href="/student/tryouts">← Katalog tryout</Link>
    {!valid || (item && !visiblePackages([item], user).length) ? <h1>Paket tidak tersedia</h1> : !item ? <LoadStatus resource={resource} /> : <>
      <header className={styles.pageHeader}><div><h1>{instructions ? `Petunjuk: ${item.title}` : item.title}</h1>
        <p className="lead">{item.subject} · {item.level} kelas {item.grade}</p></div></header>
      {!instructions && <p>{item.description}</p>}
      <div className={styles.metaGrid}>
        <div className={styles.metaItem}><small>Durasi paket</small><strong>{item.durationMinutes} menit</strong></div>
        <div className={styles.metaItem}><small>Harga</small><strong>{item.isFree ? 'Gratis' : formatPrice(item.price)}</strong></div>
      </div>
      <article className="panel"><h2>Sebelum mulai</h2><ul>
        <li>Timer berjalan setelah Anda mulai. Membuka ulang halaman tidak menambah waktu.</li>
        <li>Periksa status penyimpanan jawaban sebelum berpindah soal.</li>
        <li>Nilai esai menunggu penilaian pengajar.</li>
      </ul>{!item.isFree && <p>Akses member atau pembelian paket akan diperiksa saat mulai.</p>}
      {instructions ? <button type="button" className="button" disabled={busy} onClick={start}>{busy ? 'Membuka ujian…' : 'Mulai atau lanjutkan ujian'}</button> :
        <Link className="button" href={`/student/exams/${tryoutId}/instructions`}>Lihat petunjuk ujian</Link>}
      {error && <p role="alert">{error.message} {error.status === 401 && <Link href="/login">Masuk kembali</Link>}</p>}</article>
    </>}
  </section>;
}
