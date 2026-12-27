'use client';

import { ArrowRight, Check } from 'lucide-react';
import { useMemo } from 'react';
import { openSheet } from '@/client/navigate';
import { netBalances, type Transfer, transfers } from '@/lib/balances';
import { findMe, nameOf, objectName } from '@/lib/people';
import type { Group } from '@/lib/types';
import { Avatar, hueStyle } from './icons';
import { balanceColor, Button, Card, Empty, Money, SectionTitle } from './ui';

type Props = { group: Group; userId: string };

export function Balances({ group, userId }: Props) {
  const plan = useMemo(() => transfers(group), [group]);
  const me = findMe(group, userId)?.id;
  const isMine = (item: Transfer) => item.from === me || item.to === me;
  const ordered = plan.toSorted((a, b) => Number(isMine(b)) - Number(isMine(a)));

  return (
    <>
      <SectionTitle>Who pays whom</SectionTitle>
      <Card className="divide-y divide-line">
        {plan.length === 0 && (
          <Empty
            icon={
              <span
                style={hueStyle(160)}
                className="tint flex size-14 items-center justify-center rounded-2xl"
              >
                <Check className="size-7" aria-hidden />
              </span>
            }
            title="Everyone is settled up"
            text="No one owes anything in this group."
          />
        )}
        {ordered.map((item) => (
          <Payment key={`${item.from}${item.to}`} group={group} userId={userId} me={me} item={item} />
        ))}
      </Card>
      {plan.length > 0 && (
        <p className="mt-2.5 px-1 text-sm text-pretty text-quiet">
          {group.simplify
            ? 'Simplified to the fewest payments. Everyone’s total stays the same.'
            : 'Shown as each expense was split. You can simplify debts in the group’s settings.'}
        </p>
      )}
      {plan.length > 0 && <EachPerson group={group} userId={userId} />}
    </>
  );
}

function Payment({ group, userId, me, item }: Props & { me: string | undefined; item: Transfer }) {
  const { from, to, amount } = item;
  const payer = group.members.find((member) => member.id === from);
  const receiver = group.members.find((member) => member.id === to);
  if (!payer || !receiver) return null;
  return (
    <div className="flex items-center gap-3 px-4 py-3.5">
      <span aria-hidden className="flex shrink-0 items-center gap-1 text-quiet">
        <Avatar member={payer} className="size-8 text-xs" />
        <ArrowRight className="size-3.5" />
        <Avatar member={receiver} className="size-8 text-xs" />
      </span>
      <p className="min-w-0 flex-1 leading-snug">
        <span className="block text-sm wrap-anywhere text-quiet">
          {nameOf(group, from, userId)} {from === me ? 'pay' : 'pays'} {objectName(group, to, userId)}
        </span>
        <Money
          amount={amount}
          currency={group.currency}
          className={`font-semibold ${from === me ? 'text-minus' : to === me ? 'text-plus' : ''}`}
        />
      </p>
      <Button size="small" onClick={() => openSheet(`settle.${from}.${to}`)}>
        Settle
      </Button>
    </div>
  );
}

/** One bar per person around a middle line: right for money coming back, left for money owed. */
function EachPerson({ group, userId }: Props) {
  const net = useMemo(() => netBalances(group), [group]);
  const people = group.members
    .filter((member) => !member.removed || net.get(member.id))
    .toSorted((a, b) => (net.get(b.id) ?? 0) - (net.get(a.id) ?? 0));
  const largest = Math.max(...people.map((member) => Math.abs(net.get(member.id) ?? 0)));

  return (
    <div className="mt-8">
      <SectionTitle>Each person</SectionTitle>
      <Card className="px-4 py-1.5">
        <ul>
          {people.map((member) => {
            const amount = net.get(member.id) ?? 0;
            const width = `${(Math.abs(amount) / largest) * 50}%`;
            return (
              <li key={member.id} className="py-2.5">
                <p className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0 truncate font-medium">{nameOf(group, member.id, userId)}</span>
                  <span className={`shrink-0 text-sm ${balanceColor(amount)}`}>
                    {amount === 0 ? 'settled up' : amount > 0 ? 'gets back ' : 'owes '}
                    {amount !== 0 && (
                      <Money
                        amount={Math.abs(amount)}
                        currency={group.currency}
                        className="text-base font-semibold"
                      />
                    )}
                  </span>
                </p>
                <div aria-hidden className="relative mt-1.5 h-2">
                  <span className="absolute inset-y-0 left-1/2 w-px bg-field" />
                  {amount > 0 && (
                    <span className="absolute inset-y-0 left-1/2 rounded-r bg-plus" style={{ width }} />
                  )}
                  {amount < 0 && (
                    <span className="absolute inset-y-0 right-1/2 rounded-l bg-minus" style={{ width }} />
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </Card>
    </div>
  );
}
