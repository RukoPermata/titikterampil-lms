import json
from pathlib import Path

root = Path(r'D:\Project\TitikTerampil\dev\titikterampil-lms')
batches = json.loads((root/'.ua/intermediate/batches.json').read_text(encoding='utf-8'))['batches']
summaries = {
'src/app/teacher/layout.jsx': ('Membungkus area pengajar dengan DashboardShell dan pembatasan peran teacher pada antarmuka demo.', ['pengajar','layout','role-guard']),
'src/app/teacher/materials/page.jsx': ('Kerangka pengelolaan materi pengajar yang menampilkan ModulePage P15; CRUD materi belum diimplementasikan dan modul ini berasal dari lingkup LMS lama.', ['pengajar','kerangka','materi']),
'src/app/teacher/members/page.jsx': ('Menampilkan pencarian siswa berdasarkan nama/email dan tombol aktivasi atau pencabutan member, melalui fungsi penyimpanan lokal pada fitur questions. Hak pencabutan oleh pengajar masih terbuka dalam PRD.', ['pengajar','member','local-storage']),
'src/app/teacher/results/page.jsx': ('Kerangka rekap hasil pengajar yang masih meneruskan metadata halaman ke ModulePage; belum menyajikan pengolahan nilai sebenarnya.', ['pengajar','kerangka','hasil']),
'src/app/verify-2fa/page.jsx': ('Halaman App Router untuk verifikasi dua langkah yang menampilkan TwoFactorForm beserta metadata halaman.', ['autentikasi','otp','halaman']),
'src/components/DashboardShell.jsx': ('Menyediakan sidebar per peran, topbar, logout, dan guard sesi demo setelah hidrasi. Bergantung pada src/config/pages yang tidak ditemukan dalam inventaris saat analisis.', ['navigasi','role-guard','context']),
'src/components/DemoLogin.jsx': ('Pemilih peran demo siswa, pengajar, atau admin yang memanggil signIn dan mengarahkan pengguna ke dashboard perannya.', ['autentikasi','demo','navigasi']),
'src/components/DemoProvider.jsx': ('Context client untuk sesi demo yang dipulihkan dari sessionStorage, pembaruan profil, logout, serta notifikasi toast. Provider ini tersedia sebagai komponen tetapi belum dipasang pada root layout saat analisis.', ['context','sesi-demo','toast']),
'src/components/Landing.jsx': ('Antarmuka promosi publik bimbel dan tryout dengan bagian manfaat, jenjang, serta tautan pendaftaran dan login.', ['publik','promosi','komponen']),
'src/components/ModulePage.jsx': ('Pratinjau bersama halaman kerangka berdasarkan metadata P01–P24 dan data contoh, termasuk detail record serta tautan modul terkait. Konfigurasi src/config/pages yang dibacanya belum tersedia sehingga pratinjau belum terintegrasi.', ['kerangka','metadata','data-contoh']),
'src/data/mock.js': ('Sumber data contoh bersama untuk akademik, pengguna, akun demo, paket tryout, soal, voucher, transaksi, esai, kelas, tugas, dan leaderboard. Data ini bersifat statis dan bukan database maupun hasil ujian nyata.', ['data-contoh','kontrak-data','demo']),
'src/features/auth/actions.js': ('Logika frontend validasi pendaftaran/profil, ringkasan pengajar, penyimpanan akun lokal, dan autentikasi terhadap akun terdaftar serta akun demo. Penyimpanan dan pemeriksaan sandi masih simulasi browser, bukan autentikasi server.', ['autentikasi','validasi','local-storage']),
'src/features/auth/components/LoginForm.jsx': ('Form login client dengan validasi email/sandi, toggle visibilitas sandi, dan pesan kesalahan. Kredensial diperiksa melalui authenticateUser lalu pengguna diarahkan ke verifikasi dua langkah.', ['autentikasi','form','validasi']),
'src/features/auth/components/RegisterForm.jsx': ('Form pendaftaran dengan nama, WhatsApp, email, sandi dan konfirmasi, serta jenjang/kelas. Menyimpan akun secara lokal, membuka sesi demo, dan meneruskan peserta ke onboarding.', ['pendaftaran','form','local-storage']),
'src/features/auth/components/TwoFactorForm.jsx': ('Simulasi verifikasi email berupa enam digit dan hitung mundur kirim ulang 60 detik dalam Suspense. Semua masukan enam digit diterima; signIn memakai peran dari query dan bukan identitas akun yang baru lolos login.', ['otp','simulasi','suspense']),
'src/features/cbt/components/TryoutCatalog.jsx': ('Menampilkan seluruh paket statis beserta jenjang, kelas, mata pelajaran dan durasi tanpa filter akses member/nonmember. Mengimpor cbt.module.css yang tidak ditemukan pada inventaris saat analisis.', ['tryout','katalog','data-contoh']),
'.dockerignore': ('Mengecualikan Dockerfile, compose.yml, metadata Git dan node_modules dari konteks build Docker.', ['docker','konfigurasi','build']),
'Dockerfile': ('Build Docker bertahap berbasis Bun yang memasang dependensi, membangun Next.js, lalu menjalankan hasil produksi pada port 3000 sebagai pengguna bun.', ['docker','deployment','bun']),
'README.md': ('Panduan proyek yang memuat cara menjalankan, pembagian UTS frontend/UAS backend, arsitektur 27 layar dan standar tim. Masih berisi penanda konflik merge antara petunjuk Docker/Bun lama dan dokumentasi frontend terbaru.', ['dokumentasi','konflik-merge','panduan']),
'compose.yml': ('Orkestrasi tiga layanan: web hasil build lokal, PostgreSQL dengan volume persisten, dan cache Valkey; web bergantung pada database serta cache. Konfigurasi ini belum membuktikan fitur frontend telah tersambung ke backend.', ['docker-compose','database','cache']),
'example.env': ('Contoh variabel DATABASE_URL untuk koneksi PostgreSQL yang digunakan konfigurasi database; nilai kredensial tidak disalin ke graf.', ['konfigurasi','database','lingkungan']),
'jsconfig.json': ('Memetakan alias @/* ke akar proyek melalui ./* sehingga impor @/src/... menunjuk folder src di akar repositori.', ['konfigurasi','alias','javascript']),
'package.json': ('Manifest aplikasi Next.js dan React dengan Tailwind CSS v4, PostgreSQL dan Drizzle ORM. Menyediakan perintah dev/build/start/lint dan migrasi database, tetapi tidak mendefinisikan perintah test yang disebut dokumentasi.', ['konfigurasi','dependensi','build']),
}
function_summaries = {
'TeacherLayout':'Merender shell pengajar dengan peran teacher dan konten halaman di dalamnya.',
'MaterialsPage':'Meneruskan pageId materi ke ModulePage sebagai tampilan awal sebelum CRUD dikembangkan.',
'MembersManagementPage_103022400061':'Mengelola state daftar siswa dan pencarian serta memperbarui status member melalui fungsi toggleMembership lokal.',
'TeacherResultsPage':'Menampilkan pratinjau rekap hasil melalui ModulePage tanpa logika penilaian terintegrasi.',
'VerifyTwoFactorPage':'Merender komponen verifikasi dua langkah untuk rute publik verify-2fa.',
'DashboardShell':'Memeriksa sesi dan peran, menunda tampilan hingga hidrasi, lalu merender navigasi dari konfigurasi halaman bersama.',
'DemoLogin':'Menampilkan pilihan tiga peran demo dan navigasi dashboard setelah aktivasi sesi.',
'DemoProvider':'Menyediakan context sesi, operasi masuk/keluar/profil, persistensi sessionStorage, serta notifikasi toast lintas komponen.',
'useDemo':'Membaca DemoContext dan melempar kesalahan jika pemanggil tidak berada dalam DemoProvider.',
'useToast':'Mengambil fungsi showToast dari context sesi untuk digunakan komponen lain.',
'Landing':'Merender halaman promosi publik dan pintu masuk daftar/login.',
'ModulePage':'Memilih metadata dan data pratinjau berdasarkan pageId/recordId, menangani ID tidak ditemukan, serta menampilkan catatan pekerjaan modul.',
'getRecord':'Mencari record berdasarkan kecocokan ID pada array dan mengembalikan null jika input atau ID tidak cocok.',
'validateRegistration':'Menormalisasi identitas dan memvalidasi email, WhatsApp bila diberikan, sandi, konfirmasi serta kesesuaian jenjang/kelas; mengembalikan kandidat tanpa sandi.',
'updateProfile':'Memvalidasi ID, nama, jenjang/kelas dan menyusun kandidat profil, lalu memperbarui akun lokal yang cocok jika tersedia.',
'getTeacherSummary':'Mengagregasi kelas pengajar, tugas dan siswa dari data contoh; jumlah penilaian tertunda masih diasumsikan dari jumlah tugas.',
'getRegisteredUsers':'Membaca daftar akun terdaftar dari localStorage dengan fallback array kosong saat server atau JSON gagal dibaca.',
'saveRegisteredUser':'Mengganti akun dengan email sama lalu menyimpan daftar pengguna pada localStorage, dan melaporkan keberhasilan penulisan.',
'authenticateUser':'Memvalidasi email/sandi dan mencocokkannya dengan akun lokal serta akun demo, lalu mengembalikan identitas pengguna yang cocok.',
'LoginForm':'Mengelola input, validasi, pesan error dan visibilitas sandi; mengalihkan login yang cocok menuju formulir 2FA.',
'RegisterForm':'Mengelola validasi seluruh input pendaftaran, menyimpan akun demo secara lokal, mengaktifkan sesi dan membuka onboarding.',
'TwoFactorContent':'Menjalankan timer kirim ulang dan menerima setiap kode enam digit sebelum membuka sesi demo berdasarkan peran query.',
'TwoFactorForm':'Membungkus konten verifikasi dengan Suspense untuk penggunaan parameter pencarian pada halaman Next.js.',
'TryoutCatalog':'Merender semua paket contoh menjadi kartu katalog dan tautan detail tanpa pembatasan jenjang peserta.',
}
warnings = [
'Root layout belum memasang DemoProvider meskipun banyak komponen memakai useDemo.',
'src/config/pages yang dirujuk DashboardShell/ModulePage tidak ditemukan.',
'src/features/cbt/cbt.module.css yang diimpor TryoutCatalog tidak ditemukan.',
'2FA menerima sembarang enam digit dan signIn(role) mengganti identitas akun dengan profil demo peran.',
'README.md masih mengandung penanda konflik merge; dokumen menyebut npm test yang tidak ada pada scripts manifest.',
'Parser tidak mendukung .dockerignore; file tetap dibaca dan dirangkum.',
'Import map resmi hanya menangkap impor relatif tertentu; impor alias tetap dijelaskan secara naratif tanpa menambah imports hasil tebakan.',
]

