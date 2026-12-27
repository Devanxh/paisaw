import { and, eq, like, sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import type { Db } from '../db/client.ts';
import { openLocalDb } from '../db/local.ts';
import { members, users } from '../db/schema.ts';

/**
 * People from before the move away from Clerk have no email here, so Google can't tell who they are.
 * This gives one of them their email. Their next Google login then opens the same groups.
 *
 *   npm run link-login                        lists them
 *   npm run link-login -- <id> <email>        links one
 */
const url = process.env.DATABASE_URL;
const [id, email] = process.argv.slice(2);
const noEmail = like(users.email, '%@old-login.invalid');

async function open(): Promise<Db> {
  if (url) return drizzle(url);
  // The local database is a folder that only one program may use at a time.
  const running = await fetch('http://localhost:4360').then(
    () => true,
    () => false,
  );
  if (running) {
    console.error('Stop the app first (Ctrl+C where `npm run dev` runs), then try again.');
    process.exit(1);
  }
  return openLocalDb('.data/postgres');
}

const db = await open();
if (id && email?.includes('@')) {
  const [linked] = await db
    .update(users)
    .set({ email: email.toLowerCase(), emailVerified: true })
    .where(and(eq(users.id, id), noEmail))
    .returning();
  console.log(linked ? `Linked ${linked.name}.` : 'Nobody without an email has that ID.');
} else {
  const people = await db
    .select({ id: users.id, name: users.name, groups: sql<number>`count(${members.id})::int` })
    .from(users)
    .leftJoin(members, eq(members.userId, users.id))
    .where(noEmail)
    .groupBy(users.id);
  console.table(people);
}
process.exit();
