'use client';

import { ChevronRight, Plus } from 'lucide-react';
import { useMemo } from 'react';
import { openGroup, openSheet } from '@/client/navigate';
import { byLastUsed, friendBalances, latestExpenses, myBalance } from '@/lib/overview';
import { activeMembers } from '@/lib/people';
import type { Group, User } from '@/lib/types';
import { AccountMenu } from './AccountMenu';
import { AddButton, FloatingAddButton } from './AddButton';
import { ExpenseRow } from './ExpenseRow';
import { Avatar, GroupTile } from './icons';
import { Overall } from './Overall';
import { balanceColor, Button, Card, Empty, Logo, Money, SectionTitle } from './ui';

const RECENT = 5;

export function Home({ groups, user, signedIn }: { groups: Group[]; user: User; signedIn: boolean }) {
  const rows = useMemo(
    () => byLastUsed(groups).map((group) => ({ group, balance: myBalance(group, user.id) })),
    [groups, user.id],
  );
  const friends = useMemo(() => friendBalances(groups, user.id), [groups, user.id]);
  const recent = useMemo(() => latestExpenses(groups, RECENT), [groups]);

  return (
    <main className="mx-auto max-w-2xl px-4 pb-32 lg:max-w-5xl lg:px-8 lg:pb-12">
      <header className="flex min-h-16 items-center justify-between lg:min-h-24">
        <h1 className="flex items-center gap-2.5 text-lg font-semibold tracking-tight lg:text-2xl">
          <Logo className="size-8 lg:hidden" />
          <span className="lg:hidden">Evenly</span>
          <span className="hidden lg:inline">Overview</span>
        </h1>
        <div className="lg:hidden">
          <AccountMenu user={user} signedIn={signedIn} />
        </div>
        {rows.length > 0 && <AddButton className="max-lg:hidden" />}
      </header>

      {rows.length === 0 ? (
        <Card className="mt-2">
          <Empty
            icon={<Logo className="size-14" />}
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
          <Overall balances={rows} />
          <div className="mt-8 grid gap-8 lg:grid-cols-2">
            <section className="min-w-0">
              <SectionTitle
                action={
                  <Button look="quiet" size="small" onClick={() => openSheet('new-group')}>
                    <Plus className="size-4" aria-hidden /> New group
                  </Button>
                }
              >
                Groups
              </SectionTitle>
              <Card className="divide-y divide-line overflow-hidden">
                {rows.map(({ group, balance }) => (
                  <button
                    key={group.id}
                    type="button"
                    onClick={() => openGroup(group.id)}
                    className="flex w-full items-center gap-3 px-4 py-3.5 text-start transition-colors hover:bg-sunken/60"
                  >
                    <GroupTile icon={group.icon} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{group.name}</span>
                      <span className="block truncate text-sm text-quiet">
                        {activeMembers(group)
                          .map((member) => (member.userId === user.id ? 'You' : member.name))
                          .join(', ')}
                      </span>
                    </span>
                    <BalanceText amount={balance} currency={group.currency} />
                    <ChevronRight className="size-4 shrink-0 text-quiet" aria-hidden />
                  </button>
                ))}
              </Card>
            </section>

            {friends.length > 0 && (
              <section className="min-w-0">
                <SectionTitle>People</SectionTitle>
                <Card className="divide-y divide-line overflow-hidden">
                  {friends.map((friend) => (
                    <button
                      key={friend.key}
                      type="button"
                      onClick={() => friend.groups[0] && openGroup(friend.groups[0].id, 'balances')}
                      className="flex w-full items-center gap-3 px-4 py-3.5 text-start transition-colors hover:bg-sunken/60"
                    >
                      <Avatar member={friend.member} className="size-10" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{friend.member.name}</span>
                        <span className="block truncate text-sm text-quiet">
                          {friend.groups.map((group) => group.name).join(', ')}
                        </span>
                      </span>
                      <BalanceText amount={friend.amount} currency={friend.currency} owedWords="owes you" />
                    </button>
                  ))}
                </Card>
              </section>
            )}

            {recent.length > 0 && (
              <section className="min-w-0 lg:col-span-2">
                <SectionTitle>Recent</SectionTitle>
                <Card className="divide-y divide-line overflow-hidden">
                  {recent.map(({ group, expense }) => (
                    <ExpenseRow
                      key={expense.id}
                      expense={expense}
                      group={group}
                      userId={user.id}
                      showGroup
                      onOpen={() => {
                        openGroup(group.id);
                        openSheet(`expense.${expense.id}`);
                      }}
                    />
                  ))}
                </Card>
              </section>
            )}
          </div>
          <FloatingAddButton />
        </>
      )}
    </main>
  );
}

type BalanceTextProps = { amount: number; currency: string; owedWords?: string };

function BalanceText({ amount, currency, owedWords = 'you are owed' }: BalanceTextProps) {
  if (amount === 0) return <span className="shrink-0 text-sm text-quiet">settled up</span>;
  return (
    <span className={`shrink-0 text-end ${balanceColor(amount)}`}>
      <span className="block text-xs">{amount > 0 ? owedWords : 'you owe'}</span>
      <Money amount={Math.abs(amount)} currency={currency} className="font-semibold" />
    </span>
  );
}
