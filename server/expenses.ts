import { eq } from 'drizzle-orm';
import type { Db } from '../db/client.ts';
import { expenses, expenseShares } from '../db/schema.ts';
import type { Group } from '../lib/types.ts';

/** Writes one expense, and its shares only if they changed. */
export async function persistExpense(tx: Db, id: string, before: Group, after: Group): Promise<void> {
  const expense = after.expenses.find((item) => item.id === id);
  if (!expense) return;
  const old = before.expenses.find((item) => item.id === id);
  const { shares, ...row } = expense;
  if (old) await tx.update(expenses).set(row).where(eq(expenses.id, id));
  else await tx.insert(expenses).values({ ...row, groupId: after.id });

  if (old?.shares === shares) return;
  if (old) await tx.delete(expenseShares).where(eq(expenseShares.expenseId, id));
  await tx
    .insert(expenseShares)
    .values(shares.map((share, position) => ({ ...share, expenseId: id, position })));
}
