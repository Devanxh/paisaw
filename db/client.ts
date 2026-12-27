import { attachDatabasePool } from '@vercel/functions';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

async function connect(): Promise<Db> {
  const connectionString = process.env.DATABASE_URL;
  if (connectionString) {
    const pool = new Pool({ connectionString, max: 5 });
    attachDatabasePool(pool);
    return drizzle(pool, { schema });
  }
  if (process.env.NODE_ENV !== 'production') {
    const { openLocalDb } = await import('./local.ts');
    return openLocalDb('.data/postgres');
  }
  throw new Error('DATABASE_URL is not set.');
}

// Kept on globalThis so that reloading code in development reuses the connection.
const cache = globalThis as { evenlyDb?: Promise<Db> };

export function getDb(): Promise<Db> {
  cache.evenlyDb ??= connect();
  return cache.evenlyDb;
}
