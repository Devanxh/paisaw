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

/** The login cookie holds a copy of the person for a few minutes. This puts their new picture in it. */
export async function refreshLogin(image: string | null): Promise<void> {
  const auth = await getAuth();
  await auth.api.updateUser({ headers: await headers(), body: { image } });
}
