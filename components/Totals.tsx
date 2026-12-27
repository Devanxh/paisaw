'use client';

import { useMemo } from 'react';
import { categoryTotals } from '@/lib/balances';
import { categoryLabel } from '@/lib/categories';
import { categoryKind } from '@/lib/look';
import type { Group } from '@/lib/types';
import { CategoryTile } from './icons';
import { BigMoney, Card, Empty, Money } from './ui';

/** The list doubles as the chart: one bar per category, all measured against the largest. */
export function Totals({ group, memberId }: { group: Group; memberId: string | null }) {
  const rows = useMemo(() => categoryTotals(group, memberId), [group, memberId]);
  const total = rows.reduce((sum, row) => sum + row.total, 0);
  const mine = rows.reduce((sum, row) => sum + row.mine, 0);
  const largest = rows[0]?.total ?? 0;

  if (total === 0) {
    return (
      <Card>
        <Empty title="Nothing spent yet" text="Spending by category shows here once you add expenses." />
      </Card>
    );
  }
  return (
    <Card>
      <div className="flex gap-12">
        <Figure label="Group spent" amount={total} currency={group.currency} />
        <Figure label="Your share" amount={mine} currency={group.currency} />
      </div>
      <ul className="mt-7 space-y-5">
        {rows.map((row) => (
          <li key={row.category} className="flex items-center gap-3.5">
            <CategoryTile category={row.category} />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-4">
                <span className="min-w-0 truncate font-medium">{categoryLabel(row.category)}</span>
                <Money amount={row.total} currency={group.currency} className="font-medium" />
              </div>
              <div aria-hidden className="mt-2 h-2 rounded-full bg-sunken">
                <div
                  className="h-full min-w-1 rounded-full"
                  style={{
                    background: `var(--${categoryKind(row.category)})`,
                    width: `${(row.total / largest) * 100}%`,
                  }}
                />
              </div>
              <p className="mt-1.5 flex justify-between text-sm text-quiet">
                <span>
                  Your share <Money amount={row.mine} currency={group.currency} />
                </span>
                <span className="tabular-nums">{Math.round((row.total / total) * 100)}%</span>
              </p>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Figure({ label, amount, currency }: { label: string; amount: number; currency: string }) {
  return (
    <div>
      <p className="text-sm text-quiet">{label}</p>
      <BigMoney amount={amount} currency={currency} className="mt-1 text-3xl leading-none" />
    </div>
  );
}
