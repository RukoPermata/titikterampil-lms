/**
 * Modul: Konfigurasi Next.js frontend
 * @author Tim Titik Terampil; koordinator integrasi: Kaisar dan Rayazka
 * Tanggung jawab: mengembangkan dan memverifikasi modul ini sesuai plotting COTS.
 * @todo Tambahkan konfigurasi hosting saat target deployment disepakati.
 */
/** @type {import('next').NextConfig} */
// 1. Gunakan konfigurasi bawaan yang cukup untuk skeleton frontend.
// 2. TODO: Tambahkan konfigurasi aset/hosting hanya setelah kebutuhan ditetapkan.
// 3. Hindari mengaktifkan fitur eksperimental tanpa skenario verifikasi.
const nextConfig = {
  experimental: {
    agentUpgrade: 'security',
  },
};
export default nextConfig;
