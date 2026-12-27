import { Suspense } from 'react';
import { App } from '@/components/App';
import { Loading } from '@/components/ui';

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <App />
    </Suspense>
  );
}
