/** Terima alamat NestJS dengan atau tanpa akhiran /api. */
const origin = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000').replace(/\/+$/, '');
const base = origin.endsWith('/api') ? origin : `${origin}/api`;

/** Memanggil NestJS dengan sesi browser; identitas, kunci, dan nilai tidak dikirim oleh siswa. */
export async function request(path, { method = 'GET', body, signal } = {}) {
  let response;
  try {
    response = await fetch(`${base}${path}`, {
      method, credentials: 'include', cache: 'no-store', signal,
      ...(body !== undefined && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('Server tidak dapat dihubungi. Periksa koneksi lalu coba lagi.');
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) {
    const message = { 401: 'Sesi belum terverifikasi oleh server. Silakan masuk kembali.',
      403: 'Anda tidak memiliki akses ke paket atau percobaan ini.',
      503: 'Layanan ujian belum siap. Coba lagi setelah paket dan soal tersedia.' }[response.status];
    const reason = Array.isArray(data?.message) ? data.message.join(' ') : data?.message;
    throw Object.assign(new Error(message || reason || 'Data tidak dapat dimuat.'), { status: response.status });
  }
  return data;
}

export const attemptPath = id => `/cbt/attempts/${encodeURIComponent(id)}`;
export const examUrl = row => `/student/exams/${row.tryoutId}?attempt=${encodeURIComponent(row.id)}`;
export const resultUrl = id => `/student/results/${encodeURIComponent(id)}`;
export const visiblePackages = (rows, user) => rows.filter(item => item.status === 'published' && (user?.isMember || item.level === user?.level));
