import assert from 'node:assert/strict';
import { test } from 'node:test';
import { netBalances } from './balances.ts';
import {
  type ImportChoices,
  importOps,
  nameFromFile,
  guessMe,
  previewImport,
  readSplitwise,
} from './splitwise.ts';
import { opSchema } from './ops.ts';
import type { User } from './types.ts';

const asha: User = { id: 'user_asha', name: 'Asha Rao', imageUrl: null };
const HEAD = 'Date,Description,Category,Cost,Currency,Asha,Ravi,Meera\n\n';
const choices: ImportChoices = {
  currency: 'INR',
  me: 0,
  myName: asha.name,
  rates: {},
};

function load(rows: string, change: Partial<ImportChoices> = {}) {
  const file = readSplitwise(HEAD + rows);
  const ops = importOps(file, { ...choices, ...change });
  for (const op of ops) {
    const at = new Date().toISOString();
    assert.ok(opSchema.safeParse({ ...op, id: crypto.randomUUID(), at }).success, 'the server can read it');
  }
  const group = previewImport(ops, asha);
  assert.ok(group);
  const people = group.members.map((member) => member.id);
  const sides = group.expenses.map(({ shares }) =>
    people.map((id) => {
      const share = shares.find((item) => item.memberId === id);
      return [share?.paid ?? 0, share?.owed ?? 0];
    }),
  );
  return { file, group, sides, balances: [...netBalances(group).values()] };
}

test('an equal split, uneven amounts and a payment come out as they were', () => {
  const { file, group, sides, balances } = load(
    [
      '2024-01-05,"Dinner, with ""dessert""",Dining out,100.00,INR,66.66,-33.33,-33.33',
      '2024-01-06,Cab,Taxi,500.00,INR,-200.00,300.00,-100.00',
      '2024-01-07,Ravi paid Asha,Payment,50.00,INR,-50.00,50.00,0.00',
      '',
      '2024-02-01,Total balance, , ,INR,-183.34,316.67,-133.33',
    ].join('\r\n'),
  );
  assert.deepEqual(
    group.expenses.map(({ kind, method, category }) => [kind, method, category]),
    [
      ['expense', 'equal', 'eating-out'],
      ['expense', 'exact', 'taxi'],
      ['payment', 'exact', 'other'],
    ],
  );
  assert.equal(group.expenses[0]?.description, 'Dinner, with "dessert"');
  assert.deepEqual(sides, [
    [
      [10000, 3334],
      [0, 3333],
      [0, 3333],
    ],
    [
      [0, 20000],
      [50000, 20000],
      [0, 10000],
    ],
    [
      [0, 5000],
      [5000, 0],
      [0, 0],
    ],
  ]);
  assert.deepEqual(balances, [-18334, 31667, -13333]);
  assert.equal(file.matches, true);
});

test('someone who paid for others only, or for one person, keeps no share', () => {
  const { sides } = load('2024-01-05,Gift,Gifts,90.00,INR,90.00,0.00,-90.00');
  assert.deepEqual(sides, [
    [
      [9000, 0],
      [0, 0],
      [0, 9000],
    ],
  ]);
});

test('with several payers the balances are right and the note says it is a guess', () => {
  const { group, sides, balances } = load('2024-01-05,Hotel,Hotel,900.00,INR,200.00,100.00,-300.00');
  assert.deepEqual(sides[0], [
    [50000, 30000],
    [40000, 30000],
    [0, 30000],
  ]);
  assert.deepEqual(balances, [20000, 10000, -30000]);
  assert.match(group.expenses[0]?.note ?? '', /guess/);
});

test('rows that can’t be used are listed, and the totals no longer match', () => {
  const rows = [
    '2024-01-05,Lunch,General,100.00,INR,50.00,-50.00,0.00',
    '2024-01-05,Own coffee,General,100.00,INR,0.00,0.00,0.00',
  ];
  const total = '2024-02-01,Total balance, , ,INR,50.00,-50.00,0.00';
  assert.equal(load([...rows, total].join('\n')).file.matches, true);
  const bad = [
    '2024-01-05,Swiss,General,100.00,CHF,50.00,-50.00,0.00',
    '05/01/24,Tea,General,100.00,INR,50.00,-50.00,0.00',
    '2024-01-05,Odd,General,100.00,INR,50.00,-40.00,0.00',
  ];
  const { file } = load([...rows, ...bad, total].join('\n'));
  assert.deepEqual(
    file.skipped.map((row) => row.description),
    ['Own coffee', 'Swiss', 'Tea', 'Odd'],
  );
  assert.equal(file.matches, false);
  assert.equal(load(rows.join('\n')).file.matches, null);
});

test('another currency is converted at the given rate and kept with the expense', () => {
  const rows = [
    '2024-01-05,Lunch,General,100.00,INR,50.00,-50.00,0.00',
    '2024-01-05,Taxi,Taxi,300.00,INR,-100.00,200.00,-100.00',
    '2024-01-06,Ramen,General,1000.00,JPY,667.00,-333.00,-334.00',
  ].join('\n');
  assert.throws(() => load(rows), /JPY/);
  const { file, group, balances } = load(rows, { rates: { JPY: 0.55 } });
  assert.deepEqual(file.currencies, ['INR', 'JPY']);
  assert.deepEqual(group.expenses[2]?.spent, { currency: 'JPY', amount: 1000, rate: 0.55 });
  assert.equal(group.expenses[2]?.amount, 55000);
  assert.equal(
    balances.reduce((sum, value) => sum + value, 0),
    0,
  );
});

test('two people with one name are told apart', () => {
  const file = readSplitwise(
    'Date,Description,Category,Cost,Currency,Asha,Ravi,ravi\n2024-01-05,Tea,General,30.00,INR,20.00,-10.00,-10.00',
  );
  const names = previewImport(importOps(file, choices), asha)?.members.map((member) => member.name);
  assert.deepEqual(names, ['Asha Rao', 'Ravi', 'ravi 2']);
});

test('other files are refused', () => {
  for (const text of ['', 'hello', 'Date,Item,Category,Amount,Currency,Asha\n', HEAD]) {
    assert.throws(() => readSplitwise(text), /Splitwise|nothing to import/);
  }
});

test('the name and the person are guessed from what is there', () => {
  assert.equal(nameFromFile('goa-trip_2024-05-01_export.csv'), 'Goa trip');
  assert.equal(guessMe(['Ravi K', 'Asha R'], 'Asha Rao'), 1);
  assert.equal(guessMe(['Asha K', 'Asha R'], 'Asha Rao'), null);
});
