'use client';

import { type FormEvent, useState } from 'react';
import { toast } from 'sonner';
import { closeSheet } from '@/client/navigate';
import type { Group } from '@/lib/types';
import { cleanUpi, findUpi, setUpiEverywhere } from '@/lib/upi';
import { Button, Field, fieldClass, FormActions } from './ui';
import { useSave } from './useSave';

export const upiFieldProps = {
  inputMode: 'email',
  autoComplete: 'off',
  autoCapitalize: 'none',
  spellCheck: false,
  placeholder: 'name@bank',
} as const;

/** Your own UPI ID, for every group you are in. */
export function UpiForm({ groups, userId }: { groups: Group[]; userId: string }) {
  const me = groups.flatMap((group) => group.members).find((member) => member.userId === userId);
  const [text, setText] = useState((me && findUpi(groups, me)) ?? '');
  const { save, saving, error, setError } = useSave();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const upi = cleanUpi(text);
    if (upi === undefined) return setError('That doesn’t look like a UPI ID. It is like name@bank.');
    if (!(await save(...setUpiEverywhere(groups, userId, upi)))) return undefined;
    closeSheet();
    toast.success(upi ? 'UPI ID saved' : 'UPI ID removed');
    return undefined;
  };

  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="space-y-5">
      <Field label="UPI ID">
        <input
          {...upiFieldProps}
          data-focus
          value={text}
          onChange={(event) => setText(event.target.value)}
          className={fieldClass}
        />
      </Field>
      <p className="text-sm text-quiet">
        Friends in your groups see it when they pay you back. Only you can change it.
      </p>
      <FormActions error={error}>
        <Button look="primary" size="large" type="submit" disabled={saving} className="flex-1">
          Save
        </Button>
      </FormActions>
    </form>
  );
}
