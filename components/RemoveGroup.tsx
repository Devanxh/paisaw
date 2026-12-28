'use client';

import { toast } from 'sonner';
import { archive } from '@/client/groups';
import { closeSheet, goHome, openSheet } from '@/client/navigate';
import { transfers } from '@/lib/balances';
import { isArchived, myBalance } from '@/lib/overview';
import { activeMembers, nameOf, objectName } from '@/lib/people';
import type { Group, Member } from '@/lib/types';
import { Button, FormActions, Money } from './ui';
import { useSave } from './useSave';

type Props = { group: Group; userId: string };

const count = (number: number, word: string) => `${number} ${word}${number === 1 ? '' : 's'}`;

/** For the person who made the group. It goes for everyone, so it says what is lost first. */
export function DeleteGroup({ group, userId }: Props) {
  const { save, saving, error } = useSave();
  const expenses = group.expenses.filter((expense) => !expense.deleted).length;
  const others = activeMembers(group).length - 1;
  const unsettled = transfers(group);
  const canArchive = !isArchived(group, userId);

  const remove = async () => {
    if (!(await save({ type: 'group.delete', groupId: group.id }))) return;
    goHome();
    toast.success(`${group.name} is deleted`);
  };
  const putAway = async () => {
    if (await archive(group, userId)) goHome();
  };

  return (
    <div className="space-y-5">
      <p className="text-pretty">
        {expenses > 0 ? `${count(expenses, 'expense')} will be gone` : 'It will be gone'}
        {others > 0 && ` for you and ${count(others, 'other')}`}. This can’t be undone.
      </p>
      {unsettled.length > 0 && (
        <section aria-label="Not settled yet" className="rounded-2xl border border-line p-4">
          <h3 className="font-semibold">Not settled yet</h3>
          <p className="text-sm text-quiet">These are forgotten too.</p>
          <ul className="mt-3 space-y-1.5 border-t border-line pt-3">
            {unsettled.map(({ from, to, amount }) => (
              <li key={`${from}${to}`} className="flex justify-between gap-3">
                <span className="min-w-0 truncate">
                  {nameOf(group, from, userId)} {nameOf(group, from, userId) === 'You' ? 'owe' : 'owes'}{' '}
                  {objectName(group, to, userId)}
                </span>
                <Money amount={amount} currency={group.currency} className="shrink-0 font-medium" />
              </li>
            ))}
          </ul>
        </section>
      )}
      {canArchive && (
        <p className="text-sm text-pretty text-quiet">
          Only want it out of the way? Archiving moves it out of your list and keeps everything.
        </p>
      )}
      <FormActions error={error}>
        {canArchive ? (
          <Button className="flex-1" onClick={() => void putAway()}>
            Archive instead
          </Button>
        ) : (
          <Button className="flex-1" onClick={closeSheet}>
            Cancel
          </Button>
        )}
        <Button look="danger" className="flex-1" disabled={saving} onClick={() => void remove()}>
          Delete for everyone
        </Button>
      </FormActions>
    </div>
  );
}

export function LeaveGroup({ group, userId, me }: Props & { me: Member }) {
  const { save, saving, error } = useSave();
  const balance = myBalance(group, userId);

  const leave = async () => {
    if (!(await save({ type: 'member.remove', groupId: group.id, memberId: me.id }))) return;
    goHome();
    toast.success(`You left ${group.name}`);
  };

  if (balance !== 0) {
    return (
      <div className="space-y-5">
        <p className="text-pretty">
          You {balance > 0 ? 'are owed' : 'owe'}{' '}
          <Money amount={Math.abs(balance)} currency={group.currency} /> here. Settle that first, or archive
          the group to move it out of your list.
        </p>
        <FormActions error={null}>
          <Button look="primary" className="flex-1" onClick={() => openSheet('settle')}>
            Settle up
          </Button>
        </FormActions>
      </div>
    );
  }
  return (
    <div className="space-y-5">
      <p className="text-pretty">
        You will stop seeing it. The others keep it, and can send you the link to come back.
      </p>
      <FormActions error={error}>
        <Button className="flex-1" onClick={closeSheet}>
          Cancel
        </Button>
        <Button look="danger" className="flex-1" disabled={saving} onClick={() => void leave()}>
          Leave
        </Button>
      </FormActions>
    </div>
  );
}
