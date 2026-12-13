<!--
Modul: Panduan pengembangan frontend MVP Titik Terampil
Author: Tim Titik Terampil; koordinator integrasi Kaisar dan Rayazka
Tanggung jawab: menjaga petunjuk menjalankan, batas MVP dan alur kerja tim.
-->
# Titik Terampil: Platform Try Out & CBT Bimbel

Platform CBT (*Computer-Based Test*) dan Try Out untuk **Bimbingan Belajar Titik Terampil** yang mencakup jenjang mulai dari Kelas 4 SD, SMP, SMA/SMK, hingga Gap Year / Umum. Menggunakan **Next.js 16 (App Router) + React 19 (JavaScript)** dengan **Tailwind CSS v4** dan identitas warna resmi **Turquoise `#25B5A9`**.

---

## 1. Menjalankan Proyek Lokal

Dibutuhkan Node.js 20.9 atau lebih baru dan npm.

```sh
# Masuk ke direktori frontend Next.js
cd web

# Instalasi dependensi
npm install

# Menjalankan server pengembangan
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000) pada browser Anda.

Pemeriksaan kualitas kode (dijalankan dari direktori `web/`):
```sh
npm test          # Menjalankan pengujian otomatis unit test
npm run lint      # Pemeriksaan linting ESLint
npm run build     # Kompilasi produksi Next.js
```

---

## 2. Batasan Scope: UTS vs UAS

- **UTS — prototipe frontend:** 27 layar dirancang dengan data contoh (`web/src/data/mock.js`) dan penyimpanan browser. Pembayaran dan 2FA disimulasikan pada fase ini.
- **UAS — integrasi backend:** fitur berpindah secara bertahap ke NestJS dan PostgreSQL melalui Drizzle ORM. Halaman CBT peserta sudah memanggil API dan tidak beralih ke data demo saat permintaan gagal. Integrasi Midtrans produksi dan OTP email termasuk dalam cakupan fase ini.

---

## 3. Struktur Direktori Proyek (`web/` & `api/`)

Proyek menggunakan struktur monorepo sederhana untuk memisahkan frontend Next.js (`web/`) dan backend NestJS (`api/`):

```text
titikterampil-lms/
├── docs/                       # Dokumentasi PRD dan spesifikasi API
├── compose.yml                 # Orkestrasi container (web, api, postgres, valkey)
├── example.env                 # Contoh variabel lingkungan root
│
├── web/                        # Frontend Next.js 16 (App Router)
│   ├── public/                 # Aset statis (logo, ikon, gambar ilustrasi)
│   ├── src/
│   │   ├── app/                # URL routing, halaman, dan layout
│   │   │   ├── globals.css     # Fondasi visual brand (#25B5A9) dan utilitas CSS
│   │   │   ├── layout.jsx      # Root layout & DemoProvider
│   │   │   ├── page.jsx        # [Layar 01] Landing Page
│   │   │   ├── api/            # Route Handler Mock API (transisi ke NestJS)
│   │   │   ├── login/          # Halaman masuk
│   │   │   ├── register/       # Halaman pendaftaran
│   │   │   ├── verify-2fa/     # Halaman verifikasi 2FA
│   │   │   ├── student/        # Halaman ruang belajar peserta (dashboard, CBT, hasil)
│   │   │   ├── teacher/        # Halaman ruang pengajar (penilaian esai, member)
│   │   │   └── admin/          # Halaman admin (pengguna, paket tryout, voucher)
│   │   ├── components/         # Komponen bersama lintas fitur
│   │   ├── features/           # Tampilan dan logika per domain fitur
│   │   ├── data/mock.js        # Sumber data contoh frontend UTS
│   │   └── lib/                # Fungsi pendukung umum & mock-api
│   ├── tests/                  # Unit test native Node.js
│   ├── Dockerfile
│   ├── package.json
│   └── jsconfig.json
│
└── api/                        # Backend NestJS 11 + Drizzle ORM + PostgreSQL (UAS)
    ├── src/
    │   ├── main.ts             # Bootstrap HTTP (/api prefix, CORS, ValidationPipe)
    │   ├── database/           # Modul global Drizzle ORM & skema tabel PostgreSQL
    │   └── modules/            # Modul domain per anggota (auth, users, tryouts, questions, cbt, payments, grading)
    ├── drizzle.config.ts       # Konfigurasi Drizzle Kit
    ├── Dockerfile
    ├── package.json
    └── README.md               # Panduan menjalankan & struktur modul backend
