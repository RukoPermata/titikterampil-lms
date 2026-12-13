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

// Tabel utama akun pengguna (siswa, pengajar, admin)
export const usersTable = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  fullname: varchar('fullname', { length: 255 }).notNull(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  whatsapp: varchar('whatsapp', { length: 20 }).notNull(),
  role: userRoleEnum('role').notNull().default('student'),
  isMember: boolean('is_member').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type User = typeof usersTable.$inferSelect;
export type NewUser = typeof usersTable.$inferInsert;
