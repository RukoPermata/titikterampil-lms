import json
from pathlib import Path

root=Path(r'D:\Project\TitikTerampil\dev\titikterampil-lms')
ua=root/'.ua'
batches=json.loads((ua/'intermediate/batches.json').read_text(encoding='utf8'))['batches']
summaries={
'src/features/cbt/components/TryoutDetail.jsx':('Menampilkan detail paket contoh, durasi dan persetujuan aturan sebelum membuka rute ujian lama /student/exams/[id]. Mengacu modul CSS cbt.module.css yang tidak tersedia; akses member, voucher dan pembelian belum diperiksa.', ['cbt','paket','komponen','belum-lengkap']),
'src/features/questions/actions.js':('Menyediakan statistik pengajar serta pembacaan, koreksi esai dan perubahan member melalui localStorage dengan data awal contoh. Meski bernama questions, file ini mengurus penilaian dan member; validasi nilai terhadap bobot dan sinkronisasi hasil final belum ada.', ['pengajar','esai','member','localstorage']),
'src/features/student/components/OnboardingForm.jsx':('Mengumpulkan rumpun, kesiapan dan maksimal tiga target studi lalu memperbarui sesi demo sebelum membuka dashboard. Jenjang dibaca dari sesi dan target juga ditawarkan untuk Umum, berbeda dengan batas SMA/gap year pada PRD.', ['peserta','personalisasi','formulir','sesi-demo']),
'src/features/student/components/StudentDashboard.jsx':('Menampilkan profil, akses member, paket dan lima peringkat teratas menurut jenjang. Memuat tryout serta leaderboard melalui Fetch API dengan loading, penanganan kegagalan dan data contoh awal.', ['peserta','dashboard','fetch','leaderboard']),
'src/features/student/components/StudentProfile.jsx':('Form perubahan identitas, WhatsApp, jenjang, kelas, kesiapan dan tiga target studi yang menggunakan updateProfile dan sesi DemoProvider. Pilihan target juga tersedia bagi Umum; status member ditampilkan dari sesi.', ['peserta','profil','validasi','formulir']),
'src/features/tryout-management/actions.js':('Memvalidasi soal pilihan tunggal dan paket tryout serta membentuk rekap percobaan menurut filter jenjang, kelas, paket dan tanggal. Mengembalikan data siap proses tanpa menyimpannya; belum mengimplementasikan lima tipe soal dan aturan penilaian penuh PRD.', ['bank-soal','paket','validasi','laporan']),
'src/lib/utils.js':('Menyediakan pemformat nominal rupiah menggunakan Intl.NumberFormat dengan locale Indonesia dan pembulatan tanpa desimal.', ['utilitas','rupiah','format']),
'tests/frontend-skeleton.test.mjs':('Pengujian node:test untuk kontrak skeleton CBT, akademik, penilaian, autentikasi dan pengelolaan tryout melalui impor data URL. Sebagian modul tujuan sudah tidak tersedia dan beberapa ekspektasi masih mengacu perilaku lama sehingga keberadaan tes tidak membuktikan aplikasi lulus.', ['test','skeleton','kontrak','referensi-hilang']),
'src/app/student/results/[id]/page.jsx':('Kerangka halaman hasil berdasarkan parameter ID yang masih menampilkan ModulePage P08. Penghitungan skor, pembahasan, esai sementara dan pembatasan kepemilikan hasil masih TODO.', ['peserta','hasil','skeleton']),
'src/app/student/tryouts/[id]/page.jsx':('Halaman dinamis tipis yang menunggu params lalu menyerahkan ID paket kepada komponen TryoutDetail.', ['peserta','paket','routing']),
'src/app/student/tryouts/page.jsx':('Halaman katalog yang menyerahkan tampilan kepada komponen TryoutCatalog.', ['peserta','katalog','routing']),
'src/app/teacher/assignments/page.jsx':('Kerangka pengelolaan tugas pengajar melalui ModulePage P16 yang masih memuat TODO formulir, penempatan kelas dan tenggat. Modul LMS ini berada di luar baseline tryout terbaru pada PRD.', ['pengajar','tugas','skeleton','lms-lama']),
'src/app/teacher/dashboard/page.jsx':('Dashboard pengajar yang membaca statistik esai lokal serta daftar kelas dan tugas contoh. Menyediakan pintasan bank soal, penilaian dan member; masih memuat bagian LMS dari rancangan sebelumnya.', ['pengajar','dashboard','statistik','data-contoh']),
'src/app/teacher/grading/[id]/page.jsx':('Menampilkan formulir koreksi esai, angka 0–100 dan umpan balik lalu menyimpan melalui aksi lokal. Field jawaban dan judul yang dibaca berbeda dari data contoh aksi; batas maksimum belum mengikuti bobot soal.', ['pengajar','esai','penilaian','kontrak-tidak-selaras']),
'src/app/teacher/grading/page.jsx':('Menampilkan daftar esai contoh dari localStorage berikut skor dan status serta tautan koreksi. Tampilan membaca sebagian field yang berbeda dari defaultSubmissions sehingga integrasi data perlu diperiksa.', ['pengajar','esai','daftar','localstorage']),
'docs/DEVELOPMENT.md':('Panduan integrasi frontend, kontrak ID/data awal, Fetch API, styling dan pemeriksaan penerimaan. Masih merujuk 24 halaman, modul kelas/tugas dan dokumen pendukung yang tidak tersedia sehingga tidak seluruhnya sesuai PRD serta pembagian terbaru.', ['dokumentasi','integrasi','kontrak-data','acuan-lama']),
'docs/PEMBAGIAN_FILE.md':('Membagi kepemilikan enam anggota untuk 27 layar, struktur Next.js src/app, target frontend UTS dan backend UAS serta standar kode. Rute bank soal pada diagram dan matriks berbeda; kewenangan pencabutan member pengajar lebih tegas daripada PRD.', ['dokumentasi','pembagian-tugas','uts','uas']),
'docs/PRD-Titik-Terampil.md':('Menetapkan baseline produk tryout bagi tiga peran, akses per paket/member/voucher, lima tipe soal, timer, pemulihan, penilaian esai dan leaderboard. Memisahkan kebutuhan disepakati, turunan dan usulan; beberapa keputusan O-01 hingga O-10 dirujuk tanpa daftar rinci di dokumen ini.', ['dokumentasi','kebutuhan-produk','aturan-bisnis','tryout']),
'src/app/globals.css':('Mengimpor Tailwind CSS dan menyediakan gaya global, landing, formulir autentikasi, dashboard, toast dan halaman admin dengan media query serta reduced motion. Token utama masih --ink/--paper/--accent; --primary dan --accent-soft dipakai tanpa definisi sehingga belum selaras dengan token brand resmi.', ['styling','tailwind','css-global','token-lama'])
}
funcs={
'TryoutDetail':'Mencari paket berdasarkan ID, menampilkan kondisi tidak ditemukan dan membuka tautan ujian setelah persetujuan aturan.',
'getTeacherStats_103022400061':'Menghitung esai yang belum berstatus Selesai serta jumlah soal, kelas dan tugas dari sumber contoh.',
'getSubmissions_103022400061':'Membaca daftar esai dari localStorage atau menyiapkan defaultSubmissions; JSON tidak valid kembali ke data awal.',
'getSubmissionById_103022400061':'Mencari satu pengumpulan esai berdasarkan ID dari daftar penyimpanan lokal.',
'saveEssayGrade_103022400061':'Mengubah nilai, umpan balik dan status Selesai pada esai terkait lalu menyimpan daftar ke localStorage tanpa memvalidasi batas bobot.',
'getStudentsForMembership_103022400061':'Menyaring peserta dari data pengguna contoh dan memulihkan atau menginisialisasi daftar status member pada localStorage.',
'toggleMembership_103022400061':'Membalik isMember untuk peserta berdasarkan ID dan menyimpan daftar peserta lokal yang telah berubah.',
'OnboardingForm':'Mengelola isian personalisasi awal dan menyimpannya melalui updateUser sebelum mengarahkan peserta ke dashboard.',
'StudentDashboard':'Merender profil, akses dan ringkasan tryout serta leaderboard dengan pengambilan data API yang mengikuti jenjang dan member.',
'StudentProfile':'Mengelola perubahan profil dengan validasi WhatsApp dan jenjang, memanggil updateProfile lalu memperbarui sesi aktif.',
'saveQuestion':'Memeriksa teks, minimal dua opsi unik, indeks kunci, bobot positif dan pembahasan untuk mengembalikan soal pilihan tunggal yang dinormalisasi.',
'saveTryoutPackage':'Memeriksa judul, durasi positif, ID soal opsional dan pasangan jadwal yang valid lalu mengembalikan paket tanpa duplikasi ID soal.',
'buildReport':'Menyaring percobaan selesai dengan nilai numerik dan menghitung jumlah, rata-rata serta nilai tertinggi tanpa mengubah sumber.',
'formatRupiah':'Memformat angka sebagai mata uang IDR tanpa pecahan melalui Intl.NumberFormat.',
'ResultPage':'Membaca ID rute dan menyerahkannya ke pratinjau ModulePage; hasil ujian sebenarnya belum dihitung.',
'TryoutDetailPage':'Menunggu parameter dinamis lalu merender komponen TryoutDetail untuk ID yang diminta.',
'TryoutCatalogPage':'Merender komponen katalog tryout pada rute peserta.',
'TeacherAssignmentsPage':'Menampilkan kerangka ModulePage untuk pengelolaan tugas, sementara CRUD tugas masih TODO.',
'TeacherDashboardPage_103022400061':'Membaca statistik pengajar dari aksi lokal dan merender kartu ringkasan, kelas, tugas serta pintasan kerja.',
'GradingDetailPage_103022400061':'Mengambil esai berdasarkan ID URL dan mengelola form nilai serta umpan balik dengan navigasi kembali setelah simpan.',
'GradingListPage_103022400061':'Membaca daftar pengumpulan lokal sekali saat inisialisasi dan merender tabel dengan tombol menuju koreksi.'
}

