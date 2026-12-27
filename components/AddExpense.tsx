'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { closeSheet } from '@/client/navigate';
import { type Draft, newDraft } from '@/lib/draft';
import { activeMembers, findMe } from '@/lib/people';
import type { Group } from '@/lib/types';
import { ExpenseForm } from './ExpenseForm';

type Props = { groups: Group[]; group: Group; userId: string; canSwitch: boolean };

/** A new expense. From the home screen you can also choose which group it goes in. */
export function AddExpense({ groups, group: first, userId, canSwitch }: Props) {
  const [groupId, setGroupId] = useState(first.id);
  const [kept, setKept] = useState<Partial<Draft>>({});
  const group = groups.find((item) => item.id === groupId) ?? first;
  const me = findMe(group, userId)?.id ?? '';
  const people = activeMembers(group).map((member) => member.id);

  return (
    <ExpenseForm
      key={group.id}
      group={group}
      userId={userId}
      draft={{ ...newDraft(me, people), ...kept }}
      switcher={
        canSwitch && groups.length > 1
          ? {
              groups,
              onSwitch: (id, typed) => {
                setKept(typed);
                setGroupId(id);
              },
            }
          : undefined
      }
      onSaved={() => {
        closeSheet();
        toast.success(canSwitch ? `Added to ${group.name}` : 'Expense added');
      }}
    />
  );
}
