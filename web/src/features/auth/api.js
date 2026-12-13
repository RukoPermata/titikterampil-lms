/**
 * Modul: Klien HTTP autentikasi ke backend NestJS
 * @author Kaisar Rayfa Al Baihaqqi (103022400110)
 * Tanggung jawab: mengirim permintaan register & login ke endpoint NestJS (/api/auth/*).
 */

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

/**
 * Mengambil pesan kesalahan yang mudah dibaca dari respons NestJS.
 * @param {Object|null} payload - Body JSON respons error.
 * @param {string} fallback - Pesan cadangan jika payload kosong.
 * @returns {string} Pesan kesalahan untuk ditampilkan ke pengguna.
 */
function extractErrorMessage(payload, fallback) {
  if (!payload || typeof payload !== 'object') return fallback;
  if (Array.isArray(payload.message) && payload.message.length > 0) {
    return String(payload.message[0]);
  }
  if (typeof payload.message === 'string' && payload.message.trim()) {
    return payload.message;
  }
  return fallback;
}

/**
 * Memetakan respons user + profile dari NestJS ke format sesi frontend.
 * @param {Object} data - Objek data dari respons /api/auth/register atau /api/auth/login.
 * @returns {Object} Objek pengguna untuk DemoProvider.
 */
export function mapAuthSessionUser(data) {
  const user = data?.user || {};
  const profile = data?.profile || null;
  return {
    id: user.id,
    name: user.fullname || user.name || 'Pengguna',
    email: user.email,
    whatsapp: user.whatsapp || '',
    role: user.role || 'student',
    isMember: Boolean(user.isMember),
    level: profile?.level || 'SMA',
    grade: profile?.grade || '12',
    readiness: profile?.readiness || '',
    studyTargets: Array.isArray(profile?.studyTargets) ? profile.studyTargets : [],
    token: data?.token || null,
  };
}

/**
 * Mengirim permintaan pendaftaran siswa baru ke NestJS (POST /api/auth/register).
 * @param {Object} input - Data pendaftaran (fullname, email, password, whatsapp, level, grade).
 * @returns {Promise<Object>} Respons JSON sukses dari backend.
 */
export async function registerAccount(input) {
  let response;
  try {
    response = await fetch(`${API_BASE}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(input),
    });
  } catch {
    throw new Error('Tidak dapat terhubung ke server API (pastikan NestJS berjalan di port 4000).');
  }

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(extractErrorMessage(payload, 'Pendaftaran gagal. Silakan periksa data Anda.'));
  }
  return payload;
}

/**
 * Mengirim permintaan masuk email & kata sandi ke NestJS (POST /api/auth/login).
 * @param {Object} input - Kredensial { email, password }.
 * @returns {Promise<Object>} Respons JSON sukses berisi token sesi dan profil user.
 */
export async function loginAccount(input) {
  let response;
  try {
    response = await fetch(`${API_BASE}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(input),
    });
  } catch {
    throw new Error('Tidak dapat terhubung ke server API (pastikan NestJS berjalan di port 4000).');
  }

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(extractErrorMessage(payload, 'Email atau kata sandi yang Anda masukkan salah.'));
  }
  return payload;
}
