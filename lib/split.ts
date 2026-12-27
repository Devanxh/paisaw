import type { Item, Share, SplitMethod } from './types.ts';

export type Entry = { memberId: string; value: number };

/** A problem the person can fix. The message is shown to them as it is. */
export class RuleError extends Error {}

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

/** Divides a total by weight. Leftover units go to the largest remainders, then in order. */
export function divide(total: number, weights: (number | bigint)[]): number[] {
  const weightSum = weights.reduce<bigint>((all, weight) => all + BigInt(weight), 0n);
  const parts = weights.map((weight, index) => {
    const product = BigInt(total) * BigInt(weight);
    return { index, whole: Number(product / weightSum), rest: product % weightSum };
  });
  let left = total - sum(parts.map((part) => part.whole));
  const result = parts.map((part) => part.whole);
  const byRest = parts.toSorted((a, b) => (a.rest === b.rest ? a.index - b.index : a.rest > b.rest ? -1 : 1));
  for (const part of byRest) {
    if (left === 0) break;
    result[part.index] = part.whole + 1;
    left -= 1;
  }
  return result;
}

/** What each entry owes. The result always adds up to the amount exactly. */
export function splitAmount(amount: number, method: SplitMethod, entries: Entry[]): number[] {
  if (entries.length === 0) throw new RuleError('Choose at least one person to split with.');
  const values = entries.map((entry) => entry.value);
  const total = sum(values);
  if (method !== 'adjust' && values.some((value) => value < 0)) {
    throw new RuleError('Shares can’t be negative.');
  }
  switch (method) {
    case 'equal':
      return divide(
        amount,
        values.map(() => 1),
      );
    case 'exact':
    case 'items':
      if (total !== amount) throw new RuleError('The amounts must add up to the total.');
      return values;
    case 'percent':
      if (total !== 100_00) throw new RuleError('The percentages must add up to 100%.');
      return divide(amount, values);
    case 'shares':
      if (total === 0) throw new RuleError('Give at least one person a share.');
      return divide(amount, values);
    case 'adjust': {
      if (total > amount) throw new RuleError('The adjustments are more than the total.');
      const rest = divide(
        amount - total,
        values.map(() => 1),
      );
      const owed = values.map((value, index) => value + (rest[index] ?? 0));
      if (owed.some((value) => value < 0)) throw new RuleError('An adjustment takes someone below zero.');
      return owed;
    }
  }
}

const gcd = (a: bigint, b: bigint): bigint => (b === 0n ? a : gcd(b, a % b));

/**
 * What each person owes for a bill split line by line. Whatever the lines don't cover, such as tax, a
 * tip or a discount, is shared in proportion to what each person had.
 */
export function itemEntries(amount: number, items: Item[]): Entry[] {
  if (items.length === 0) throw new RuleError('Add at least one item from the bill.');
  if (items.some((item) => item.memberIds.length === 0)) {
    throw new RuleError('Choose who had each item.');
  }
  // A common multiple of the head counts keeps every person's part a whole number.
  const multiple = items.reduce((found, { memberIds }) => {
    const count = BigInt(memberIds.length);
    return (found * count) / gcd(found, count);
  }, 1n);
  const parts = new Map<string, bigint>();
  for (const item of items) {
    const part = (BigInt(item.amount) * multiple) / BigInt(item.memberIds.length);
    for (const id of item.memberIds) parts.set(id, (parts.get(id) ?? 0n) + part);
  }
  const owed = divide(amount, [...parts.values()]);
  return [...parts.keys()].map((memberId, index) => ({ memberId, value: owed[index] ?? 0 }));
}

export function buildShares(amount: number, method: SplitMethod, payers: Entry[], entries: Entry[]): Share[] {
  if (payers.length === 0) throw new RuleError('Choose who paid.');
  if (sum(payers.map((payer) => payer.value)) !== amount) {
    throw new RuleError('What people paid must add up to the total.');
  }
  const owed = splitAmount(amount, method, entries);
  const shares = new Map<string, Share>();
  entries.forEach((entry, index) => {
    if (shares.has(entry.memberId)) throw new RuleError('Someone is listed twice.');
    shares.set(entry.memberId, {
      memberId: entry.memberId,
      paid: 0,
      owed: owed[index] ?? 0,
      input: entry.value,
    });
  });
  const seen = new Set<string>();
  for (const payer of payers) {
    if (seen.has(payer.memberId)) throw new RuleError('Someone is listed twice.');
    seen.add(payer.memberId);
    const share = shares.get(payer.memberId) ?? {
      memberId: payer.memberId,
      paid: 0,
      owed: 0,
      input: null,
    };
    shares.set(payer.memberId, { ...share, paid: payer.value });
  }
  return [...shares.values()];
}
