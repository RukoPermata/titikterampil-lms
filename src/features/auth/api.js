/**
 * Modul: Klien HTTP autentikasi ke backend NestJS
 * @author Kaisar Rayfa Al Baihaqqi (103022400110)
 * Tanggung jawab: mengirim permintaan register & login ke endpoint NestJS (/api/auth/*).
 */

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

/**
 * Mengembalikan URL endpoint Google OAuth pada backend NestJS.
 * @returns {string} URL redirect menuju GET /api/auth/google.
 */
export function getGoogleAuthUrl() {
  return `${API_BASE}/api/auth/google`;
}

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
    authProvider: user.authProvider || 'local',
    isMember: Boolean(user.isMember),
    onboardingCompleted: Boolean(user.onboardingCompleted),
    hasProfile: Boolean(profile),
    level: profile?.level || 'SMA',
    grade: profile?.grade || '12',
    stream: profile?.stream || '',
    readiness: profile?.readiness || '',
    studyTargets: Array.isArray(profile?.studyTargets) ? profile.studyTargets : [],
    authMode: 'server',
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

/**
 * Memverifikasi kode OTP 6 digit untuk menyelesaikan login 2FA (POST /api/auth/2fa/verify).
 * @param {Object} input - { challengeId, code }.
 * @returns {Promise<Object>} Respons JSON sukses berisi user dan profil aktif.
 */
export async function verifyTwoFactor(input) {
  let response;
  try {
    response = await fetch(`${API_BASE}/api/auth/2fa/verify`, {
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
    throw new Error(extractErrorMessage(payload, 'Kode verifikasi salah atau kedaluwarsa.'));
  }
  return payload;
}

/**
 * Mengirim ulang kode OTP 6 digit ke email pengguna (POST /api/auth/2fa/resend).
 * @param {Object} input - { challengeId }.
 * @returns {Promise<Object>} Respons JSON sukses berisi info jeda kirim ulang.
 */
export async function resendTwoFactor(input) {
  let response;
  try {
    response = await fetch(`${API_BASE}/api/auth/2fa/resend`, {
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
    throw new Error(extractErrorMessage(payload, 'Gagal mengirim ulang kode verifikasi.'));
  }
  return payload;
}

/**
 * Memeriksa sesi aktif terverifikasi dari server NestJS (GET /api/auth/me).
 * @returns {Promise<{ authenticated: boolean|null, user: Object|null }>} Status sesi server.
 */
export async function fetchCurrentSession() {
  let response;
  try {
    response = await fetch(`${API_BASE}/api/auth/me`, {
      method: 'GET',
      credentials: 'include',
      cache: 'no-store',
    });
  } catch {
    return { authenticated: null, user: null };
  }

  if (response.status === 401) {
    return { authenticated: false, user: null };
  }

  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload?.data?.user) {
    return { authenticated: null, user: null };
  }

  return {
    authenticated: true,
    user: mapAuthSessionUser(payload.data),
  };
}

/**
 * Mencabut sesi aktif di server dan menghapus cookie HttpOnly (POST /api/auth/logout).
 * @returns {Promise<boolean>} True jika server berhasil mencabut sesi.
 */
export async function logoutAccount() {
  try {
    const response = await fetch(`${API_BASE}/api/auth/logout`, {
      method: 'POST',
      credentials: 'include',
    });
    return response.ok;
  } catch {
    return false;
  }
}

/**
 * Menyimpan data personalisasi awal siswa ke backend NestJS (PATCH /api/auth/onboarding).
 * @param {Object} input - Data onboarding (stream, readiness, studyTargets, dll.).
 * @returns {Promise<Object>} Respons JSON sukses berisi user dan profil terbaru.
 */
export async function saveOnboarding(input) {
  let response;
  try {
    response = await fetch(`${API_BASE}/api/auth/onboarding`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(input),
    });
  } catch {
    throw new Error('Tidak dapat terhubung ke server API (pastikan NestJS berjalan di port 4000).');
  }

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(extractErrorMessage(payload, 'Gagal menyimpan personalisasi awal.'));
  }
  return payload;
}

/**
 * Memperbarui profil dan identitas siswa ke backend NestJS (PATCH /api/auth/profile).
 * @param {Object} input - Data profil (fullname, whatsapp, level, grade, stream, readiness, studyTargets).
 * @returns {Promise<Object>} Respons JSON sukses berisi user dan profil terbaru.
 */
export async function updateProfileAccount(input) {
  let response;
  try {
    response = await fetch(`${API_BASE}/api/auth/profile`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(input),
    });
  } catch {
    throw new Error('Tidak dapat terhubung ke server API (pastikan NestJS berjalan di port 4000).');
  }

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(extractErrorMessage(payload, 'Gagal memperbarui profil siswa.'));
  }
  return payload;
}