def complexity(n):
    return 'complex' if n > 200 else 'moderate' if n >= 50 else 'simple'

for number in [5,6,9,10]:
    batch=next(x for x in batches if x['batchIndex']==number)
    extraction=json.loads((root/f'.ua/tmp/ua-file-extract-results-{number}.json').read_text(encoding='utf-8'))
    by_path={x['path']:x for x in extraction['results']}
    nodes=[]; edges=[]
    def edge(a,b,t,w):
        if a != b: edges.append(dict(source=a,target=b,type=t,direction='forward',weight=w))
    for spec in batch['files']:
        path=spec['path']; result=by_path.get(path,{})
        category=spec['fileCategory']
        kind='document' if category=='docs' else 'config' if category=='config' else 'service' if category=='infra' else 'file'
        if path=='.dockerignore': kind='config'
        ident=f'{kind}:{path}'
        summary,tags=summaries[path]
        node=dict(id=ident,type=kind,name=Path(path).name,filePath=path,summary=summary,tags=tags,complexity=complexity(result.get('nonEmptyLines',spec['sizeLines'])))
        nodes.append(node)
        if category=='code':
            for target in batch['batchImportData'].get(path,[]): edge(ident,'file:'+target,'imports',0.7)
        exported={x['name'] for x in result.get('exports',[])}
        for fn in result.get('functions',[]):
            length=fn['endLine']-fn['startLine']+1
            if length<10 and fn['name'] not in exported: continue
            fid=f"function:{path}:{fn['name']}"
            desc=function_summaries[fn['name']]
            nodes.append(dict(id=fid,type='function',name=fn['name'],filePath=path,lineRange=[fn['startLine'],fn['endLine']],summary=desc,tags=tags[:3],complexity=complexity(length)))
            edge(ident,fid,'contains',1.0)
            if fn['name'] in exported: edge(ident,fid,'exports',0.8)
        if path=='Dockerfile':
            stage_desc={'base':'Menetapkan image Bun dan direktori kerja aplikasi.', 'install':'Memasang dependensi produksi memakai bun.lock yang dibekukan.', 'build':'Memasang dependensi lengkap dan membangun aplikasi Next.js.', 'release':'Menyalin hasil build dan menjalankan server Next.js produksi sebagai pengguna bun.'}
            for stage in result.get('services',[]):
                sid=f"service:{path}:{stage['name']}"
                nodes.append(dict(id=sid,type='service',name=stage['name'],filePath=path,lineRange=[stage['startLine'],stage['endLine']],summary=stage_desc[stage['name']],tags=['docker','build-stage','bun'],complexity='simple'))
                edge(ident,sid,'contains',1.0)
            edge('service:Dockerfile:install','service:Dockerfile:base','depends_on',0.6)
            edge('service:Dockerfile:build','service:Dockerfile:install','depends_on',0.6)
            edge('service:Dockerfile:release','service:Dockerfile:build','depends_on',0.6)
    # Semantic calls whose exact target is in this batch's source/extraction.
    ids={n['id'] for n in nodes}
    for path,result in by_path.items():
        for call in result.get('callGraph',[]):
            source=f"function:{path}:{call['caller']}"
            matches=[n['id'] for n in nodes if n['type']=='function' and n['name']==call['callee']]
            if source in ids and len(matches)==1: edge(source,matches[0],'calls',0.8)
    if number==5:
        edge('function:src/app/teacher/layout.jsx:TeacherLayout','function:src/components/DashboardShell.jsx:DashboardShell','contains',1.0)
    # Ensure no duplicate IDs and complete import emission.
    assert len(ids)==len(nodes)
    assert all(any(n.get('filePath')==f['path'] for n in nodes) for f in batch['files'])
    expected=sum(len(batch['batchImportData'].get(f['path'],[])) for f in batch['files'] if f['fileCategory']=='code')
    assert sum(e['type']=='imports' for e in edges)==expected
    unique=[]; seen=set()
    for e in edges:
        key=(e['source'],e['target'],e['type'])
        if key not in seen: unique.append(e);seen.add(key)
    for e in unique:
        assert e['source'] in ids and e['target'] in ids, e
    assert len(nodes)<=60 and len(unique)<=120
    out=root/f'.ua/intermediate/batch-{number}.json'
    out.write_text(json.dumps({'nodes':nodes,'edges':unique},ensure_ascii=False,indent=2),encoding='utf-8')
    print(f'Batch {number}: {len(nodes)} nodes, {len(unique)} edges; {len(batch["files"])} files; imports {expected}')
(root/'.ua/intermediate/analyzer-b-warnings.json').write_text(json.dumps(warnings,ensure_ascii=False,indent=2),encoding='utf-8')
