import { currencyDigits } from './money.ts';

/** How much of each currency one rupee buys, and the day the rates are from. */
export type Rates = { date: string; perRupee: Record<string, number> };

/** Four decimals are enough for a rate someone may want to read and change. */
export function rateBetween(rates: Rates, from: string, to: string): number | null {
  const [start, end] = [rates.perRupee[from], rates.perRupee[to]];
  return start && end ? Number((end / start).toPrecision(6)) : null;
}

/** From minor units of one currency to minor units of another. */
export function convert(amount: number, from: string, to: string, rate: number): number {
  return Math.round((amount / 10 ** currencyDigits(from)) * rate * 10 ** currencyDigits(to));
}
