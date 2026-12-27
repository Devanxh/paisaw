import { sql } from 'drizzle-orm';
import {
  bigint,
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import type { Change, ExpenseEvent, Item, Repeat, Spent, SplitMethod } from '../lib/types.ts';

const money = (name: string) => bigint(name, { mode: 'number' });
const time = (name: string) => timestamp(name, { withTimezone: true, mode: 'string' });

/** The ID is Clerk's user ID. */
export const users = pgTable('users', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  imageUrl: text('image_url'),
});

export const groups = pgTable('groups', {
  id: uuid('id').primaryKey(),
  name: text('name').notNull(),
  icon: text('icon').notNull(),
  currency: text('currency').notNull(),
  simplify: boolean('simplify').notNull(),
  ownerId: text('owner_id')
    .notNull()
    .references(() => users.id),
  inviteCode: text('invite_code').notNull().unique(),
  /** Goes up on every change to anything in the group, so browsers know when to fetch it again. */
  version: integer('version').notNull(),
  deletedAt: time('deleted_at'),
});

export const members = pgTable(
  'members',
  {
    id: uuid('id').primaryKey(),
    groupId: uuid('group_id')
      .notNull()
      .references(() => groups.id),
    /** Keeps the order people were added in. */
    position: integer('position').generatedAlwaysAsIdentity(),
    name: text('name').notNull(),
    userId: text('user_id').references(() => users.id),
    upi: text('upi'),
    removed: boolean('removed').notNull(),
  },
  (table) => [
    index('members_group').on(table.groupId),
    uniqueIndex('members_user_group').on(table.userId, table.groupId),
  ],
);

export const expenses = pgTable(
  'expenses',
  {
    id: uuid('id').primaryKey(),
    groupId: uuid('group_id')
      .notNull()
      .references(() => groups.id),
    kind: text('kind').$type<'expense' | 'payment'>().notNull(),
    description: text('description').notNull(),
    amount: money('amount').notNull(),
    category: text('category').notNull(),
    date: date('date', { mode: 'string' }).notNull(),
    note: text('note').notNull(),
    method: text('method').$type<SplitMethod>().notNull(),
    items: jsonb('items').$type<Item[]>(),
    spent: jsonb('spent').$type<Spent>(),
    repeat: text('repeat').$type<Repeat>(),
    repeatDay: integer('repeat_day').notNull().default(1),
    rev: integer('rev').notNull(),
    createdBy: uuid('created_by')
      .notNull()
      .references(() => members.id),
    createdAt: time('created_at').notNull(),
    updatedBy: uuid('updated_by')
      .notNull()
      .references(() => members.id),
    updatedAt: time('updated_at').notNull(),
    deleted: boolean('deleted').notNull(),
  },
  (table) => [index('expenses_group').on(table.groupId), check('amount_positive', sql`${table.amount} > 0`)],
);

export const expenseShares = pgTable(
  'expense_shares',
  {
    expenseId: uuid('expense_id')
      .notNull()
      .references(() => expenses.id, { onDelete: 'cascade' }),
    memberId: uuid('member_id')
      .notNull()
      .references(() => members.id),
    position: integer('position').notNull(),
    paid: money('paid').notNull(),
    owed: money('owed').notNull(),
    input: money('input'),
  },
  (table) => [
    primaryKey({ columns: [table.expenseId, table.memberId] }),
    check('share_not_negative', sql`${table.paid} >= 0 and ${table.owed} >= 0`),
  ],
);

/** Comments, and a record of every edit. */
export const expenseEvents = pgTable(
  'expense_events',
  {
    id: uuid('id').primaryKey(),
    expenseId: uuid('expense_id')
      .notNull()
      .references(() => expenses.id, { onDelete: 'cascade' }),
    memberId: uuid('member_id')
      .notNull()
      .references(() => members.id),
    at: time('at').notNull(),
    kind: text('kind').$type<ExpenseEvent['kind']>().notNull(),
    text: text('text'),
    changes: jsonb('changes').$type<Change[]>(),
  },
  (table) => [index('expense_events_expense').on(table.expenseId)],
);

/** Changes already saved. A browser that never got the reply sends them again, and they are skipped. */
export const appliedOps = pgTable('applied_ops', {
  id: uuid('id').primaryKey(),
  appliedAt: time('applied_at').notNull().defaultNow(),
});
