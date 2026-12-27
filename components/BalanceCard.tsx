import type { CSSProperties, ReactNode } from 'react';
import type { Friend } from '@/lib/overview';
import SpotlightCard from './bits/SpotlightCard';
import { hueStyle } from './icons';
import { Scale } from './Scale';
import { RollingMoney } from './RollingMoney';
import { Money } from './ui';

type Props = {
  friends: Friend[];
  currency: string;
  /** A group's own colour. The app's colour without one. */
  hue?: number;
  children?: ReactNode;
};

const totalOf = (friends: Friend[]) => friends.reduce((sum, friend) => sum + friend.amount, 0);

const HEADINGS = {
  none: 'Nobody owes anything',
  even: 'It evens out',
  get: 'You are owed',
  owe: 'You owe',
};

function direction(net: number): keyof typeof HEADINGS {
  if (net === 0) return 'even';
  return net > 0 ? 'get' : 'owe';
}

/** The difference: what is left once everything you owe and are owed is put together. */
export function BalanceCard({ friends, currency, hue, children }: Props) {
  const here = friends.filter((friend) => friend.currency === currency);
  const net = totalOf(here);
  const toGet = totalOf(here.filter((friend) => friend.amount > 0));
  const others = [...new Set(friends.map((friend) => friend.currency))].filter((item) => item !== currency);

  // Long amounts step down so that the scale keeps its room.
  const long = Math.abs(net) >= 1_000_000;

  return (
    <SpotlightCard
      role="region"
      aria-label="Your balance"
      spotlightColor="#ffffff"
      spotlightSize={420}
      style={
        {
          ...(hue !== undefined && hueStyle(hue)),
          '--spotlight-card-surface': hue === undefined ? 'var(--brand)' : 'oklch(0.47 0.14 var(--hue))',
          '--spotlight-card-border': 'transparent',
          '--spotlight-card-shadow': 'none',
        } as CSSProperties
      }
      className="@container min-w-0 rounded-[1.75rem]! p-6! text-white"
    >
      <div className="grid gap-x-6 gap-y-4 @md:grid-cols-[auto_minmax(11rem,1fr)]">
        <div className="flex min-w-0 flex-col justify-center">
          <p className="font-medium text-white/90">{HEADINGS[here.length === 0 ? 'none' : direction(net)]}</p>
          {here.length === 0 ? (
            <p className="mt-1 font-display text-5xl leading-[1.1] font-semibold tracking-[-0.025em]">
              All even
            </p>
          ) : (
            <RollingMoney
              amount={Math.abs(net)}
              currency={currency}
              className={`mt-1 leading-[1.1] ${long ? 'text-[clamp(2.5rem,9cqi,4rem)]' : 'text-[clamp(3.25rem,14cqi,5rem)]'}`}
            />
          )}
          {others.map((other) => {
            const amount = totalOf(friends.filter((friend) => friend.currency === other));
            if (amount === 0) return null;
            return (
              <p key={other} className="mt-1 text-sm text-white/90">
                {amount > 0 ? 'And you are owed ' : 'And you owe '}
                <Money amount={Math.abs(amount)} currency={other} className="font-semibold text-white" />
              </p>
            );
          })}
          {children && <div className="mt-4 flex gap-2">{children}</div>}
        </div>
        <div className="flex min-w-0 flex-col items-center justify-end @md:items-end">
          <Scale friends={here} />
          <p className="flex w-full max-w-80 justify-between gap-4 text-sm text-white/90">
            <span>
              You owe <Money amount={toGet - net} currency={currency} className="font-semibold text-white" />
            </span>
            <span className="text-end">
              You get <Money amount={toGet} currency={currency} className="font-semibold text-white" />
            </span>
          </p>
        </div>
      </div>
    </SpotlightCard>
  );
}
