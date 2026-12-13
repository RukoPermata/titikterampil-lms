'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { attemptPath, request, resultUrl } from '../api';
import { formatClock } from '../actions';
import { LoadStatus, useRemote } from './RemoteData';
import { QuestionRenderer } from './QuestionRenderer';
import styles from '../cbt.module.css';

/** Membuka ulang hanya membaca attempt; tidak pernah memulai timer baru. */
export function ExamRoom({ attemptId, tryoutId }) {
  const resource = useRemote(attemptPath(attemptId));
  if (!resource.data) return <section className="page-content"><h1>Ruang ujian</h1><LoadStatus resource={resource} /></section>;
  if (String(resource.data.tryoutId) !== tryoutId) return <p role="alert">Percobaan bukan bagian dari paket ini.</p>;
  return <AttemptEditor key={resource.data.id} initial={resource.data} />;
}

function AttemptEditor({ initial }) {
  const router = useRouter();
  const [row, setRow] = useState(initial);
  const [number, setNumber] = useState(null);
  const [draft, setDraft] = useState(null);
  const [flags, setFlags] = useState([]);
  const [now, setNow] = useState(() => Date.now());
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  const path = attemptPath(row.id);
  const question = row.questions?.find(q => q.number === number) ?? row.questions?.[0];
  const remaining = row.deadline ? Math.max(0, Date.parse(row.deadline) - now) : 0;
  const expired = Boolean(row.deadline && remaining === 0);
  const locked = !row.deadline || expired || Boolean(row.submittedAt);

  useEffect(() => {
    if (row.submittedAt) router.replace(resultUrl(row.id));
    if (!row.deadline) return;
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, [row.deadline, row.id, row.submittedAt, router]);

  const sync = useCallback(async (suffix = '', method = 'GET', body, savedDraft) => {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError(null);
    try {
      const updated = await request(path + suffix, { method, body });
      setRow(updated);
      if (updated.section !== row.section || !updated.deadline || updated.submittedAt) setDraft(null);
      else if (savedDraft) setDraft(current => current === savedDraft ? null : current);
    } catch (e) { setError(e); }
    finally { inFlight.current = false; setBusy(false); }
  }, [path, row.section]);

  const save = useCallback(() => {
    if (draft && !locked) return sync(`/answers/${draft.number}`, 'PUT', { revision: row.revision, value: draft.value }, draft);
  }, [draft, locked, row.revision, sync]);

  useEffect(() => {
    if (busy || error || !draft || locked) return;
    const timer = setTimeout(save, 800);
    return () => clearTimeout(timer);
  }, [draft, busy, error, locked, save]);

  useEffect(() => {
    if (!draft) return;
    const warn = event => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [draft]);

  // Server menentukan apakah batas telah lewat; jam perangkat tidak boleh mengumpulkan ujian.
  useEffect(() => {
    if (!expired || busy || error) return;
    const timer = setTimeout(() => sync(), 1000);
    return () => clearTimeout(timer);
  }, [expired, busy, error, sync]);

  if (row.submittedAt) return <p role="status">Ujian selesai. <Link href={resultUrl(row.id)}>Lihat hasil</Link></p>;
  const mustReload = error?.status === 409;
  const editLocked = locked || mustReload || (busy && !draft);
  const navLocked = busy || Boolean(draft);
  const answered = row.questions.filter(q => q.answer != null).length;
  return <section className={`page-content ${styles.screenStack}`}>
    <header className={styles.pageHeader}><div><h1>{row.title}</h1><p>{row.timer === 'subtest' ? row.sectionTitle : 'Ujian paket'}</p></div>
      <span className={styles.accessPill}>{row.deadline ? `Sisa waktu ${formatClock(remaining)}` : 'Subtes selesai'}</span></header>
    {error && <div role="alert" className="panel"><p>{error.message}</p>
      {draft && !mustReload && !locked && <button disabled={busy} onClick={save}>Coba simpan lagi</button>}{' '}
      <button disabled={busy} onClick={() => { if (!draft || window.confirm('Buang perubahan yang belum tersimpan dan muat jawaban server?')) sync('', 'GET', undefined, draft); }}>Muat jawaban server</button>
    </div>}
    {question && <>
      <label>Nomor soal <select disabled={navLocked} value={question.number} onChange={e => setNumber(Number(e.target.value))}>
        {row.questions.map(q => <option key={q.number} value={q.number}>{q.number}{q.answer != null ? ' · terjawab' : ''}{flags.includes(q.number) ? ' · ragu' : ''}</option>)}
      </select></label>
      {/^https?:\/\//i.test(question.image ?? '') && <a href={question.image} target="_blank" rel="noreferrer">Buka gambar soal</a>}
      <QuestionRenderer question={{ ...question, id: question.number }} value={draft ? draft.value : question.answer}
        disabled={editLocked} onChange={value => { setError(null); setDraft({ number: question.number, value }); }} />
      <div className={styles.actionRow}>
        <button disabled={busy || !draft || locked || mustReload} onClick={save}>Simpan jawaban</button>
        <button disabled={editLocked} onClick={() => setDraft({ number: question.number, value: null })}>Hapus jawaban</button>
        <button aria-pressed={flags.includes(question.number)} onClick={() => setFlags(list => list.includes(question.number) ? list.filter(n => n !== question.number) : [...list, question.number])}>Tandai ragu</button>
      </div>
      <p role="status">{busy ? 'Menghubungi server…' : draft ? 'Perubahan belum tersimpan.' : `${answered} dari ${row.questions.length} soal yang ditampilkan telah terjawab.`}</p>
    </>}
    <div className={styles.actionRow}>
      {!row.deadline && <button disabled={navLocked || mustReload} onClick={() => sync('/next', 'POST', { revision: row.revision })}>Mulai subtes berikutnya</button>}
      <button className="button" disabled={navLocked || expired || mustReload} onClick={() => {
        if (window.confirm('Kumpulkan semua jawaban tersimpan? Setelah dikumpulkan, jawaban tidak dapat diubah.')) sync('/submit', 'POST', { revision: row.revision });
      }}>Kumpulkan ujian</button>
    </div>
  </section>;
}
