'use client';

import { useSearchParams } from 'next/navigation';
import { goHome } from '@/client/navigate';
import { sync, useStore } from '@/client/store';
import { GroupView } from './GroupView';
import { Home } from './Home';
import { Sheets } from './Sheets';
import { SyncBar } from './SyncBar';
import { Button, Empty, Loading } from './ui';
import { useSession } from './useSession';

export function App() {
  const { signedIn } = useSession();
  const { user, groups, syncError } = useStore();
  const params = useSearchParams();
  const groupId = params.get('g');
  const sheet = params.get('sheet');

  if (!user || !groups) {
    if (!syncError) return <Loading />;
    return (
      <Empty
        title="Couldn’t load your groups"
        text={syncError}
        action={<Button onClick={() => void sync()}>Try again</Button>}
      />
    );
  }

  const group = groups.find((item) => item.id === groupId);
  return (
    <>
      <SyncBar />
      {groupId && !group && (
        <Empty
          title="This group isn’t here"
          text="It may have been deleted, or you may have left it."
          action={<Button onClick={goHome}>See your groups</Button>}
        />
      )}
      {group && <GroupView key={group.id} group={group} userId={user.id} tab={params.get('tab')} />}
      {!groupId && <Home groups={groups} user={user} signedIn={signedIn} />}
      {sheet && <Sheets key={sheet} sheet={sheet} groups={groups} group={group} user={user} />}
    </>
  );
}
