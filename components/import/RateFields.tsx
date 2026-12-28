'use client';

import type { Currency } from '@/lib/splitwise';
import { Field, fieldClass } from '../ui';

type Props = {
  fields: { code: Currency; text: string }[];
  into: string;
  onRate: (code: Currency, text: string) => void;
};

export function RateFields({ fields, into, onRate }: Props) {
  return (
    <>
      {fields.map(({ code, text }) => (
        <Field key={code} label={`1 ${code} in ${into}`}>
          <input
            inputMode="decimal"
            autoComplete="off"
            placeholder="Rate"
            value={text}
            onChange={(event) => onRate(code, event.target.value)}
            className={fieldClass}
          />
        </Field>
      ))}
      <p className="text-sm text-quiet">
        A group here has one currency. These are today’s rates, so change them if you agreed on others.
      </p>
    </>
  );
}
