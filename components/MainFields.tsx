'use client';

import type { RefObject } from 'react';
import { currencyDigits, currencySymbol } from '@/lib/money';
import type { Suggestion } from '@/lib/overview';
import { CategoryTile } from './icons';

type Props = {
  currency: string;
  amountRef: RefObject<HTMLInputElement | null>;
  itemRef: RefObject<HTMLInputElement | null>;
  amountText: string;
  onAmount: (text: string) => void;
  description: string;
  onDescription: (text: string) => void;
  category: string;
  errors: { amount?: string; item?: string };
  suggestions: Suggestion[];
  onSuggestion: (item: Suggestion) => void;
  /** Puts the cursor in the amount. Off when editing, so the keyboard doesn't cover the form. */
  startHere: boolean;
};

const box =
  'flex items-center gap-3 rounded-2xl border-2 border-field bg-raised px-4 transition-[border-color,box-shadow] duration-150 focus-within:border-ink focus-within:shadow-[0_0_0_4px_var(--accent)] has-aria-invalid:border-minus';

/** The two things every expense needs, and the only two that stand out. */
export function MainFields(props: Props) {
  const { currency, amountRef, itemRef, amountText, onAmount, description, onDescription } = props;
  const { category, errors, suggestions, onSuggestion, startHere } = props;

  return (
    <div className="space-y-4">
      <div>
        <label htmlFor="amount" className="mb-1.5 block text-sm font-semibold">
          Amount
        </label>
        <div className={box}>
          <span aria-hidden className="text-3xl font-medium text-quiet">
            {currencySymbol(currency)}
          </span>
          <input
            id="amount"
            ref={amountRef}
            data-focus={startHere || undefined}
            inputMode={currencyDigits(currency) > 0 ? 'decimal' : 'numeric'}
            enterKeyHint="next"
            autoComplete="off"
            placeholder="0"
            aria-required
            aria-invalid={errors.amount ? true : undefined}
            aria-describedby={errors.amount ? 'amount-error' : undefined}
            value={amountText}
            onChange={(event) => onAmount(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== 'Enter' || description) return;
              event.preventDefault();
              itemRef.current?.focus();
            }}
            className="min-h-18 w-full min-w-0 bg-transparent text-[2.5rem] font-semibold tracking-tight tabular-nums outline-none placeholder:text-quiet/60"
          />
        </div>
        {errors.amount && <FieldError id="amount-error">{errors.amount}</FieldError>}
      </div>

      <div>
        <label htmlFor="item" className="mb-1.5 block text-sm font-semibold">
          What was it for?
        </label>
        <div className={`${box} pl-2.5`}>
          <CategoryTile category={category} />
          <input
            id="item"
            ref={itemRef}
            enterKeyHint="done"
            autoComplete="off"
            maxLength={120}
            placeholder="Dinner"
            aria-required
            aria-invalid={errors.item ? true : undefined}
            aria-describedby={errors.item ? 'item-error' : undefined}
            value={description}
            onChange={(event) => onDescription(event.target.value)}
            className="min-h-14 w-full min-w-0 bg-transparent text-lg font-medium outline-none placeholder:font-normal placeholder:text-quiet"
          />
        </div>
        {errors.item && <FieldError id="item-error">{errors.item}</FieldError>}
        {suggestions.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-2">
            {suggestions.map((item) => (
              <button
                key={item.description}
                type="button"
                onClick={() => onSuggestion(item)}
                className="min-h-9 max-w-full truncate rounded-full bg-sunken px-3.5 text-sm font-medium transition-colors hover:bg-line"
              >
                {item.description}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function FieldError({ id, children }: { id: string; children: string }) {
  return (
    <p id={id} className="mt-1.5 text-sm font-medium text-minus">
      {children}
    </p>
  );
}
