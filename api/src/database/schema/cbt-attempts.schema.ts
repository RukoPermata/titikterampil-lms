import {
  index,
  integer,
  jsonb,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import type { Answers, Exam } from '../../modules/cbt/exam';

const time = (name: string) => timestamp(name, { withTimezone: true });

// Identitas dan isi paket dibekukan saat mulai; penghapusan paket tidak menghapus riwayat.
export const cbtAttempts = pgTable(
  'cbt_attempts',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    studentId: uuid('student_id').notNull(),
    tryoutId: integer('tryout_id').notNull(),
    level: varchar('level', { length: 20 }).notNull(),
    exam: jsonb('exam').$type<Exam>().notNull(),
    answers: jsonb('answers').$type<Answers>().notNull().default({}),
    essayScores: jsonb('essay_scores')
      .$type<Record<number, number>>()
      .notNull()
      .default({}),
    section: integer('section').notNull().default(0),
    revision: integer('revision').notNull().default(0),
    startedAt: time('started_at').notNull().defaultNow(),
    deadline: time('deadline'), // null: subtes terkunci menunggu lanjut, atau attempt selesai
    submittedAt: time('submitted_at'),
    finalScore: integer('final_score'),
  },
  (t) => [
    uniqueIndex('cbt_active_student_tryout')
      .on(t.studentId, t.tryoutId)
      .where(sql`${t.submittedAt} is null`),
    index('cbt_student_history').on(t.studentId, t.startedAt),
    index('cbt_tryout_level').on(t.tryoutId, t.level),
  ],
);

export type Attempt = typeof cbtAttempts.$inferSelect;
