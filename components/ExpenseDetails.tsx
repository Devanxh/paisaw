'use client';

import { Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { closeSheet, openSheet } from '@/client/navigate';
import { categoryLabel } from '@/lib/categories';
import { dayLabel } from '@/lib/dates';
import { nameOf, objectName } from '@/lib/people';
import type { Expense, Group } from '@/lib/types';
import { Avatar, CategoryTile } from './icons';
import { Button, FormActions, Money } from './ui';
import { useSave } from './useSave';

const dateTime = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

/** Who paid and who owes what, before any thought of editing. */
export function ExpenseDetails({
  group,
  userId,
  expense,
}: {
  group: Group;
  userId: string;
  expense: Expense;
}) {
  const { save, saving, error } = useSave();
  const { currency } = group;

  const remove = async () => {
    const target = { groupId: group.id, expenseId: expense.id };
    if (!(await save({ type: 'expense.delete', ...target, baseRev: expense.rev }))) return;
    closeSheet();
    toast('Expense deleted', {
      action: {
        label: 'Undo',
        onClick: () => void save({ type: 'expense.restore', ...target, baseRev: expense.rev + 1 }),
      },
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-4">
        <CategoryTile category={expense.category} size="large" />
        <div className="min-w-0 flex-1">
          <h3 className="text-lg leading-snug font-medium wrap-anywhere">{expense.description}</h3>
          <Money
            amount={expense.amount}
            currency={currency}
            className="block text-4xl leading-tight font-semibold tracking-tight"
          />
          <p className="mt-1 text-sm text-quiet">
            {dayLabel(expense.date)} · {categoryLabel(expense.category)}
          </p>
        </div>
      </div>

      <ul className="divide-y divide-line rounded-2xl border border-line">
        {expense.shares.map(({ memberId, paid, owed }) => {
          const member = group.members.find((item) => item.id === memberId);
          return (
            <li key={memberId} className="flex items-center gap-3 px-4 py-3">
              {member && <Avatar member={member} />}
              <span className="min-w-0 flex-1 truncate font-medium">{nameOf(group, memberId, userId)}</span>
              <span className="shrink-0 text-end text-sm leading-relaxed">
                {paid > 0 && (
                  <span className="block font-medium">
                    paid <Money amount={paid} currency={currency} />
                  </span>
                )}
                {owed > 0 && (
                  <span className="block text-quiet">
                    share <Money amount={owed} currency={currency} />
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ul>

      {expense.note && <p className="rounded-2xl bg-sunken px-4 py-3 whitespace-pre-wrap">{expense.note}</p>}

      <p className="text-sm text-quiet">
        Added by {objectName(group, expense.createdBy, userId)},{' '}
        {dateTime.format(new Date(expense.createdAt))}
        {expense.rev > 1 && (
          <>
            <br />
            Last changed by {objectName(group, expense.updatedBy, userId)},{' '}
            {dateTime.format(new Date(expense.updatedAt))}
          </>
        )}
      </p>

      <FormActions error={error}>
        <Button look="danger" disabled={saving} onClick={() => void remove()}>
          <Trash2 className="size-4" aria-hidden /> Delete
        </Button>
        <Button className="flex-1" onClick={() => openSheet(`edit.${expense.id}`)}>
          <Pencil className="size-4" aria-hidden /> Edit
        </Button>
      </FormActions>
    </div>
  );
}
