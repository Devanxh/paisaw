'use client';

import { LoaderCircle, ScanLine } from 'lucide-react';
import { type ChangeEvent, useRef, useState } from 'react';
import type { Receipt } from '@/lib/receipt';
import { Button } from './ui';

type Props = { digits: number; onRead: (receipt: Receipt) => void; onError: (message: string) => void };

/** Fills in the total and the items from a photo. On phones this offers the camera. */
export function ScanBill({ digits, onRead, onError }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const busy = progress !== null;

  const read = async (event: ChangeEvent<HTMLInputElement>) => {
    const photo = event.target.files?.[0];
    event.target.value = '';
    if (!photo) return;
    setProgress(0);
    try {
      const { scanBill } = await import('@/client/scan');
      const receipt = await scanBill(photo, digits, setProgress);
      if (receipt.total === null && receipt.items.length === 0) {
        onError('No prices could be read. Try again with the bill flat, close up and in good light.');
      } else onRead(receipt);
    } catch (problem) {
      console.error(problem);
      onError(
        navigator.onLine
          ? 'That photo couldn’t be read. Type the amount instead.'
          : 'The first scan needs internet, to fetch the reader.',
      );
    } finally {
      setProgress(null);
    }
  };

  return (
    <>
      <input
        ref={input}
        type="file"
        accept="image/*"
        aria-label="Photo of the bill"
        tabIndex={-1}
        className="sr-only"
        onChange={(event) => void read(event)}
      />
      <Button size="small" disabled={busy} onClick={() => input.current?.click()} aria-live="polite">
        {busy ? (
          <LoaderCircle className="size-4 animate-spin" aria-hidden />
        ) : (
          <ScanLine className="size-4" aria-hidden />
        )}
        {busy ? `Reading ${Math.round(progress * 100)}%` : 'Scan bill'}
      </Button>
    </>
  );
}
