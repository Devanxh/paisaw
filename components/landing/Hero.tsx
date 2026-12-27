'use client';

import dynamic from 'next/dynamic';
import RotatingText from '../bits/RotatingText';
import { OpenAppLink } from './OpenAppLink';
import { Seesaw } from './Seesaw';

// Only decoration, so it isn't part of the page that has to arrive first.
const DotField = dynamic(() => import('../bits/DotField'), { ssr: false });

const THINGS = ['dinner', 'the cab', 'the villa', 'the Wi-Fi', 'chai'];

export function Hero() {
  return (
    <section className="relative isolate overflow-hidden rounded-[2rem] bg-brand text-white sm:rounded-[2.5rem]">
      <div aria-hidden className="absolute inset-0 -z-10">
        <DotField
          gradientFrom="#ffffff"
          gradientTo="#ffffff"
          baseOpacity={0.16}
          glowIntensity={0.25}
          dotSpacing={22}
          holdToZoom={false}
          maxDevicePixelRatio={1.5}
          style={{ width: '100%', height: '100%' }}
        />
      </div>
      <div className="px-5 pt-12 pb-10 sm:px-10 sm:pt-14 lg:px-14">
        <div className="grid items-end gap-x-12 gap-y-7 lg:grid-cols-[minmax(0,1fr)_21rem]">
          <h1
            aria-label="Who paid for dinner?"
            className="font-display text-[clamp(3.25rem,9.2vw,8.25rem)] leading-[0.95] font-semibold tracking-[-0.025em]"
          >
            <span aria-hidden>
              Who paid
              <span className="flex items-center gap-[0.2em]">
                for
                <RotatingText
                  texts={THINGS}
                  rotationInterval={3200}
                  staggerDuration={0.012}
                  transition={{ type: 'spring', damping: 30, stiffness: 520 }}
                  highlight
                  highlightColor="#ffd24a"
                  mainClassName="-rotate-2"
                />
              </span>
            </span>
          </h1>
          <div>
            <p className="text-lg text-pretty text-white/90">
              Paisaw remembers, so nobody has to bring it up. Add what you spent, and it works out who owes
              whom.
            </p>
            <OpenAppLink className="mt-6 inline-flex min-h-13 items-center rounded-full bg-white px-7 text-[17px] font-semibold text-[#2a1fa0] transition-[scale] active:scale-[0.97]">
              Start a group
            </OpenAppLink>
          </div>
        </div>
        <div className="mt-12 lg:mt-6">
          <Seesaw />
        </div>
      </div>
    </section>
  );
}