```

---

## 4. Pembagian Tanggung Jawab Tim (27 Layar)

Status berdasarkan kode di `dev` (`8518582`). **Sudah** berarti ada API fitur, bukan berarti seluruh tanggung jawab selesai. Frontend, mock API, dan endpoint `status` saja tidak dihitung.

| Anggota | NIM | Domain & Alokasi Layar | Status backend (BE) |
|---|---|---|---|
| **Kaisar Rayfa Al Baihaqqi** | 103022400110 | Layar 01–06, 15 (Landing, Login, Register + WhatsApp, 2FA, Onboarding, Dashboard, Profil) | **Sudah** — API registrasi dan login. Sesi terverifikasi dan 2FA belum tersedia. |
| **Fauzan Zulfa Muhammad** | 103022400032 | Layar 07–08, 10–14 (Katalog, Detail Paket, Ruang CBT 5 Tipe Soal, Hasil, Pembahasan, Riwayat, Leaderboard) | **Sudah** — backend ujian CBT dan integrasi halaman peserta Next.js sudah masuk `dev`. Lihat [kontribusi dan hasil verifikasi](#kontribusi-fauzan-ujian-cbt-peserta). |
| **Fityah Bayoediansyah Harahap** | 103022400085 | Layar 09, 26, 27 (Checkout & Status Pembayaran, Manajemen Voucher Admin, Daftar Transaksi) | Layar 26 Selesai |
| **Hilmy Rafi** | 103022400061 | Layar 16, 19–21 (Dashboard Pengajar, Penugasan & Koreksi Esai Manual, Hak Akses Member Pengajar) | **Sudah di `main`, belum di `dev`** — API penilaian esai dan akses member masuk lewat [PR #20](https://github.com/RukoPermata/titikterampil-lms/pull/20). Modul `grading` di `dev` baru menyediakan endpoint status. |
| **Farrel Irham Adzkaar Susanto** | 103022400105 | Layar 17–18, 24–25 (Bank Soal, Form Editor Soal, Manajemen Paket Try Out, Impor CSV/Excel) | **Sudah** — API CRUD paket tryout. Modul `questions` baru menyediakan endpoint status; bank soal dan impor belum tersedia. |
| **Rayazka Aris** | 103022400096 | Layar 22–23 & Data Bersama (Dashboard Admin, Manajemen Pengguna & Member, Kontrak Data `mock.js`) | **Belum di `dev`** — modul `users` baru menyediakan endpoint status; belum ada API admin untuk mengelola pengguna. |


---

### Kontribusi Fauzan: Ujian CBT Peserta

Pekerjaan pada branch `zva` mencakup **pelaksanaan ujian oleh peserta**, bukan CRUD paket oleh admin. [PR #18](https://github.com/RukoPermata/titikterampil-lms/pull/18) menambahkan backend CBT; [PR #19](https://github.com/RukoPermata/titikterampil-lms/pull/19) menghubungkan frontend Next.js. Keduanya sudah digabung ke `dev`.

| Bagian | Implementasi |
|---|---|
| Percobaan dan timer | Tabel `cbt_attempts` menyimpan salinan soal, kunci, bobot, dan aturan waktu. Setiap peserta hanya dapat memiliki satu percobaan aktif per paket. Batas waktu paket atau subtes ditetapkan server dan tidak berubah saat halaman dimuat ulang. |
| Jawaban dan hasil | Jawaban disimpan dengan nomor revisi agar perubahan lama tidak menimpa jawaban terbaru. Empat tipe soal objektif dinilai otomatis; esai menunggu pengajar. Riwayat memuat hasil dan pembahasan. Leaderboard memakai nilai final terbaik per peserta untuk paket dan jenjang yang sama. |
| Halaman peserta | Katalog dan detail membaca API paket. Ruang ujian memakai API CBT untuk mulai atau lanjut, simpan otomatis, dan kumpulkan jawaban. Hasil, riwayat, dan leaderboard dibaca dari server. Jika revisi bertentangan (`409`), peserta dapat memuat jawaban terbaru. |

**Verifikasi pada PR #18–19:** lint dan build backend serta frontend lulus; 42 tes frontend lulus. Alur katalog sampai hasil diuji di browser dengan respons API simulasi. Dengan NestJS asli, browser menampilkan pesan sesi belum terverifikasi saat menerima `401`.

**Batas verifikasi:** alur ujian lengkap belum diuji dengan PostgreSQL nyata. Migrasi CBT telah disiapkan, tetapi tidak dijalankan dalam verifikasi tersebut. Untuk memulai ujian nyata, backend memerlukan sesi siswa terverifikasi dan sumber soal yang memeriksa hak akses paket.

Rujukan kode: [modul dan kontrak API CBT](api/src/modules/cbt/README.md), [skema percobaan](api/src/database/schema/cbt-attempts.schema.ts), [migrasi SQL](api/drizzle/20261213122955_cbt_attempts/migration.sql), dan [integrasi frontend](web/src/features/cbt/).

## 5. Standar Kode & Disiplin Pengembangan
1. **Warna Brand**: Wajib menggunakan token CSS `--brand: #25B5A9`, `--primary: #087F76`, dan `--accent-soft: #EAF8F5`.
2. **Kerapihan File**: Setiap file diusahakan berada di bawah batas **500 baris kode**.
3. **Dokumentasi Kode**: Setiap fungsi bernama wajib memiliki JSDoc bahasa Indonesia (`@param`, `@returns`).
4. **Bebas AI Slop**: Hindari teks generik dan emoji dekoratif pada antarmuka profesional.
5. **Quality Gate**: Sebelum membuat Pull Request ke `dev`, pastikan lulus pengujian:
   ```bash
   npm test && npm run lint && npm run build
   ```
