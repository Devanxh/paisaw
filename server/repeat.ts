import { and, eq, inArray, isNotNull, isNull, lt, sql } from 'drizzle-orm';
import type { Db } from '../db/client.ts';
import { expenses, groups, members } from '../db/schema.ts';
import { addDueCopies } from '../lib/repeat.ts';
import type { User } from '../lib/types.ts';
import { persistExpense } from './expenses.ts';
import { loadGroups } from './groups.ts';

/** A new day starts at midnight in India, whatever clock the server keeps. */
const indianDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' });

/**
 * Adds the repeating expenses that have come due in this person's groups. It runs whenever anyone
 * syncs, so a balance is right by the time someone sees it, and no scheduled job is needed.
 */
export async function addDueExpenses(db: Db, user: User, today = indianDay.format()): Promise<void> {
  const myGroups = db
    .select({ id: members.groupId })
    .from(members)
    .innerJoin(groups, eq(groups.id, members.groupId))
    .where(and(eq(members.userId, user.id), eq(members.removed, false), isNull(groups.deletedAt)));
  const repeating = await db
    .select({ id: expenses.id, groupId: expenses.groupId })
    .from(expenses)
    .where(
      and(
        inArray(expenses.groupId, myGroups),
        isNotNull(expenses.repeat),
        eq(expenses.deleted, false),
        lt(expenses.date, today),
      ),
    );
  for (const { id, groupId } of repeating) {
    await db.transaction((tx) => addCopies(tx, groupId, id, today));
  }
}

async function addCopies(tx: Db, groupId: string, expenseId: string, today: string): Promise<void> {
  // Two people opening the app together wait for each other here, and the second finds nothing due.
  await tx.select({ id: groups.id }).from(groups).where(eq(groups.id, groupId)).for('update');
  const [group] = await loadGroups(tx, [groupId], expenseId);
  const expense = group?.expenses[0];
  if (!group || !expense) return;
  const changed = addDueCopies(expense, today, new Date().toISOString());
  if (changed.length === 0) return;
  const after = { ...group, expenses: changed };
  for (const { id } of changed) await persistExpense(tx, id, group, after);
  await tx
    .update(groups)
    .set({ version: sql`${groups.version} + 1` })
    .where(eq(groups.id, groupId));
}
