import { mkdir } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import * as schema from './schema.ts';

/** Postgres inside Node, for development and tests. Without a folder, the data is kept in memory. */
export async function openLocalDb(folder?: string) {
  if (folder) await mkdir(folder, { recursive: true });
  const db = drizzle(new PGlite(folder), { schema });
  await migrate(db, { migrationsFolder: 'drizzle' });
  return db;
}
