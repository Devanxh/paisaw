import { headers } from 'next/headers';
import type { User } from '../lib/types.ts';
import { getAuth } from './auth.ts';

/** The signed-in person, or null. */
export async function getUser(): Promise<User | null> {
  const auth = await getAuth();
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  const { id, name, image } = session.user;
  return { id, name, imageUrl: image ?? null };
}
