import json
from pathlib import Path

root = Path(r'D:\Project\TitikTerampil\dev\titikterampil-lms')
ua = root / '.ua'
spec = json.loads((ua / 'intermediate/batches.json').read_text(encoding='utf-8-sig'))
descriptions = {
'src/app/admin/questions/page.jsx': ('Menyediakan bank soal pilihan tunggal dengan pencarian, filter paket, serta form tambah/edit di state React. Validasi memakai saveQuestion; perubahan belum disimpan bersama atau ke server, dan penghapusan ditolak saat soal masih terkait paket.', ['admin','bank-soal','state-lokal']),
'src/app/admin/reports/page.jsx': ('Menyajikan rekap hasil contoh dengan filter paket, pencarian peserta, rata-rata nilai, dan persentase lulus menggunakan ambang tetap 70. Laporan berasal dari lima hasil lokal dan buildReport, belum dari percobaan CBT sebenarnya.', ['admin','laporan','data-contoh']),
'src/app/admin/tryouts/page.jsx': ('Mengelola paket tryout melalui pencarian, filter jenjang, dan form tambah/edit di state lokal dengan validasi durasi serta relasi soal. Form masih memakai SD kelas 1–6 dan hanya SD/SMP/SMA, sehingga belum mengikuti seluruh segmentasi PRD.', ['admin','paket-tryout','state-lokal']),
'src/app/admin/users/page.jsx': ('Kerangka halaman manajemen pengguna yang merender pratinjau ModulePage P19. Pencarian, CRUD akun, validasi email unik, dan perubahan peran masih berupa TODO.', ['admin','pengguna','kerangka']),
'src/app/api/grading/route.js': ('Endpoint GET data pengumpulan tugas/esai contoh; parameter id memilih satu entri atau mengembalikan not_found dalam badan JSON. Tanpa id mengembalikan seluruh submissions; belum ada penyimpanan penilaian atau pemeriksaan peran.', ['api-handler','penilaian','data-contoh']),
'src/app/api/leaderboard/route.js': ('Endpoint GET leaderboard contoh menurut parameter level, dengan SMA sebagai nilai bawaan dan fallback. Peringkat dibaca dari data statis, belum dihitung dari percobaan final peserta.', ['api-handler','leaderboard','data-contoh']),
'src/app/api/questions/route.js': ('Endpoint GET daftar soal contoh, dengan filter opsional tryoutId serta jumlah hasil. Handler hanya membaca data mock dan belum memeriksa akses ujian atau menyembunyikan kunci jawaban.', ['api-handler','bank-soal','data-contoh']),
'src/app/api/transactions/route.js': ('Endpoint GET seluruh transaksi contoh beserta jumlahnya. Belum menyediakan mutasi, integrasi pembayaran, atau pembatasan transaksi per pemilik.', ['api-handler','transaksi','data-contoh']),
'src/app/api/tryouts/route.js': ('Endpoint GET katalog paket contoh dengan filter jenjang opsional melalui parameter level. Belum menerapkan pembatasan akses peserta menurut profil maupun status member.', ['api-handler','paket-tryout','data-contoh']),
'src/app/api/user/route.js': ('Endpoint GET profil contoh berdasarkan parameter id, memakai student-demo secara bawaan dan pengguna pertama saat id tidak cocok. Belum terhubung dengan sesi pengguna yang terautentikasi.', ['api-handler','profil','data-contoh']),
'src/app/api/vouchers/route.js': ('Endpoint GET seluruh voucher contoh beserta jumlahnya untuk kebutuhan tampilan. Belum memvalidasi penukaran, kuota, atau masa berlaku voucher.', ['api-handler','voucher','data-contoh']),
'drizzle.config.js': ('Mengatur Drizzle Kit untuk PostgreSQL memakai DATABASE_URL dan keluaran migrasi di drizzle. Jalur schema masih ./app/db/schema, sedangkan berkas skema saat ini berada di src/app/db/schema.', ['configuration','database','migrasi']),
'eslint.config.mjs': ('Mengatur ESLint memakai aturan Next.js Core Web Vitals dan pengecualian folder hasil build. Konfigurasi ini dipakai skrip lint pada manifest proyek.', ['configuration','eslint','pemeriksaan-kode']),
'next.config.mjs': ('Mengaktifkan cacheComponents dan partialPrefetching serta menetapkan loader Tailwind pada berkas CSS melalui Turbopack. Konfigurasi build ini berdampingan dengan plugin Tailwind PostCSS.', ['configuration','nextjs','build-system']),
'postcss.config.mjs': ('Mengaktifkan plugin @tailwindcss/postcss untuk pemrosesan CSS proyek. Berkas ini menyediakan konfigurasi Tailwind CSS v4 pada jalur PostCSS.', ['configuration','tailwindcss','build-system']),
'src/app/admin/academics/page.jsx': ('Kerangka struktur akademik yang merender ModulePage P20, dengan rencana pengelolaan jenjang, kelas, dan mata pelajaran. Komentar masih mengacu SD kelas 1–6; CRUD dan validasi relasi belum diterapkan.', ['admin','akademik','kerangka']),
'src/app/admin/classes/page.jsx': ('Kerangka manajemen kelas yang merender ModulePage P21. Penempatan siswa/pengajar serta validasi kesesuaian jenjang masih TODO dan termasuk area LMS di luar baseline tryout terbaru.', ['admin','kelas','kerangka']),
'src/app/admin/dashboard/page.jsx': ('Kerangka dashboard admin yang hanya merender ModulePage P18. Ringkasan pengguna, kelas, paket, kondisi kosong, dan kesalahan pembacaan masih rencana pengembangan.', ['admin','dashboard','kerangka']),
'src/app/admin/layout.jsx': ('Membungkus seluruh halaman admin dengan DashboardShell dan menetapkan role admin. Pembacaan sesi demo, navigasi, serta penjagaan tampilan diserahkan kepada komponen shell bersama.', ['layout','admin','sesi-demo']),
'src/app/db/schema/users.js': ('Mendefinisikan tabel PostgreSQL users menggunakan Drizzle dengan id serial, whatsapp_id wajib, dan fullname wajib. Skema awal ini belum memuat email, kata sandi, peran, ataupun status member pada kebutuhan produk.', ['database','skema','pengguna']),
'src/app/index.js': ('Memuat konfigurasi lingkungan dan membuat klien Drizzle node-postgres dari DATABASE_URL. Variabel db belum diekspor atau dipakai handler lain dalam berkas ini.', ['database','konfigurasi','kerangka']),
'src/app/layout.jsx': ('Root layout Next.js memasang font Geist, CSS global, serta elemen html/body. Metadata masih bawaan Create Next App, bahasa dokumen en, dan DemoProvider belum dipasang pada layout ini.', ['layout','entry-point','fondasi-ui']),
'src/app/login/page.jsx': ('Halaman masuk yang meneruskan tampilan ke LoginForm. Rute ini menjadi pintu masuk form autentikasi demo dan bukan implementasi verifikasi kredensial server.', ['autentikasi','routing','komponen']),
'src/app/not-found.jsx': ('Menampilkan halaman 404 dengan pesan rute tidak tersedia dan tautan kembali ke beranda. Tata letak memakai campuran class bersama dan inline style agar pesan tetap terpusat.', ['routing','pemulihan','komponen']),
'src/app/page.jsx': ('Halaman utama masih mengandung penanda konflik merge antara impor Image dan Landing, sehingga belum merupakan kode yang dapat dikompilasi bersih. Isi Home masih template Next.js; Landing diimpor pada salah satu sisi konflik tetapi tidak dirender.', ['entry-point','konflik-merge','kerangka']),
'src/app/register/page.jsx': ('Halaman pendaftaran siswa yang merender RegisterForm. Input, validasi, dan interaksi pendaftaran dipisahkan ke komponen fitur autentikasi.', ['autentikasi','routing','komponen']),
'src/app/student/assignments/[id]/page.jsx': ('Kerangka detail tugas siswa yang membaca params secara asinkron dan merender ModulePage P12 dengan recordId. Pengumpulan jawaban, tenggat, dan nilai masih TODO; fitur tugas berada di luar baseline tryout terbaru.', ['peserta','tugas','kerangka']),
'src/app/student/classes/[id]/page.jsx': ('Kerangka detail kelas siswa yang membaca ID rute dan meneruskannya ke pratinjau ModulePage. Penyajian materi serta relasi kelas belum diterapkan dan termasuk rencana LMS.', ['peserta','kelas','kerangka']),
'src/app/student/classes/page.jsx': ('Kerangka katalog kelas siswa yang merender ModulePage; pembacaan kelas peserta dan navigasi ke materi masih TODO. Area kelas termasuk rencana LMS di luar fokus tryout terbaru.', ['peserta','kelas','kerangka']),
'src/app/student/dashboard/page.jsx': ('Halaman dashboard peserta yang merender StudentDashboard dari folder fitur. Penyusunan profil, paket latihan, dan leaderboard ditangani komponen tersebut.', ['peserta','dashboard','routing']),
'src/app/student/exams/[id]/page.jsx': ('Kerangka ruang CBT yang membaca ID paket dan merender ModulePage P07. Pemulihan percobaan, timer berbasis deadline, navigasi jawaban, autosave, dan submit sekali masih TODO.', ['peserta','cbt','kerangka']),
'src/app/student/history/page.jsx': ('Kerangka riwayat tryout yang merender ModulePage P09. Pembacaan hasil peserta, pengurutan, filter paket, dan kondisi belum ada percobaan masih TODO.', ['peserta','riwayat','kerangka']),
'src/app/student/layout.jsx': ('Membungkus rute peserta dengan DashboardShell ber-role student. Sesi demo dan navigasi bersama ditangani shell; ini belum menjadi pembatasan akses server.', ['layout','peserta','sesi-demo']),
'src/app/student/onboarding/page.jsx': ('Halaman personalisasi awal yang menyediakan metadata dan merender OnboardingForm. Pengisian jenjang, minat belajar, dan target studi dipisahkan ke komponen fitur peserta.', ['peserta','personalisasi','routing']),
'src/app/student/profile/page.jsx': ('Halaman profil peserta yang merender StudentProfile dari folder fitur. Form data diri, jenjang, tingkat kelas, serta kesiapan ditangani komponen tersebut.', ['peserta','profil','routing']),
}

