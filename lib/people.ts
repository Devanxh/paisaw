import type { Expense, Group, Member } from './types.ts';

export const activeMembers = (group: Group) => group.members.filter((member) => !member.removed);

export const findMe = (group: Group, userId: string) =>
  group.members.find((member) => member.userId === userId && !member.removed);

/** "You" for yourself, otherwise their name. */
export function nameOf(group: Group, memberId: string, userId: string): string {
  const member = group.members.find((item) => item.id === memberId);
  if (!member) return 'Someone';
  return member.userId === userId ? 'You' : member.name;
}

export function payerText(group: Group, expense: Expense, userId: string): string {
  const payers = expense.shares.filter((share) => share.paid > 0);
  const [first] = payers;
  if (!first) return '';
  return payers.length === 1 ? nameOf(group, first.memberId, userId) : `${payers.length} people`;
}

/** People from your other groups who could be added without a link. With no group, for a new one. */
export function knownPeople(groups: Group[], group: Group | null, userId?: string): Member[] {
  const taken = new Set<string | null | undefined>([
    userId,
    ...(group ? activeMembers(group).map((member) => member.userId) : []),
  ]);
  const found = new Map<string, Member>();
  for (const other of groups) {
    for (const member of activeMembers(other)) {
      if (member.userId && !taken.has(member.userId)) found.set(member.userId, member);
    }
  }
  return [...found.values()].toSorted((a, b) => a.name.localeCompare(b.name));
}

/** The same name for the middle of a sentence: "Ravi paid you". */
export function objectName(group: Group, memberId: string, userId: string): string {
  const name = nameOf(group, memberId, userId);
  return name === 'You' ? 'you' : name;
}
