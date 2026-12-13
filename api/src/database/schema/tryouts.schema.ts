
import {
    pgTable,
    serial,
    varchar,
    integer,
    text,
    boolean,
    timestamp,
} from 'drizzle-orm/pg-core';

export const tryoutsTable = pgTable('tryouts', {
    id: serial('id').primaryKey(),

    title: varchar('title', { length: 255 }).notNull(),
    level: varchar('level', { length: 20 }).notNull(),
    grade: varchar('grade', { length: 30 }).notNull(),
    subject: varchar('subject', { length: 100 }).notNull(),

    category: varchar('category', { length: 100 }),
    description: text('description'),
    activePeriod: varchar('active_period', { length: 100 }),

    durationMinutes: integer('duration_minutes').notNull(),
    price: integer('price').notNull().default(0),
    isFree: boolean('is_free').notNull().default(true),

    status: varchar('status', { length: 20 })
        .notNull()
        .default('draft'),

    createdAt: timestamp('created_at')
        .defaultNow()
        .notNull(),

    updatedAt: timestamp('updated_at')
        .defaultNow()
        .notNull(),
});
