import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { GoogleButton } from '@/components/GoogleButton';
import { Logo } from '@/components/ui';
import { APP_NAME } from '@/lib/brand';

export const metadata: Metadata = { title: 'Sign in' };

export default function SignInPage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-9 px-5 py-10">
      <div className="text-center">
        <Link href="/" aria-label={APP_NAME} className="mx-auto block w-fit">
          <Logo className="size-14" />
        </Link>
        <h1 className="mt-6 font-display text-4xl font-semibold tracking-[-0.025em]">Who paid for what?</h1>
        <p className="mt-2.5 text-balance text-quiet">Sign in and find out.</p>
      </div>
      <Suspense>
        <GoogleButton />
      </Suspense>
      <Link href="/privacy" className="flex min-h-11 items-center text-sm text-quiet hover:text-ink">
        What is kept about you
      </Link>
    </main>
  );
}
