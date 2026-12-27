'use client';

import type { ComponentProps } from 'react';
import { currencyDigits, currencySymbol } from '@/lib/money';

type Props = Omit<ComponentProps<'input'>, 'value' | 'onChange'> & {
  currency: string;
  value: string;
  onChange: (text: string) => void;
};

/** Longer numbers are set smaller, so nine digits still fit on the narrowest phone. */
function sizeFor(length: number): string {
  if (length > 8) return 'text-[2.25rem] leading-[1.7]';
  return length > 5 ? 'text-[3rem] leading-[1.5]' : 'text-[4rem] leading-[1.2]';
}

/** A large centred number that grows as you type, with the currency beside it. */
export function AmountInput({ currency, value, onChange, ...props }: Props) {
  return (
    <span
      className={`flex items-start justify-center font-semibold tracking-[-0.045em] tabular-nums ${sizeFor(value.length)}`}
    >
      <span aria-hidden className={`mt-[0.25em] mr-1 text-[0.45em] ${value ? '' : 'text-quiet'}`}>
        {currencySymbol(currency)}
      </span>
      <span className="grid max-w-full min-w-0">
        {/* An unseen copy of the number gives the field its width. */}
        <span aria-hidden className="invisible col-start-1 row-start-1 overflow-hidden px-0.5 whitespace-pre">
          {value || '0'}
        </span>
        <input
          inputMode={currencyDigits(currency) > 0 ? 'decimal' : 'numeric'}
          autoComplete="off"
          placeholder="0"
          size={1}
          aria-required
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="amount col-start-1 row-start-1 w-full min-w-0 bg-transparent px-0.5 caret-ink outline-none placeholder:text-quiet"
          {...props}
        />
      </span>
    </span>
  );
}
