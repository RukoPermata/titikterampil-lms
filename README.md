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

- **Fokus UTS (Sekarang)**: Murni **Frontend & UI/UX Interaktif**. Seluruh antarmuka dari 27 layar dapat dicoba secara visual menggunakan data contoh (`src/data/mock.js`) dan browser storage (`sessionStorage` / `localStorage`). Fitur pembayaran Midtrans dan 2FA dibuat dalam bentuk **simulasi interaktif / dummy** tanpa perlu backend aktif.
- **Fokus UAS (Fase Berikutnya)**: Pembuatan API endpoint backend, integrasi database relasional PostgreSQL (Drizzle ORM), integrasi SDK Midtrans produksi sungguhan, dan pengiriman email OTP via SMTP.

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
| **Fauzan Zulfa Muhammad** | 103022400032 | Layar 07–08, 10–14 (Katalog, Detail Paket, Ruang CBT 5 Tipe Soal, Hasil, Pembahasan, Riwayat, Leaderboard) | **Sudah** — API percobaan CBT, timer, simpan jawaban, penilaian, riwayat, dan leaderboard. Mulai ujian masih memerlukan sesi terverifikasi dan sumber soal. |
| **Fityah Bayoediansyah Harahap** | 103022400085 | Layar 09, 26, 27 (Checkout & Status Pembayaran, Manajemen Voucher Admin, Daftar Transaksi) | **Belum di `dev`** — modul `payments` baru menyediakan endpoint status; belum ada API pembayaran, voucher, atau transaksi. |
| **Hilmy Rafi** | 103022400061 | Layar 16, 19–21 (Dashboard Pengajar, Penugasan & Koreksi Esai Manual, Hak Akses Member Pengajar) | **Sudah di `main`, belum di `dev`** — API penilaian esai dan akses member masuk lewat [PR #20](https://github.com/RukoPermata/titikterampil-lms/pull/20). Modul `grading` di `dev` baru menyediakan endpoint status. |
| **Farrel Irham Adzkaar Susanto** | 103022400105 | Layar 17–18, 24–25 (Bank Soal, Form Editor Soal, Manajemen Paket Try Out, Impor CSV/Excel) | **Sudah** — API CRUD paket tryout. Modul `questions` baru menyediakan endpoint status; bank soal dan impor belum tersedia. |
| **Rayazka Aris** | 103022400096 | Layar 22–23 & Data Bersama (Dashboard Admin, Manajemen Pengguna & Member, Kontrak Data `mock.js`) | **Belum di `dev`** — modul `users` baru menyediakan endpoint status; belum ada API admin untuk mengelola pengguna. |


---

## 5. Standar Kode & Disiplin Pengembangan
1. **Warna Brand**: Wajib menggunakan token CSS `--brand: #25B5A9`, `--primary: #087F76`, dan `--accent-soft: #EAF8F5`.
2. **Kerapihan File**: Setiap file diusahakan berada di bawah batas **500 baris kode**.
3. **Dokumentasi Kode**: Setiap fungsi bernama wajib memiliki JSDoc bahasa Indonesia (`@param`, `@returns`).
4. **Bebas AI Slop**: Hindari teks generik dan emoji dekoratif pada antarmuka profesional.
5. **Quality Gate**: Sebelum membuat Pull Request ke `dev`, pastikan lulus pengujian:
   ```bash
   npm test && npm run lint && npm run build
   ```
