'use client';

import CurvedLoop from '../bits/CurvedLoop';
import { useMedia } from '../useMedia';

const EXCUSES = [
  'Kal deta hoon',
  'I’ll pay you back later',
  'Abhi cash nahi hai',
  'My UPI is down',
  'Didn’t I already pay?',
  'Bhai, next time pakka',
];

/** Things friends say. It moves with the page, and stands still for people who asked for less motion. */
export function Excuses() {
  const still = useMedia('(prefers-reduced-motion: reduce)');
  return (
    <section aria-label="Excuses you have heard before" className="overflow-hidden py-16 sm:py-20">
      {/* React Bits gives this a whole screen and capitals. A line of the page is enough. */}
      <div className="-ml-[60%] w-[220%] sm:ml-0 sm:w-full [&_svg]:normal-case! [&>div]:min-h-0!">
        <CurvedLoop
          marqueeText={EXCUSES.join(' ✦ ')}
          separator="✦"
          separatorColor="var(--brand)"
          speed={still ? 0 : 1.2}
          curveAmount={140}
          fontSize={84}
          fontWeight={600}
          letterSpacing={-2}
          className="font-display"
        />
      </div>
    </section>
  );
}
