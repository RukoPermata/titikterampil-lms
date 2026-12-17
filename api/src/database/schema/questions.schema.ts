
import {
    pgTable,
    serial,
    integer,
    varchar,
    text,
    jsonb,
    timestamp,
    unique,
} from 'drizzle-orm/pg-core';

import { tryoutSubtestsTable } from './tryout-subtests.schema';

// Tabel utama Bank Soal
export const questionsTable = pgTable('questions', {
    id: serial('id').primaryKey(),

    type: varchar('type', { length: 30 }).notNull(),

    prompt: text('prompt').notNull(),

    // Menyimpan pilihan jawaban dalam format JSON.
    options: jsonb('options').$type<string[]>(),

    // Untuk Pilihan Ganda dan Benar/Salah.
    correctIndex: integer('correct_index'),

    // Untuk Pilihan Ganda Kompleks.
    correctIndices: jsonb('correct_indices').$type<number[]>(),

    weight: integer('weight').notNull().default(1),

    explanation: text('explanation'),

    // Untuk Esai, jawaban dinilai secara manual.
    createdAt: timestamp('created_at')
        .defaultNow()
        .notNull(),

    updatedAt: timestamp('updated_at')
        .defaultNow()
        .notNull(),
});

// Tabel penghubung Bank Soal dengan Subtes
export const questionSubtestsTable = pgTable(
    'question_subtests',
    {
        id: serial('id').primaryKey(),

        questionId: integer('question_id')
            .notNull()
            .references(() => questionsTable.id, {
                onDelete: 'cascade',
            }),

        subtestId: integer('subtest_id')
            .notNull()
            .references(() => tryoutSubtestsTable.id, {
                onDelete: 'cascade',
            }),

        createdAt: timestamp('created_at')
            .defaultNow()
            .notNull(),
    },
    (table) => [
        unique('question_subtests_unique').on(
            table.questionId,
            table.subtestId,
        ),
    ],
);
