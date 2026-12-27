import { SignIn } from '@clerk/nextjs';
import { SignInPreview } from '@/components/SignInPreview';
import { Logo } from '@/components/ui';

/** The app's own colours, so the form follows light and dark like everything else. */
const appearance = {
  variables: {
    colorPrimary: 'var(--ink)',
    colorPrimaryForeground: 'var(--bg)',
    colorForeground: 'var(--ink)',
    colorMutedForeground: 'var(--quiet)',
    colorBackground: 'var(--card)',
    colorInput: 'var(--raised)',
    colorInputForeground: 'var(--ink)',
    colorNeutral: 'var(--ink)',
    colorDanger: 'var(--minus)',
    borderRadius: '0.75rem',
  },
};

export default function SignInPage() {
  return (
    <main className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex flex-col items-center justify-center gap-8 px-4 py-10">
        <div className="text-center">
          <Logo className="mx-auto size-14" />
          <h1 className="mt-5 text-3xl font-semibold tracking-tight">Welcome to Evenly</h1>
          <p className="mt-2 text-quiet">Split trips and household expenses with friends.</p>
        </div>
        <SignIn path="/sign-in" signUpUrl="/sign-in" withSignUp appearance={appearance} />
      </div>
      <SignInPreview />
    </main>
  );
}
