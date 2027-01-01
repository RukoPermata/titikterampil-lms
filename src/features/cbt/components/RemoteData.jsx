'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useDemo } from '@/src/components/DemoProvider';
import { request } from '../api';

/** Abaikan hasil permintaan lama saat peserta, URL, atau percobaan muat berubah. */
export function useRemote(path) {
  const { user } = useDemo();
  const [version, setVersion] = useState(0);
  const [state, setState] = useState(null);
  const key = JSON.stringify([user?.id, path, version]);
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    request(path, { signal: controller.signal }).then(data => {
      if (!controller.signal.aborted) setState({ key, data });
    }, error => {
      if (!controller.signal.aborted) setState({ key, error });
    });
    return () => controller.abort();
  }, [key, path]);
  return { ...(state?.key === key ? state : {}), retry: () => setVersion(v => v + 1) };
}

export function LoadStatus({ resource }) {
  if (!resource.error) return <p role="status">Memuat data…</p>;
  return <div className="panel"><p role="alert">{resource.error.message}</p>
    {resource.error.status === 401 && <Link className="button" href="/login">Masuk</Link>}{' '}
    <button type="button" className="secondary" onClick={resource.retry}>Coba lagi</button>
  </div>;
}
