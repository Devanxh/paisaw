import { SignIn } from '@clerk/nextjs';
import { Logo } from '@/components/ui';

/** The app's own colours, so the form follows light and dark like everything else. */
const appearance = {
  variables: {
    colorPrimary: 'var(--ink)',
    colorPrimaryForeground: 'var(--bg)',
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
        <Logo className="mx-auto size-12" />
        <h1 className="mt-6 text-4xl font-medium tracking-[-0.04em]">Split it evenly</h1>
        <p className="mt-2.5 text-balance text-quiet">Trips and household expenses, shared with friends.</p>
      </div>
      <SignIn path="/sign-in" signUpUrl="/sign-in" withSignUp appearance={appearance} />
    </main>
  );
}
