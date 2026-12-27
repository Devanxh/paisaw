import { Suspense } from 'react';
import { Join } from '@/components/Join';
import { Loading } from '@/components/ui';

export default function JoinPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Join />
    </Suspense>
  );
}
