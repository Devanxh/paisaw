'use client';

import { Plus, X } from 'lucide-react';
import { type Line, linesTotal, newLine } from '@/lib/form';
import { nameOf } from '@/lib/people';
import type { Group, Member } from '@/lib/types';
import { Avatar } from './icons';
import { Button, fieldClass, IconButton, Money } from './ui';

type Props = {
  group: Group;
  userId: string;
  people: Member[];
  lines: Line[];
  onLines: (lines: Line[]) => void;
  /** What the prices are in, and the bill's total in the same currency. */
  currency: string;
  total: number;
};

/** The bill line by line, with who had what. Everyone is on a new line until someone is taken off. */
export function ItemsEditor({ group, userId, people, lines, onLines, currency, total }: Props) {
  const everyone = people.filter((member) => !member.removed).map((member) => member.id);
  const update = (key: string, change: Partial<Line>) =>
    onLines(lines.map((line) => (line.key === key ? { ...line, ...change } : line)));
  const listed = linesTotal(lines, currency);
  const rest = total - listed;

  return (
    <div>
      <ul className="divide-y divide-line">
        {lines.map((line, index) => (
          <li key={line.key} className="py-3">
            <div className="flex items-center gap-2">
              <input
                aria-label={`Item ${index + 1}`}
                placeholder="Paneer tikka"
                autoComplete="off"
                maxLength={80}
                value={line.name}
                onChange={(event) => update(line.key, { name: event.target.value })}
                className={`${fieldClass} flex-1`}
              />
              <input
                aria-label={`Price of item ${index + 1}`}
                placeholder="0"
                inputMode="decimal"
                autoComplete="off"
                value={line.price}
                onChange={(event) => update(line.key, { price: event.target.value })}
                className={`${fieldClass} w-24! text-right tabular-nums`}
              />
              <IconButton
                label={`Remove item ${index + 1}`}
                onClick={() => onLines(lines.filter((item) => item.key !== line.key))}
                className="-mr-3"
              >
                <X className="size-4" />
              </IconButton>
            </div>
            <div
              role="group"
              aria-label={`Who had ${line.name || `item ${index + 1}`}`}
              className="mt-2 flex flex-wrap gap-1.5"
            >
              {people.map((member) => {
                const on = line.memberIds.includes(member.id);
                return (
                  <button
                    key={member.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() =>
                      update(line.key, {
                        memberIds: on
                          ? line.memberIds.filter((id) => id !== member.id)
                          : [...line.memberIds, member.id],
                      })
                    }
                    className="flex min-h-9 max-w-full items-center gap-1.5 rounded-full border border-line py-1 pr-3 pl-1 text-sm text-quiet transition-colors hover:bg-sunken aria-pressed:border-brand aria-pressed:text-ink [&:not([aria-pressed=true])>:first-child]:grayscale"
                  >
                    <Avatar member={member} className="size-6 text-[11px]" />
                    <span className="truncate">{nameOf(group, member.id, userId)}</span>
                  </button>
                );
              })}
            </div>
          </li>
        ))}
      </ul>
      <Button size="small" className="mt-1" onClick={() => onLines([...lines, newLine(everyone)])}>
        <Plus className="size-4" aria-hidden /> Add item
      </Button>
      {listed > 0 && rest !== 0 && (
        <p aria-live="polite" className="mt-3 text-sm text-pretty text-quiet">
          <Money amount={Math.abs(rest)} currency={currency} className="font-medium text-ink" />{' '}
          {rest > 0 ? 'more than the items: tax, tip and the like.' : 'less than the items: a discount.'} It
          is shared in proportion to what each person had.
        </p>
      )}
    </div>
  );
}
