'use client';

import { useEffect, useMemo, useState } from 'react';
import { loadRates } from '@/client/rates';
import { type Rates, rateBetween } from '@/lib/rates';
import type { Currency } from '@/lib/splitwise';

const readRate = (text: string) => (/^\d*\.?\d+$/.test(text) ? Number(text) : 0);

/** What each other currency in a file is worth in the group's: today's rate until another is typed. */
export function useImportRates(currencies: Currency[], into: string) {
  const [today, setToday] = useState<Rates | null>(null);
  const [typed, setTyped] = useState<Partial<Record<Currency, string>>>({});
  const foreign = useMemo(() => currencies.filter((code) => code !== into), [currencies, into]);
  const hasForeign = foreign.length > 0;

  useEffect(() => {
    if (hasForeign) void loadRates().then(setToday);
  }, [hasForeign]);

  const fields = useMemo(
    () =>
      foreign.map((code) => ({
        code,
        text: typed[code] ?? String((today && rateBetween(today, code, into)) ?? ''),
      })),
    [foreign, typed, today, into],
  );
  const rates = useMemo(
    (): Partial<Record<Currency, number>> =>
      Object.fromEntries(fields.map(({ code, text }) => [code, readRate(text)])),
    [fields],
  );
  return {
    fields,
    rates,
    setRate: (code: Currency, text: string) => setTyped({ ...typed, [code]: text.trim() }),
    resetRates: () => setTyped({}),
  };
}
