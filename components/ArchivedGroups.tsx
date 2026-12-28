'use client';

import { unarchive } from '@/client/groups';
import { openGroup } from '@/client/navigate';
import { byLastUsed, isArchived, myBalance } from '@/lib/overview';
import type { Group } from '@/lib/types';
import { GroupTile } from './icons';
import { balanceColor, Button, Empty, Money } from './ui';

export function ArchivedGroups({ groups, userId }: { groups: Group[]; userId: string }) {
  const archived = byLastUsed(groups.filter((group) => isArchived(group, userId)));
  if (archived.length === 0) {
    return <Empty title="Nothing archived" text="Archive a group from its menu when you’re done with it." />;
  }
  return (
    <>
      <p className="text-sm text-pretty text-quiet">
        Only you have these archived. Their balances still count in your total.
      </p>
      <ul className="mt-3 divide-y divide-line">
        {archived.map((group) => {
          const balance = myBalance(group, userId);
          return (
            <li key={group.id} className="flex items-center gap-3 py-2.5">
              <button
                type="button"
                onClick={() => openGroup(group.id)}
                className="flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-xl text-start"
              >
                <GroupTile icon={group.icon} />
                <span className="min-w-0">
                  <span className="block truncate font-medium">{group.name}</span>
                  <span className={`block truncate text-sm ${balanceColor(balance)}`}>
                    {balance === 0 ? 'all even' : balance > 0 ? 'you get ' : 'you owe '}
                    {balance !== 0 && <Money amount={Math.abs(balance)} currency={group.currency} />}
                  </span>
                </span>
              </button>
              <Button
                size="small"
                aria-label={`Unarchive ${group.name}`}
                onClick={() => void unarchive(group)}
              >
                Unarchive
              </Button>
            </li>
          );
        })}
      </ul>
    </>
  );
}
