'use client';

import { closeSheet } from '@/client/navigate';
import { discard, useStore } from '@/client/store';
import { draftFromExpense, draftFromRefused, newDraft } from '@/lib/draft';
import { activeMembers, findMe } from '@/lib/people';
import type { Group, User } from '@/lib/types';
import { ExpenseForm } from './ExpenseForm';
import { GroupSettings } from './GroupSettings';
import { NewGroup } from './NewGroup';
import { Refused } from './Refused';
import { SettleForm } from './SettleForm';
import { Sheet } from './Sheet';
import { Empty } from './ui';

type Props = { sheet: string; groups: Group[]; group: Group | undefined; user: User };

/** Shows the sheet named in the URL, such as "settings" or "expense.<id>". */
export function Sheets({ sheet, groups, group: openGroup, user }: Props) {
  const { pending } = useStore();
  const [name, first, second] = sheet.split('.');

  if (name === 'new-group') {
    return (
      <Sheet title="New group">
        <NewGroup />
      </Sheet>
    );
  }
  if (name === 'refused') {
    return (
      <Sheet title="Changes that couldn’t be saved">
        <Refused groups={groups} />
      </Sheet>
    );
  }
  if (name === 'again') {
    const item = pending.find(({ seq }) => String(seq) === first);
    const group = groups.find(({ id }) => id === item?.op.groupId);
    if (item?.op.type === 'expense.save' && group) {
      const { op, seq } = item;
      const current = group.expenses.find(({ id }) => id === op.expenseId);
      return (
        <Sheet title="Enter it again">
          <ExpenseForm
            group={group}
            userId={user.id}
            draft={draftFromRefused(op, current)}
            onSaved={() => {
              void discard(seq);
              closeSheet();
            }}
          />
        </Sheet>
      );
    }
  }

  const me = openGroup && findMe(openGroup, user.id);
  if (openGroup && me) {
    if (name === 'settings') {
      return (
        <Sheet title="Group settings">
          <GroupSettings group={openGroup} groups={groups} me={me} />
        </Sheet>
      );
    }
    if (name === 'settle') {
      return (
        <Sheet title="Settle up">
          <SettleForm group={openGroup} userId={user.id} from={first} to={second} />
        </Sheet>
      );
    }
    if (name === 'expense' && !first) {
      const people = activeMembers(openGroup).map((member) => member.id);
      return (
        <Sheet title="Add expense">
          <ExpenseForm
            group={openGroup}
            userId={user.id}
            draft={newDraft(me.id, people)}
            onSaved={closeSheet}
          />
        </Sheet>
      );
    }
    const expense = openGroup.expenses.find(({ id }) => id === first);
    if (name === 'expense' && expense && !expense.deleted) {
      return expense.kind === 'payment' ? (
        <Sheet title="Payment">
          <SettleForm group={openGroup} userId={user.id} payment={expense} />
        </Sheet>
      ) : (
        <Sheet title="Expense">
          <ExpenseForm
            group={openGroup}
            userId={user.id}
            draft={draftFromExpense(expense)}
            saved={expense}
            onSaved={closeSheet}
          />
        </Sheet>
      );
    }
  }
  return (
    <Sheet title="Not found">
      <Empty title="This isn’t here any more" text="It may have been deleted by someone in the group." />
    </Sheet>
  );
}
