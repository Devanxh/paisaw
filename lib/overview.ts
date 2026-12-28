import { netBalances, transfers } from './balances.ts';
import { findMe } from './people.ts';
import type { Expense, Group, Member } from './types.ts';

/** Your balance in a group: positive when you are owed. */
export const myBalance = (group: Group, userId: string) =>
  netBalances(group).get(findMe(group, userId)?.id ?? '') ?? 0;

const lastUsed = (group: Group) =>
  group.expenses.reduce((latest, expense) => (expense.updatedAt > latest ? expense.updatedAt : latest), '');

/** Archiving only changes where a group is listed. Its money still counts everywhere. */
export const isArchived = (group: Group, userId: string) => findMe(group, userId)?.archived === true;

export function byLastUsed(groups: Group[]): Group[] {
  const used = new Map(groups.map((group) => [group.id, lastUsed(group)]));
  return groups.toSorted(
    (a, b) => (used.get(b.id) ?? '').localeCompare(used.get(a.id) ?? '') || a.name.localeCompare(b.name),
  );
}

/** The groups to choose from for an expense: the archived ones only if there are no others. */
export function groupsInUse(groups: Group[], userId: string): Group[] {
  const inUse = groups.filter((group) => !isArchived(group, userId));
  return byLastUsed(inUse.length > 0 ? inUse : groups);
}

export type Friend = {
  key: string;
  member: Member;
  currency: string;
  amount: number;
  groups: Group[];
};

/**
 * What is between you and each person over all groups, largest first. Someone who hasn't joined is
 * listed once per group, because two people can share a name.
 */
export function friendBalances(groups: Group[], userId: string): Friend[] {
  const friends = new Map<string, Friend>();
  for (const group of groups) {
    const me = findMe(group, userId)?.id;
    for (const { from, to, amount } of transfers(group)) {
      if (from !== me && to !== me) continue;
      const member = group.members.find((item) => item.id === (from === me ? to : from));
      if (!member) continue;
      const key = `${member.userId ?? member.id} ${group.currency}`;
      const friend = friends.get(key) ?? { key, member, currency: group.currency, amount: 0, groups: [] };
      friend.amount += to === me ? amount : -amount;
      friend.groups.push(group);
      friends.set(key, friend);
    }
  }
  return [...friends.values()]
    .filter((friend) => friend.amount !== 0)
    .toSorted((a, b) => Math.abs(b.amount) - Math.abs(a.amount));
}

export function latestExpenses(groups: Group[], count: number): { group: Group; expense: Expense }[] {
  return groups
    .flatMap((group) =>
      group.expenses.filter((expense) => !expense.deleted).map((expense) => ({ group, expense })),
    )
    .toSorted((a, b) => b.expense.createdAt.localeCompare(a.expense.createdAt))
    .slice(0, count);
}

export type Suggestion = { description: string; category: string };

const STARTERS: Suggestion[] = [
  { description: 'Groceries', category: 'groceries' },
  { description: 'Dinner', category: 'eating-out' },
  { description: 'Taxi', category: 'taxi' },
  { description: 'Fuel', category: 'fuel' },
];

/** What this group adds most often, to fill in with one tap. */
export function suggestItems(group: Group): Suggestion[] {
  const counts = new Map<string, Suggestion & { count: number }>();
  for (const { kind, deleted, description, category } of group.expenses) {
    if (kind === 'payment' || deleted) continue;
    const key = description.toLowerCase();
    const found = counts.get(key);
    if (found) found.count += 1;
    else counts.set(key, { description, category, count: 1 });
  }
  const often = [...counts.values()].filter((item) => item.count > 1).toSorted((a, b) => b.count - a.count);
  const starters = STARTERS.filter((item) => !often.some((other) => other.category === item.category));
  return [...often, ...starters].slice(0, 5);
}
