import type { CSSProperties } from 'react';
import type { Friend } from '@/lib/overview';
import { Avatar } from './icons';

const MOST_TILT = 11;
const FACES = 3;

type Props = { friends: Pick<Friend, 'key' | 'member' | 'amount'>[] };

/**
 * People you owe stand on the left and people who owe you on the right, larger for more money. The
 * beam tips to the heavier side. The figures beside it say the same, so this is hidden from readers.
 */
export function Scale({ friends }: Props) {
  const owed = friends.filter((friend) => friend.amount > 0);
  const owing = friends.filter((friend) => friend.amount < 0);
  const sum = (side: Props['friends']) => side.reduce((total, friend) => total + Math.abs(friend.amount), 0);
  const heavier = Math.max(sum(owed), sum(owing));
  const tilt = heavier === 0 ? 0 : ((sum(owed) - sum(owing)) / heavier) * MOST_TILT;

  return (
    <div aria-hidden className="relative h-38 w-full max-w-80 text-white">
      <div
        className="beam absolute inset-x-1 top-[4.75rem] h-1.5 rounded-full bg-white"
        style={{ '--tilt': `${tilt}deg` } as CSSProperties}
      >
        <Side friends={owing} heavier={heavier} className="left-1" />
        <Side friends={owed} heavier={heavier} className="right-1" />
      </div>
      <svg viewBox="0 0 80 64" className="absolute top-[5rem] left-1/2 h-16 -translate-x-1/2">
        <path
          d="M40 4 62 58H18Z"
          fill="#fff"
          fillOpacity="0.28"
          stroke="#fff"
          strokeOpacity="0.28"
          strokeWidth="6"
          strokeLinejoin="round"
        />
        <circle cx="40" cy="0" r="7" fill="#fff" />
      </svg>
    </div>
  );
}

type SideProps = Props & { heavier: number; className: string };

function Side({ friends, heavier, className }: SideProps) {
  const extra = friends.length - FACES;
  return (
    <span className={`absolute bottom-full flex w-[44%] items-end justify-center ${className}`}>
      {friends.slice(0, FACES).map(({ key, member, amount }) => {
        const size = 2 + Math.sqrt(Math.abs(amount) / heavier) * 1.25;
        return (
          <span
            key={key}
            style={{ width: `${size}rem`, height: `${size}rem` }}
            className="-ml-2 shrink-0 first:ml-0"
          >
            <Avatar member={member} className="size-full text-sm" />
          </span>
        );
      })}
      {extra > 0 && <span className="ml-1 pb-1 text-sm font-semibold">+{extra}</span>}
    </span>
  );
}
