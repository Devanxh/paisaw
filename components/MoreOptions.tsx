'use client';

import { ChevronDown } from 'lucide-react';
import { CATEGORIES } from '@/lib/categories';
import { dayLabel } from '@/lib/dates';
import { hasTicks, type Line, type Typed } from '@/lib/form';
import { nameOf } from '@/lib/people';
import { nextDate } from '@/lib/repeat';
import { type Group, type Member, type Repeat, REPEATS, type SplitMethod } from '@/lib/types';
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
  lines: Line[];
  onLines: (lines: Line[]) => void;
  billed: number;
  billCurrency: string;
  date: string;
  onDate: (date: string) => void;
  repeat: Repeat | null;
  onRepeat: (repeat: Repeat | null) => void;
  category: string;
  onCategory: (category: string) => void;
  note: string;
  onNote: (note: string) => void;
};

const METHOD_NAMES: Record<SplitMethod, string> = {
  equal: 'Split equally',
  exact: 'Split by amounts',
  percent: 'Split by percent',
  shares: 'Split by shares',
  adjust: 'Split with adjustments',
  items: 'Split by items',
};

export const REPEAT_NAMES: Record<Repeat, string> = { week: 'Every week', month: 'Every month' };

function splitText({ people, method, included }: Props): string {
  const count = people.filter((member) => included.has(member.id)).length;
  return !hasTicks(method) || count === people.length
    ? METHOD_NAMES[method]
    : `${METHOD_NAMES[method]}, ${count} of ${people.length}`;
}

/** Everything that already has a good answer. Each pill says the answer, and opens to change it. */
export function MoreOptions(props: Props) {
  const { group, userId, open, onOpen, payer, onPayer, date, category, note, repeat } = props;
  const pills: { name: Extra; text: string }[] = [
    { name: 'payer', text: payer === SEVERAL ? 'Several paid' : `${nameOf(group, payer, userId)} paid` },
    { name: 'split', text: splitText(props) },
    { name: 'details', text: dayLabel(date) + (repeat ? `, ${REPEAT_NAMES[repeat].toLowerCase()}` : '') },
  ];

  return (
    <div>
      <div className="flex flex-wrap gap-1.5">
        {pills.map(({ name, text }) => (
          <button
            key={name}
            type="button"
            aria-expanded={open === name}
            onClick={() => onOpen(open === name ? null : name)}
            className="flex min-h-10 max-w-full items-center gap-1 rounded-full bg-sunken pr-2 pl-3 text-sm font-medium transition-colors hover:bg-pressed aria-expanded:bg-brand aria-expanded:text-white"
          >
            <span className="truncate">{text}</span>
            <ChevronDown aria-hidden className={`size-3.5 shrink-0 ${open === name ? 'rotate-180' : ''}`} />
          </button>
        ))}
      </div>
      {open && (
        <div className="pt-4">
          {open === 'payer' && (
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
          )}
          {open === 'split' && <SplitEditor {...props} />}
          {open === 'details' && (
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
              <Field label="Repeat">
                <select
                  value={repeat ?? ''}
                  onChange={(event) =>
                    props.onRepeat(REPEATS.find((item) => item === event.target.value) ?? null)
                  }
                  className={selectClass}
                >
                  <option value="">Never</option>
                  {REPEATS.map((item) => (
                    <option key={item} value={item}>
                      {REPEAT_NAMES[item]}
                    </option>
                  ))}
                </select>
              </Field>
              {repeat && (
                <p className="-mt-2 text-sm text-quiet">
                  Adds itself again, split the same way, from{' '}
                  {dayLabel(nextDate(date, repeat, Number(date.slice(-2))))}.
                </p>
              )}
              <Field label="Note">
                <textarea
                  rows={2}
                  maxLength={1000}
                  value={note}
                  onChange={(event) => props.onNote(event.target.value)}
                  className={`${fieldClass} py-3`}
                />
              </Field>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
