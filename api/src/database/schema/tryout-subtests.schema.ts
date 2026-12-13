
import {
    pgTable,
    serial,
    integer,
    varchar,
    text,
    timestamp,
} from 'drizzle-orm/pg-core';

import { tryoutsTable } from './tryouts.schema';

export const tryoutSubtestsTable = pgTable('tryout_subtests', {
    id: serial('id').primaryKey(),

    tryoutId: integer('tryout_id')
        .notNull()
        .references(() => tryoutsTable.id, { onDelete: 'cascade' }),

    title: varchar('title', { length: 150 }).notNull(),
    description: text('description'),

    durationMinutes: integer('duration_minutes').notNull(),
    sortOrder: integer('sort_order').notNull().default(1),

    createdAt: timestamp('created_at')
        .defaultNow()
        .notNull(),

    updatedAt: timestamp('updated_at')
        .defaultNow()
        .notNull(),
});
