'use client';

import { FileSpreadsheet } from 'lucide-react';
import { type ChangeEvent, type ReactNode, useRef, useState } from 'react';
import { RuleError } from '@/lib/split';
import { readSplitwise, type SplitwiseFile } from '@/lib/splitwise';
import { Button, Problem } from '../ui';

export type Chosen = { name: string; file: SplitwiseFile };

/** Reads a CSV file from Splitwise or from here. It never leaves the device. */
export function ChooseFile({
  onChoose,
  children,
}: {
  onChoose: (chosen: Chosen) => void;
  children: ReactNode;
}) {
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const read = async (event: ChangeEvent<HTMLInputElement>) => {
    const picked = event.target.files?.[0];
    event.target.value = '';
    if (!picked) return;
    try {
      onChoose({ name: picked.name, file: readSplitwise(await picked.text()) });
    } catch (problem) {
      if (!(problem instanceof RuleError)) console.error(problem);
      setError(problem instanceof RuleError ? problem.message : 'This file couldn’t be opened.');
    }
  };

  return (
    <div className="space-y-6">
      {children}
      <input
        ref={input}
        type="file"
        accept=".csv,text/csv"
        aria-label="CSV file"
        tabIndex={-1}
        className="sr-only"
        onChange={(event) => void read(event)}
      />
      {error && <Problem>{error}</Problem>}
      <Button look="primary" size="large" className="w-full" onClick={() => input.current?.click()}>
        <FileSpreadsheet className="size-5" aria-hidden /> Choose the file
      </Button>
    </div>
  );
}
