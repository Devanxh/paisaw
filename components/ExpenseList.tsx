'use client';

import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useStore } from '@/client/store';
import { CATEGORIES, categoryLabel } from '@/lib/categories';
import { dayLabel } from '@/lib/dates';
import { payerText } from '@/lib/people';
import type { Expense, Group } from '@/lib/types';
import { ExpenseRow } from './ExpenseRow';
import { CategoryTile } from './icons';
import { Card, Empty, fieldClass, Money, selectClass } from './ui';

const SEARCH_FROM = 6;

type Day = { day: string; expenses: Expense[]; spent: number };

function byDay(expenses: Expense[]): Day[] {
  const days = new Map<string, Day>();
  const newestFirst = expenses.toSorted(
    (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt),
  );
  for (const expense of newestFirst) {
    const found = days.get(expense.date) ?? { day: expense.date, expenses: [], spent: 0 };
    found.expenses.push(expense);
    if (expense.kind === 'expense') found.spent += expense.amount;
    days.set(expense.date, found);
  }
  return [...days.values()];
}

export function ExpenseList({ group, userId }: { group: Group; userId: string }) {
  const { pending } = useStore();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const all = useMemo(() => group.expenses.filter((expense) => !expense.deleted), [group]);
  const waiting = useMemo(
    () => new Set(pending.flatMap(({ op, error }) => (!error && 'expenseId' in op ? [op.expenseId] : []))),
    [pending],
  );
  const days = useMemo(() => {
    const text = query.trim().toLowerCase();
    return byDay(
      all.filter(
        (expense) =>
          (!category || (expense.kind === 'expense' && expense.category === category)) &&
          (!text ||
            [
              expense.description,
              expense.note,
              expense.kind === 'expense' ? categoryLabel(expense.category) : '',
              payerText(group, expense, userId),
            ].some((part) => part.toLowerCase().includes(text))),
      ),
    );
  }, [all, category, group, query, userId]);

  if (all.length === 0) {
    return (
      <Card>
        <Empty
          icon={<CategoryTile category="other" size="large" />}
          title="No expenses yet"
          text="Add the first one and everyone’s balance appears here."
        />
      </Card>
    );
  }
  const used = new Set(
    all.filter((expense) => expense.kind === 'expense').map((expense) => expense.category),
  );

  return (
    <>
      {all.length >= SEARCH_FROM && (
        <div className="mb-6 flex gap-2">
          <div className="relative min-w-0 flex-1">
            <Search className="absolute top-3.5 left-3 size-4 text-quiet" aria-hidden />
            <input
              type="search"
              aria-label="Search expenses"
              placeholder="Search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className={`${fieldClass} pl-9`}
            />
          </div>
          <select
            aria-label="Category"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className={`${selectClass} max-w-44`}
          >
            <option value="">All categories</option>
            {CATEGORIES.filter((item) => used.has(item.id)).map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </div>
      )}
      {days.length === 0 && <Empty title="Nothing matches" text="Try another word or category." />}
      {days.map(({ day, expenses, spent }) => (
        <section key={day} className="mt-6 first:mt-0">
          <h2 className="mb-2 flex justify-between gap-4 px-1 text-sm text-quiet">
            <span className="font-medium">{dayLabel(day)}</span>
            {spent > 0 && expenses.length > 1 && (
              <span>
                <Money amount={spent} currency={group.currency} /> spent
              </span>
            )}
          </h2>
          <Card className="divide-y divide-line overflow-hidden">
            {expenses.map((expense) => (
              <ExpenseRow
                key={expense.id}
                expense={expense}
                group={group}
                userId={userId}
                waiting={waiting.has(expense.id)}
              />
            ))}
          </Card>
        </section>
      ))}
    </>
  );
}
