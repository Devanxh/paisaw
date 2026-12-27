'use client';

import { Plus } from 'lucide-react';
import { useMemo } from 'react';
import { openGroup, openSheet } from '@/client/navigate';
import { byLastUsed, type Friend, friendBalances, latestExpenses, myBalance } from '@/lib/overview';
import type { Group, User } from '@/lib/types';
import { AccountMenu } from './AccountMenu';
import { AddButton, FloatingAddButton } from './AddButton';
import { ExpenseRow } from './ExpenseRow';
import { Avatar, GroupTile } from './icons';
import { Overall } from './Overall';
import { balanceColor, Button, Empty, Logo, Money, rowClass, Rows, SectionTitle } from './ui';

const RECENT = 5;

const balanceWords = (balance: number) =>
  balance === 0 ? 'Settled up' : balance > 0 ? 'You are owed' : 'You owe';

export function Home({ groups, user, signedIn }: { groups: Group[]; user: User; signedIn: boolean }) {
  const rows = useMemo(
    () => byLastUsed(groups).map((group) => ({ group, balance: myBalance(group, user.id) })),
    [groups, user.id],
  );
  const friends = useMemo(() => friendBalances(groups, user.id), [groups, user.id]);
  const recent = useMemo(() => latestExpenses(groups, RECENT), [groups]);

  return (
    <main className="mx-auto max-w-xl px-5 pb-32 lg:max-w-5xl lg:px-10 lg:pt-12 lg:pb-16">
      <header className="flex min-h-18 items-center justify-between lg:hidden">
        <h1 className="flex items-center gap-2.5 text-[17px] font-medium tracking-tight">
          <Logo className="size-7" /> Evenly
        </h1>
        <AccountMenu user={user} signedIn={signedIn} />
      </header>

      {rows.length === 0 ? (
        <div className="pt-[12vh]">
          <Empty
            icon={<Logo className="size-12" />}
            title="Start with a group"
            text="Make one for a trip, a flat or a night out, then add the people you split with."
            action={
              <Button look="primary" size="large" onClick={() => openSheet('new-group')}>
                New group
              </Button>
            }
          />
        </div>
      ) : (
        <>
          <div className="pt-5 lg:pt-0">
            <Overall balances={rows} />
            <div className="mt-7 flex gap-2 max-lg:hidden">
              <AddButton />
              <Button onClick={() => openSheet('new-group')}>New group</Button>
            </div>
          </div>

          {friends.length > 0 && <Friends friends={friends} />}

          <div className="mt-12 grid gap-12 lg:grid-cols-2 lg:gap-16">
            <section className="min-w-0">
              <SectionTitle
                action={
                  <Button size="small" className="lg:hidden" onClick={() => openSheet('new-group')}>
                    <Plus className="-ml-0.5 size-4" aria-hidden /> New group
                  </Button>
                }
              >
                Groups
              </SectionTitle>
              <Rows>
                {rows.map(({ group, balance }) => (
                  <button
                    key={group.id}
                    type="button"
                    onClick={() => openGroup(group.id)}
                    className={`${rowClass} hover:bg-sunken`}
                  >
                    <GroupTile icon={group.icon} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{group.name}</span>
                      <span className="block truncate text-sm text-quiet">{balanceWords(balance)}</span>
                    </span>
                    {balance !== 0 && (
                      <Money
                        amount={Math.abs(balance)}
                        currency={group.currency}
                        className={`font-medium ${balanceColor(balance)}`}
                      />
                    )}
                  </button>
                ))}
              </Rows>
            </section>

            {recent.length > 0 && (
              <section className="min-w-0">
                <SectionTitle>Recent</SectionTitle>
                <Rows>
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
                </Rows>
              </section>
            )}
          </div>
          <FloatingAddButton />
        </>
      )}
    </main>
  );
}

/** Faces with what is between you. Scrolls sideways, so it stays one line high however many there are. */
function Friends({ friends }: { friends: Friend[] }) {
  return (
    <section aria-label="People" className="mt-10">
      <ul className="no-scrollbar -mx-5 flex gap-1 overflow-x-auto px-0.5 lg:-ml-[18px] lg:px-0">
        {friends.map(({ key, member, amount, currency, groups }) => (
          <li key={key} className="shrink-0">
            <button
              type="button"
              onClick={() => groups[0] && openGroup(groups[0].id, 'balances')}
              className="flex w-22 flex-col items-center rounded-2xl px-1 py-2.5 transition-colors hover:bg-sunken"
            >
              <Avatar member={member} className="size-13 text-lg" />
              <span className="mt-2 w-full truncate text-center text-sm font-medium">{member.name}</span>
              <span className="text-xs text-quiet">{amount > 0 ? 'owes you' : 'you owe'}</span>
              <Money
                amount={Math.abs(amount)}
                currency={currency}
                className={`text-[13px] ${balanceColor(amount)}`}
              />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