def edge(a,b,t,w):return {'source':a,'target':b,'type':t,'direction':'forward','weight':w}
for idx in [7,8,11,12]:
 b=next(x for x in batches if x['batchIndex']==idx)
 result=json.loads((ua/f'tmp/ua-file-extract-results-{idx}.json').read_text(encoding='utf8'))
 bypath={r['path']:r for r in result['results']}
 nodes=[];edges=[]
 for f in b['files']:
  p=f['path'];r=bypath.get(p,{})
  typ='document' if f['fileCategory']=='docs' else 'file';fid=f'{typ}:{p}'
  summary,tags=summaries[p]
  c='complex' if r.get('nonEmptyLines',f['sizeLines'])>200 else 'moderate' if f['sizeLines']>50 else 'simple'
  nodes.append({'id':fid,'type':typ,'name':Path(p).name,'filePath':p,'summary':summary,'tags':tags,'complexity':c})
  exports={x['name'] for x in r.get('exports',[])}
  included=[]
  for fn in r.get('functions',[]):
   name=fn['name']
   if name not in exports and fn['endLine']-fn['startLine']+1<10:continue
   nid=f'function:{p}:{name}';included.append(name)
   nodes.append({'id':nid,'type':'function','name':name,'filePath':p,'lineRange':[fn['startLine'],fn['endLine']],'summary':funcs[name],'tags':tags[:3],'complexity':c})
   edges.append(edge(fid,nid,'contains',1.0))
   if name in exports:edges.append(edge(fid,nid,'exports',0.8))
  for call in r.get('callGraph',[]):
   if call['caller'] in included and call['callee'] in included and call['caller']!=call['callee']:
    edges.append(edge(f"function:{p}:{call['caller']}",f"function:{p}:{call['callee']}",'calls',0.8))
  for target in b['batchImportData'].get(p,[]):
   edges.append(edge(fid,f'file:{target}','imports',0.7))
 # Non-import dependencies confirmed from read source; no inferred alias imports.
 if idx==7:
  edges.extend([edge('file:src/features/tryout-management/actions.js','file:tests/frontend-skeleton.test.mjs','tested_by',0.7)])
 if idx==8:
  p='src/app/student/tryouts/[id]/page.jsx';edges.append(edge(f'file:{p}','file:src/features/cbt/components/TryoutDetail.jsx','depends_on',0.6))
  teacher='src/features/questions/actions.js'
  for p in ['src/app/teacher/dashboard/page.jsx','src/app/teacher/grading/[id]/page.jsx','src/app/teacher/grading/page.jsx']:
   edges.append(edge(f'file:{p}',f'file:{teacher}','depends_on',0.6))
 if idx==11:
  for p,targets in {
   'docs/DEVELOPMENT.md':['src/data/mock.js','src/app/api/tryouts/route.js','src/app/api/leaderboard/route.js','src/app/globals.css'],
   'docs/PEMBAGIAN_FILE.md':['src/data/mock.js','src/components/DemoProvider.jsx','src/components/DashboardShell.jsx','src/app/admin/dashboard/page.jsx','src/app/admin/users/page.jsx'],
   'docs/PRD-Titik-Terampil.md':[]}.items():
   for target in targets:edges.append(edge(f'document:{p}',f'file:{target}','documents',0.5))
  edges.extend([edge('document:docs/PRD-Titik-Terampil.md','document:docs/PEMBAGIAN_FILE.md','related',0.5),edge('document:docs/PRD-Titik-Terampil.md','document:docs/DEVELOPMENT.md','related',0.5)])
 ids={n['id'] for n in nodes};assert len(ids)==len(nodes)
 edges=list({(e['source'],e['target'],e['type']):e for e in edges}.values())
 assert sum(e['type']=='imports' for e in edges)==sum(len(x) for x in b['batchImportData'].values())
 out={'nodes':nodes,'edges':edges}
 if len(nodes)>60 or len(edges)>120:raise ValueError('needs partition')
 (ua/f'intermediate/batch-{idx}.json').write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding='utf8')
 print(f'Batch {idx}: {len(nodes)} nodes, {len(edges)} edges, {len(b["files"])} files')
