'use client';

import { useState } from 'react';
import { change } from '@/client/store';
import type { OpInput } from '@/lib/ops';
import { RuleError } from '@/lib/split';

/** Saves a change and keeps the message to show if it isn't allowed. */
export function useSave() {
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  /** Resolves to true if every change was saved. */
  const save = async (...inputs: OpInput[]): Promise<boolean> => {
    setSaving(true);
    setError(null);
    try {
      for (const input of inputs) await change(input);
      return true;
    } catch (problem) {
      if (!(problem instanceof RuleError)) console.error(problem);
      setError(problem instanceof RuleError ? problem.message : 'This could not be saved on this device.');
      return false;
    } finally {
      setSaving(false);
    }
  };
  return { save, saving, error, setError };
}
