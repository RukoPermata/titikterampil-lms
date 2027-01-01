'use client';

import Link from 'next/link';
import { examUrl, resultUrl } from '../api';
import { LoadStatus, useRemote } from './RemoteData';
import styles from '../cbt.module.css';

/** Hanya tampilkan percobaan milik sesi server, termasuk yang masih aktif. */
export function AttemptHistory() {
  const resource = useRemote('/cbt/attempts');
  return <section className={`page-content ${styles.screenStack}`}><h1>Riwayat ujian</h1>
    {!resource.data ? <LoadStatus resource={resource} /> : !resource.data.length ?
      <div className="panel"><p>Belum ada percobaan ujian.</p><Link href="/student/tryouts">Pilih paket tryout</Link></div> :
      resource.data.map(row => <article className="panel" key={row.id}><h2>{row.title}</h2>
        <p>{new Date(row.startedAt).toLocaleString('id-ID')} · {row.submittedAt ? row.finalScore === null ? 'Menunggu penilaian esai' : `Nilai final: ${row.finalScore}` : 'Belum dikumpulkan'}</p>
        <Link href={row.submittedAt ? resultUrl(row.id) : examUrl(row)}>{row.submittedAt ? 'Lihat hasil dan pembahasan' : 'Lanjutkan ujian'}</Link>
      </article>)}
  </section>;
}
