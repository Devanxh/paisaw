import { SignIn } from '@clerk/nextjs';
import Link from 'next/link';
import { Logo } from '@/components/ui';
import { APP_NAME } from '@/lib/brand';

/** The app's own colours, so the form follows light and dark like everything else. */
const appearance = {
  variables: {
    colorPrimary: 'var(--brand)',
    colorPrimaryForeground: '#fff',
    colorForeground: 'var(--ink)',
    colorMutedForeground: 'var(--quiet)',
    colorBackground: 'var(--raised)',
    colorInput: 'var(--sunken)',
    colorInputForeground: 'var(--ink)',
    colorNeutral: 'var(--ink)',
    colorDanger: 'var(--minus)',
    borderRadius: '0.75rem',
  },
};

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
      <SignIn
        path="/sign-in"
        signUpUrl="/sign-in"
        fallbackRedirectUrl="/app"
        signUpFallbackRedirectUrl="/app"
        withSignUp
        appearance={appearance}
      />
    </main>
  );
}
