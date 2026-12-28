import { CURRENCIES } from './money.ts';
import type { OpInput } from './ops.ts';
import { activeMembers } from './people.ts';
import { RuleError } from './split.ts';
import {
  type Currency,
  firstName,
  type SplitwiseFile,
  titleOf,
  toExpense,
  uniqueNames,
} from './splitwise.ts';
import type { Group } from './types.ts';

/** Adds the rows of a file to a group that already exists. */

/** For each person in the file, who they are in the group. Null adds them as someone new. */
export type Matches = (string | null)[];

export type IntoChoices = {
  matches: Matches;
  /** Positions of the rows to leave out. */
  leftOut: ReadonlySet<number>;
  rates: Partial<Record<Currency, number>>;
};

/** Whether each person in the file has a part in any of these rows. */
const involved = (file: SplitwiseFile, rows: SplitwiseFile['rows']) =>
  file.people.map((_, index) => rows.some((row) => (row.nets[index] ?? 0) !== 0));

export const isInvolved = (file: SplitwiseFile) => involved(file, file.rows);

/** Fits people by their whole name, then by first name where only one person on each side has it. */
export function guessMatches(file: SplitwiseFile, group: Group): Matches {
  const matches: Matches = file.people.map(() => null);
  const members = activeMembers(group);
  for (const key of [(name: string) => name.trim().toLowerCase(), firstName]) {
    const open = file.people.flatMap((name, index) => (matches[index] ? [] : [{ name: key(name), index }]));
    const free = members.filter((member) => !matches.includes(member.id));
    for (const { name, index } of open) {
      const fits = free.filter((member) => key(member.name) === name);
      const alike = open.filter((person) => person.name === name);
      if (fits.length === 1 && alike.length === 1) matches[index] = fits[0]?.id ?? null;
    }
  }
  return matches;
}

const keyOf = (date: string, title: string, currency: string, amount: number) =>
  [date, title.toLowerCase(), currency, amount].join('\n');

/**
 * The positions of rows that are in the group already: same day, name and amount. Each expense accounts
 * for one row, so a second identical one in the file still counts as new.
 */
export function findCopies(file: SplitwiseFile, group: Group): number[] {
  const known = new Map<string, string[]>();
  for (const { id, date, description, amount, spent, deleted } of group.expenses) {
    if (deleted) continue;
    const keys = [keyOf(date, description, group.currency, amount)];
    if (spent) keys.push(keyOf(date, description, spent.currency, spent.amount));
    for (const key of keys) known.set(key, [...(known.get(key) ?? []), id]);
  }
  const used = new Set<string>();
  return file.rows.flatMap((row, index) => {
    const ids = known.get(keyOf(row.date, titleOf(row), row.currency, row.amount));
    const id = ids?.find((item) => !used.has(item));
    if (!id) return [];
    used.add(id);
    return [index];
  });
}

export function importIntoOps(file: SplitwiseFile, group: Group, choices: IntoChoices): OpInput[] {
  const { matches, leftOut, rates } = choices;
  const currency = CURRENCIES.find((code) => code === group.currency);
  if (!currency) throw new RuleError('This group’s currency isn’t supported.');
  const rows = file.rows.filter((_, index) => !leftOut.has(index));
  if (rows.length === 0) throw new RuleError('Everything in this file is already in the group.');

  const isUsed = involved(file, rows);
  const chosen = matches.filter((id, index) => id !== null && isUsed[index]);
  const twice = chosen.find((id, index) => chosen.indexOf(id) !== index);
  if (twice) {
    const name = group.members.find((member) => member.id === twice)?.name ?? 'the same person';
    throw new RuleError(`Two people in the file are set to ${name}. Change one of them.`);
  }

  const groupId = group.id;
  const memberIds = matches.map((id) => id ?? crypto.randomUUID());
  const added = file.people.flatMap((name, index) =>
    matches[index] === null && isUsed[index] ? [{ name, memberId: memberIds[index] ?? '' }] : [],
  );
  const names = uniqueNames(
    added.map((person) => person.name),
    activeMembers(group).map((member) => member.name),
  );
  return [
    ...added.map(({ memberId }, index): OpInput => ({
      type: 'member.add',
      groupId,
      memberId,
      name: names[index] ?? '',
      userId: null,
    })),
    ...rows.map((row) => {
      const rate = row.currency === currency ? 1 : rates[row.currency];
      if (!rate) throw new RuleError(`Enter what 1 ${row.currency} is worth.`);
      return toExpense(row, { groupId, currency, memberIds, rate });
    }),
  ];
}

/** Takes an import back: its expenses first, so that the people it added owe nothing and can go. */
export function undoOps(ops: OpInput[]): OpInput[] {
  return [
    ...ops.flatMap((op): OpInput[] =>
      op.type === 'expense.save'
        ? [{ type: 'expense.delete', groupId: op.groupId, expenseId: op.expenseId, baseRev: 1 }]
        : [],
    ),
    ...ops.flatMap((op): OpInput[] =>
      op.type === 'member.add' ? [{ type: 'member.remove', groupId: op.groupId, memberId: op.memberId }] : [],
    ),
  ];
}
