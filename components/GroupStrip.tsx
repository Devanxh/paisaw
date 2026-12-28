'use client';

import { Archive, Plus } from 'lucide-react';
import { openGroup, openSheet } from '@/client/navigate';
import type { Group } from '@/lib/types';
import { GroupTile } from './icons';
import { balanceColor, Money } from './ui';

const tile =
  'flex h-34 w-44 shrink-0 snap-start flex-col items-start rounded-[1.375rem] p-4 text-start transition-colors';

/** Groups on phones, one swipe apart. Wide screens have them in the sidebar. */
type Props = { rows: { group: Group; balance: number }[]; archived: number };

export function GroupStrip({ rows, archived }: Props) {
  return (
    <section
      aria-label="Groups"
      className="no-scrollbar -order-1 -mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 lg:hidden"
    >
      {rows.map(({ group, balance }) => (
        <button
          key={group.id}
          type="button"
          onClick={() => openGroup(group.id)}
          className={`${tile} border border-line bg-card hover:bg-sunken`}
        >
          <GroupTile icon={group.icon} />
          <span className="mt-auto w-full truncate font-semibold">{group.name}</span>
          <span className={`w-full truncate text-sm ${balanceColor(balance)}`}>
            {balance === 0 ? 'all even' : balance > 0 ? 'you get ' : 'you owe '}
            {balance !== 0 && <Money amount={Math.abs(balance)} currency={group.currency} />}
          </span>
        </button>
      ))}
      <button
        type="button"
        onClick={() => openSheet('new-group')}
        className={`${tile} border-2 border-dashed border-line text-quiet hover:bg-card`}
      >
        <span className="flex size-10 items-center justify-center rounded-xl bg-card">
          <Plus className="size-5" aria-hidden />
        </span>
        <span className="mt-auto font-semibold">New group</span>
      </button>
      {archived > 0 && (
        <button
          type="button"
          onClick={() => openSheet('archived')}
          className={`${tile} border border-line text-quiet hover:bg-card`}
        >
          <span className="flex size-10 items-center justify-center rounded-xl bg-card">
            <Archive className="size-5" aria-hidden />
          </span>
          <span className="mt-auto font-semibold">Archived</span>
          <span className="text-sm">
            {archived} {archived === 1 ? 'group' : 'groups'}
          </span>
        </button>
      )}
    </section>
  );
}
