'use client';

import { ArrowLeft, Plus, Settings } from 'lucide-react';
import { memo, useMemo } from 'react';
import { goHome, openSheet, setTab } from '@/client/navigate';
import { groupHue } from '@/lib/look';
import { friendBalances } from '@/lib/overview';
import { activeMembers, findMe } from '@/lib/people';
import type { Group } from '@/lib/types';
import { FloatingAddButton } from './AddButton';
import { BalanceCard } from './BalanceCard';
import { Balances } from './Balances';
import { ExpenseList } from './ExpenseList';
import { AvatarStack, GroupTile } from './icons';
import { SpendingCard } from './SpendingCard';
import { Totals } from './Totals';
import { Button, IconButton, Segmented } from './ui';

const TABS = [
  { value: 'expenses', label: 'Expenses' },
  { value: 'balances', label: 'Balances' },
  { value: 'totals', label: 'Totals' },
] as const;

type Props = { group: Group; userId: string; tab: string | null };

/** Memoised so that opening a sheet doesn't redraw a long list behind it. */
export const GroupView = memo(function GroupView({ group, userId, tab }: Props) {
  const current = TABS.find((item) => item.value === tab)?.value ?? 'expenses';
  const me = findMe(group, userId);
  const friends = useMemo(() => friendBalances([group], userId), [group, userId]);
  const groups = useMemo(() => [group], [group]);
  const people = activeMembers(group);

  return (
    <main className="mx-auto max-w-xl px-4 pb-32 lg:max-w-7xl lg:px-6 lg:pb-8">
      <header className="flex min-h-16 items-center gap-2.5 lg:min-h-20">
        <IconButton label="All groups" onClick={goHome} className="-mr-1.5 -ml-3 lg:hidden">
          <ArrowLeft className="size-5" />
        </IconButton>
        <GroupTile icon={group.icon} size="small" />
        <h1 className="min-w-0 flex-1 truncate font-display text-xl font-semibold tracking-[-0.01em] lg:text-[1.75rem]">
          {group.name}
        </h1>
        <button
          type="button"
          aria-label={`People: ${people.map((member) => member.name).join(', ')}`}
          onClick={() => openSheet('settings')}
          className="flex min-h-11 items-center rounded-full"
        >
          <AvatarStack members={people} />
        </button>
        <IconButton label="Group settings" onClick={() => openSheet('settings')} className="-mr-3 -ml-1.5">
          <Settings className="size-5" />
        </IconButton>
      </header>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_21rem] lg:items-start xl:grid-cols-[minmax(0,1fr)_25rem]">
        <div className="min-w-0 space-y-4">
          <BalanceCard friends={friends} currency={group.currency} hue={groupHue(group.icon)}>
            <Button look="light" className="max-lg:hidden" onClick={() => openSheet('expense')}>
              <Plus className="-ml-1 size-[18px]" aria-hidden /> Add expense
            </Button>
            {people.length === 1 ? (
              <Button look="glass" onClick={() => openSheet('settings')}>
                Add people
              </Button>
            ) : (
              <Button look="glass" onClick={() => openSheet('settle')}>
                Settle up
              </Button>
            )}
          </BalanceCard>
          <Segmented label="Show" options={[...TABS]} value={current} onChange={setTab} />
          {current === 'expenses' && <ExpenseList group={group} userId={userId} />}
          {current === 'balances' && <Balances group={group} userId={userId} />}
          {current === 'totals' && <Totals group={group} memberId={me?.id ?? null} />}
        </div>
        <aside aria-label="Summary" className="space-y-4 max-lg:hidden">
          {current !== 'balances' && <Balances group={group} userId={userId} />}
          <SpendingCard groups={groups} userId={userId} currency={group.currency} />
        </aside>
      </div>
      <FloatingAddButton />
    </main>
  );
});
