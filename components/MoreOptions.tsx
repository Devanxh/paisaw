'use client';

import { ChevronDown } from 'lucide-react';
import type { ReactNode } from 'react';
import { CATEGORIES, categoryLabel } from '@/lib/categories';
import { dayLabel } from '@/lib/dates';
import { hasTicks, type Typed } from '@/lib/form';
import { nameOf } from '@/lib/people';
import type { Group, Member, SplitMethod } from '@/lib/types';
import { PayerPicker, SEVERAL } from './PayerPicker';
import { SplitEditor } from './SplitEditor';
import { Field, fieldClass, selectClass } from './ui';

export type Extra = 'payer' | 'split' | 'details';

type Props = {
  group: Group;
  userId: string;
  people: Member[];
  amount: number;
  open: Extra | null;
  onOpen: (open: Extra | null) => void;
  payer: string;
  onPayer: (payer: string) => void;
  paidTyped: Typed;
  onPaidTyped: (typed: Typed) => void;
  method: SplitMethod;
  onMethod: (method: SplitMethod) => void;
  included: Set<string>;
  onIncluded: (included: Set<string>) => void;
  typed: Typed;
  onTyped: (typed: Typed) => void;
  date: string;
  onDate: (date: string) => void;
  category: string;
  onCategory: (category: string) => void;
  note: string;
  onNote: (note: string) => void;
};

const METHOD_NAMES: Record<SplitMethod, string> = {
  equal: 'Equally',
  exact: 'By amounts',
  percent: 'By percent',
  shares: 'By shares',
  adjust: 'With adjustments',
};

function splitText({ people, method, included }: Props): string {
  const count = people.filter((member) => included.has(member.id)).length;
  if (!hasTicks(method)) return METHOD_NAMES[method];
  if (count === people.length) return `${METHOD_NAMES[method]}, everyone`;
  return `${METHOD_NAMES[method]}, ${count} of ${people.length}`;
}

/** Everything that already has a good answer. Each line says what it is and opens to change it. */
export function MoreOptions(props: Props) {
  const { group, userId, open, onOpen, payer, onPayer, date, category, note } = props;
  const line = (name: Extra) => ({
    open: open === name,
    onToggle: () => onOpen(open === name ? null : name),
  });

  return (
    <div className="divide-y divide-line rounded-2xl border border-line">
      <Line
        label="Paid by"
        value={payer === SEVERAL ? 'Several people' : nameOf(group, payer, userId)}
        {...line('payer')}
      >
        <PayerPicker
          group={group}
          userId={userId}
          people={props.people}
          amount={props.amount}
          payer={payer}
          onPayer={(next) => {
            onPayer(next);
            if (next !== SEVERAL) onOpen(null);
          }}
          typed={props.paidTyped}
          onTyped={props.onPaidTyped}
        />
      </Line>
      <Line label="Split" value={splitText(props)} {...line('split')}>
        <SplitEditor {...props} />
      </Line>
      <Line
        label="Details"
        value={[dayLabel(date), category !== 'other' && categoryLabel(category), note.trim() && 'Note']
          .filter(Boolean)
          .join(', ')}
        {...line('details')}
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Date">
              <input
                type="date"
                required
                value={date}
                // Clearing the date would leave the expense without a day, so the last one stays.
                onChange={(event) => event.target.value && props.onDate(event.target.value)}
                className={fieldClass}
              />
            </Field>
            <Field label="Category">
              <select
                value={category}
                onChange={(event) => props.onCategory(event.target.value)}
                className={selectClass}
              >
                {CATEGORIES.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Note">
            <textarea
              rows={2}
              maxLength={1000}
              value={note}
              onChange={(event) => props.onNote(event.target.value)}
              className={`${fieldClass} py-2.5`}
            />
          </Field>
        </div>
      </Line>
    </div>
  );
}

type LineProps = { label: string; value: string; open: boolean; onToggle: () => void; children: ReactNode };

function Line({ label, value, open, onToggle, children }: LineProps) {
  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="flex min-h-12 w-full items-center gap-3 rounded-2xl px-4 text-start text-[15px] transition-colors hover:bg-sunken/60"
      >
        <span className="shrink-0 text-quiet">{label}</span>
        <span className="min-w-0 flex-1 truncate text-end font-medium">{value}</span>
        <ChevronDown
          aria-hidden
          className={`size-4 shrink-0 text-quiet transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {open && <div className="px-4 pt-1.5 pb-4">{children}</div>}
    </div>
  );
}
