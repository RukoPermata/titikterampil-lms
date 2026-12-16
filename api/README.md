# Titik Terampil API (NestJS + Drizzle ORM + PostgreSQL)

Backend REST API untuk fase UAS Titik Terampil menggunakan **NestJS 11 (TypeScript)**, **Drizzle ORM**, dan **PostgreSQL**.

## Menjalankan Lokal

```sh
cd api
cp .env.example .env
npm install
npm run start:dev
```

Server berjalan di `http://localhost:4000/api` (contoh healthcheck: `GET http://localhost:4000/api/health`).

## Perintah Penting

```sh
npm run build         # Kompilasi TypeScript ke dist/
npm run lint          # Pemeriksaan ESLint
npm test              # Menjalankan unit test Jest
npm run db:generate   # Generate migrasi SQL dari src/database/schema/
npm run db:migrate    # Jalankan migrasi ke PostgreSQL
npm run db:push       # Sinkronisasi langsung skema ke DB lokal/dev kosong
npm run db:studio     # Buka Drizzle Studio
```

## Struktur Modul & Pembagian Tim

```text
api/src/
├── main.ts                  # Bootstrap NestJS (/api prefix, CORS, ValidationPipe)
├── app.module.ts            # Root module & registrasi seluruh modul domain
├── app.controller.ts        # GET /api/health
├── common/
│   └── auth/                # SessionAuthMiddleware, AuthGuard, RolesGuard, @Roles, @CurrentUser
├── database/
│   ├── database.module.ts   # Modul global Drizzle ORM + pg.Pool (DRIZZLE_DB)
│   └── schema/              # Skema tabel PostgreSQL (ekspor lewat schema/index.ts)
└── modules/
    ├── auth/                # Kaisar — Register, Login, Sesi HttpOnly, 2FA OTP Email, Google OAuth, Onboarding & Profil
    ├── users/               # Rayazka & Kaisar — Manajemen pengguna, profil, member
    ├── tryouts/             # Farrel — Paket tryout & subtes
    ├── questions/           # Farrel — Bank soal 5 tipe & impor CSV/Excel
    ├── cbt/                 # Fauzan — Engine CBT, timer server, skor, leaderboard
    ├── payments/            # Fityah — Midtrans Snap, webhook, voucher, transaksi
    └── grading/             # Hilmy — Penilaian esai manual & member oleh pengajar
```

## Cara Menambah Tabel Baru (Drizzle)
1. Buat berkas skema baru di `src/database/schema/<nama>.schema.ts`.
2. Ekspor berkas tersebut dari `src/database/schema/index.ts`.
3. Inject database di service modul mana pun dengan `@Inject(DRIZZLE_DB) private readonly db: DrizzleDB`.
4. Jalankan `npm run db:generate` lalu `npm run db:migrate`.
