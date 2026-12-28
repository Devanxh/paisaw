'use client';

import { CloudOff, RefreshCw, TriangleAlert } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import { openSheet } from '@/client/navigate';
import { sync, useStore } from '@/client/store';
import { Button } from './ui';

function subscribe(listener: () => void) {
  window.addEventListener('online', listener);
  window.addEventListener('offline', listener);
  return () => {
    window.removeEventListener('online', listener);
    window.removeEventListener('offline', listener);
  };
}

const count = (number: number, word: string) => `${number} ${word}${number === 1 ? '' : 's'}`;

const SAFE = 'Everything is saved on this device.';

/** Appears only when something hasn't reached the server. */
export function SyncBar() {
  const { pending, syncError, serverFailed } = useStore();
  const online = useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true,
  );
  const refused = pending.filter((item) => item.error).length;
  const waiting = pending.length - refused;
  const stuck = !online || syncError !== null;

  return (
    <>
      <div className="mx-auto max-w-xl px-5 text-sm lg:max-w-6xl lg:px-10">
        {refused > 0 && (
          <button
            type="button"
            onClick={() => openSheet('refused')}
            className="mt-3 flex min-h-11 w-full items-center gap-2.5 rounded-xl bg-sunken px-3.5 text-left font-medium"
          >
            <TriangleAlert className="size-4 shrink-0 text-minus" aria-hidden />
            <span className="flex-1">{count(refused, 'change')} couldn’t be saved</span>
            <span className="underline underline-offset-4">Review</span>
          </button>
        )}
        {stuck && (
          <div className="mt-3 flex min-h-11 items-center gap-2.5 rounded-xl bg-sunken py-1 pr-1.5 pl-3.5 text-quiet">
            <CloudOff className="size-4 shrink-0" aria-hidden />
            <p aria-live="polite" className="flex-1 py-1.5">
              {online
                ? serverFailed
                  ? 'The server had a problem.'
                  : 'Can’t reach the server.'
                : 'You’re offline.'}{' '}
              {waiting > 0
                ? `${count(waiting, 'change')} still to sync. ${SAFE}`
                : online
                  ? 'Trying again soon.'
                  : 'You can keep adding expenses.'}
            </p>
            {online && (
              <Button size="small" look="quiet" onClick={() => void sync()}>
                Retry
              </Button>
            )}
          </div>
        )}
      </div>
      {waiting > 0 && !stuck && <Syncing waiting={waiting} />}
    </>
  );
}

/** Floats, so that nothing on the page moves. It fades in late enough to skip the quickest syncs. */
function Syncing({ waiting }: { waiting: number }) {
  return (
    <div className="syncing pointer-events-none fixed inset-x-0 bottom-[calc(max(1.25rem,env(safe-area-inset-bottom))+4.25rem)] z-20 flex justify-center lg:bottom-6">
      <p
        role="status"
        className="flex min-h-9 items-center gap-2 rounded-full border border-line bg-raised px-3.5 text-sm font-medium text-ink shadow-lg"
      >
        <RefreshCw className="size-4 animate-spin text-brand-text" aria-hidden />
        Syncing {count(waiting, 'change')}
      </p>
    </div>
  );
}
