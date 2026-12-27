'use client';

import { Plus } from 'lucide-react';
import { openSheet } from '@/client/navigate';
import { Button } from './ui';

/** In easy reach of a thumb on phones. Wide screens have the button in the page header. */
export function FloatingAddButton() {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 bg-linear-to-t from-bg to-transparent pt-10 pb-[max(1rem,env(safe-area-inset-bottom))] lg:hidden">
      <div className="mx-auto flex max-w-2xl justify-center px-4">
        <AddButton size="large" className="pointer-events-auto shadow-lg" />
      </div>
    </div>
  );
}

export function AddButton({ className, size }: { className?: string; size?: 'large' }) {
  return (
    <Button look="primary" size={size} className={className} onClick={() => openSheet('expense')}>
      <Plus className="size-5" aria-hidden /> Add expense
    </Button>
  );
}
