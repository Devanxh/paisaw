import { CURRENCIES } from '@/lib/money';
import type { Rates } from '@/lib/rates';

const HALF_A_DAY = 43_200;

/** The same free daily list from two places. No key is needed. */
const SOURCES = [
  'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/inr.min.json',
  'https://latest.currency-api.pages.dev/v1/currencies/inr.min.json',
];

async function read(url: string): Promise<Rates> {
  const response = await fetch(url, { next: { revalidate: HALF_A_DAY }, signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw new Error(`Rates answered ${response.status}`);
  const { date, inr } = (await response.json()) as { date: string; inr: Record<string, number> };
  const perRupee = Object.fromEntries(
    CURRENCIES.flatMap((currency) => {
      const rate = inr[currency.toLowerCase()];
      return typeof rate === 'number' && rate > 0 ? [[currency, rate]] : [];
    }),
  );
  return { date, perRupee };
}

export async function GET() {
  for (const url of SOURCES) {
    try {
      const rates = await read(url);
      return Response.json(rates, {
        headers: { 'Cache-Control': `public, max-age=3600, s-maxage=${HALF_A_DAY}` },
      });
    } catch (error) {
      console.error('Could not read exchange rates.', error);
    }
  }
  return Response.json({ error: 'No exchange rates right now. Type the rate instead.' }, { status: 502 });
}
