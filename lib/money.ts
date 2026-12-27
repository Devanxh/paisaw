export const CURRENCIES = [
  'INR',
  'USD',
  'EUR',
  'GBP',
  'AED',
  'AUD',
  'IDR',
  'JPY',
  'LKR',
  'MYR',
  'NPR',
  'SGD',
  'THB',
  'VND',
] as const;

/** Far above any real bill, and small enough that sums stay exact. */
export const MAX_AMOUNT = 100_000_000_000;

const formatters = new Map<string, Intl.NumberFormat>();

function formatter(currency: string): Intl.NumberFormat {
  let found = formatters.get(currency);
  if (!found) {
    found = new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
      trailingZeroDisplay: 'stripIfInteger',
    });
    formatters.set(currency, found);
  }
  return found;
}

export function currencyDigits(currency: string): number {
  return formatter(currency).resolvedOptions().maximumFractionDigits ?? 2;
}

export function currencySymbol(currency: string): string {
  return (
    formatter(currency)
      .formatToParts(0)
      .find((part) => part.type === 'currency')?.value ?? currency
  );
}

export function formatMoney(minor: number, currency: string): string {
  return formatter(currency).format(minor / 10 ** currencyDigits(currency));
}

export type MoneyPart = { type: 'symbol' | 'main' | 'decimals'; text: string };

/** The same text in pieces, so a large figure can set its symbol and decimals smaller. */
export function moneyParts(minor: number, currency: string): MoneyPart[] {
  const parts: MoneyPart[] = [];
  for (const { type, value } of formatter(currency).formatToParts(minor / 10 ** currencyDigits(currency))) {
    const kind =
      type === 'currency' ? 'symbol' : type === 'decimal' || type === 'fraction' ? 'decimals' : 'main';
    const last = parts.at(-1);
    if (last?.type === kind) last.text += value;
    else parts.push({ type: kind, text: value });
  }
  return parts;
}

/** "1,250.5" with 2 digits gives 125050. Works on the text, so there is no floating-point error. */
export function parseDecimal(text: string, digits: number): number | null {
  const match = /^(-?)(\d*)(?:\.(\d*))?$/.exec(text.replaceAll(/[,\s]/g, ''));
  if (!match) return null;
  const [, sign, whole = '', fraction = ''] = match;
  if (whole + fraction === '' || fraction.length > digits) return null;
  const value = Number(whole + fraction.padEnd(digits, '0'));
  if (value > MAX_AMOUNT) return null;
  return sign && value !== 0 ? -value : value;
}

/** The reverse of parseDecimal, for filling an input: 125050 gives "1250.5". */
export function toDecimal(value: number, digits: number): string {
  return String(Number((value / 10 ** digits).toFixed(digits)));
}
