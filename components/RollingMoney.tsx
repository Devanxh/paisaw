'use client';

import { currencyDigits, currencySymbol } from '@/lib/money';
import Counter from './bits/Counter';

type Props = { amount: number; currency: string; className?: string };

/** A large figure whose digits roll to the new amount when an expense changes it. */
export function RollingMoney({ amount, currency, className = '' }: Props) {
  const digits = currencyDigits(currency);
  const whole = amount % 10 ** digits === 0;
  return (
    <span className={`block font-display font-semibold tracking-[-0.01em] whitespace-nowrap ${className}`}>
      <Counter
        value={amount / 10 ** digits}
        locale="en-IN"
        decimals={whole ? 0 : digits}
        prefix={<span className="mr-[0.08em] text-[0.62em]">{currencySymbol(currency)}</span>}
        fontSize="1em"
        fontWeight={600}
        intro={false}
      />
    </span>
  );
}
