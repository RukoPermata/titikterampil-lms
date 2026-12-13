# Titik Terampil — Platform Tryout dan CBT

Titik Terampil adalah platform ujian untuk bimbingan belajar, dari kelas 4 SD hingga SMA/SMK, gap year, dan umum. Peserta mengerjakan tryout, pengajar menilai esai, dan admin mengelola paket serta voucher.

**Status branch `dev` (fitur hingga `ccbade8`):** proyek sudah beralih dari prototipe 27 layar berbasis data demo ke integrasi Next.js dan NestJS. Sebagian fitur masih memakai mock API. **Ujian nyata dari login sampai nilai akhir belum siap**: login belum menghasilkan sesi siswa yang diverifikasi server untuk CBT, dan modul paket/soal belum memasok soal yang boleh diakses peserta.

## Mulai di lokal

Gunakan Node.js 22, npm, dan PostgreSQL lokal untuk fitur berbasis database. Ada dua aplikasi dengan `package.json` dan lockfile terpisah. Jalankan perintah berikut dari root repositori, masing-masing di terminal terpisah.

**1. Backend**

```sh
cd api
npm ci
cp -n .env.example .env
# Sesuaikan DATABASE_URL dengan database lokal sebelum menjalankan operasi database.
npm run start:dev
```

API menggunakan prefix `/api`. Cek proses server dengan `curl http://localhost:4000/api/health`. Respons `status: ok` bukan bukti bahwa database, sesi pengguna, atau paket soal sudah siap.

**2. Frontend**

```sh
cd web
npm ci
npm run dev
```

