import { type Db, getDb } from '../db/client.ts';
import { RuleError } from '../lib/split.ts';
import type { User } from '../lib/types.ts';
import { SignInError } from './same-user.ts';
import { getUser } from './user.ts';

/** Runs an API handler for the signed-in person and turns its result or refusal into a response. */
export async function respond(handler: (db: Db, user: User) => Promise<unknown>): Promise<Response> {
  try {
    const user = await getUser();
    if (!user) throw new SignInError('Please sign in.');
    return Response.json(await handler(await getDb(), user));
  } catch (error) {
    if (error instanceof SignInError) return Response.json({ error: error.message }, { status: 401 });
    if (error instanceof RuleError) return Response.json({ error: error.message }, { status: 400 });
    throw error;
  }
}
