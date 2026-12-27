import { categoryKind, type Kind, KINDS } from './look.ts';
import { findMe } from './people.ts';
import { nextDate } from './repeat.ts';
import type { Expense, Group } from './types.ts';

export type Month = {
  /** YYYY-MM */
  id: string;
  total: number;
  kinds: { id: Kind; label: string; total: number }[];
};

/** The currency most of your expenses are in. A chart can only add up one. */
export function mainCurrency(groups: Group[]): string {
  const counts = new Map<string, number>();
  for (const { currency, expenses } of groups) {
    counts.set(currency, (counts.get(currency) ?? 0) + expenses.length + 1);
  }
  return [...counts].toSorted((a, b) => b[1] - a[1])[0]?.[0] ?? 'INR';
}

function lastMonths(today: string, count: number): string[] {
  const [year = 0, month = 1] = today.split('-').map(Number);
  return Array.from({ length: count }, (_, index) =>
    new Date(Date.UTC(year, month - count + index, 1)).toISOString().slice(0, 7),
  );
}

/** Your own share of what was spent, by month and by kind, oldest month first. */
export function monthlySpending(
  groups: Group[],
  userId: string,
  currency: string,
  today: string,
  count: number,
): Month[] {
  const spent = new Map(lastMonths(today, count).map((id) => [id, new Map<Kind, number>()]));
  for (const group of groups) {
    const me = findMe(group, userId)?.id;
    if (group.currency !== currency) continue;
    for (const { kind, deleted, date, category, shares } of group.expenses) {
      const month = spent.get(date.slice(0, 7));
      const mine = shares.find((share) => share.memberId === me)?.owed ?? 0;
      if (kind === 'payment' || deleted || !month || mine === 0) continue;
      const id = categoryKind(category);
      month.set(id, (month.get(id) ?? 0) + mine);
    }
  }
  return [...spent].map(([id, totals]) => ({
    id,
    total: [...totals.values()].reduce((sum, value) => sum + value, 0),
    kinds: KINDS.flatMap(({ id: kind, label }) => {
      const total = totals.get(kind);
      return total ? [{ id: kind, label, total }] : [];
    }),
  }));
}

export type Upcoming = { group: Group; expense: Expense; date: string };

/** Repeating expenses with the day each is added next, soonest first. */
export const upcoming = (groups: Group[]): Upcoming[] =>
  groups
    .flatMap((group) =>
      group.expenses.flatMap((expense) =>
        expense.repeat && !expense.deleted
          ? [{ group, expense, date: nextDate(expense.date, expense.repeat, expense.repeatDay) }]
          : [],
      ),
    )
    .toSorted((a, b) => a.date.localeCompare(b.date));
