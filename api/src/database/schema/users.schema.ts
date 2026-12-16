import {
  boolean,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

// Pilihan peran yang diizinkan di database
export const userRoleEnum = pgEnum('user_role', [
  'student',
  'teacher',
  'admin',
]);

// Metode autentikasi utama akun (FR-04: local wajib 2FA email, google dikecualikan)
export const authProviderEnum = pgEnum('auth_provider', ['local', 'google']);

// Tabel utama akun pengguna (siswa, pengajar, admin)
export const usersTable = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  fullname: varchar('fullname', { length: 255 }).notNull(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  passwordHash: text('password_hash'),
  whatsapp: varchar('whatsapp', { length: 20 }),
  role: userRoleEnum('role').notNull().default('student'),
  authProvider: authProviderEnum('auth_provider').notNull().default('local'),
  googleId: varchar('google_id', { length: 255 }).unique(),
  isMember: boolean('is_member').notNull().default(false),
  onboardingCompleted: boolean('onboarding_completed').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type User = typeof usersTable.$inferSelect;
export type NewUser = typeof usersTable.$inferInsert;
