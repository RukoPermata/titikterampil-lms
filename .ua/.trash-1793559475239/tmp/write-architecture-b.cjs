const fs = require('fs');
const input = JSON.parse(fs.readFileSync('.ua/tmp/ua-architecture-b-input.json', 'utf8'));
const topology = JSON.parse(fs.readFileSync('.ua/tmp/ua-architecture-b-results.json', 'utf8'));
if (!topology.scriptCompleted) throw new Error('Topology required');
const definitions = [
  ['routes', 'Halaman dan Layout', 'Rute App Router untuk peserta, pengajar dan admin, termasuk halaman publik serta kerangka LMS lama yang belum diselaraskan dengan PRD tryout.'],
  ['feature-ui', 'Antarmuka Fitur', 'Komponen form akun, profil dan onboarding peserta, dashboard, serta katalog/detail tryout yang dipanggil halaman App Router.'],
  ['shared-ui-state', 'Komponen Bersama dan Sesi', 'Shell navigasi peran, pratinjau modul, landing page, context sesi demo dan toast, beserta CSS global dan Tailwind yang dipakai lintas halaman.'],
  ['frontend-logic', 'Logika Frontend dan Utilitas', 'Validasi akun, soal dan paket, agregasi laporan, koreksi esai, perubahan member, penyimpanan lokal dan pemformatan pada frontend demo.'],
  ['mock-api', 'API Data Contoh', 'Tujuh Route Handler GET yang menyajikan data contoh untuk tryout, soal, profil, leaderboard, esai, voucher dan transaksi; belum menjadi backend produksi.'],
  ['data', 'Data dan Fondasi Database', 'Kumpulan data contoh terpadu, skema awal tabel pengguna Drizzle dan inisialisasi klien PostgreSQL yang belum terhubung dengan alur demo.'],
  ['infrastructure-config', 'Konfigurasi dan Infrastruktur', 'Konfigurasi build Next.js/Tailwind, lint, alias impor dan Drizzle, contoh lingkungan, serta build Docker berbasis Bun dan orkestrasi PostgreSQL/Valkey.'],
  ['documentation', 'Dokumentasi Produk dan Tim', 'PRD tryout, pembagian 27 layar, panduan integrasi serta README yang masih memuat konflik merge dan perbedaan lingkup lama.'],
  ['tests', 'Pengujian Kerangka', 'Pengujian otomatis kontrak kerangka frontend yang tersedia dalam repositori, sementara manifest belum menyediakan perintah npm test.'],
];
const layers = definitions.map(([key,name,description])=>({id:`layer:${key}`,name,description,nodeIds:[]}));
const byKey = new Map(layers.map(l=>[l.id.replace('layer:',''),l]));
for (const n of input.fileNodes) {
  const p=n.filePath; let key;
  if(n.type==='document') key='documentation';
  else if(p.startsWith('tests/')) key='tests';
  else if(p.startsWith('src/app/api/')) key='mock-api';
  else if(p.startsWith('src/data/')||p.startsWith('src/app/db/')||p==='src/app/index.js') key='data';
  else if(p.startsWith('src/features/')&&p.includes('/components/')) key='feature-ui';
  else if(p.startsWith('src/features/')||p.startsWith('src/lib/')) key='frontend-logic';
  else if(p.startsWith('src/components/')||p==='src/app/globals.css') key='shared-ui-state';
  else if(p.startsWith('src/app/')) key='routes';
  else key='infrastructure-config';
  byKey.get(key).nodeIds.push(n.id);
}
const expected = new Set(input.fileNodes.map(n=>n.id));
const actual=layers.flatMap(l=>l.nodeIds);
if(layers.some(l=>!l.nodeIds.length))throw new Error('Empty layer');
if(actual.length!==expected.size||new Set(actual).size!==expected.size||actual.some(id=>!expected.has(id)))throw new Error('Assignment mismatch');
if(actual.length!==topology.fileStats.totalFileNodes)throw new Error('Topology mismatch');
fs.writeFileSync('.ua/intermediate/layers.json',JSON.stringify(layers,null,2));
console.log(JSON.stringify({layers:layers.length,fileLevelNodes:actual.length,counts:layers.map(l=>({id:l.id,name:l.name,count:l.nodeIds.length}))},null,2));
