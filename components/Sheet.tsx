'use client';

import { Drawer } from '@base-ui/react/drawer';
import { X } from 'lucide-react';
import { memo, type ReactNode, useRef, useSyncExternalStore } from 'react';
import { closeSheet } from '@/client/navigate';
import { IconButton } from './ui';

/** While a sheet slides away, it keeps showing what it had, even if that was just deleted. */
const Frozen = memo(
  ({ children }: { closing: boolean; children: ReactNode }) => children,
  (_before, after) => after.closing,
);

const WIDE = '(min-width: 640px)';

function subscribe(listener: () => void) {
  const query = window.matchMedia(WIDE);
  query.addEventListener('change', listener);
  return () => query.removeEventListener('change', listener);
}

type Props = { open: boolean; name: string; title: string; children: ReactNode };

/** Slides up from the bottom on phones, where it can be swiped away. A centred dialog elsewhere. */
export function Sheet({ open, name, title, children }: Props) {
  const popup = useRef<HTMLDivElement>(null);
  const wide = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(WIDE).matches,
    () => false,
  );
  return (
    <Drawer.Root open={open} onOpenChange={(next) => !next && closeSheet()} swipeDirection="down">
      <Drawer.VirtualKeyboardProvider>
        <Drawer.Portal>
          <Drawer.Backdrop className="sheet-backdrop" />
          <Drawer.Viewport className="sheet-view">
            <Drawer.Popup
              ref={popup}
              className="sheet bg-raised text-ink shadow-2xl"
              initialFocus={() => popup.current?.querySelector<HTMLElement>('[data-focus]') ?? popup.current}
            >
              <Frozen closing={!open}>
                <div
                  key={name}
                  className="flex min-h-0 flex-1 flex-col"
                  data-base-ui-swipe-ignore={wide || undefined}
                >
                  <div
                    aria-hidden
                    className="mx-auto mt-2 h-1 w-9 shrink-0 rounded-full bg-pressed sm:hidden"
                  />
                  <header className="flex shrink-0 items-center justify-between py-1.5 pr-2 pl-5 sm:pt-3">
                    <Drawer.Title className="truncate text-[17px] font-medium tracking-tight">
                      {title}
                    </Drawer.Title>
                    <IconButton label="Close" onClick={closeSheet}>
                      <X className="size-5" />
                    </IconButton>
                  </header>
                  <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
                    {children}
                  </div>
                </div>
              </Frozen>
            </Drawer.Popup>
          </Drawer.Viewport>
        </Drawer.Portal>
      </Drawer.VirtualKeyboardProvider>
    </Drawer.Root>
  );
}
