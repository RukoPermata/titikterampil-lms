# API percobaan CBT (zva)

Prefix: `/api/cbt`. Jalankan `npm run db:migrate` dari `api/` untuk menambah tabel `cbt_attempts`. Migrasi CBT tidak mengubah tabel akun/paket. Halaman ujian, riwayat dan leaderboard Next.js menggunakan endpoint ini dengan cookie sesi (`credentials: 'include'`). Atur `NEXT_PUBLIC_API_URL` ke alamat NestJS yang dapat dijangkau browser (default `http://localhost:4000`) dan `FRONTEND_URL` ke origin web. Halaman tidak memakai data demo saat permintaan gagal.

| Metode dan path | Hasil |
| --- | --- |
| `GET /status` | Status modul dan ketersediaan sumber paket |
| `POST /tryouts/:id/attempts` | Mulai atau lanjutkan satu percobaan aktif; server memeriksa kuota sebelum membuat percobaan baru |
| `GET /attempts` | Riwayat milik peserta terautentikasi |
| `GET /attempts/:id` | Soal dan jawaban tersimpan, atau hasil dan pembahasan jika sudah selesai |
| `PUT /attempts/:id/answers/:number` | `{ "revision": 0, "value": 1 }`; nomor soal mulai dari 1, indeks opsi mulai dari 0. `null` menghapus jawaban |
| `POST /attempts/:id/next` | `{ "revision": 1 }`; mulai subtes berikutnya setelah subtes manual terkunci |
| `POST /attempts/:id/submit` | `{ "revision": 2 }`; mengulang pengumpulan tidak membuat nilai baru |
| `GET /tryouts/:id/leaderboard` | Satu nilai final terbaik per peserta pada paket dan jenjang pemanggil; tanpa identitas pribadi |

Setiap mutasi mengembalikan revisi terbaru. Pada `409` baca ulang percobaan; jangan kirim ulang jawaban lama tanpa konfirmasi. Batas waktu dihitung di server, termasuk saat offline. Percobaan kedaluwarsa diselesaikan dari waktu akhir semula saat berikutnya dibaca (termasuk dari riwayat/leaderboard). Pada mode per subtes, perpindahan dini tidak tersedia; pada perpindahan otomatis waktu subtes berikutnya dihitung dari batas sebelumnya. Pada mode paket semua soal terbuka hingga batas paket.

**Batas integrasi:** selain status, route membutuhkan `req.user` dari autentikasi server dengan `id` UUID, `role: 'student'`, dan `level` profil terverifikasi (`401/403` jika tidak tersedia). Untuk memulai ujian baru, modul paket/soal harus menyediakan `CBT_PACKAGE_ACCESS` yang terlihat oleh `CbtModule` (kontrak `LoadAuthorizedExam` di `cbt.service.ts`). Penyedia memeriksa publikasi dan akses, lalu memberikan snapshot soal beserta kunci, aturan timer, bobot, dan kuota (`null` untuk tanpa batas) dalam transaksi. Tanpa penyedia, mulai ujian baru menghasilkan `503`. Tidak ada fallback fixture atau identitas dari browser.

Soal objektif memakai kecocokan penuh, nilai berbobot skala 0–100. Nilai sementara tidak masuk leaderboard. Modul penilaian dapat memanggil `CbtService.recordEssayScore` setelah mengotorisasi pengajar; CBT menghitung ulang nilai final. Tidak ada endpoint siswa untuk menetapkan nilai. Aturan nilai parsial/penalti serta identitas dan peringkat seri menunggu keputusan PRD O-04/O-10.
