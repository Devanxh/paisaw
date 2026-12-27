/** A price is null when it was there but couldn't be read for sure, so that a person fills it in. */
export type Receipt = { total: number | null; items: { name: string; amount: number | null }[] };

/** Lines with a price that isn't something anyone ordered. */
const NOT_AN_ITEM =
  /%|\b(total|amount|amt|tax|[csi]?gst|vat|cess|service|round(ed)?|discount|change|cash|card|upi|paid|balance|due|tip|qty|rate|invoice|bill\s*no|gstin|fssai|phone|tel|mob|date|time|table|token|savings?|thank)\b/i;
/** Everything below these is about paying. */
const END_OF_ITEMS = /\b(sub\s*-?\s*total|grand|net\s|total)\b/i;
const TOTAL =
  /\b(grand\s*total|net\s*(amount|amt|payable|total)|amount\s*(due|payable)|bill\s*(amount|total)|to\s*pay|total)\b/i;
const NOT_THE_TOTAL = /\b(sub\s*-?\s*total|total\s*(qty|items?|savings?|discount|tax|gst))\b/i;
const STRONG_TOTAL = /grand|net|payable|due|to\s*pay/i;

/** The last thing on a line, if it looks like a number: "1,250.00", "₹ 90", "120.00/-", "320-00". */
const LAST_NUMBER = /(?:^|[\s:₹$€£]|rs\.?)(\d[\d.,:-]*)\s*(?:\/-)?\s*$/i;
const PRICE = /^(\d{1,3}(,\d{2,3})+|\d+)(\.\d{1,2})?$/;

type Line = { text: string; before: string; amount: number | null };

function readLine(raw: string, digits: number): Line | null {
  // Prices are often read with a space around the point.
  const text = raw.trim().replaceAll(/(\d)\s*\.\s*(\d{2})\b/g, '$1.$2');
  const match = LAST_NUMBER.exec(text);
  if (!match?.[1]) return null;
  // The point itself is the hardest part to read, and comes out as a dash or a comma.
  const number = match[1].replace(/[,:-](\d{2})$/, '.$1');
  const amount = PRICE.test(number) ? Math.round(Number(number.replaceAll(',', '')) * 10 ** digits) : null;
  return amount === 0 ? null : { text, before: text.slice(0, match.index), amount };
}

/** "2 x Masala Dosa  2  120.00" gives "Masala Dosa": the counts and rates beside a name aren't part of it. */
function cleanName(text: string): string {
  return text
    .replace(/^\W*\d{1,3}\s*(?:[x×*.)]|\s)\s*/i, '')
    .replace(/(?:[\s@x×*]+(?:₹|rs\.?)?\d+(?:[.,]\d+)*)+\s*$/i, '')
    .replaceAll(/[^\p{L}\p{N}&'()/\s-]/gu, ' ')
    .replaceAll(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
}

function findTotal(lines: Line[]): number | null {
  const totals = lines.filter(
    ({ text, amount }) => amount !== null && TOTAL.test(text) && !NOT_THE_TOTAL.test(text),
  );
  const largest = Math.max(0, ...totals.map((line) => line.amount ?? 0));
  return totals.findLast((line) => STRONG_TOTAL.test(line.text))?.amount ?? (largest || null);
}

/** Finds the items and the total in the text of a photographed bill. A person checks the result. */
export function readReceipt(text: string, digits: number): Receipt {
  const lines = text.split('\n').flatMap((raw) => readLine(raw, digits) ?? []);
  const total = findTotal(lines);
  const end = lines.findIndex((line) => END_OF_ITEMS.test(line.text));
  const items = lines
    .slice(0, end === -1 ? undefined : end)
    .filter((line) => !NOT_AN_ITEM.test(line.text))
    .map(({ before, amount }) => ({
      name: cleanName(before),
      // More than the whole bill means that a point was missed.
      amount: amount !== null && total !== null && amount > total ? null : amount,
    }))
    .filter((item) => /\p{L}{2}/u.test(item.name));
  return { total, items };
}
