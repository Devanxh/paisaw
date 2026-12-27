import { useId } from 'react';
import type { Spent } from '@/lib/types';
import { Money } from './ui';

type Props = {
  spent: Spent;
  /** The same amount in the group's currency. */
  amount: number;
  currency: string;
  rateText: string;
  onRate: (text: string) => void;
};

/** What a foreign amount comes to. The rate can be changed to the one the bank really used. */
export function RateLine({ spent, amount, currency, rateText, onRate }: Props) {
  const id = useId();
  return (
    <p className="flex flex-wrap items-center justify-center gap-x-1.5 text-sm text-quiet">
      <Money amount={amount} currency={currency} className="font-semibold text-ink" />
      <label htmlFor={id}>at 1 {spent.currency} =</label>
      <input
        id={id}
        inputMode="decimal"
        autoComplete="off"
        placeholder="rate"
        value={rateText}
        onChange={(event) => onRate(event.target.value)}
        className="min-h-9 w-20 rounded-lg bg-raised px-2 text-center text-ink tabular-nums"
      />
      {currency}
    </p>
  );
}
