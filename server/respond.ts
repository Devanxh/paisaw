import { type Db, getDb } from '../db/client.ts';
import { RuleError } from '../lib/split.ts';
import type { User } from '../lib/types.ts';
import { getUser } from './user.ts';

/** Runs an API handler for the signed-in person and turns its result or RuleError into a response. */
export async function respond(handler: (db: Db, user: User) => Promise<unknown>): Promise<Response> {
  const db = await getDb();
  const user = await getUser(db);
  if (!user) return Response.json({ error: 'Please sign in.' }, { status: 401 });
  try {
    return Response.json(await handler(db, user));
  } catch (error) {
    if (error instanceof RuleError) return Response.json({ error: error.message }, { status: 400 });
    throw error;
  }
}
