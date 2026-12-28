import { randomBytes } from 'node:crypto';
import { and, eq, isNull, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import type { Db } from '../db/client.ts';
import { appliedOps, groups, members } from '../db/schema.ts';
import { applyOp } from '../lib/apply.ts';
import { type Op, type OpResult, opSchema, type SyncResponse } from '../lib/ops.ts';
import { RuleError } from '../lib/split.ts';
import type { Group, User } from '../lib/types.ts';
import { persistExpense } from './expenses.ts';
import { knownUpi, loadGroups } from './groups.ts';
import { errorCode, retryIfDropped } from './dropped.ts';
import { addDueExpenses } from './repeat.ts';

const newInviteCode = () => randomBytes(12).toString('base64url');

type Request = { ops: unknown[]; known: Record<string, number> };

/**
 * Applies the browser's waiting changes, then returns the groups that differ from its copy. Changes that
 * were already saved are skipped, so it is safe to run again.
 */
export const sync = (db: Db, user: User, request: Request): Promise<SyncResponse> =>
  retryIfDropped(() => syncOnce(db, user, request));

async function syncOnce(db: Db, user: User, request: Request): Promise<SyncResponse> {
  const results: OpResult[] = [];
  for (const raw of request.ops) results.push(await runOp(db, user, raw));
  await addDueExpenses(db, user);

  const mine = await db
    .select({ id: groups.id, version: groups.version })
    .from(members)
    .innerJoin(groups, eq(groups.id, members.groupId))
    .where(and(eq(members.userId, user.id), eq(members.removed, false), isNull(groups.deletedAt)));
  const changed = mine.filter((group) => request.known[group.id] !== group.version);

  return {
    user,
    results,
    groupIds: mine.map((group) => group.id),
    changed: await loadGroups(
      db,
      changed.map((group) => group.id),
    ),
  };
}

async function runOp(db: Db, user: User, raw: unknown): Promise<OpResult> {
  const parsed = opSchema.safeParse(raw);
  if (!parsed.success) {
    const id = typeof raw === 'object' && raw && 'id' in raw ? String(raw.id) : '';
    return { id, error: 'This change could not be read.' };
  }
  const op = parsed.data;
  try {
    await db.transaction((tx) => saveOp(tx, user, op));
    return { id: op.id, error: null };
  } catch (error) {
    if (error instanceof RuleError) return { id: op.id, error: error.message };
    // The data itself was refused, so sending it again can't help. Anything else is worth a retry.
    if (/^2[23]/.test(errorCode(error))) return { id: op.id, error: 'This change could not be saved.' };
    throw error;
  }
}

async function saveOp(tx: Db, user: User, op: Op): Promise<void> {
  const firstTime = await tx
    .insert(appliedOps)
    .values({ id: op.id })
    .onConflictDoNothing()
    .returning({ id: appliedOps.id });
  if (firstTime.length === 0) return;

  // Locking the group makes changes to it happen one at a time.
  const [locked] = await tx
    .select({ deletedAt: groups.deletedAt })
    .from(groups)
    .where(eq(groups.id, op.groupId))
    .for('update');
  if (locked?.deletedAt) throw new RuleError('This group was deleted.');

  const [before = null] = locked ? await loadGroups(tx, [op.groupId], expensesNeeded(op)) : [];
  const after = applyOp(before, op, user, new Date().toISOString());
  if (op.type === 'member.add' && op.userId) await checkKnownPerson(tx, user.id, op.userId);
  await persist(tx, op, before, after);
}

/** Which expenses the rules need to see: all of them, one of them, or none. */
function expensesNeeded(op: Op): string | null | undefined {
  if ('expenseId' in op) return op.expenseId;
  return op.type === 'member.remove' ? undefined : null;
}

/** You can only add someone's account to a group if you already share a group with them. */
async function checkKnownPerson(tx: Db, userId: string, otherId: string): Promise<void> {
  const other = alias(members, 'other');
  const shared = await tx
    .select({ id: members.id })
    .from(members)
    .innerJoin(other, eq(other.groupId, members.groupId))
    .where(
      and(
        eq(members.userId, userId),
        eq(members.removed, false),
        eq(other.userId, otherId),
        eq(other.removed, false),
      ),
    )
    .limit(1);
  if (shared.length === 0) throw new RuleError('Send this person the invite link instead.');
}

async function persist(tx: Db, op: Op, before: Group | null, after: Group | null): Promise<void> {
  if (!after) {
    await tx
      .update(groups)
      .set({ deletedAt: sql`now()` })
      .where(eq(groups.id, op.groupId));
    return;
  }
  if (!before) {
    const { members: people, expenses: _, ...group } = after;
    await tx.insert(groups).values({ ...group, inviteCode: newInviteCode(), version: 1 });
    const upi = await knownUpi(tx, group.ownerId);
    await tx.insert(members).values(people.map((person) => ({ ...person, upi, groupId: group.id })));
    return;
  }

  const details = { name: after.name, icon: after.icon, simplify: after.simplify };
  await tx
    .update(groups)
    .set({
      ...details,
      version: sql`${groups.version} + 1`,
      ...(op.type === 'group.resetInvite' && { inviteCode: newInviteCode() }),
    })
    .where(eq(groups.id, op.groupId));

  for (const member of after.members) {
    const old = before.members.find((item) => item.id === member.id);
    if (old === member) continue;
    const { id, name, userId, upi, removed, archived } = member;
    if (old) await tx.update(members).set({ name, upi, removed, archived }).where(eq(members.id, id));
    else {
      const known = userId ? await knownUpi(tx, userId) : upi;
      await tx.insert(members).values({ id, groupId: op.groupId, name, userId, upi: known, removed });
    }
  }

  if ('expenseId' in op) await persistExpense(tx, op.expenseId, before, after);
}
