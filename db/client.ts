import { attachDatabasePool } from '@vercel/functions';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

async function connect(): Promise<Db> {
  const connectionString = process.env.DATABASE_URL;
  if (connectionString) {
    // Without a limit, a database that is switched off leaves every request hanging and nothing in the logs.
    const pool = new Pool({ connectionString, max: 5, connectionTimeoutMillis: 10_000 });
    // The database closes connections when it sleeps or restarts, and the pool opens new ones by itself. But
    // an error nobody listens for would take the server down: idle ones report to the pool, busy ones don't.
    pool.on('error', (error) => console.warn('Lost a database connection:', error.message));
    pool.on('connect', (client) => client.on('error', () => {}));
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
