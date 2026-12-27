'use client';

import { useClerk } from '@clerk/nextjs';
import { useState } from 'react';
import { eraseLocal, useStore } from '@/client/store';
import type { User } from '@/lib/types';
import { Avatar, Button } from './ui';

export function AccountMenu({ user, signedIn }: { user: User; signedIn: boolean }) {
  const { signOut } = useClerk();
  const { pending } = useStore();
  const [leaving, setLeaving] = useState(false);

  const leave = async () => {
    setLeaving(true);
    await signOut(async () => {
      await eraseLocal();
      window.location.assign('/sign-in');
    });
  };

  return (
    <details className="relative">
      <summary
        aria-label="Account"
        className="flex size-11 list-none items-center justify-center rounded-full [&::-webkit-details-marker]:hidden"
      >
        <Avatar member={user} />
      </summary>
      <div className="absolute right-0 z-10 mt-1 w-64 rounded-2xl border border-line bg-raised p-3 shadow-lg">
        <p className="truncate px-1 font-medium">{user.name}</p>
        {pending.length > 0 && (
          <p className="mt-1 px-1 text-sm text-danger">
            {pending.length} unsent {pending.length === 1 ? 'change' : 'changes'} will be lost if you sign
            out.
          </p>
        )}
        <Button className="mt-3 w-full" disabled={!signedIn || leaving} onClick={() => void leave()}>
          {pending.length > 0 ? 'Sign out anyway' : 'Sign out'}
        </Button>
        {!signedIn && <p className="mt-2 px-1 text-sm text-quiet">Signing out needs internet.</p>}
      </div>
    </details>
  );
}
