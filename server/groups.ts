import { and, asc, eq, inArray, isNotNull } from 'drizzle-orm';
import type { Db } from '../db/client.ts';
import { expenses, expenseShares, groups, members, users } from '../db/schema.ts';
import type { Group, Share } from '../lib/types.ts';

function groupBy<Item>(items: Item[], key: (item: Item) => string): Map<string, Item[]> {
  const result = new Map<string, Item[]>();
  for (const item of items) {
    const list = result.get(key(item));
    if (list) list.push(item);
    else result.set(key(item), [item]);
  }
  return result;
}

/** The UPI ID someone already uses in another group, for when they are added to a new one. */
export async function knownUpi(db: Db, userId: string): Promise<string | null> {
  const [row] = await db
    .select({ upi: members.upi })
    .from(members)
    .where(and(eq(members.userId, userId), isNotNull(members.upi)))
    .limit(1);
  return row?.upi ?? null;
}

const toIso = (time: string) => new Date(time).toISOString();

/** Reads whole groups. `expenseId` limits it to one expense, and null leaves expenses out. */
export async function loadGroups(db: Db, ids: string[], expenseId?: string | null): Promise<Group[]> {
  if (ids.length === 0) return [];
  const wanted = and(inArray(expenses.groupId, ids), expenseId ? eq(expenses.id, expenseId) : undefined);
  // One after another, because a transaction has a single connection.
  const groupRows = await db.select().from(groups).where(inArray(groups.id, ids));
  const memberRows = await db
    .select({ member: members, imageUrl: users.imageUrl })
    .from(members)
    .leftJoin(users, eq(users.id, members.userId))
    .where(inArray(members.groupId, ids))
    .orderBy(asc(members.position));
  const expenseRows = expenseId === null ? [] : await db.select().from(expenses).where(wanted);
  const shareRows =
    expenseRows.length === 0
      ? []
      : await db
          .select({ share: expenseShares })
          .from(expenseShares)
          .innerJoin(expenses, eq(expenses.id, expenseShares.expenseId))
          .where(wanted)
          .orderBy(asc(expenseShares.position));

  const membersOf = groupBy(memberRows, (row) => row.member.groupId);
  const expensesOf = groupBy(expenseRows, (row) => row.groupId);
  const sharesOf = groupBy(
    shareRows.map((row) => row.share),
    (share) => share.expenseId,
  );

  return groupRows.map(({ deletedAt: _deletedAt, ...group }) => ({
    ...group,
    members: (membersOf.get(group.id) ?? []).map(({ member, imageUrl }) => ({
      id: member.id,
      name: member.name,
      userId: member.userId,
      imageUrl,
      upi: member.upi,
      removed: member.removed,
    })),
    expenses: (expensesOf.get(group.id) ?? []).map(({ groupId: _groupId, ...expense }) => ({
      ...expense,
      createdAt: toIso(expense.createdAt),
      updatedAt: toIso(expense.updatedAt),
      shares: (sharesOf.get(expense.id) ?? []).map(({ memberId, paid, owed, input }): Share => ({
        memberId,
        paid,
        owed,
        input,
      })),
    })),
  }));
}
