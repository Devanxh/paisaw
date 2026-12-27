'use client';

import {
  CarTaxiFront,
  Clapperboard,
  Coffee,
  Fuel,
  House,
  type LucideIcon,
  Pizza,
  ShoppingBasket,
  Utensils,
} from 'lucide-react';
import { type CSSProperties, useState } from 'react';
import { formatMoney } from '@/lib/money';
import { RollingMoney } from '../RollingMoney';

type Thing = { name: string; rupees: number; icon: LucideIcon };

const KABIR: Thing[] = [
  { name: 'Cab', rupees: 900, icon: CarTaxiFront },
  { name: 'Chai', rupees: 80, icon: Coffee },
  { name: 'Movie', rupees: 1200, icon: Clapperboard },
  { name: 'Villa', rupees: 6000, icon: House },
];
const YOU: Thing[] = [
  { name: 'Dinner', rupees: 2400, icon: Utensils },
  { name: 'Fuel', rupees: 1500, icon: Fuel },
  { name: 'Snacks', rupees: 240, icon: ShoppingBasket },
  { name: 'Pizza', rupees: 860, icon: Pizza },
];
const MOST_TILT = 8;

const heading = (net: number, empty: boolean) => {
  if (empty) return 'All even. Still friends.';
  if (net === 0) return 'Exactly even. Suspicious.';
  return net > 0 ? 'Kabir owes you' : 'You owe Kabir';
};

/** The whole idea of the app as a toy: put things on either side and see who owes whom. */
export function Seesaw() {
  const [on, setOn] = useState<ReadonlySet<string>>(new Set(['Cab', 'Dinner', 'Snacks']));
  const chosen = (things: Thing[]) => things.filter((thing) => on.has(thing.name));
  const paid = (things: Thing[]) => chosen(things).reduce((sum, thing) => sum + thing.rupees, 0);
  const [kabir, you] = [paid(KABIR), paid(YOU)];
  // Everything is split in two, so half of the difference is owed.
  const net = (you - kabir) / 2;
  const tilt = ((you - kabir) / Math.max(you, kabir, 1)) * MOST_TILT;

  const toggle = (name: string) => {
    const next = new Set(on);
    if (!next.delete(name)) next.add(name);
    setOn(next);
  };

  return (
    <div>
      <div aria-live="polite" className="text-center">
        <p className="text-lg font-medium text-white/90">{heading(net, on.size === 0)}</p>
        <RollingMoney
          amount={Math.abs(net) * 100}
          currency="INR"
          className="mt-1 text-[clamp(3.5rem,7vw,5.5rem)] leading-none"
        />
      </div>

      <div aria-hidden className="relative mx-auto h-48 max-w-4xl sm:h-52">
        <div
          className="beam absolute inset-x-0 bottom-16 h-3 rounded-full bg-white"
          style={{ '--tilt': `${tilt}deg` } as CSSProperties}
        >
          <Coins things={chosen(KABIR)} className="left-0" />
          <Coins things={chosen(YOU)} className="right-0" />
        </div>
        <svg viewBox="0 0 120 84" className="absolute bottom-0 left-1/2 h-17 -translate-x-1/2">
          <path d="M60 10 104 76H16Z" fill="#fff" stroke="#fff" strokeWidth="14" strokeLinejoin="round" />
        </svg>
      </div>

      <div className="mx-auto mt-6 grid max-w-4xl grid-cols-2 items-start gap-x-4 gap-y-6">
        <Chips title="Kabir paid for" things={KABIR} on={on} onToggle={toggle} />
        <Chips title="You paid for" things={YOU} on={on} onToggle={toggle} className="items-end text-end" />
        <button
          type="button"
          disabled={on.size === 0}
          onClick={() => setOn(new Set())}
          className="col-span-2 mx-auto min-h-12 rounded-full bg-black/25 px-6 font-semibold text-white transition-[background-color,opacity,scale] hover:bg-black/35 active:scale-[0.97] disabled:opacity-50"
        >
          Settle up
        </button>
      </div>
    </div>
  );
}

function Coins({ things, className }: { things: Thing[]; className: string }) {
  return (
    <span
      className={`absolute bottom-full flex w-[42%] flex-wrap-reverse items-end justify-center ${className}`}
    >
      {things.map(({ name, rupees, icon: Icon }) => {
        const size = `${2.25 + Math.sqrt(rupees / 6000) * 3}rem`;
        return (
          <span
            key={name}
            style={{ width: size, height: size }}
            className="coin -mx-0.5 flex shrink-0 items-center justify-center rounded-full bg-coin text-[#3a2a00] ring-3 ring-brand"
          >
            <Icon className="size-1/2" />
          </span>
        );
      })}
    </span>
  );
}

type ChipsProps = {
  title: string;
  things: Thing[];
  on: ReadonlySet<string>;
  onToggle: (name: string) => void;
  className?: string;
};

function Chips({ title, things, on, onToggle, className = '' }: ChipsProps) {
  return (
    <div role="group" aria-label={title} className={`flex flex-col gap-2.5 ${className}`}>
      <p className="font-medium text-white/90">{title}</p>
      <div className={`flex flex-wrap gap-2 ${className ? 'justify-end' : ''}`}>
        {things.map(({ name, rupees }) => (
          <button
            key={name}
            type="button"
            aria-pressed={on.has(name)}
            onClick={() => onToggle(name)}
            className="min-h-11 rounded-full border-2 border-white/60 px-3.5 text-[15px] font-medium text-white transition-[background-color,color,scale] hover:bg-white/15 active:scale-[0.96] aria-pressed:border-white aria-pressed:bg-white aria-pressed:text-[#2a1fa0]"
          >
            {name} <span className="tabular-nums">{formatMoney(rupees * 100, 'INR')}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
