'use client';

import { CalendarPlus } from 'lucide-react';
import { useMemo } from 'react';
import { openExpense, openSheet } from '@/client/navigate';
import { dayLabel } from '@/lib/dates';
import { upcoming } from '@/lib/insights';
import type { Group } from '@/lib/types';
import { CategoryTile } from './icons';
import { Button, Card, Money, rowClass, Rows } from './ui';

const SHOWN = 4;

/** What is added by itself next. Until something repeats, it says that things can. */
export function RepeatingCard({ groups }: { groups: Group[] }) {
  const next = useMemo(() => upcoming(groups).slice(0, SHOWN), [groups]);
  return (
    <Card
      title="Repeating"
      action={
        next.length > 0 && (
          <Button size="small" onClick={() => openSheet('repeat')}>
            Add
          </Button>
        )
      }
    >
      {next.length === 0 ? (
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-sunken text-brand-text">
            <CalendarPlus className="size-5" aria-hidden />
          </span>
          <p className="min-w-40 flex-1 text-sm text-pretty text-quiet">
            Rent, Wi-Fi or a cook: enter it once and it adds itself every week or month.
          </p>
          <Button size="small" onClick={() => openSheet('repeat')}>
            Add one
          </Button>
        </div>
      ) : (
        <Rows>
          {next.map(({ group, expense, date }) => (
            <button
              key={expense.id}
              type="button"
              onClick={() => openExpense(group.id, expense.id)}
              className={`${rowClass} hover:bg-sunken`}
            >
              <CategoryTile category={expense.category} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{expense.description}</span>
                <span className="block truncate text-sm text-quiet">
                  {dayLabel(date)}, {group.name}
                </span>
              </span>
              <Money amount={expense.amount} currency={group.currency} className="shrink-0 font-semibold" />
            </button>
          ))}
        </Rows>
      )}
    </Card>
  );
}
