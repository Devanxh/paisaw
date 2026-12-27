'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { callApi } from '@/client/api';
import type { Invite } from '@/lib/types';
import { GroupTile } from './icons';
import { Button, Empty, Loading, Problem } from './ui';
import { useSession } from './useSession';

const messageOf = (problem: unknown) =>
  problem instanceof Error ? problem.message : 'Something went wrong. Try again.';

export function Join() {
  const { signedIn } = useSession();
  const code = useSearchParams().get('code') ?? '';
  const [invite, setInvite] = useState<Invite | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    if (!signedIn) return;
    callApi<Invite>(`/api/join?code=${encodeURIComponent(code)}`).then(
      (found) => {
        if (found.joined) window.location.replace(`/app?g=${found.groupId}`);
        else setInvite(found);
      },
      (problem) => setError(messageOf(problem)),
    );
  }, [signedIn, code]);

  const join = async (memberId: string | null) => {
    setJoining(true);
    setError(null);
    try {
      const { groupId } = await callApi<{ groupId: string }>('/api/join', { code, memberId });
      window.location.replace(`/app?g=${groupId}`);
    } catch (problem) {
      setError(messageOf(problem));
      setJoining(false);
    }
  };

  if (!invite) {
    if (!error) return <Loading />;
    return (
      <Empty
        title="Couldn’t open this invite"
        text={error}
        action={<Button onClick={() => window.location.assign('/app')}>Go to your groups</Button>}
      />
    );
  }
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 py-10">
      <div>
        <GroupTile icon={invite.icon} size="large" />
        <h1 className="mt-4 font-display text-3xl font-semibold tracking-[-0.01em]">Join {invite.name}</h1>
        {invite.unclaimed.length > 0 && (
          <>
            <p className="mt-1 text-quiet">Which of these is you?</p>
            <div className="mt-4 space-y-2">
              {invite.unclaimed.map((person) => (
                <Button
                  key={person.id}
                  className="w-full"
                  disabled={joining}
                  onClick={() => void join(person.id)}
                >
                  {person.name}
                </Button>
              ))}
            </div>
          </>
        )}
        <Button
          look={invite.unclaimed.length > 0 ? 'quiet' : 'primary'}
          className="mt-4 w-full"
          disabled={joining}
          onClick={() => void join(null)}
        >
          {invite.unclaimed.length > 0 ? 'None of these, add me' : 'Join group'}
        </Button>
        {error && <Problem>{error}</Problem>}
      </div>
    </main>
  );
}
