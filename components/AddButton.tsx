'use client';

import { Plus } from 'lucide-react';
import { openSheet } from '@/client/navigate';
import { Button } from './ui';

/** In easy reach of a thumb on phones. Wide screens have the button near the top of the page. */
export function FloatingAddButton() {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-20 flex justify-center lg:hidden">
      <AddButton size="large" className="pointer-events-auto shadow-[0_8px_24px_-6px_rgb(0_0_0/0.45)]" />
    </div>
  );
}

export function AddButton({ className, size }: { className?: string; size?: 'large' }) {
  return (
    <Button look="primary" size={size} className={className} onClick={() => openSheet('expense')}>
      <Plus className="-ml-1 size-[18px]" aria-hidden /> Add expense
    </Button>
  );
}
