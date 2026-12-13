import {
  integer,
  jsonb,
  pgTable,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const vouchersTable = pgTable('vouchers', {
  id: uuid('id').defaultRandom().primaryKey(),
  code: varchar('code', { length: 20 }).notNull().unique(),
  title: varchar('title', { length: 100 }).notNull(),
  quota: integer('quota').notNull(),
  usedCount: integer('used_count').notNull().default(0),
  validUntil: varchar('valid_until', { length: 10 }).notNull(),
  applicablePackages: jsonb('applicable_packages')
    .$type<string[]>()
    .notNull()
    .default(['all']),
  status: varchar('status', { length: 20 }).notNull().default('Aktif'),
  createdAt: timestamp('created_at', { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export type Voucher = typeof vouchersTable.$inferSelect;
export type NewVoucher = typeof vouchersTable.$inferInsert;
