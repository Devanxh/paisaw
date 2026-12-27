'use client';

import { useMemo, useState } from 'react';
import { type Month, monthlySpending } from '@/lib/insights';
import type { Group } from '@/lib/types';
import { BigMoney, Card, Money } from './ui';
import { useToday } from './useToday';

const MONTHS = 6;

const format = (month: 'short' | 'long') => new Intl.DateTimeFormat('en-IN', { month, timeZone: 'UTC' });
const shortName = format('short');
const longName = format('long');

type Props = { groups: Group[]; userId: string; currency: string };

/** Your share of what was spent. Choosing a month shows what it went on. */
export function SpendingCard({ groups, userId, currency }: Props) {
  const day = useToday();
  const months = useMemo(
    () => monthlySpending(groups, userId, currency, day, MONTHS),
    [groups, userId, currency, day],
  );
  const [chosen, setChosen] = useState<string | null>(null);
  const index = Math.max(0, chosen ? months.findIndex((month) => month.id === chosen) : MONTHS - 1);
  const month = months[index];
  if (!month) return null;
  const before = months[index - 1];
  const largest = Math.max(...months.map((item) => item.total));

  return (
    <Card title="Your spending" className="@container">
      <div className="grid gap-x-10 gap-y-5 @md:grid-cols-[minmax(0,1fr)_auto]">
        <div className="min-w-0">
          <BigMoney amount={month.total} currency={currency} className="text-4xl leading-tight" />
          <p className="text-sm text-quiet">
            in {longName.format(new Date(month.id))}
            {before && before.total > 0 && month.total > 0 && (
              <Change now={month.total} before={before} currency={currency} />
            )}
          </p>
          <Kinds month={month} currency={currency} />
        </div>
        <div
          role="group"
          aria-label="Month"
          className="flex min-h-32 justify-between @md:min-h-40 @md:gap-1.5"
        >
          {months.map(({ id, total }) => (
            <button
              key={id}
              type="button"
              aria-pressed={id === month.id}
              onClick={() => setChosen(id)}
              className="group flex w-10 flex-col items-center gap-1.5 rounded-lg text-xs text-quiet aria-pressed:font-semibold aria-pressed:text-ink"
            >
              <span
                aria-hidden
                className="flex w-6 flex-1 items-end rounded-md bg-sunken transition-colors group-hover:bg-pressed"
              >
                {total > 0 && (
                  <span
                    className="min-h-1.5 w-full rounded-md bg-brand opacity-45 group-aria-pressed:opacity-100"
                    style={{ height: `${(total / largest) * 100}%` }}
                  />
                )}
              </span>
              {shortName.format(new Date(id))}
              <span className="sr-only">
                <Money amount={total} currency={currency} />
              </span>
            </button>
          ))}
        </div>
      </div>
    </Card>
  );
}

function Change({ now, before, currency }: { now: number; before: Month; currency: string }) {
  const change = now - before.total;
  if (change === 0) return ', the same as the month before';
  return (
    <>
      , <Money amount={Math.abs(change)} currency={currency} /> {change > 0 ? 'more' : 'less'} than{' '}
      {longName.format(new Date(before.id))}
    </>
  );
}

function Kinds({ month, currency }: { month: Month; currency: string }) {
  if (month.kinds.length === 0) {
    return (
      <p className="mt-5 rounded-xl bg-sunken px-4 py-3 text-sm text-quiet">Nothing spent this month.</p>
    );
  }
  return (
    <>
      <div aria-hidden className="mt-5 flex h-3 gap-0.5">
        {month.kinds.map(({ id, total }) => (
          <span
            key={id}
            className="min-w-1 rounded-full"
            style={{ flexGrow: total, flexBasis: 0, background: `var(--${id})` }}
          />
        ))}
      </div>
      <ul className="mt-3.5 space-y-2 text-sm">
        {month.kinds.map(({ id, label, total }) => (
          <li key={id} className="flex items-center gap-2">
            <span aria-hidden className="size-2.5 rounded-full" style={{ background: `var(--${id})` }} />
            <span className="min-w-0 flex-1 truncate">{label}</span>
            <Money amount={total} currency={currency} className="font-semibold" />
          </li>
        ))}
      </ul>
    </>
  );
}
