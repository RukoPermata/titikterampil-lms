import {
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { tryoutsTable } from './tryouts.schema';
import { usersTable } from './users.schema';

// Status penilaian esai manual oleh pengajar
export const gradingStatusEnum = pgEnum('grading_status', [
  'Perlu Dinilai',
  'Selesai',
]);

// Tabel pengumpulan & penilaian jawaban esai peserta (PIC: Hilmy Rafi)
export const essaySubmissionsTable = pgTable('essay_submissions', {
  id: uuid('id').defaultRandom().primaryKey(),
  studentId: uuid('student_id')
    .notNull()
    .references(() => usersTable.id, { onDelete: 'cascade' }),
  tryoutId: integer('tryout_id').references(() => tryoutsTable.id, {
    onDelete: 'set null',
  }),
  questionId: varchar('question_id', { length: 100 }),
  attemptId: varchar('attempt_id', { length: 100 }),
  packageName: varchar('package_name', { length: 255 }).notNull(),
  essayPrompt: text('essay_prompt').notNull(),
  essayAnswer: text('essay_answer').notNull(),
  maxScore: integer('max_score').notNull().default(100),
  score: integer('score'),
  feedback: text('feedback'),
  status: gradingStatusEnum('status').notNull().default('Perlu Dinilai'),
  gradedBy: uuid('graded_by').references(() => usersTable.id, {
    onDelete: 'set null',
  }),
  submittedAt: timestamp('submitted_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  gradedAt: timestamp('graded_at', { withTimezone: true }),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type EssaySubmission = typeof essaySubmissionsTable.$inferSelect;
export type NewEssaySubmission = typeof essaySubmissionsTable.$inferInsert;
