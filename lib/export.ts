import { netBalances } from './balances.ts';
import { categoryLabel } from './categories.ts';
import { currencyDigits, toDecimal } from './money.ts';
import type { Group } from './types.ts';

/** Quotes text, and stops a spreadsheet from running something typed in as a formula. */
function cell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

/**
 * Everything in a group as a spreadsheet file. Each person's column is what they paid minus their share,
 * so it adds up to their balance in the last row.
 */
export function groupToCsv(group: Group): string {
  const digits = currencyDigits(group.currency);
  const money = (amount: number) => toDecimal(amount, digits);
  const balances = netBalances(group);
  const rows = group.expenses
    .filter((expense) => !expense.deleted)
    .toSorted((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt))
    .map((expense) => [
      expense.date,
      cell(expense.description),
      expense.kind === 'payment' ? 'Payment' : cell(categoryLabel(expense.category)),
      money(expense.amount),
      group.currency,
      ...group.members.map(({ id }) => {
        const share = expense.shares.find((item) => item.memberId === id);
        return money((share?.paid ?? 0) - (share?.owed ?? 0));
      }),
      cell(expense.note),
    ]);
  const head = [
    'Date',
    'Item',
    'Category',
    'Amount',
    'Currency',
    ...group.members.map((member) => cell(member.name)),
    'Note',
  ];
  const last = [
    '',
    'Balance',
    '',
    '',
    group.currency,
    ...group.members.map(({ id }) => money(balances.get(id) ?? 0)),
    '',
  ];
  return [head, ...rows, last].map((row) => row.join(',')).join('\r\n');
}
