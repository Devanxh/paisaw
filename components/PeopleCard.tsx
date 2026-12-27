'use client';

import { openGroup, openSheet } from '@/client/navigate';
import type { Friend } from '@/lib/overview';
import { findMe } from '@/lib/people';
import { Avatar } from './icons';
import { balanceColor, Button, Card, Money } from './ui';

/** Who to settle with, from all your groups. */
export function PeopleCard({ friends, userId }: { friends: Friend[]; userId: string }) {
  const settle = ({ groups, member, amount }: Friend) => {
    // With several groups between you, it starts with the one that has this person's name on it.
    const group = groups.find((item) => item.members.includes(member));
    const me = group && findMe(group, userId)?.id;
    if (!me) return;
    openGroup(group.id, 'balances');
    openSheet(
      groups.length > 1 ? 'settle' : amount > 0 ? `settle.${member.id}.${me}` : `settle.${me}.${member.id}`,
    );
  };
  return (
    <Card title="People">
      {friends.length === 0 && <p className="text-quiet">Everyone is even. Nothing to pay or collect.</p>}
      <ul className="space-y-3.5">
        {friends.map((friend) => (
          <li key={friend.key} className="flex items-center gap-3">
            <Avatar member={friend.member} className="size-10" />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{friend.member.name}</span>
              <span className="block truncate text-sm text-quiet">
                {friend.groups.map((group) => group.name).join(', ')}
              </span>
            </span>
            <span className={`shrink-0 text-end ${balanceColor(friend.amount)}`}>
              <span className="block text-xs">{friend.amount > 0 ? 'owes you' : 'you owe'}</span>
              <Money
                amount={Math.abs(friend.amount)}
                currency={friend.currency}
                className="block leading-tight font-semibold"
              />
            </span>
            <Button
              size="small"
              aria-label={`Settle with ${friend.member.name}`}
              onClick={() => settle(friend)}
            >
              {friend.amount > 0 ? 'Settle' : 'Pay'}
            </Button>
          </li>
        ))}
      </ul>
    </Card>
  );
}
