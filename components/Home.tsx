'use client';

import { ChevronRight, Plus } from 'lucide-react';
import { useMemo } from 'react';
import { openGroup, openSheet } from '@/client/navigate';
import { netBalances } from '@/lib/balances';
import { activeMembers, findMe } from '@/lib/people';
import type { Group, User } from '@/lib/types';
import { AccountMenu } from './AccountMenu';
import { balanceColor, Button, Card, Empty, GroupIcon, Logo, Money } from './ui';

const lastUsed = (group: Group) =>
  group.expenses.reduce((latest, expense) => (expense.updatedAt > latest ? expense.updatedAt : latest), '');

export function Home({ groups, user, signedIn }: { groups: Group[]; user: User; signedIn: boolean }) {
  const { rows, totals } = useMemo(() => {
    const list = groups
      .toSorted((a, b) => lastUsed(b).localeCompare(lastUsed(a)) || a.name.localeCompare(b.name))
      .map((group) => ({ group, balance: netBalances(group).get(findMe(group, user.id)?.id ?? '') ?? 0 }));
    const sums = new Map<string, number>();
    for (const { group, balance } of list) {
      sums.set(group.currency, (sums.get(group.currency) ?? 0) + balance);
    }
    return { rows: list, totals: [...sums].filter(([, amount]) => amount !== 0) };
  }, [groups, user.id]);

  return (
    <main className="mx-auto max-w-2xl px-4 pb-24">
      <header className="flex items-center justify-between py-4">
        <h1 className="flex items-center gap-2.5 text-lg font-semibold tracking-tight">
          <Logo className="size-8" /> Evenly
        </h1>
        <AccountMenu user={user} signedIn={signedIn} />
      </header>

      {rows.length === 0 ? (
        <Card className="mt-2">
          <Empty
            title="Start with a group"
            text="Make one for a trip, a flat or a night out, then add the people you split with."
            action={
              <Button look="primary" onClick={() => openSheet('new-group')}>
                <Plus className="size-5" aria-hidden /> New group
              </Button>
            }
          />
        </Card>
      ) : (
        <>
          <Card className="px-5 py-6">
            {totals.length === 0 && (
              <p className="text-2xl font-semibold tracking-tight">You’re all settled up</p>
            )}
            {totals.map(([currency, amount]) => (
              <div key={currency} className="not-first:mt-4">
                <p className="text-quiet">{amount > 0 ? 'Overall, you are owed' : 'Overall, you owe'}</p>
                <Money
                  amount={Math.abs(amount)}
                  currency={currency}
                  className={`text-4xl font-semibold tracking-tight ${balanceColor(amount)}`}
                />
              </div>
            ))}
          </Card>

          <div className="mt-8 mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Groups</h2>
            <Button onClick={() => openSheet('new-group')}>
              <Plus className="size-4" aria-hidden /> New group
            </Button>
          </div>
          <Card className="divide-y divide-line overflow-hidden">
            {rows.map(({ group, balance }) => (
              <button
                key={group.id}
                type="button"
                onClick={() => openGroup(group.id)}
                className="flex w-full items-center gap-3.5 px-4 py-3.5 text-left transition hover:bg-sunken/60"
              >
                <GroupIcon icon={group.icon} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{group.name}</span>
                  <span className="block truncate text-sm text-quiet">
                    {activeMembers(group)
                      .map((member) => (member.userId === user.id ? 'You' : member.name))
                      .join(', ')}
                  </span>
                </span>
                <span className={`text-right ${balanceColor(balance)}`}>
                  {balance === 0 ? (
                    <span className="text-sm">settled up</span>
                  ) : (
                    <>
                      <span className="block text-xs">{balance > 0 ? 'you are owed' : 'you owe'}</span>
                      <Money amount={Math.abs(balance)} currency={group.currency} className="font-semibold" />
                    </>
                  )}
                </span>
                <ChevronRight className="size-4 shrink-0 text-quiet" aria-hidden />
              </button>
            ))}
          </Card>
        </>
      )}
    </main>
  );
}
