'use client';

import { ArrowLeft, Plus, Settings } from 'lucide-react';
import { memo, useMemo } from 'react';
import { goHome, openSheet, setTab } from '@/client/navigate';
import { netBalances } from '@/lib/balances';
import { activeMembers, findMe } from '@/lib/people';
import type { Group } from '@/lib/types';
import { Balances } from './Balances';
import { ExpenseList } from './ExpenseList';
import { Totals } from './Totals';
import { balanceColor, Button, Card, IconButton, Money, Segmented } from './ui';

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
  const balance = useMemo(() => netBalances(group).get(me?.id ?? '') ?? 0, [group, me?.id]);
  const alone = activeMembers(group).length === 1;

  return (
    <main className="mx-auto max-w-2xl px-4 pb-32">
      <header className="-mx-2 flex items-center gap-1 py-2.5">
        <IconButton label="All groups" onClick={goHome}>
          <ArrowLeft className="size-5" />
        </IconButton>
        <h1 className="min-w-0 flex-1 truncate text-lg font-semibold tracking-tight">
          <span aria-hidden>{group.icon}</span> {group.name}
        </h1>
        <IconButton label="Group settings and people" onClick={() => openSheet('settings')}>
          <Settings className="size-5" />
        </IconButton>
      </header>

      <Card className="flex flex-wrap items-center justify-between gap-4 px-5 py-5">
        <div>
          <p className="text-quiet">
            {balance === 0 ? 'Your balance' : balance > 0 ? 'You are owed' : 'You owe'}
          </p>
          {balance === 0 ? (
            <p className="text-2xl font-semibold tracking-tight">Settled up</p>
          ) : (
            <Money
              amount={Math.abs(balance)}
              currency={group.currency}
              className={`text-3xl font-semibold tracking-tight ${balanceColor(balance)}`}
            />
          )}
        </div>
        <Button onClick={() => openSheet(alone ? 'settings' : 'settle')}>
          {alone ? 'Add people' : 'Settle up'}
        </Button>
      </Card>

      <div className="mt-5 mb-4">
        <Segmented label="Show" options={[...TABS]} value={current} onChange={setTab} />
      </div>
      {current === 'expenses' && <ExpenseList group={group} userId={userId} />}
      {current === 'balances' && <Balances group={group} userId={userId} />}
      {current === 'totals' && <Totals group={group} memberId={me?.id ?? null} />}

      <div className="pointer-events-none fixed inset-x-0 bottom-0 bg-linear-to-t from-bg to-transparent pt-8 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto flex max-w-2xl justify-center px-4">
          <Button
            look="primary"
            className="pointer-events-auto min-h-13 px-6 shadow-lg"
            onClick={() => openSheet('expense')}
          >
            <Plus className="size-5" aria-hidden /> Add expense
          </Button>
        </div>
      </div>
    </main>
  );
});
