# Titik Terampil — Frontend

Frontend untuk platform ujian bimbingan belajar Titik Terampil, dari kelas 4 SD hingga SMA/SMK, gap year, dan umum. Peserta mengerjakan tryout, pengajar menilai esai, dan admin mengelola paket serta voucher.

Repositori ini berisi **frontend Next.js 16 (App Router, React 19, JavaScript, Tailwind CSS 4)**. Backend NestJS berada di repositori terpisah: [RukoPermata/titikterampil-lms-api](https://github.com/RukoPermata/titikterampil-lms-api).

**Status integrasi:** sebagian halaman sudah terhubung ke API NestJS (autentikasi 2FA/Google OAuth, profil, grading, CBT peserta, voucher), sementara sebagian lain masih memakai mock API Next.js. Sesi pengguna diverifikasi server melalui cookie `HttpOnly` `tt_session`.

## Mulai di lokal

Gunakan Node.js 22 dan npm. Backend harus berjalan lebih dulu untuk halaman yang sudah terhubung ke API.

```sh
npm ci
npm run dev
```

Buka [localhost:3000](http://localhost:3000). Halaman CBT menampilkan kesalahan server atau koneksi, bukan menggantinya dengan percobaan demo.

### Konfigurasi

| Lokasi | Variabel | Penggunaan lokal |
|---|---|---|
| `.env.local` | `NEXT_PUBLIC_API_URL` | Alamat NestJS yang dapat dijangkau **browser**. Untuk autentikasi dan grading, gunakan origin tanpa `/api`, misalnya `http://localhost:4000`. CBT dan voucher juga menerima URL berakhiran `/api`. |

**Pengecualian halaman admin tryout:** klien ini menambahkan `/tryouts` langsung ke `NEXT_PUBLIC_API_URL`, sehingga mengharapkan `http://localhost:4000/api`. Belum ada satu nilai variabel yang cocok untuk semua halaman. Mengubah nilai untuk menguji admin tryout juga memengaruhi login dan grading; mulai ulang Next.js setelah mengubahnya.

[Compose](compose.yml) menyediakan layanan `web`. Gunakan langkah lokal di atas untuk pengembangan; Compose belum menjadi prosedur deployment siap pakai.

## Tanggung jawab tim dan status implementasi

| Anggota | NIM | Tanggung jawab (layar) | Status integrasi |
|---|---|---|---|
| Kaisar Rayfa Al Baihaqqi | 103022400110 | Landing, akun, 2FA, onboarding, dashboard, profil (01–06, 15) | **Sudah.** Registrasi, login 2FA OTP email, Google OAuth 2.0, sesi `HttpOnly` cookie terverifikasi server, serta onboarding dan profil siswa terhubung ke `/api/auth`. |
| Fauzan Zulfa Muhammad | 103022400032 | Katalog, detail paket, ujian, hasil, pembahasan, riwayat, leaderboard (07–08, 10–14) | **Sudah.** API dan halaman peserta terhubung untuk percobaan, timer, jawaban, penilaian, riwayat, dan leaderboard. |
| Fityah Bayoediansyah Harahap | 103022400085 | Checkout, voucher admin, transaksi (09, 26, 27) | **Sudah sebagian.** Layar 26 terhubung ke CRUD `/api/vouchers`. Checkout dan transaksi masih simulasi/mock; belum ada pembayaran Midtrans atau webhook produksi. |
| Hilmy Rafi | 103022400061 | Dashboard pengajar, penugasan, koreksi esai, hak akses member (16, 19–21) | **Sudah sebagian.** Statistik pengajar, daftar/detail dan penilaian esai, serta pengelolaan member terhubung melalui `/api/grading`. Nilai esai belum diteruskan ke hasil akhir CBT. |
| Farrel Irham Adzkaar Susanto | 103022400105 | Bank soal, editor, paket tryout, impor CSV/Excel (17–18, 24–25) | **Sudah sebagian.** CRUD paket tersedia di `/api/tryouts` dan dipanggil halaman admin. Bank soal dan impor belum memiliki API fitur. |
| Rayazka Aris | 103022400096 | Dashboard admin, manajemen pengguna dan data bersama (22–23) | **Belum untuk manajemen pengguna admin.** Dashboard dan pengelolaan pengguna masih memakai mock API. |

### Catatan integrasi

- **Sesi server & guard:** cookie `HttpOnly` `tt_session` diverifikasi server terhadap tabel `sessions`, sehingga `req.user` terisi untuk `GET /api/auth/me`, `POST /api/auth/logout`, dan modul lain seperti CBT.
- **Batas integrasi CBT:** endpoint peserta membutuhkan identitas terverifikasi dari server. Mulai ujian baru membutuhkan penyedia `CBT_PACKAGE_ACCESS` di backend untuk memeriksa akses dan memasok soal. Status member atau data di browser tidak menggantikan pemeriksaan ini.

## Peta repositori dan sumber data

| Lokasi | Isi |
|---|---|
| [`src/app/`](src/app/) dan [`src/features/`](src/features/) | Halaman peserta, pengajar, dan admin. |
| [`src/app/api/`](src/app/api/) dan [`src/lib/mock-api/`](src/lib/mock-api/) | Route handler **demo Next.js**. Data awal dari [`src/data/mock.js`](src/data/mock.js); perubahan demo disimpan di cache lokal, bukan PostgreSQL. |
| [`docs/`](docs/) | [PRD dan kebutuhan produk](docs/PRD-Titik-Terampil.md), [daftar endpoint mock](docs/API_ENDPOINTS.md), dan [panduan mock API](docs/MOCK_API.md). PRD menyatakan target produk, bukan daftar fitur yang sudah selesai. |

Saat menelusuri request `/api/...`, periksa **host** tujuannya: port `3000` melayani mock Next.js; port `4000` melayani NestJS. Nama path bisa sama tetapi sumber datanya berbeda.

## Pemeriksaan sebelum PR

```sh
npm run lint && npm test && npm run build
```

Gunakan token warna `--brand: #25B5A9`, `--primary: #087F76`, dan `--accent-soft: #EAF8F5`. Dokumentasikan fungsi bernama dengan JSDoc bahasa Indonesia dan usahakan setiap file di bawah 500 baris. Arahkan PR integrasi ke `dev` dan jelaskan apakah verifikasi memakai mock API atau NestJS asli.
