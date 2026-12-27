import { ClerkProvider } from '@clerk/nextjs';
import type { ReactNode } from 'react';

/** Everything that needs a login. The homepage stays outside, so it doesn't load Clerk. */
export default function AppLayout({ children }: { children: ReactNode }) {
  return <ClerkProvider>{children}</ClerkProvider>;
}
