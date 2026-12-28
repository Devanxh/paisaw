import { applyOp } from './apply.ts';
import { APP_NAME } from './brand.ts';
import { CATEGORIES, suggestCategory } from './categories.ts';
import { CURRENCIES, currencyDigits, parseDecimal } from './money.ts';
import type { Op, OpInput } from './ops.ts';
import { convert } from './rates.ts';
import { divide, type Entry, RuleError } from './split.ts';
import type { Group, User } from './types.ts';

/**
 * Reads the spreadsheet Splitwise exports for a group, and the one this app does. Both have a column for
 * each person, but only with what they paid minus their share, so who paid and who owes what is worked out
 * again from that.
 */

export type Currency = (typeof CURRENCIES)[number];

export type Row = {
  date: string;
  description: string;
  category: string;
  payment: boolean;
  note: string;
  currency: Currency;
  amount: number;
  /** Paid minus owed, in the same order as the people. Adds up to zero. */
  nets: number[];
};

export type Skipped = { date: string; description: string; reason: string; changesBalances: boolean };

export type SplitwiseFile = {
  people: string[];
  rows: Row[];
  skipped: Skipped[];
  /** The ones used in the file, most used first. */
  currencies: Currency[];
  /** Whether the rows add up to the totals Splitwise wrote at the end. Null if it wrote none. */
  matches: boolean | null;
};

const SPLITWISE_COLUMNS = ['date', 'description', 'category', 'cost', 'currency'];
/** After these come the people, and then a note. */
const OWN_COLUMNS = ['date', 'item', 'category', 'amount', 'currency'];
const TOTAL_ROWS = new Set(['total balance', 'balance']);
const UNKNOWN_FILE = `This isn’t a file from Splitwise or ${APP_NAME}. Choose the CSV file you downloaded from a group.`;

/** Splitwise's categories that have a match here. For the rest, the description decides. */
const CATEGORY_OF: Record<string, string> = {
  games: 'fun',
  movies: 'fun',
  music: 'fun',
  sports: 'sports',
  'dining out': 'eating-out',
  groceries: 'groceries',
  liquor: 'drinks',
  electronics: 'shopping',
  furniture: 'furniture',
  'household supplies': 'household',
  maintenance: 'furniture',
  mortgage: 'rent',
  rent: 'rent',
  services: 'help',
  clothing: 'shopping',
  gifts: 'gifts',
  'medical expenses': 'health',
  bicycle: 'vehicle',
  'bus/train': 'travel',
  car: 'vehicle',
  'gas/fuel': 'fuel',
  hotel: 'stay',
  parking: 'vehicle',
  plane: 'travel',
  taxi: 'taxi',
  cleaning: 'household',
  electricity: 'utilities',
  'heat/gas': 'utilities',
  trash: 'utilities',
  'tv/phone/internet': 'internet',
  water: 'utilities',
};

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  // Each match is one cell, quoted or not, and what ends it.
  for (const [, quoted, plain, end] of text.matchAll(/(?:"((?:[^"]|"")*)"|([^",\r\n]*))(,|\r?\n|$)/g)) {
    row.push((quoted?.replaceAll('""', '"') ?? plain ?? '').trim());
    if (end === ',') continue;
    if (row.some((cell) => cell !== '')) rows.push(row);
    row = [];
  }
  return rows;
}

/** Splitwise writes two decimals even for currencies that have none. */
const readMoney = (text: string, currency: Currency) =>
  parseDecimal(text.replace(/(\.\d*?)0+$/, '$1'), currencyDigits(currency));

