'use client';

import { useMemo } from 'react';
import { openSheet } from '@/client/navigate';
import { netBalances, transfers } from '@/lib/balances';
import { nameOf } from '@/lib/people';
import type { Group } from '@/lib/types';
import { Avatar, balanceColor, Button, Card, Empty, Money } from './ui';

export function Balances({ group, userId }: { group: Group; userId: string }) {
  const net = useMemo(() => netBalances(group), [group]);
  const plan = useMemo(() => transfers(group), [group]);
  const people = group.members.filter((member) => !member.removed || net.get(member.id));
  const isMine = (memberId: string) => nameOf(group, memberId, userId) === 'You';
  const ordered = plan.toSorted(
    (a, b) => Number(isMine(b.from) || isMine(b.to)) - Number(isMine(a.from) || isMine(a.to)),
  );

  return (
    <>
      <h2 className="mb-2 px-1 text-sm font-medium text-quiet">Who pays whom</h2>
      <Card className="divide-y divide-line">
        {plan.length === 0 && (
          <Empty title="Everyone is settled up" text="No one owes anything in this group." />
        )}
        {ordered.map(({ from, to, amount }) => (
          <div key={`${from}${to}`} className="flex items-center gap-3 px-4 py-3">
            <p className="min-w-0 flex-1 wrap-anywhere">
              <span className="font-medium">{nameOf(group, from, userId)}</span>{' '}
              {isMine(from) ? 'pay' : 'pays'}{' '}
              <span className="font-medium">{isMine(to) ? 'you' : nameOf(group, to, userId)}</span>
              <Money
                amount={amount}
                currency={group.currency}
                className={`block font-semibold ${isMine(from) ? 'text-minus' : isMine(to) ? 'text-plus' : ''}`}
              />
            </p>
            <Button onClick={() => openSheet(`settle.${from}.${to}`)}>Settle</Button>
          </div>
        ))}
      </Card>
      {plan.length > 0 && (
        <p className="mt-2 px-1 text-sm text-quiet">
          {group.simplify
            ? 'Simplified to the fewest payments. Everyone’s total stays the same.'
            : 'Shown as each expense was split. You can simplify debts in the group’s settings.'}
        </p>
      )}

      <h2 className="mt-6 mb-2 px-1 text-sm font-medium text-quiet">Each person’s balance</h2>
      <Card className="divide-y divide-line">
        {people.map((member) => {
          const amount = net.get(member.id) ?? 0;
          return (
            <div key={member.id} className="flex items-center gap-3 px-4 py-3">
              <Avatar member={member} />
              <span className="min-w-0 flex-1 truncate font-medium">{nameOf(group, member.id, userId)}</span>
              <span className={`text-right text-sm ${balanceColor(amount)}`}>
                {amount === 0 ? (
                  'settled up'
                ) : (
                  <>
                    {amount > 0 ? 'gets back ' : 'owes '}
                    <Money
                      amount={Math.abs(amount)}
                      currency={group.currency}
                      className="text-base font-semibold"
                    />
                  </>
                )}
              </span>
            </div>
          );
        })}
      </Card>
    </>
  );
}
