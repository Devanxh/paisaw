import type { Change, Expense } from './types.ts';

const payersOf = ({ shares }: Expense) => shares.filter((share) => share.paid > 0);

/** With one payer, a new amount alone doesn't change who paid. */
function samePayers(before: Expense, after: Expense): boolean {
  const [old, now] = [payersOf(before), payersOf(after)];
  if (old.length !== now.length) return false;
  return old.every(({ memberId, paid }) =>
    now.some((share) => share.memberId === memberId && (now.length === 1 || share.paid === paid)),
  );
}

/** How it was split, without the amounts that follow from the total. */
function splitOf({ method, items, shares }: Expense): string {
  if (method === 'items') return JSON.stringify(items);
  const typed = shares.filter((share) => share.input !== null).map((share) => [share.memberId, share.input]);
  return JSON.stringify([method, typed.toSorted()]);
}

/** What someone changed about an expense, for its history. */
export function changesBetween(before: Expense, after: Expense): Change[] {
  const changes: Change[] = [];
  for (const field of ['description', 'amount', 'date', 'category'] as const) {
    if (before[field] !== after[field]) changes.push({ field, from: before[field], to: after[field] });
  }
  if (!samePayers(before, after)) changes.push({ field: 'payers' });
  if (splitOf(before) !== splitOf(after)) changes.push({ field: 'split' });
  if (before.repeat !== after.repeat) changes.push({ field: 'repeat' });
  if (before.note !== after.note) changes.push({ field: 'note' });
  return changes;
}
