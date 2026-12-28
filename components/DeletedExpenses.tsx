'use client';

import { nameOf } from '@/lib/people';
import type { Group } from '@/lib/types';
import { Button, Money, Problem } from './ui';
import { useSave } from './useSave';

/** Deleting is open to everyone, so it is always visible here and can be undone. */
export function DeletedExpenses({ group }: { group: Group }) {
  const { save, saving, error } = useSave();
  const deleted = group.expenses
    .filter((expense) => expense.deleted)
    .toSorted((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  if (deleted.length === 0) return null;

  return (
    <details>
      <summary data-base-ui-swipe-ignore className="min-h-11 content-center font-medium">
        Deleted expenses ({deleted.length})
      </summary>
      <ul className="divide-y divide-line">
        {deleted.map((expense) => (
          <li key={expense.id} className="flex items-center gap-3 py-2.5">
            <span className="min-w-0 flex-1">
              <span className="block truncate">
                {expense.description}, <Money amount={expense.amount} currency={group.currency} />
              </span>
              <span className="block truncate text-sm text-quiet">
                Deleted by {nameOf(group, expense.updatedBy, '')}
              </span>
            </span>
            <Button
              disabled={saving}
              onClick={() =>
                void save({
                  type: 'expense.restore',
                  groupId: group.id,
                  expenseId: expense.id,
                  baseRev: expense.rev,
                })
              }
            >
              Restore
            </Button>
          </li>
        ))}
      </ul>
      {error && <Problem>{error}</Problem>}
    </details>
  );
}
