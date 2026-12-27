'use client';

import { ArrowRight, Clock, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { openSheet } from '@/client/navigate';
import { useStore } from '@/client/store';
import { CATEGORIES, categoryLabel } from '@/lib/categories';
import { findMe, objectName, payerText } from '@/lib/people';
import type { Expense, Group } from '@/lib/types';
import { CategoryIcon } from './CategoryIcon';
import { balanceColor, Card, Empty, fieldClass, Money, selectClass } from './ui';

const monthName = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const dayName = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });

const SEARCH_FROM = 6;

function byMonth(expenses: Expense[]): [string, Expense[]][] {
  const months = new Map<string, Expense[]>();
  const newestFirst = expenses.toSorted(
    (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt),
  );
  for (const expense of newestFirst) {
    const month = monthName.format(new Date(expense.date));
    const list = months.get(month);
    if (list) list.push(expense);
    else months.set(month, [expense]);
  }
  return [...months];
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
  const months = useMemo(() => {
    const text = query.trim().toLowerCase();
    return byMonth(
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
        <Empty title="No expenses yet" text="Add the first one and everyone’s balance appears here." />
      </Card>
    );
  }
  const used = new Set(
    all.filter((expense) => expense.kind === 'expense').map((expense) => expense.category),
  );

  return (
    <>
      {all.length >= SEARCH_FROM && (
        <div className="flex gap-2">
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
      {months.length === 0 && <Empty title="Nothing matches" text="Try another word or category." />}
      {months.map(([month, expenses]) => (
        <section key={month} className="mt-5 first:mt-0">
          <h2 className="mb-2 px-1 text-sm font-medium text-quiet">{month}</h2>
          <Card className="divide-y divide-line overflow-hidden">
            {expenses.map((expense) => (
              <Row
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

type RowProps = { expense: Expense; group: Group; userId: string; waiting: boolean };

function Row({ expense, group, userId, waiting }: RowProps) {
  const payment = expense.kind === 'payment';
  const mine = expense.shares.find((share) => share.memberId === findMe(group, userId)?.id);
  const net = mine ? mine.paid - mine.owed : 0;
  const receiver = expense.shares.find((share) => share.owed > 0);

  return (
    <button
      type="button"
      onClick={() => openSheet(`expense.${expense.id}`)}
      className="flex w-full items-center gap-3 px-4 py-3 text-left transition [contain-intrinsic-size:auto_66px] [content-visibility:auto] hover:bg-sunken/60"
    >
      {payment ? (
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
          <ArrowRight className="size-5" aria-hidden />
        </span>
      ) : (
        <CategoryIcon category={expense.category} />
      )}
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <span className="truncate font-medium">
            {payment
              ? `${payerText(group, expense, userId)} paid ${receiver ? objectName(group, receiver.memberId, userId) : ''}`
              : expense.description}
          </span>
          {waiting && (
            <Clock className="size-3.5 shrink-0 text-quiet" role="img" aria-label="Waiting to be sent" />
          )}
        </span>
        <span className="block truncate text-sm text-quiet">
          {dayName.format(new Date(expense.date))}
          {!payment && (
            <>
              {' · '}
              {payerText(group, expense, userId)} paid{' '}
              <Money amount={expense.amount} currency={group.currency} />
            </>
          )}
        </span>
      </span>
      {payment ? (
        <Money amount={expense.amount} currency={group.currency} className="font-medium" />
      ) : (
        <span className={`shrink-0 text-right ${balanceColor(net)}`}>
          <span className="block text-xs">
            {!mine ? 'not involved' : net === 0 ? 'nothing owed' : net > 0 ? 'you lent' : 'you borrowed'}
          </span>
          {net !== 0 && <Money amount={Math.abs(net)} currency={group.currency} className="font-medium" />}
        </span>
      )}
    </button>
  );
}
