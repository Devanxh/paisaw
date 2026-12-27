import { useSyncExternalStore } from 'react';
import { today } from '@/lib/dates';

const MINUTE = 60_000;

function subscribe(listener: () => void) {
  const timer = setInterval(listener, MINUTE);
  document.addEventListener('visibilitychange', listener);
  return () => {
    clearInterval(timer);
    document.removeEventListener('visibilitychange', listener);
  };
}

/** Today's date, for things that stay on the page past midnight. */
export const useToday = () => useSyncExternalStore(subscribe, today, today);
