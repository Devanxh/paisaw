import { eq, inArray, sql } from 'drizzle-orm';
import { z } from 'zod';
import type { Db } from '../db/client.ts';
import { groups, members, pictures, users } from '../db/schema.ts';
import { pictureUrl } from '../lib/picture.ts';

/** The browser sends about 20 KB. This leaves room for a busy photo, and none for anything else. */
const MAX_BYTES = 100_000;

const isJpeg = (data: Uint8Array) => data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff;

export const pictureSchema = z.object({
  jpeg: z
    .base64()
    .max(Math.ceil(MAX_BYTES / 3) * 4)
    .transform((text) => Buffer.from(text, 'base64'))
    .refine(isJpeg),
});

/** Every group they are or were in shows it, so browsers have to fetch those again. */
async function showPicture(tx: Db, userId: string, imageUrl: string | null): Promise<void> {
  await tx.update(users).set({ imageUrl, updatedAt: new Date() }).where(eq(users.id, userId));
  const theirs = tx.select({ id: members.groupId }).from(members).where(eq(members.userId, userId));
  // Locked in the same order every time, so that two people doing this at once don't block each other.
  const locked = await tx
    .select({ id: groups.id })
    .from(groups)
    .where(inArray(groups.id, theirs))
    .orderBy(groups.id)
    .for('update');
  if (locked.length === 0) return;
  await tx
    .update(groups)
    .set({ version: sql`${groups.version} + 1` })
    .where(
      inArray(
        groups.id,
        locked.map(({ id }) => id),
      ),
    );
}

/** Saves someone's own picture in place of the one they had, and returns its address. */
export function savePicture(db: Db, userId: string, jpeg: Uint8Array): Promise<string> {
  return db.transaction(async (tx) => {
    // Locked, so that two at once can't take each other's picture for the one from Google. A full lock
    // could deadlock with a sync that is adding this person to a group.
    const [user] = await tx
      .select({ imageUrl: users.imageUrl })
      .from(users)
      .where(eq(users.id, userId))
      .for('no key update');
    const id = crypto.randomUUID();
    await tx
      .insert(pictures)
      .values({ userId, id, jpeg, originalUrl: user?.imageUrl ?? null })
      // The original stays what it was the first time.
      .onConflictDoUpdate({ target: pictures.userId, set: { id, jpeg } });
    await showPicture(tx, userId, pictureUrl(id));
    return pictureUrl(id);
  });
}

/** Goes back to the picture from Google, if there was one, and returns the address now in use. */
export function removePicture(db: Db, userId: string): Promise<string | null> {
  return db.transaction(async (tx) => {
    const [user] = await tx
      .select({ imageUrl: users.imageUrl })
      .from(users)
      .where(eq(users.id, userId))
      .for('no key update');
    const [removed] = await tx.delete(pictures).where(eq(pictures.userId, userId)).returning();
    if (!removed) return user?.imageUrl ?? null;
    await showPicture(tx, userId, removed.originalUrl);
    return removed.originalUrl;
  });
}

export async function readPicture(db: Db, id: string): Promise<Uint8Array<ArrayBuffer> | null> {
  if (!z.uuid().safeParse(id).success) return null;
  const [row] = await db.select({ jpeg: pictures.jpeg }).from(pictures).where(eq(pictures.id, id));
  return row ? new Uint8Array(row.jpeg) : null;
}
