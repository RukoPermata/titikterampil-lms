import { pgTable, serial, varchar } from 'drizzle-orm/pg-core';

/**
 * Skema awal tabel pengguna Titik Terampil.
 * Kembangkan kolom tambahan (email, passwordHash, role, level, grade, isMember, timestamps)
 * saat implementasi penuh modul auth & users.
 */
export const usersTable = pgTable('users', {
  id: serial('id').primaryKey(),
  whatsapp_id: varchar('whatsapp_id', { length: 50 }).notNull(),
  fullname: varchar('fullname', { length: 255 }).notNull(),
});
