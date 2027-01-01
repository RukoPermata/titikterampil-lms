'use client';

import { useState } from 'react';
import { useDemo } from '@/src/components/DemoProvider';
import { visiblePackages } from '../api';
import { LoadStatus, useRemote } from './RemoteData';
import styles from '../cbt.module.css';

/** Peringkat memakai nilai final terbaik per paket dan jenjang dari sesi server. */
export function PackageLeaderboard({ packages, limit }) {
  const [selected, setSelected] = useState('');
  const id = packages.some(p => String(p.id) === selected) ? selected : packages[0]?.id;
  const resource = useRemote(id ? `/cbt/tryouts/${id}/leaderboard` : null);
  if (!id) return <p>Belum ada paket untuk menampilkan peringkat.</p>;
  return <div className="panel">
    <label>Paket tryout <select value={id} onChange={e => setSelected(e.target.value)}>
      {packages.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
    </select></label>
    {!resource.data ? <LoadStatus resource={resource} /> : resource.data.length === 0 ? <p>Belum ada nilai final untuk paket ini.</p> :
      <table className="leaderboard-table"><thead><tr><th>Peserta</th><th>Nilai terbaik</th></tr></thead>
        <tbody>{resource.data.slice(0, limit ?? resource.data.length).map((entry, i) => <tr key={i}>
          <td>{entry.isSelf ? 'Anda' : 'Peserta lain'}</td><td>{entry.score}</td></tr>)}</tbody></table>}
  </div>;
}

export function LeaderboardBoard() {
  const { user } = useDemo();
  const resource = useRemote('/tryouts');
  return <section className={`page-content ${styles.screenStack}`}><h1>Papan peringkat</h1>
    <p>Nilai final terbaik peserta jenjang {user?.level} untuk paket yang dipilih.</p>
    {resource.data ? <PackageLeaderboard packages={visiblePackages(resource.data, user)} /> : <LoadStatus resource={resource} />}
  </section>;
}
