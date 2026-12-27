'use client';

import { useEffect } from 'react';

/** Saves the app's files for offline use. Off in development, where it would serve old code. */
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    void (async () => {
      await navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' });
      const { active } = await navigator.serviceWorker.ready;
      const files = performance
        .getEntriesByType('resource')
        .map((entry) => entry.name)
        .filter((url) => url.startsWith(`${window.location.origin}/_next/static/`));
      active?.postMessage([...new Set(files)]);
      await navigator.storage?.persist?.();
    })();
  }, []);
  return null;
}
