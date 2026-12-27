import { type DBSchema, type IDBPDatabase, openDB } from 'idb';
import type { Op } from '@/lib/ops';
import type { Group } from '@/lib/types';

/** A change made here that the server doesn't have yet, or that it refused (then `error` says why). */
export type Pending = { seq: number; op: Op; error: string | null };

interface Schema extends DBSchema {
  groups: { key: string; value: Group };
  pending: { key: number; value: { op: Op; error: string | null } };
}

export type LocalDb = IDBPDatabase<Schema>;

/** Each account has its own database, so two people sharing a computer never mix. */
export const databaseName = (userId: string) => `paisaw-${userId}`;

export function openLocal(userId: string): Promise<LocalDb> {
  return openDB<Schema>(databaseName(userId), 1, {
    upgrade(db) {
      db.createObjectStore('groups', { keyPath: 'id' });
      db.createObjectStore('pending', { autoIncrement: true });
    },
    // Another tab is deleting or upgrading the database, so let go of it.
    blocking(_current, _next, event) {
      if (event.target instanceof IDBDatabase) event.target.close();
    },
  });
}

export async function readLocal(db: LocalDb): Promise<{ groups: Group[]; pending: Pending[] }> {
  const tx = db.transaction(['groups', 'pending']);
  const [groups, keys, values] = await Promise.all([
    tx.objectStore('groups').getAll(),
    tx.objectStore('pending').getAllKeys(),
    tx.objectStore('pending').getAll(),
  ]);
  const pending = values.flatMap((value, index) => {
    const seq = keys[index];
    return seq === undefined ? [] : [{ seq, ...value }];
  });
  return { groups, pending };
}
