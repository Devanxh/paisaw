'use client';

import { CircleCheck, TriangleAlert } from 'lucide-react';
import { dayLabel } from '@/lib/dates';
import { type Row, severalPaid, type SplitwiseFile } from '@/lib/splitwise';

export const count = (number: number, word: string) => `${number} ${word}${number === 1 ? '' : 's'}`;

export function RowsSummary({ rows }: { rows: Row[] }) {
  const days = rows.map((row) => row.date).toSorted();
  const payments = rows.filter((row) => row.payment).length;
  return (
    <>
      <h3 className="font-semibold">
        {count(rows.length - payments, 'expense')}
        {payments > 0 && ` and ${count(payments, 'payment')}`}
      </h3>
      {rows.length > 0 && (
        <p className="text-sm text-quiet">
          {dayLabel(days[0] ?? '')} to {dayLabel(days.at(-1) ?? '')}
        </p>
      )}
    </>
  );
}

/** What to know about a file before importing it: whether it adds up, and what was guessed or unreadable. */
export function FileChecks({ file }: { file: SplitwiseFile }) {
  const { rows, skipped, matches } = file;
  const guessed = rows.filter(severalPaid).length;
  return (
    <>
      {matches !== null && (
        <p className="mt-3 flex items-start gap-2 border-t border-line pt-3 text-sm">
          {matches ? (
            <CircleCheck className="mt-0.5 size-4 shrink-0 text-plus" aria-hidden />
          ) : (
            <TriangleAlert className="mt-0.5 size-4 shrink-0 text-minus" aria-hidden />
          )}
          {matches
            ? `Adds up to the totals in the file${file.currencies.length > 1 ? ', before converting' : ''}.`
            : 'This doesn’t add up to the totals in the file. Check the balances before you import.'}
        </p>
      )}
      {guessed > 0 && (
        <p className="mt-2 text-sm text-quiet">
          {count(guessed, 'expense')} had several payers. The file doesn’t say how much each one paid, so that
          part is a guess. The balances don’t change.
        </p>
      )}
      {skipped.length > 0 && (
        <details className="mt-2 text-sm">
          <summary data-base-ui-swipe-ignore className="min-h-9 content-center font-medium">
            {skipped.length} {skipped.length === 1 ? 'entry' : 'entries'} can’t be used
          </summary>
          <ul className="space-y-2 pt-1">
            {skipped.map(({ date, description, reason }, index) => (
              // Rows have nothing that tells them apart, and the list never changes.
              // oxlint-disable-next-line react/no-array-index-key
              <li key={index}>
                <span className="font-medium">{description || 'No description'}</span>{' '}
                <span className="text-quiet">
                  {date}. {reason}
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  );
}
