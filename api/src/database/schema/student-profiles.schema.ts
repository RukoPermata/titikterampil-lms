import {
  jsonb,
  pgEnum,
  pgTable,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { usersTable } from './users.schema';

// Pilihan jenjang pendidikan siswa
export const educationLevelEnum = pgEnum('education_level', [
  'SD',
  'SMP',
  'SMA',
  'Umum',
]);

// Tabel profil belajar siswa (1 user punya 1 profil)
export const studentProfilesTable = pgTable('student_profiles', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .unique()
    .references(() => usersTable.id, { onDelete: 'cascade' }),
  level: educationLevelEnum('level').notNull(),
  grade: varchar('grade', { length: 20 }).notNull(),
  stream: varchar('stream', { length: 50 }),
  readiness: varchar('readiness', { length: 50 }),
  studyTargets: jsonb('study_targets').$type<string[]>().notNull().default([]),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type StudentProfile = typeof studentProfilesTable.$inferSelect;
export type NewStudentProfile = typeof studentProfilesTable.$inferInsert;