/** Our own export puts a ' before text that a spreadsheet would run as a formula. */
const withoutGuard = (text: string) => text.replace(/^'(?=[=+\-@])/, '');

const isDay = (text: string) => /^\d{4}-\d{2}-\d{2}$/.test(text) && !Number.isNaN(Date.parse(text));

export function readSplitwise(text: string): SplitwiseFile {
  const [head = [], ...lines] = parseCsv(text.replace(/^\uFEFF/, ''));
  const startsWith = (columns: string[]) =>
    columns.every((name, index) => head[index]?.toLowerCase() === name);
  const isOwn = startsWith(OWN_COLUMNS);
  if (!isOwn && !startsWith(SPLITWISE_COLUMNS)) throw new RuleError(UNKNOWN_FILE);
  const readText = isOwn ? withoutGuard : (name: string) => name;
  const people = head
    .slice(OWN_COLUMNS.length, isOwn ? -1 : undefined)
    .filter((name) => name !== '')
    .map(readText);
  if (people.length === 0) throw new RuleError(UNKNOWN_FILE);

  const rows: Row[] = [];
  const skipped: Skipped[] = [];
  const totals: { currency: Currency; nets: (number | null)[] }[] = [];

  for (const [date = '', title = '', category = '', cost = '', code = '', ...cells] of lines) {
    const description = readText(title);
    const skip = (reason: string, changesBalances = true) =>
      skipped.push({ date, description, reason, changesBalances });
    const isTotal = cost === '' && TOTAL_ROWS.has(description.toLowerCase());
    const currency = CURRENCIES.find((item) => item === code);
    if (!currency) {
      if (!isTotal) skip(code ? `${code} isn’t supported here yet.` : 'It has no currency.');
      continue;
    }
    const nets = people.map((_, index) => readMoney(cells[index] || '0', currency));
    if (isTotal) {
      totals.push({ currency, nets });
      continue;
    }
    const amount = readMoney(cost, currency);
    const known = nets.filter((net) => net !== null);
    if (!isDay(date)) skip('Its date can’t be read.');
    else if (amount === null || amount < 0 || known.length < people.length) {
      skip('Its amounts can’t be read.');
    } else if (known.every((net) => net === 0)) {
      skip('No one owes anything for it, and the file doesn’t say who paid.', false);
    } else if (sum(known) !== 0 || sum(known.filter((net) => net > 0)) > amount) {
      skip('Its amounts don’t add up.');
    } else {
      const payment = category.toLowerCase() === 'payment';
      const note = isOwn ? readText(cells[people.length] ?? '') : '';
      rows.push({ date, description, category, payment, note, currency, amount, nets: known });
    }
  }
  if (rows.length === 0) throw new RuleError('There is nothing to import in this file.');

  const uses = new Map<Currency, number>();
  for (const { currency } of rows) uses.set(currency, (uses.get(currency) ?? 0) + 1);
  const addsUp = totals.every(({ currency, nets }) =>
    nets.every((net, index) => {
      const found = rows.filter((row) => row.currency === currency).map((row) => row.nets[index] ?? 0);
      return sum(found) === net;
    }),
  );
  return {
    people,
    rows,
    skipped,
    currencies: [...uses].toSorted((a, b) => b[1] - a[1]).map(([currency]) => currency),
    matches: totals.length === 0 ? null : addsUp && !skipped.some((row) => row.changesBalances),
  };
}

export const severalPaid = (row: Row) => row.nets.filter((net) => net > 0).length > 1;

const GUESSED_NOTE =
  'Imported. Several people paid, and the file doesn’t say how much each of them did, so that part is a guess. The balances are right.';

const categoryOf = ({ category, description }: Row): string => {
  const name = category.toLowerCase();
  const own = CATEGORIES.find((item) => item.id !== 'other' && item.label.toLowerCase() === name);
  return CATEGORY_OF[name] ?? own?.id ?? suggestCategory(description) ?? 'other';
};

/** What an expense made from this row is called. */
export const titleOf = (row: Row): string =>
  row.description.slice(0, 120).trim() || (row.payment ? 'Payment' : 'Expense');

/** Who paid and who owes, by position in the list of people. */
function sidesOf({ amount, nets }: Row): { paid: number[]; owed: number[] } {
  // Whatever the others don't owe is the payers' own share. With one payer this is exact. With several, an
  // even part each is right for an equal split, and keeps everyone's balance right for any other.
  const own = amount - sum(nets.filter((net) => net > 0));
  const parts = divide(
    own,
    nets.map((net) => (net > 0 ? 1 : 0)),
  );
  return {
    paid: nets.map((net, index) => (net > 0 ? net + (parts[index] ?? 0) : 0)),
    owed: nets.map((net, index) => (net > 0 ? (parts[index] ?? 0) : -net)),
  };
}

type Target = { groupId: string; currency: Currency; memberIds: string[]; rate: number };

export function toExpense(row: Row, { groupId, currency, memberIds, rate }: Target): OpInput {
  const foreign = row.currency !== currency;
  const amount = foreign ? Math.max(1, convert(row.amount, row.currency, currency, rate)) : row.amount;
  const entriesOf = (values: number[]): Entry[] =>
    (foreign ? divide(amount, values) : values).flatMap((value, index) => {
      const memberId = memberIds[index];
      return memberId && value > 0 ? [{ memberId, value }] : [];
    });
  const sides = sidesOf(row);
  const payers = entriesOf(sides.paid);
  // Largest first, because an equal split gives leftover paise to the first people.
  const owed = entriesOf(sides.owed).toSorted((a, b) => b.value - a.value);
  const payment = row.payment && payers.length === 1 && owed.length === 1 && row.nets.includes(-row.amount);
  const equal = !payment && (owed[0]?.value ?? 0) - (owed.at(-1)?.value ?? 0) <= 1;
  return {
    type: 'expense.save',
    groupId,
    expenseId: crypto.randomUUID(),
    baseRev: 0,
    kind: payment ? 'payment' : 'expense',
    description: titleOf(row),
    amount,
    category: payment ? 'other' : categoryOf(row),
    date: row.date,
    note: (row.note || (severalPaid(row) ? GUESSED_NOTE : '')).slice(0, 1000),
    method: equal ? 'equal' : 'exact',
    repeat: null,
    items: null,
    spent: foreign ? { currency: row.currency, amount: row.amount, rate } : null,
    payers,
    entries: equal ? owed.map(({ memberId }) => ({ memberId, value: 1 })) : owed,
  };
}

/** Two people in a group can't share a name here, so a second Rahul becomes "Rahul 2". */
export function uniqueNames(names: string[], taken: string[]): string[] {
  const used = new Set(taken.map((name) => name.toLowerCase()));
  return names.map((full) => {
    const name = full.slice(0, 56).trim();
    let unique = name;
    for (let count = 2; used.has(unique.toLowerCase()); count += 1) unique = `${name} ${count}`;
    used.add(unique.toLowerCase());
    return unique;
  });
}

export type ImportChoices = {
  currency: Currency;
  /** Which of the people is the one importing. */
  me: number;
  myName: string;
  /** What one unit of each other currency is worth in the group's. */
  rates: Partial<Record<Currency, number>>;
};

/** The changes that make a new group with everything from the file in it. The first one makes the group. */
export function importOps(file: SplitwiseFile, choices: ImportChoices): OpInput[] {
  const { currency, me, myName, rates } = choices;
  const groupId = crypto.randomUUID();
  const people = file.people.map((person) => ({ person, memberId: crypto.randomUUID() }));
  const mine = people[me];
  if (!mine) throw new RuleError('Choose which one is you.');
  const others = people.filter((item) => item !== mine);
  const names = uniqueNames(
    others.map((item) => item.person),
    [myName],
  );
  const memberIds = people.map((item) => item.memberId);
  return [
    { type: 'group.create', groupId, name: 'Splitwise', icon: '👥', currency, memberId: mine.memberId },
    ...others.map(({ memberId }, index): OpInput => ({
      type: 'member.add',
      groupId,
      memberId,
      name: names[index] ?? '',
      userId: null,
    })),
    ...file.rows.map((row) => {
      const rate = row.currency === currency ? 1 : rates[row.currency];
      if (!rate) throw new RuleError(`Enter what 1 ${row.currency} is worth.`);
      return toExpense(row, { groupId, currency, memberIds, rate });
    }),
  ];
}

/** "goa-trip_2024-05-01_export.csv" gives "Goa trip". */
export function nameFromFile(fileName: string): string {
  const name = fileName
    .replace(/\.csv$/i, '')
    .replace(/[-_ ]*\d{4}-\d{2}-\d{2}.*$/, '')
    .replaceAll(/[-_\s]+/g, ' ')
    .trim();
  return (name.charAt(0).toUpperCase() + name.slice(1)).slice(0, 60);
}

export const firstName = (name: string) => name.toLowerCase().split(/\s+/)[0];

/** The person in the file whose name fits, if only one does. */
export function guessMe(people: string[], myName: string): number | null {
  const wanted = myName.toLowerCase();
  const exact = people.findIndex((name) => name.toLowerCase() === wanted);
  if (exact >= 0) return exact;
  const close = people.flatMap((name, index) => (firstName(name) === firstName(wanted) ? [index] : []));
  return close.length === 1 ? (close[0] ?? null) : null;
}

/** The group as it will look, worked out by the same rules that save it. */
export function previewImport(ops: OpInput[], user: User, before: Group | null = null): Group | null {
  const now = new Date().toISOString();
  return ops.reduce<Group | null>(
    (group, op) => applyOp(group, { ...op, id: crypto.randomUUID(), at: now } as Op, user, now),
    before,
  );
}
