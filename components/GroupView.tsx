'use client';

import { ArrowLeft, Settings } from 'lucide-react';
import { memo, useMemo } from 'react';
import { goHome, openSheet, setTab } from '@/client/navigate';
import { myBalance } from '@/lib/overview';
import { activeMembers, findMe } from '@/lib/people';
import type { Group } from '@/lib/types';
import { AddButton, FloatingAddButton } from './AddButton';
import { Balances } from './Balances';
import { ExpenseList } from './ExpenseList';
import { AvatarStack } from './icons';
import { Totals } from './Totals';
import { BigMoney, Button, IconButton, Tabs } from './ui';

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
  const balance = useMemo(() => myBalance(group, userId), [group, userId]);
  const people = activeMembers(group);

  return (
    <main className="mx-auto max-w-xl px-5 pb-32 lg:max-w-2xl lg:px-10 lg:pt-10 lg:pb-16 xl:max-w-6xl">
      <header className="flex min-h-18 items-center gap-1 lg:min-h-11">
        <IconButton label="All groups" onClick={goHome} className="-ml-3 lg:hidden">
          <ArrowLeft className="size-5" />
        </IconButton>
        <h1 className="min-w-0 flex-1 truncate text-[17px] font-medium tracking-tight">{group.name}</h1>
        <button
          type="button"
          aria-label={`People: ${people.map((member) => member.name).join(', ')}`}
          onClick={() => openSheet('settings')}
          className="flex min-h-11 items-center rounded-full px-1"
        >
          <AvatarStack members={people} />
        </button>
        <IconButton label="Group settings" onClick={() => openSheet('settings')} className="-mr-3">
          <Settings className="size-5" strokeWidth={1.75} />
        </IconButton>
      </header>

      <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_21rem] xl:items-start xl:gap-20">
        <div className="min-w-0">
          <section aria-label="Your balance" className="pt-5">
            <p className="text-quiet">
              {balance === 0 ? 'Your balance' : balance > 0 ? 'You are owed' : 'You owe'}
            </p>
            {balance === 0 ? (
              <p className="mt-1.5 text-5xl leading-none font-medium tracking-[-0.045em]">Settled up</p>
            ) : (
              <BigMoney
                amount={Math.abs(balance)}
                currency={group.currency}
                className="mt-1.5 text-[3.25rem] leading-none lg:text-[3.5rem]"
              />
            )}
            <div className="mt-6 flex gap-2">
              <AddButton className="max-lg:hidden" />
              {people.length === 1 ? (
                <Button onClick={() => openSheet('settings')}>Add people</Button>
              ) : (
                <Button onClick={() => openSheet('settle')}>Settle up</Button>
              )}
            </div>
          </section>

          <div className="mt-9 mb-6">
            <Tabs label="Show" options={TABS} value={current} onChange={setTab} />
          </div>
          {current === 'expenses' && <ExpenseList group={group} userId={userId} />}
          {current === 'balances' && <Balances group={group} userId={userId} />}
          {current === 'totals' && <Totals group={group} memberId={me?.id ?? null} />}
        </div>

        {current !== 'balances' && (
          <aside aria-label="Balances" className="hidden pt-5 xl:block">
            <Balances group={group} userId={userId} />
          </aside>
        )}
      </div>
      <FloatingAddButton />
    </main>
  );
});
