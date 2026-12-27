'use client';

import { type RefObject, useId } from 'react';
import type { Suggestion } from '@/lib/overview';
import { AmountInput } from './AmountInput';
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

/** The two things every expense needs, in one block. Nothing else on the form is filled in like this. */
export function MainFields(props: Props) {
  const { currency, amountRef, itemRef, amountText, onAmount, description, onDescription } = props;
  const { category, errors, suggestions, onSuggestion, startHere } = props;
  // The form can be on the page and in a sheet at the same time.
  const id = useId();

  return (
    <div>
      <div className="rounded-2xl bg-sunken has-aria-invalid:outline-2 has-aria-invalid:outline-minus">
        <div className="px-4 pt-4 pb-2 text-center">
          <label htmlFor={`${id}amount`} className="text-sm text-quiet">
            Amount
          </label>
          <AmountInput
            id={`${id}amount`}
            ref={amountRef}
            data-focus={startHere || undefined}
            currency={currency}
            enterKeyHint="next"
            aria-invalid={errors.amount ? true : undefined}
            aria-describedby={errors.amount ? `${id}amount-error` : undefined}
            value={amountText}
            onChange={onAmount}
            onKeyDown={(event) => {
              if (event.key !== 'Enter' || description) return;
              event.preventDefault();
              itemRef.current?.focus();
            }}
          />
          {errors.amount && <FieldError id={`${id}amount-error`}>{errors.amount}</FieldError>}
        </div>
        <div className="mx-4 border-t border-line" />
        <div className="flex items-center gap-3 px-4 py-3.5">
          <CategoryTile category={category} />
          <div className="min-w-0 flex-1">
            <label htmlFor={`${id}item`} className="block text-sm text-quiet">
              What was it for?
            </label>
            <input
              id={`${id}item`}
              ref={itemRef}
              enterKeyHint="done"
              autoComplete="off"
              maxLength={120}
              placeholder="Dinner, taxi, rent"
              aria-required
              aria-invalid={errors.item ? true : undefined}
              aria-describedby={errors.item ? `${id}item-error` : undefined}
              value={description}
              onChange={(event) => onDescription(event.target.value)}
              className="amount w-full bg-transparent text-lg font-semibold outline-none placeholder:font-normal placeholder:text-quiet"
            />
            {errors.item && <FieldError id={`${id}item-error`}>{errors.item}</FieldError>}
          </div>
        </div>
      </div>
      {suggestions.length > 0 && (
        <div className="no-scrollbar -mx-5 mt-3 flex gap-1.5 overflow-x-auto px-5">
          {suggestions.map((item) => (
            <button
              key={item.description}
              type="button"
              onClick={() => onSuggestion(item)}
              className="min-h-9 shrink-0 rounded-full border border-line px-3.5 text-sm text-quiet transition-colors hover:bg-sunken hover:text-ink"
            >
              {item.description}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function FieldError({ id, children }: { id: string; children: string }) {
  return (
    <p id={id} className="mt-1 text-sm text-minus">
      {children}
    </p>
  );
}