for batch in spec['batches'][:4]:
    i = batch['batchIndex']
    extracted = json.loads((ua / f'tmp/ua-file-extract-results-{i}.json').read_text(encoding='utf-8-sig'))
    assert not extracted.get('filesUnreadable')
    nodes, edges = [], []
    for item in extracted['results']:
        p = item['path']
        summary, tags = descriptions[p]
        complexity = 'complex' if item['nonEmptyLines'] > 200 else 'moderate' if item['nonEmptyLines'] >= 50 else 'simple'
        file_id = 'file:' + p
        nodes.append(dict(id=file_id, type='file', name=Path(p).name, filePath=p, summary=summary, tags=tags, complexity=complexity))
        exports = {x['name'] for x in item.get('exports', [])}
        for fun in item.get('functions', []):
            if fun['endLine'] - fun['startLine'] + 1 < 10 and fun['name'] not in exports:
                continue
            function_id = f"function:{p}:{fun['name']}"
            nodes.append(dict(id=function_id, type='function', name=fun['name'], filePath=p, lineRange=[fun['startLine'], fun['endLine']], summary=summary, tags=tags, complexity=complexity))
            edges.append(dict(source=file_id,target=function_id,type='contains',direction='forward',weight=1.0))
            if fun['name'] in exports:
                edges.append(dict(source=file_id,target=function_id,type='exports',direction='forward',weight=0.8))
        for target in batch['batchImportData'].get(p, []):
            edges.append(dict(source=file_id,target='file:'+target,type='imports',direction='forward',weight=0.7))
    if i == 2:
        for source,target in [('next.config.mjs','src/app/layout.jsx'),('postcss.config.mjs','src/app/globals.css')]:
            # Targets exist in the shared deterministic inventory; no import inference.
            edges.append(dict(source='file:'+source,target='file:'+target,type='configures',direction='forward',weight=0.6))
    if i == 3:
        edges.append(dict(source='file:src/app/index.js',target='file:src/app/db/schema/users.js',type='related',direction='forward',weight=0.5))
    ids = {n['id'] for n in nodes}
    assert len(ids) == len(nodes)
    assert all(e['source'] in ids and e['source'] != e['target'] for e in edges)
    assert {f['path'] for f in batch['files']} <= {n['filePath'] for n in nodes if n['type']=='file'}
    assert len(nodes) <= 60 and len(edges) <= 120
    path = ua / f'intermediate/batch-{i}.json'
    path.write_text(json.dumps(dict(nodes=nodes,edges=edges),ensure_ascii=False,indent=2),encoding='utf-8')
    print(f'batch-{i}.json: {len(nodes)} nodes, {len(edges)} edges, {len(extracted["results"])} files')
