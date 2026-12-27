import { useEffect, useState } from 'react';
import { loadRates } from '@/client/rates';
import type { Draft } from '@/lib/draft';
import { currencyDigits, parseDecimal, toDecimal } from '@/lib/money';
import { convert, type Rates, rateBetween } from '@/lib/rates';
import type { Spent } from '@/lib/types';

/** What was typed as the amount, which can be in another currency than the group's. */
export function useAmount(start: Draft, groupCurrency: string) {
  const [currency, setCurrency] = useState(start.spent?.currency ?? groupCurrency);
  const digits = currencyDigits(currency);
  const [text, setText] = useState(() => {
    const amount = start.spent?.amount ?? start.amount;
    return amount === null ? '' : toDecimal(amount, digits);
  });
  /** Null until someone types their own rate. A saved expense keeps the rate it was added with. */
  const [ownRate, setOwnRate] = useState(start.spent?.rate ? String(start.spent.rate) : null);
  const [rates, setRates] = useState<Rates | null>(null);
  const foreign = currency !== groupCurrency;

  useEffect(() => {
    if (!foreign) return undefined;
    let current = true;
    void loadRates().then((found) => {
      if (current) setRates(found);
    });
    return () => {
      current = false;
    };
  }, [foreign]);

  const typed = parseDecimal(text, digits) ?? 0;
  const todaysRate = rates && foreign ? rateBetween(rates, currency, groupCurrency) : null;
  const rateText = ownRate ?? (todaysRate ? String(todaysRate) : '');
  const rate = Number(rateText.replaceAll(',', '')) || 0;
  const spent: Spent | null = foreign ? { currency, amount: typed, rate } : null;

  return {
    text,
    setText,
    currency,
    setCurrency: (next: string) => {
      setCurrency(next);
      setOwnRate(null);
    },
    digits,
    /** In the currency it was typed in. */
    typed,
    spent,
    rateText,
    setRateText: setOwnRate,
    toGroup: (amount: number) => (foreign ? convert(amount, currency, groupCurrency, rate) : amount),
  };
}
