import { auth, currentUser } from '@clerk/nextjs/server';
import { eq } from 'drizzle-orm';
import type { Db } from '../db/client.ts';
import { users } from '../db/schema.ts';
import type { User } from '../lib/types.ts';

/**
 * The signed-in person, or null. The login is checked from the token alone, and Clerk is only
 * called the first time someone appears, to copy their name and picture.
 */
export async function getUser(db: Db): Promise<User | null> {
  const { userId } = await auth();
  if (!userId) return null;
  const [known] = await db.select().from(users).where(eq(users.id, userId));
  if (known) return known;

  const profile = await currentUser();
  if (!profile) return null;
  const name = (profile.fullName ?? profile.username ?? 'Friend').slice(0, 60);
  const user = { id: userId, name, imageUrl: profile.hasImage ? profile.imageUrl : null };
  await db.insert(users).values(user).onConflictDoNothing();
  return user;
}
