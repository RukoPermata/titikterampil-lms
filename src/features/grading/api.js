/**
 * Modul: Klien HTTP penilaian esai dan member pengajar ke backend NestJS
 * @author Hilmy Rafi (103022400061)
 * Tanggung jawab: menghubungkan halaman pengajar (/teacher/*) ke endpoint NestJS (/api/grading/*).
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
 * Memetakan respons HTTP ke JSON atau melempar error dengan pesan yang jelas.
 * @param {string} path - Path endpoint di bawah /api/grading.
 * @param {RequestInit} options - Opsi fetch tambahan.
 * @param {string} fallbackError - Pesan error default jika permintaan gagal.
 * @returns {Promise<Object>} Payload JSON dari server API.
 */
async function requestGradingApi(path, options = {}, fallbackError = 'Permintaan ke API grading gagal.') {
  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      credentials: 'include',
      ...options,
    });
  } catch {
    throw new Error('Tidak dapat terhubung ke server API (pastikan NestJS berjalan di port 4000).');
  }

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(extractErrorMessage(payload, fallbackError));
  }
  return payload;
}

/**
 * Mengambil ringkasan statistik untuk Dashboard Pengajar.
 * @returns {Promise<Object>} Objek statistik pengajar dari backend.
 */
export async function fetchTeacherStats() {
  const payload = await requestGradingApi('/api/grading/stats', {}, 'Gagal memuat statistik pengajar.');
  return payload?.data || {};
}

/**
 * Mengambil daftar pengumpulan esai peserta dari backend.
 * @param {Object} [params] - Parameter filter opsional (status, q).
 * @returns {Promise<Array>} Daftar pengumpulan esai.
 */
export async function fetchEssaySubmissions(params = {}) {
  const searchParams = new URLSearchParams();
  if (params.status) searchParams.set('status', params.status);
  if (params.q) searchParams.set('q', params.q);
  const query = searchParams.toString() ? `?${searchParams.toString()}` : '';

  const payload = await requestGradingApi(`/api/grading${query}`, {}, 'Gagal memuat daftar penilaian esai.');
  return Array.isArray(payload?.data) ? payload.data : [];
}

/**
 * Mengambil detail satu pengumpulan esai berdasarkan ID.
 * @param {string} id - UUID pengumpulan esai.
 * @returns {Promise<Object|null>} Detail pengumpulan esai.
 */
export async function fetchEssaySubmissionById(id) {
  const payload = await requestGradingApi(`/api/grading/${id}`, {}, 'Data pengumpulan esai tidak ditemukan.');
  return payload?.data || null;
}

/**
 * Menyimpan nilai dan catatan evaluasi pengajar untuk sebuah pengumpulan esai.
 * @param {string} id - UUID pengumpulan esai.
 * @param {number} score - Nilai angka (0 hingga maxScore).
 * @param {string} feedback - Catatan evaluasi pengajar.
 * @returns {Promise<Object>} Data pengumpulan esai yang telah diperbarui.
 */
export async function submitEssayGrade(id, score, feedback) {
  const payload = await requestGradingApi(
    `/api/grading/${id}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ score: Number(score), feedback: feedback ?? '' }),
    },
    'Gagal menyimpan penilaian esai.',
  );
  return payload?.data || null;
}

/**
 * Mengambil daftar siswa untuk manajemen status Member oleh pengajar.
 * @param {string} [q] - Kata kunci pencarian nama atau email siswa.
 * @returns {Promise<Array>} Daftar akun siswa beserta status Member.
 */
export async function fetchStudentsForMembership(q = '') {
  const query = q.trim() ? `?q=${encodeURIComponent(q.trim())}` : '';
  const payload = await requestGradingApi(`/api/grading/members${query}`, {}, 'Gagal memuat daftar peserta.');
  return Array.isArray(payload?.data) ? payload.data : [];
}

/**
 * Mengaktifkan atau mencabut status Member seorang peserta.
 * @param {string} studentId - UUID peserta.
 * @param {boolean} isMember - Status Member baru.
 * @returns {Promise<Object>} Data peserta yang telah diperbarui.
 */
export async function updateStudentMembership(studentId, isMember) {
  const payload = await requestGradingApi(
    `/api/grading/members/${studentId}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ isMember: Boolean(isMember) }),
    },
    'Gagal memperbarui status Member peserta.',
  );
  return payload?.data || null;
}
