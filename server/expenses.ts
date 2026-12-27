import { eq, inArray } from 'drizzle-orm';
import type { Db } from '../db/client.ts';
import { expenseEvents, expenses, expenseShares } from '../db/schema.ts';
import type { Group } from '../lib/types.ts';

/** Writes one expense, and its shares and events only if they changed. */
export async function persistExpense(tx: Db, id: string, before: Group, after: Group): Promise<void> {
  const expense = after.expenses.find((item) => item.id === id);
  if (!expense) return;
  const old = before.expenses.find((item) => item.id === id);
  const { shares, events, ...row } = expense;
  if (old) await tx.update(expenses).set(row).where(eq(expenses.id, id));
  else await tx.insert(expenses).values({ ...row, groupId: after.id });

  const known = new Set(old?.events.map((event) => event.id));
  const added = events.filter((event) => !known.has(event.id));
  if (added.length > 0) {
    await tx.insert(expenseEvents).values(added.map((event) => ({ ...event, expenseId: id })));
  }
  const kept = new Set(events.map((event) => event.id));
  const gone = [...known].filter((eventId) => !kept.has(eventId));
  if (gone.length > 0) await tx.delete(expenseEvents).where(inArray(expenseEvents.id, gone));

  if (old?.shares === shares) return;
  if (old) await tx.delete(expenseShares).where(eq(expenseShares.expenseId, id));
  await tx
    .insert(expenseShares)
    .values(shares.map((share, position) => ({ ...share, expenseId: id, position })));
}
