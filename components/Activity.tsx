'use client';

import { SendHorizontal, X } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { categoryLabel } from '@/lib/categories';
import { dayLabel } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import { nameOf } from '@/lib/people';
import type { Change, Expense, ExpenseEvent, Group } from '@/lib/types';
import { Avatar } from './icons';
import { fieldClass, IconButton, Problem } from './ui';
import { useSave } from './useSave';

const dateTime = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

const FIELD_NAMES: Record<Change['field'], string> = {
  description: 'the name',
  amount: 'the amount',
  date: 'the date',
  category: 'the category',
  payers: 'who paid',
  split: 'the split',
  repeat: 'how it repeats',
  note: 'the note',
};

function valueText(field: Change['field'], value: string | number, currency: string): string {
  if (field === 'amount') return formatMoney(Number(value), currency);
  if (field === 'date') return dayLabel(String(value));
  return field === 'category' ? categoryLabel(String(value)) : `“${value}”`;
}

function changeText({ field, from, to }: Change, currency: string): string {
  if (from === undefined || to === undefined) return FIELD_NAMES[field];
  return `${FIELD_NAMES[field]} from ${valueText(field, from, currency)} to ${valueText(field, to, currency)}`;
}

const listFormat = new Intl.ListFormat('en-IN', { type: 'conjunction' });

function eventText(event: ExpenseEvent, currency: string): string {
  if (event.kind === 'comment') return event.text;
  if (event.kind === 'edit') {
    return `changed ${listFormat.format(event.changes.map((change) => changeText(change, currency)))}`;
  }
  return event.kind === 'delete' ? 'deleted this' : 'brought this back';
}

type Props = { group: Group; userId: string; expense: Expense };

/** Everything that happened to an expense, with comments in between, oldest first. */
export function Activity({ group, userId, expense }: Props) {
  const [text, setText] = useState('');
  const { save, saving, error } = useSave();
  const target = { groupId: group.id, expenseId: expense.id };

  const send = async (event: FormEvent) => {
    event.preventDefault();
    if (!text.trim()) return;
    if (await save({ type: 'comment.add', ...target, text: text.trim() })) setText('');
  };

  return (
    <section aria-label="Comments and history">
      <ul className="space-y-3 text-sm">
        <li className="text-quiet">
          {nameOf(group, expense.createdBy, userId)} added this,{' '}
          {dateTime.format(new Date(expense.createdAt))}
        </li>
        {expense.events.map((event) => {
          const name = nameOf(group, event.memberId, userId);
          const when = dateTime.format(new Date(event.at));
          if (event.kind !== 'comment') {
            return (
              <li key={event.id} className="text-pretty text-quiet wrap-anywhere">
                {name} {eventText(event, group.currency)}, {when}
              </li>
            );
          }
          const member = group.members.find((item) => item.id === event.memberId);
          return (
            <li key={event.id} className="flex items-start gap-2.5">
              {member && <Avatar member={member} className="size-7 text-xs" />}
              <div className="min-w-0 rounded-2xl rounded-tl-md bg-sunken px-3.5 py-2">
                <p className="text-xs text-quiet">
                  {name}, {when}
                </p>
                <p className="mt-0.5 text-[15px] whitespace-pre-wrap wrap-anywhere">{event.text}</p>
              </div>
              {name === 'You' && (
                <IconButton
                  label="Delete your comment"
                  disabled={saving}
                  onClick={() => void save({ type: 'comment.delete', ...target, commentId: event.id })}
                  className="size-8"
                >
                  <X className="size-3.5" />
                </IconButton>
              )}
            </li>
          );
        })}
      </ul>
      <form onSubmit={(event) => void send(event)} className="mt-4 flex gap-2">
        <input
          aria-label="Comment"
          placeholder="Add a comment"
          autoComplete="off"
          maxLength={500}
          value={text}
          onChange={(event) => setText(event.target.value)}
          className={fieldClass}
        />
        <IconButton
          label="Send comment"
          type="submit"
          disabled={saving || !text.trim()}
          className="size-12 bg-sunken"
        >
          <SendHorizontal className="size-5" />
        </IconButton>
      </form>
      {error && <Problem>{error}</Problem>}
    </section>
  );
}
