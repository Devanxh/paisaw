import { SignIn } from '@clerk/nextjs';
import { Logo } from '@/components/ui';

export default function SignInPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-8 px-4 py-10">
      <div className="text-center">
        <Logo className="mx-auto size-14" />
        <h1 className="mt-5 text-3xl font-semibold tracking-tight">Evenly</h1>
        <p className="mt-2 text-quiet">Split trips and household expenses with friends.</p>
      </div>
      <SignIn path="/sign-in" signUpUrl="/sign-in" withSignUp />
    </main>
  );
}
