import { and, eq, isNull, sql } from 'drizzle-orm';
import type { Db } from '../db/client.ts';
import { groups, members } from '../db/schema.ts';
import { RuleError } from '../lib/split.ts';
import type { Invite, User } from '../lib/types.ts';
import { knownUpi, loadGroups } from './groups.ts';

async function findInvited(db: Db, code: string) {
  const [row] = await db
    .select({ id: groups.id })
    .from(groups)
    .where(and(eq(groups.inviteCode, code), isNull(groups.deletedAt)));
  const [group] = row ? await loadGroups(db, [row.id], null) : [];
  if (!group) throw new RuleError('This invite link no longer works. Ask for a new one.');
  return group;
}

/** What someone with the link sees before joining: no expenses and no one's account. */
export async function readInvite(db: Db, user: User, code: string): Promise<Invite> {
  const group = await findInvited(db, code);
  return {
    groupId: group.id,
    name: group.name,
    icon: group.icon,
    joined: group.members.some((member) => member.userId === user.id && !member.removed),
    unclaimed: group.members
      .filter((member) => !member.userId && !member.removed)
      .map((member) => ({ id: member.id, name: member.name })),
  };
}

/** Joins as one of the names already in the group, or as a new person when memberId is null. */
export async function acceptInvite(
  db: Db,
  user: User,
  code: string,
  memberId: string | null,
): Promise<string> {
  return db.transaction(async (tx) => {
    const { id } = await findInvited(tx, code);
    await tx.select({ id: groups.id }).from(groups).where(eq(groups.id, id)).for('update');
    const [group] = await loadGroups(tx, [id], null);
    const mine = group?.members.find((member) => member.userId === user.id);
    if (mine && !mine.removed) return id;

    const upi = await knownUpi(tx, user.id);
    if (mine) {
      await tx.update(members).set({ removed: false }).where(eq(members.id, mine.id));
    } else if (memberId) {
      const person = group?.members.find((member) => member.id === memberId && !member.removed);
      if (!person || person.userId) throw new RuleError('Someone has already joined with that name.');
      // Whoever added this name may have entered a UPI ID. From now on it has to come from the person.
      await tx.update(members).set({ userId: user.id, upi }).where(eq(members.id, memberId));
    } else {
      const row = {
        id: crypto.randomUUID(),
        groupId: id,
        name: user.name,
        userId: user.id,
        upi,
        removed: false,
      };
      await tx.insert(members).values(row);
    }
    await tx
      .update(groups)
      .set({ version: sql`${groups.version} + 1` })
      .where(eq(groups.id, id));
    return id;
  });
}
