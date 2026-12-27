'use client';

import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { signIn } from '@/client/login';
import { Problem } from './ui';

/** Only addresses inside the app, so a link can't use the login to send someone elsewhere. */
const safePath = (path: string | null) => (path && /^\/(?![/\\])/.test(path) ? path : '/app');

export function GoogleButton() {
  const params = useSearchParams();
  const [leaving, setLeaving] = useState(false);
  const [error, setError] = useState(
    params.has('error') ? 'Google didn’t finish signing you in. Please try again.' : null,
  );

  const start = async () => {
    setLeaving(true);
    setError(null);
    try {
      await signIn(safePath(params.get('redirect_url')));
    } catch {
      setLeaving(false);
      setError(
        navigator.onLine
          ? 'Signing in isn’t working right now. Try again in a moment.'
          : 'Signing in needs internet.',
      );
    }
  };

  return (
    <div className="w-full max-w-xs">
      <button
        type="button"
        disabled={leaving}
        onClick={() => void start()}
        className="flex min-h-13 w-full items-center justify-center gap-3 rounded-full border border-line bg-raised px-6 text-[17px] font-semibold transition-[background-color,scale] hover:bg-sunken active:scale-[0.98] disabled:opacity-60"
      >
        <svg viewBox="0 0 48 48" aria-hidden className="size-5">
          <path
            fill="#EA4335"
            d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
          />
          <path
            fill="#4285F4"
            d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
          />
          <path
            fill="#FBBC05"
            d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
          />
          <path
            fill="#34A853"
            d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
          />
        </svg>
        {leaving ? 'Opening Google' : 'Continue with Google'}
      </button>
      {error && <Problem>{error}</Problem>}
    </div>
  );
}
