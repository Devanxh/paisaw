'use client';

import { ArrowLeft, HandCoins, Settings, UserPlus } from 'lucide-react';
import { memo, useMemo } from 'react';
import { goHome, openSheet, setTab } from '@/client/navigate';
import { groupHue } from '@/lib/look';
import { myBalance } from '@/lib/overview';
import { activeMembers, findMe } from '@/lib/people';
import type { Group } from '@/lib/types';
import { AddButton, FloatingAddButton } from './AddButton';
import { Balances } from './Balances';
import { ExpenseList } from './ExpenseList';
import { AvatarStack, GroupTile, hueStyle } from './icons';
import { Totals } from './Totals';
import { Button, IconButton, Money, Segmented } from './ui';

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
    <main className="mx-auto max-w-2xl px-4 pb-32 lg:px-8 lg:pb-12 xl:max-w-6xl">
      <header className="flex min-h-16 items-center gap-1 lg:min-h-24 lg:gap-3">
        <IconButton label="All groups" onClick={goHome} className="-ml-2.5 lg:hidden">
          <ArrowLeft className="size-5" />
        </IconButton>
        <GroupTile icon={group.icon} size="small" />
        <h1 className="ml-1.5 min-w-0 flex-1 truncate text-lg font-semibold tracking-tight lg:text-2xl">
          {group.name}
        </h1>
        <IconButton
          label="Group settings and people"
          onClick={() => openSheet('settings')}
          className="-mr-2.5 lg:mr-0"
        >
          <Settings className="size-5" />
        </IconButton>
        <AddButton className="max-lg:hidden" />
      </header>

      <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-start xl:gap-8">
        <div className="min-w-0">
          <section
            aria-label="Your balance"
            style={hueStyle(groupHue(group.icon))}
            className="deep rounded-3xl px-6 py-6 text-on-panel [--around:oklch(0.32_0.065_var(--hue))]"
          >
            <p className="text-white/80">
              {balance === 0 ? 'Your balance' : balance > 0 ? 'You are owed' : 'You owe'}
            </p>
            {balance === 0 ? (
              <p className="mt-1 text-4xl leading-[1.1] font-semibold tracking-tight">Settled up</p>
            ) : (
              <Money
                amount={Math.abs(balance)}
                currency={group.currency}
                className={`mt-1 block text-4xl leading-[1.1] font-semibold tracking-tight ${balance > 0 ? 'text-panel-plus' : 'text-panel-minus'}`}
              />
            )}
            <div className="mt-6 flex items-center justify-between gap-4">
              <AvatarStack members={people} />
              {people.length === 1 ? (
                <Button look="panel" onClick={() => openSheet('settings')}>
                  <UserPlus className="size-4" aria-hidden /> Add people
                </Button>
              ) : (
                <Button look="panel" onClick={() => openSheet('settle')}>
                  <HandCoins className="size-4" aria-hidden /> Settle up
                </Button>
              )}
            </div>
          </section>

          <div className="mt-5 mb-5">
            <Segmented label="Show" options={[...TABS]} value={current} onChange={setTab} />
          </div>
          {current === 'expenses' && <ExpenseList group={group} userId={userId} />}
          {current === 'balances' && <Balances group={group} userId={userId} />}
          {current === 'totals' && <Totals group={group} memberId={me?.id ?? null} />}
        </div>

        {current !== 'balances' && (
          <aside aria-label="Balances" className="hidden xl:block">
            <Balances group={group} userId={userId} />
          </aside>
        )}
      </div>
      <FloatingAddButton />
    </main>
  );
});
