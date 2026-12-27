'use client';

import { CloudOff, RefreshCw, TriangleAlert } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import { openSheet } from '@/client/navigate';
import { useStore } from '@/client/store';

function subscribe(listener: () => void) {
  window.addEventListener('online', listener);
  window.addEventListener('offline', listener);
  return () => {
    window.removeEventListener('online', listener);
    window.removeEventListener('offline', listener);
  };
}

const count = (number: number, word: string) => `${number} ${word}${number === 1 ? '' : 's'}`;

/** Appears only when something hasn't reached the server. */
export function SyncBar() {
  const { pending, syncError } = useStore();
  const online = useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true,
  );
  const refused = pending.filter((item) => item.error).length;
  const waiting = pending.length - refused;
  const stuck = !online || syncError !== null;

  return (
    <div aria-live="polite" className="mx-auto max-w-2xl px-4 text-sm lg:max-w-6xl lg:px-8">
      {refused > 0 && (
        <button
          type="button"
          onClick={() => openSheet('refused')}
          className="mt-3 flex min-h-11 w-full items-center gap-2.5 rounded-xl border border-line bg-card px-3.5 text-left font-medium"
        >
          <TriangleAlert className="size-4 shrink-0 text-minus" aria-hidden />
          <span className="flex-1">{count(refused, 'change')} couldn’t be saved</span>
          <span className="underline underline-offset-4">Review</span>
        </button>
      )}
      {stuck && (
        <p className="mt-3 flex min-h-11 items-center gap-2.5 rounded-xl bg-sunken px-3.5 text-quiet">
          {online ? (
            <RefreshCw className="size-4 shrink-0" aria-hidden />
          ) : (
            <CloudOff className="size-4 shrink-0" aria-hidden />
          )}
          {online ? 'Can’t reach the server.' : 'You’re offline.'}{' '}
          {waiting > 0
            ? `${count(waiting, 'change')} saved here, to be sent later.`
            : 'You can keep adding expenses.'}
        </p>
      )}
    </div>
  );
}
