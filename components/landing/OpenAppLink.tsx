'use client';

import Link from 'next/link';
import { useEffect, useSyncExternalStore } from 'react';
import { USER_KEY } from '@/lib/brand';

const never = () => () => {};
const isKnown = () => localStorage.getItem(USER_KEY) !== null;

type Props = { children: string; className: string };

/** Goes straight to the app on a device that has used it, and to the login otherwise. */
export function OpenAppLink({ children, className }: Props) {
  const known = useSyncExternalStore(never, isKnown, () => false);

  // Someone who installed the app never needs the homepage.
  useEffect(() => {
    if (window.matchMedia('(display-mode: standalone)').matches) window.location.replace('/app');
  }, []);

  return (
    <Link href={known ? '/app' : '/sign-in'} prefetch={false} className={className}>
      {known ? 'Open the app' : children}
    </Link>
  );
}
