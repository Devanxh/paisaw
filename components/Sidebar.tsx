'use client';

import { Archive, House, Plus } from 'lucide-react';
import { memo, type ReactNode } from 'react';
import { goHome, openGroup, openSheet } from '@/client/navigate';
import { APP_NAME } from '@/lib/brand';
import { byLastUsed, isArchived, myBalance } from '@/lib/overview';
import type { Group, User } from '@/lib/types';
import { AccountMenu } from './AccountMenu';
import { GroupTile } from './icons';
import { balanceColor, IconButton, Logo, Money } from './ui';

type Props = { groups: Group[]; user: User; signedIn: boolean; currentId: string | null };

/** Only on wide screens. Phones have the same things on the home screen. */
export const Sidebar = memo(function Sidebar({ groups, user, signedIn, currentId }: Props) {
  const listed = byLastUsed(groups.filter((group) => !isArchived(group, user.id)));
  const archived = groups.length - listed.length;
  return (
    <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line bg-side px-3 py-5 lg:flex">
      <p className="flex items-center gap-2.5 px-2.5 font-display text-xl font-semibold tracking-[-0.01em]">
        <Logo className="size-7" /> {APP_NAME}
      </p>
      <nav aria-label="Main" className="mt-7 flex min-h-0 flex-1 flex-col">
        <Item current={currentId === null} onClick={goHome}>
          <House className="mx-1 size-5 shrink-0" aria-hidden /> Home
        </Item>
        <div className="mt-6 flex items-center justify-between pl-2.5">
          <h2 className="text-[13px] text-quiet">Groups</h2>
          <IconButton label="New group" onClick={() => openSheet('new-group')} className="size-9">
            <Plus className="size-4" />
          </IconButton>
        </div>
        <div className="-mx-1 min-h-0 flex-1 space-y-0.5 overflow-y-auto overscroll-contain px-1 pt-1">
          {listed.map((group) => {
            const balance = myBalance(group, user.id);
            return (
              <Item key={group.id} current={group.id === currentId} onClick={() => openGroup(group.id)}>
                <GroupTile icon={group.icon} size="small" />
                <span className="min-w-0 flex-1 truncate">{group.name}</span>
                {balance !== 0 && (
                  <span
                    title={balance > 0 ? 'You are owed' : 'You owe'}
                    className={`text-[13px] ${balanceColor(balance)}`}
                  >
                    {balance > 0 && '+'}
                    <Money amount={balance} currency={group.currency} />
                  </span>
                )}
              </Item>
            );
          })}
          {archived > 0 && (
            <Item current={false} onClick={() => openSheet('archived')}>
              <Archive className="mx-1 size-5 shrink-0 text-quiet" aria-hidden />
              <span className="flex-1 text-quiet">Archived</span>
              <span className="text-[13px] text-quiet">{archived}</span>
            </Item>
          )}
        </div>
      </nav>
      <AccountMenu user={user} signedIn={signedIn} showName />
    </aside>
  );
});

function Item({
  current,
  onClick,
  children,
}: {
  current: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-current={current ? 'page' : undefined}
      onClick={onClick}
      className="flex min-h-11 w-full items-center gap-2.5 rounded-xl px-2.5 text-start text-sm transition-colors hover:bg-sunken aria-[current=page]:bg-sunken aria-[current=page]:font-semibold"
    >
      {children}
    </button>
  );
}
