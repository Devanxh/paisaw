import type { Draft } from './draft.ts';
import { currencyDigits, formatMoney, parseDecimal, toDecimal } from './money.ts';
import type { Entry } from './split.ts';
import { RuleError } from './split.ts';
import type { Item, SplitMethod } from './types.ts';

/** What is typed in the split and payer fields, by member. */
export type Typed = Record<string, string>;

/** In these methods you tick who is included. In the others, an empty field means not included. */
export const hasTicks = (method: SplitMethod) => method === 'equal' || method === 'adjust';

/** Decimal places accepted for each method. Percentages and shares are kept in hundredths. */
const digitsFor = (method: SplitMethod, currency: string) =>
  method === 'percent' || method === 'shares' ? 2 : currencyDigits(currency);

export function typedFrom(entries: Entry[], digits: number): Typed {
  return Object.fromEntries(
    entries.map(({ memberId, value }) => [memberId, value === 0 ? '' : toDecimal(value, digits)]),
  );
}

export function typedSplit(draft: Draft, currency: string): Typed {
  return draft.method === 'equal' ? {} : typedFrom(draft.entries, digitsFor(draft.method, currency));
}

function readTyped(memberIds: string[], typed: Typed, digits: number): Entry[] {
  return memberIds.map((memberId) => {
    const text = typed[memberId]?.trim() ?? '';
    const value = text === '' ? 0 : parseDecimal(text, digits);
    if (value === null) throw new RuleError(`“${text}” isn’t a valid number.`);
    return { memberId, value };
  });
}

export function readEntries(
  method: SplitMethod,
  memberIds: string[],
  included: Set<string>,
  typed: Typed,
  currency: string,
): Entry[] {
  const ticked = memberIds.filter((id) => included.has(id));
  if (method === 'equal') return ticked.map((memberId) => ({ memberId, value: 1 }));
  const digits = digitsFor(method, currency);
  if (method === 'adjust') return readTyped(ticked, typed, digits);
  return readTyped(memberIds, typed, digits).filter((entry) => entry.value !== 0);
}

export function readPayers(memberIds: string[], typed: Typed, currency: string): Entry[] {
  return readTyped(memberIds, typed, currencyDigits(currency)).filter((entry) => entry.value !== 0);
}

const total = (entries: Entry[]) => entries.reduce((sum, entry) => sum + entry.value, 0);

function leftText(left: number, format: (value: number) => string): string {
  if (left === 0) return 'Adds up';
  return left > 0 ? `${format(left)} left` : `${format(-left)} too much`;
}

export function leftToPay(amount: number, payers: Entry[], currency: string): string {
  return leftText(amount - total(payers), (value) => formatMoney(value, currency));
}

/** How far the typed split is from adding up, for the methods where it has to. */
export function leftToSplit(
  method: SplitMethod,
  amount: number,
  entries: Entry[],
  currency: string,
): string | null {
  if (method === 'exact') return leftToPay(amount, entries, currency);
  if (method === 'percent') return leftText(100_00 - total(entries), (value) => `${toDecimal(value, 2)}%`);
  return null;
}

/** A line of a bill as it is being typed. */
export type Line = { key: string; name: string; price: string; memberIds: string[] };

export const newLine = (memberIds: string[], name = '', price = ''): Line => ({
  key: crypto.randomUUID(),
  name,
  price,
  memberIds,
});

export function linesFrom(items: Item[], currency: string): Line[] {
  const digits = currencyDigits(currency);
  return items.map((item) => newLine(item.memberIds, item.name, toDecimal(item.amount, digits)));
}

/** Lines with neither a name nor a price are skipped, so an empty last one does no harm. */
export function readLines(lines: Line[], currency: string): Item[] {
  return lines
    .filter((line) => line.name.trim() || line.price.trim())
    .map(({ name, price, memberIds }) => {
      const label = name.trim() || 'an item';
      const amount = parseDecimal(price, currencyDigits(currency));
      if (!amount || amount < 0) throw new RuleError(`Enter a price for ${label}.`);
      if (memberIds.length === 0) throw new RuleError(`Choose who had ${label}.`);
      return { name: name.trim(), amount, memberIds };
    });
}

export const linesTotal = (lines: Line[], currency: string) =>
  lines.reduce((sum, line) => sum + (parseDecimal(line.price, currencyDigits(currency)) ?? 0), 0);
