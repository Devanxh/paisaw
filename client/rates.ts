import type { Rates } from '@/lib/rates';
import { callApi } from './api';

const KEY = 'paisaw-rates';
const FRESH_MS = 12 * 60 * 60 * 1000;

type Saved = { at: number; rates: Rates };

function readSaved(): Saved | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null') as Saved | null;
  } catch {
    return null;
  }
}

/** Today's rates, or the last ones this device saw when there is no internet. */
export async function loadRates(): Promise<Rates | null> {
  const saved = readSaved();
  if (saved && Date.now() - saved.at < FRESH_MS) return saved.rates;
  try {
    const rates = await callApi<Rates>('/api/rates');
    localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), rates } satisfies Saved));
    return rates;
  } catch {
    return saved?.rates ?? null;
  }
}
