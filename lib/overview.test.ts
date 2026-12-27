import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dayLabel } from './dates.ts';
import { friendBalances, latestExpenses, myBalance, suggestItems } from './overview.ts';
import { buildShares } from './split.ts';
import type { Expense, Group, Member } from './types.ts';

const person = (id: string, name: string, userId: string | null): Member => ({
  id,
  name,
  userId,
  imageUrl: null,
  upi: null,
  removed: false,
});

function expense(description: string, payer: string, others: string[], amount: number): Expense {
  const entries = others.map((memberId) => ({ memberId, value: 1 }));
  return {
    id: crypto.randomUUID(),
    kind: 'expense',
    description,
    amount,
    category: 'other',
    date: '2026-12-28',
    note: '',
    method: 'equal',
    shares: buildShares(amount, 'equal', [{ memberId: payer, value: amount }], entries),
    repeat: null,
    repeatDay: 28,
    rev: 1,
    createdBy: payer,
    createdAt: description,
    updatedBy: payer,
    updatedAt: '',
    deleted: false,
  };
}

function group(id: string, members: Member[], expenses: Expense[], currency = 'INR'): Group {
  // Direct debts, so that simplifying doesn't move them to someone else.
  const rest = { icon: '🏠', simplify: false, ownerId: 'me', inviteCode: null, version: 1 };
  return { id, name: id, currency, members, expenses, ...rest };
}

const flat = group(
  'Flat',
  [person('f1', 'Me', 'me'), person('f2', 'Ravi', 'ravi'), person('f3', 'Asha', null)],
  [expense('a', 'f1', ['f2'], 500), expense('b', 'f1', ['f3'], 200)],
);
const trip = group(
  'Trip',
  [person('t1', 'Me', 'me'), person('t2', 'Ravi K', 'ravi'), person('t3', 'Asha', null)],
  [expense('c', 't2', ['t1'], 300), expense('d', 't1', ['t3'], 100)],
);

test('a friend’s balance is added up over groups', () => {
  const friends = friendBalances([flat, trip], 'me');
  const ravi = friends.find((friend) => friend.member.userId === 'ravi');
  assert.equal(ravi?.amount, 200);
  assert.deepEqual(
    ravi?.groups.map((item) => item.name),
    ['Flat', 'Trip'],
  );
});

test('two people with the same name who haven’t joined stay apart', () => {
  const ashas = friendBalances([flat, trip], 'me').filter((friend) => friend.member.name === 'Asha');
  assert.deepEqual(
    ashas.map((friend) => friend.amount),
    [200, 100],
  );
});

test('different currencies are never added together', () => {
  const abroad = { ...trip, id: 'Bali', currency: 'IDR' };
  const ravi = friendBalances([flat, abroad], 'me').filter((friend) => friend.member.userId === 'ravi');
  assert.deepEqual(
    ravi.map((friend) => [friend.currency, friend.amount]),
    [
      ['INR', 500],
      ['IDR', -300],
    ],
  );
});

test('the people list adds up to the same total as the groups, simplified or not', () => {
  for (const simplify of [true, false]) {
    const groups = [flat, trip].map((item) => ({ ...item, simplify }));
    const fromPeople = friendBalances(groups, 'me').reduce((sum, friend) => sum + friend.amount, 0);
    const fromGroups = groups.reduce((sum, item) => sum + myBalance(item, 'me'), 0);
    assert.equal(fromPeople, fromGroups);
  }
});

test('the newest expenses come first, without deleted ones', () => {
  const deleted = { ...expense('z', 'f1', ['f2'], 100), deleted: true };
  const groups = [{ ...flat, expenses: [...flat.expenses, deleted] }, trip];
  assert.deepEqual(
    latestExpenses(groups, 3).map((item) => item.expense.description),
    ['d', 'c', 'b'],
  );
});

test('items added often are suggested before the usual ones', () => {
  const milk = { ...expense('Milk', 'f1', ['f2'], 60), category: 'groceries' };
  const names = suggestItems({ ...flat, expenses: [milk, { ...milk, id: 'again' }] }).map(
    (item) => item.description,
  );
  assert.deepEqual(names, ['Milk', 'Dinner', 'Taxi', 'Fuel']);
});

test('days read naturally', () => {
  const now = new Date(2027, 0, 1, 9);
  assert.equal(dayLabel('2027-01-01', now), 'Today');
  assert.equal(dayLabel('2026-12-31', now), 'Yesterday');
  assert.match(dayLabel('2027-01-09', now), /^Sat,? 9 Jan$/);
  assert.match(dayLabel('2026-12-05', now), /2026/);
});
