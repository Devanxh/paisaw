'use client';

import { X } from 'lucide-react';
import { type ReactNode, useEffect, useRef } from 'react';
import { closeSheet } from '@/client/navigate';
import { IconButton } from './ui';

/** A dialog that sits at the bottom on phones and in the middle on larger screens. */
export function Sheet({ title, children }: { title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    // Otherwise the browser picks the close button.
    (dialog?.querySelector<HTMLElement>('[data-focus]') ?? dialog)?.focus();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      tabIndex={-1}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        closeSheet();
      }}
      className="sheet outline-none mx-auto mt-auto mb-0 max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-card text-ink open:flex sm:my-auto sm:rounded-3xl"
    >
      <header className="flex shrink-0 items-center justify-between border-b border-line py-2 pr-2 pl-5">
        <h2 className="text-lg font-semibold">{title}</h2>
        <IconButton label="Close" onClick={closeSheet}>
          <X className="size-5" />
        </IconButton>
      </header>
      <div className="overflow-y-auto overscroll-contain px-5 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        {children}
      </div>
    </dialog>
  );
}
