'use client';

import { hasTicks, leftToSplit, type Line, readEntries, readLines, type Typed } from '@/lib/form';
import { currencySymbol } from '@/lib/money';
import { nameOf } from '@/lib/people';
import { itemEntries, RuleError, splitAmount } from '@/lib/split';
import type { Group, Member, SplitMethod } from '@/lib/types';
import { ItemsEditor } from './ItemsEditor';
import { fieldClass, Money, Segmented } from './ui';

const METHODS: { value: SplitMethod; label: string; help: string }[] = [
  { value: 'equal', label: 'Equally', help: 'Everyone ticked pays the same.' },
  { value: 'exact', label: 'Amounts', help: 'Enter what each person owes.' },
  { value: 'percent', label: 'Percent', help: 'Enter each person’s percentage.' },
  { value: 'shares', label: 'Shares', help: 'Enter a ratio, such as 2 for a couple and 1 for a single.' },
  {
    value: 'adjust',
    label: 'Adjust',
    help: 'Enter what someone owes on top of an equal split, or a minus for less.',
  },
  { value: 'items', label: 'Items', help: 'Type or scan the bill, then tap who had what.' },
];

type Props = {
  group: Group;
  userId: string;
  people: Member[];
  amount: number;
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
};

function preview({ people, amount, method, included, typed, group, lines, billCurrency }: Props) {
  const ids = people.map((member) => member.id);
  try {
    const entries =
      method === 'items'
        ? itemEntries(amount, readLines(lines, billCurrency))
        : readEntries(method, ids, included, typed, group.currency);
    const left = leftToSplit(method, amount, entries, group.currency);
    try {
      const owed = amount > 0 ? splitAmount(amount, method, entries) : [];
      return { owed: new Map(entries.map((entry, index) => [entry.memberId, owed[index] ?? 0])), left };
    } catch (problem) {
      if (!(problem instanceof RuleError)) throw problem;
      return { owed: new Map<string, number>(), left: left ?? problem.message };
    }
  } catch (problem) {
    if (!(problem instanceof RuleError)) throw problem;
    return { owed: new Map<string, number>(), left: problem.message };
  }
}

export function SplitEditor(props: Props) {
  const { group, userId, people, amount, method, onMethod, included, onIncluded, typed, onTyped } = props;
  const { owed, left } = preview(props);
  const ticks = hasTicks(method);
  const units = { percent: '%', shares: '×', equal: '', exact: '', adjust: '', items: '' };
  const unit = units[method] || currencySymbol(group.currency);

  const toggle = (id: string) => {
    const next = new Set(included);
    if (!next.delete(id)) next.add(id);
    onIncluded(next);
  };

  return (
    <div>
      <Segmented label="How to split" options={METHODS} value={method} onChange={onMethod} />
      <p className="mt-2 text-sm text-quiet">{METHODS.find((item) => item.value === method)?.help}</p>

      {method === 'items' && (
        <ItemsEditor
          group={group}
          userId={userId}
          people={people}
          lines={props.lines}
          onLines={props.onLines}
          currency={props.billCurrency}
          total={props.billed}
        />
      )}

      <div className={method === 'items' ? 'mt-4 border-t border-line pt-2' : 'mt-2'}>
        {people.map((member) => {
          const name = nameOf(group, member.id, userId);
          const active = !ticks || included.has(member.id);
          return (
            <div key={member.id} className="flex min-h-13 items-center gap-3">
              {ticks ? (
                <label className="flex min-h-11 min-w-0 flex-1 items-center gap-3">
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={() => toggle(member.id)}
                    className="tick"
                  />
                  <span className={`truncate ${active ? '' : 'text-quiet'}`}>{name}</span>
                </label>
              ) : (
                <span className="min-w-0 flex-1 truncate">{name}</span>
              )}
              {method !== 'equal' && method !== 'items' && active && (
                <span className="flex w-28 items-center gap-1.5">
                  <span className="text-sm text-quiet">{unit}</span>
                  <input
                    aria-label={`${name}: ${METHODS.find((item) => item.value === method)?.label}`}
                    // The number pad on iPhones has no minus sign, which an adjustment may need.
                    inputMode={method === 'adjust' ? 'text' : 'decimal'}
                    autoComplete="off"
                    placeholder="0"
                    value={typed[member.id] ?? ''}
                    onChange={(event) => onTyped({ ...typed, [member.id]: event.target.value })}
                    className={`${fieldClass} text-right tabular-nums`}
                  />
                </span>
              )}
              {method !== 'exact' && owed.size > 0 && amount > 0 && (
                <Money
                  amount={owed.get(member.id) ?? 0}
                  currency={group.currency}
                  className="min-w-20 text-right text-quiet"
                />
              )}
            </div>
          );
        })}
        {left && (
          <p aria-live="polite" className="pt-1.5 text-right text-sm font-medium">
            {left}
          </p>
        )}
      </div>
    </div>
  );
}