Buka [localhost:3000](http://localhost:3000). Halaman yang sudah terhubung ke NestJS membutuhkan API aktif. Halaman CBT menampilkan kesalahan server atau koneksi, bukan menggantinya dengan percobaan demo.

### Konfigurasi dan database

| Lokasi | Variabel | Penggunaan lokal |
|---|---|---|
| `api/.env` | `DATABASE_URL` | URL PostgreSQL yang dapat dijangkau proses API. Lihat [contoh lokal](api/.env.example); nama host `postgres` di [contoh root](example.env) ditujukan untuk jaringan container. |
| `api/.env` | `PORT`, `FRONTEND_URL` | Default `4000` dan `http://localhost:3000`. Origin frontend harus sesuai agar browser dapat mengirim kredensial melalui CORS. |
| `web/.env.local` | `NEXT_PUBLIC_API_URL` | Alamat NestJS yang dapat dijangkau **browser**. Untuk autentikasi dan grading, gunakan origin tanpa `/api`, misalnya `http://localhost:4000`. CBT dan voucher juga menerima URL berakhiran `/api`. |

**Pengecualian halaman admin tryout:** klien ini menambahkan `/tryouts` langsung ke `NEXT_PUBLIC_API_URL`, sehingga mengharapkan `http://localhost:4000/api`. Belum ada satu nilai variabel yang cocok untuk semua halaman. Mengubah nilai untuk menguji admin tryout juga memengaruhi login dan grading; mulai ulang Next.js setelah mengubahnya.

**Skema dan migrasi belum sepenuhnya selaras.** [Skema Drizzle](api/src/database/schema/) mendefinisikan pengguna ber-ID UUID, profil siswa, paket/subtes, percobaan CBT, pengumpulan esai, dan voucher. [Migrasi yang tersimpan](api/drizzle/) masih membuat `users.id` bertipe `serial` dan belum membuat `student_profiles` maupun `essay_submissions`. Karena itu, `npm run db:migrate` dari `api/` pada database kosong **belum cukup** untuk menjalankan autentikasi dan grading.

- Untuk percobaan pada **database lokal baru, kosong, dan boleh dibuang**, periksa `DATABASE_URL`, lalu gunakan `npm run db:push` dari `api/` untuk membuat tabel dari skema saat ini. Ini bukan pengganti migrasi untuk database bersama.
- Untuk database berisi data, jangan lakukan `db:push` atau reset. Siapkan migrasi yang mempertahankan akun dan relasinya, tinjau SQL, lalu uji pada salinan database sebelum menerapkan.

[Compose](compose.yml) mendefinisikan `web`, `api`, `postgres`, dan `cache` (Valkey), tetapi tidak memublikasikan port ke host atau menjalankan migrasi otomatis. Image API juga menunjuk `dist/main.js`, sedangkan build saat ini menghasilkan `dist/src/main.js`. Gunakan langkah lokal di atas untuk pengembangan; Compose belum menjadi prosedur deployment siap pakai.

## Tanggung jawab tim dan status implementasi

**Status BE** di bawah berarti ada endpoint fitur di NestJS pada `dev`, bukan jaminan bahwa seluruh layar atau alur produksi selesai. Mock API Next.js dan endpoint `status` saja tidak dihitung sebagai implementasi BE fitur.

| Anggota | NIM | Tanggung jawab (layar) | Status BE dan integrasi pada `dev` |
|---|---|---|---|
| Kaisar Rayfa Al Baihaqqi | 103022400110 | Landing, akun, 2FA, onboarding, dashboard, profil (01–06, 15) | **Sudah sebagian.** Registrasi dan login terhubung ke `/api/auth`. Sesi terverifikasi untuk request berikutnya, OTP email, dan Google OAuth belum tersedia. |
| Fauzan Zulfa Muhammad | 103022400032 | Katalog, detail paket, ujian, hasil, pembahasan, riwayat, leaderboard (07–08, 10–14) | **Sudah.** API dan halaman peserta terhubung untuk percobaan, timer, jawaban, penilaian, riwayat, dan leaderboard. [Lihat batas integrasi CBT](#kontribusi-fauzan-ujian-cbt-peserta). |
| Fityah Bayoediansyah Harahap | 103022400085 | Checkout, voucher admin, transaksi (09, 26, 27) | **Sudah sebagian.** [PR #21](https://github.com/RukoPermata/titikterampil-lms/pull/21) menghubungkan layar 26 ke CRUD `/api/vouchers`. Checkout dan transaksi masih simulasi/mock; belum ada pembayaran Midtrans atau webhook produksi. |
| Hilmy Rafi | 103022400061 | Dashboard pengajar, penugasan, koreksi esai, hak akses member (16, 19–21) | **Sudah sebagian.** [PR #22](https://github.com/RukoPermata/titikterampil-lms/pull/22) membawa statistik pengajar, daftar/detail dan penilaian esai, serta pengelolaan member ke `dev` melalui `/api/grading`. Nilai esai dari modul ini belum diteruskan ke hasil akhir CBT. |
| Farrel Irham Adzkaar Susanto | 103022400105 | Bank soal, editor, paket tryout, impor CSV/Excel (17–18, 24–25) | **Sudah sebagian.** CRUD paket tersedia di `/api/tryouts` dan dipanggil halaman admin. Modul NestJS `questions` masih menyediakan endpoint status saja; bank soal dan impor belum memiliki API fitur. |
| Rayazka Aris | 103022400096 | Dashboard admin, manajemen pengguna dan data bersama (22–23) | **Belum untuk manajemen pengguna admin.** Dashboard dan pengelolaan pengguna masih memakai mock API. Modul NestJS `users` hanya menyediakan endpoint status; perubahan member oleh pengajar berada di modul `grading`. |

### Kontribusi Fauzan: Ujian CBT Peserta

Pekerjaan pada branch `zva` berfokus pada **pengerjaan ujian peserta**, bukan CRUD paket admin. [PR #18](https://github.com/RukoPermata/titikterampil-lms/pull/18) menambahkan backend; [PR #19](https://github.com/RukoPermata/titikterampil-lms/pull/19) menghubungkan frontend.

- **Mulai dan lanjut:** satu peserta hanya boleh memiliki satu percobaan aktif per paket. Soal, kunci, bobot, dan aturan waktu disalin saat mulai. Memuat ulang halaman membaca percobaan yang sama, bukan mengulang timer paket atau subtes.
- **Simpan dan nilai:** frontend mengirim jawaban dengan nomor revisi. Konflik `409` meminta peserta memuat jawaban server, bukan menimpanya diam-diam. Empat tipe soal objektif dinilai otomatis; esai menunggu pengajar. Leaderboard memakai nilai final terbaik per peserta untuk paket dan jenjang yang sama.
- **Batas integrasi:** endpoint peserta membutuhkan identitas terverifikasi dari server. Mulai ujian baru juga membutuhkan penyedia `CBT_PACKAGE_ACCESS` untuk memeriksa akses dan memasok soal. Status member atau data di browser tidak menggantikan pemeriksaan ini.

Pada verifikasi PR #19, alur katalog hingga hasil diuji di browser **dengan respons API simulasi**. Dengan NestJS asli, browser menampilkan pesan sesi belum terverifikasi untuk respons `401`. Pengujian tersebut tidak mencakup ujian lengkap dengan PostgreSQL nyata. Lihat [kontrak endpoint CBT](api/src/modules/cbt/README.md) dan [klien CBT](web/src/features/cbt/).

## Peta repositori dan sumber data

| Lokasi | Isi |
|---|---|
| [`web/src/app/`](web/src/app/) dan [`web/src/features/`](web/src/features/) | Frontend Next.js 16 App Router, React 19, JavaScript, Tailwind CSS 4; halaman peserta, pengajar, dan admin. |
| [`api/src/modules/`](api/src/modules/) | Backend NestJS 11 dan TypeScript. Controller per domain adalah sumber rujukan untuk endpoint NestJS. |
| [`api/src/database/`](api/src/database/) dan [`api/drizzle/`](api/drizzle/) | Koneksi PostgreSQL, skema Drizzle ORM, dan riwayat migrasi SQL. |
| [`web/src/app/api/`](web/src/app/api/) dan [`web/src/lib/mock-api/`](web/src/lib/mock-api/) | Route handler **demo Next.js**. Data awal dari [`web/src/data/mock.js`](web/src/data/mock.js); perubahan demo disimpan di cache lokal, bukan PostgreSQL. |
| [`docs/`](docs/) | [PRD dan kebutuhan produk](docs/PRD-Titik-Terampil.md), [daftar endpoint mock](docs/API_ENDPOINTS.md), dan [panduan mock API](docs/MOCK_API.md). PRD menyatakan target produk, bukan daftar fitur yang sudah selesai. |

Saat menelusuri request `/api/...`, periksa **host** tujuannya: port `3000` melayani mock Next.js; port `4000` melayani NestJS. Nama path bisa sama tetapi sumber datanya berbeda. Lihat juga [panduan modul backend](api/README.md).

## Pemeriksaan sebelum PR

Jalankan dari root setelah dependensi masing-masing aplikasi terpasang:

```sh
(cd web && npm run lint && npm test && npm run build)
(cd api && npm run lint && npm test -- --runInBand && npm run build)
```

Pada revisi fitur `ccbade8`, lint dan build kedua aplikasi lulus, **42 tes web** dan **18 tes backend** lulus. Pemeriksaan ini tidak menguji migrasi terhadap database berisi data, transaksi pembayaran nyata, atau seluruh alur CBT dengan sesi terverifikasi.

Gunakan token warna `--brand: #25B5A9`, `--primary: #087F76`, dan `--accent-soft: #EAF8F5`. Dokumentasikan fungsi bernama dengan JSDoc bahasa Indonesia dan usahakan setiap file di bawah 500 baris. Arahkan PR integrasi ke `dev` dan jelaskan apakah verifikasi memakai mock API, NestJS asli, atau PostgreSQL.
