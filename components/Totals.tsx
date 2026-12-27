'use client';

import { useMemo } from 'react';
import { categoryTotals } from '@/lib/balances';
import { categoryLabel } from '@/lib/categories';
import type { Group } from '@/lib/types';
import { CategoryTile } from './icons';
import { Card, Empty, Money, SectionTitle } from './ui';

/** The list doubles as the chart: one bar per category, all measured against the largest. */
export function Totals({ group, memberId }: { group: Group; memberId: string | null }) {
  const rows = useMemo(() => categoryTotals(group, memberId), [group, memberId]);
  const total = rows.reduce((sum, row) => sum + row.total, 0);
  const mine = rows.reduce((sum, row) => sum + row.mine, 0);
  const largest = rows[0]?.total ?? 0;

  if (total === 0) {
    return (
      <Card>
        <Empty title="Nothing spent yet" text="Spending by category shows up here once you add expenses." />
      </Card>
    );
  }
  return (
    <>
      <Card className="grid grid-cols-2 divide-x divide-line">
        <div className="px-5 py-4">
          <p className="text-sm text-quiet">Group spent</p>
          <Money
            amount={total}
            currency={group.currency}
            className="block text-2xl font-semibold tracking-tight"
          />
        </div>
        <div className="px-5 py-4">
          <p className="text-sm text-quiet">Your share</p>
          <Money
            amount={mine}
            currency={group.currency}
            className="block text-2xl font-semibold tracking-tight"
          />
        </div>
      </Card>
      <div className="mt-8">
        <SectionTitle>By category</SectionTitle>
      </div>
      <Card className="px-4 py-1.5">
        <ul>
          {rows.map((row) => (
            <li key={row.category} className="flex items-center gap-3.5 py-3">
              <CategoryTile category={row.category} />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-4">
                  <span className="min-w-0 truncate font-medium">{categoryLabel(row.category)}</span>
                  <Money amount={row.total} currency={group.currency} className="font-medium" />
                </div>
                <div aria-hidden className="mt-2 h-2">
                  <div
                    className="h-full min-w-1 rounded-r bg-ink"
                    style={{ width: `${(row.total / largest) * 100}%` }}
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
    </>
  );
}
