import {
  Armchair,
  ArrowLeftRight,
  Beer,
  Bike,
  Car,
  Clapperboard,
  Fuel,
  Gift,
  HeartPulse,
  Hotel,
  House,
  type LucideIcon,
  Mountain,
  PartyPopper,
  Pizza,
  Plane,
  Receipt,
  ShoppingBag,
  ShoppingBasket,
  SprayCan,
  TreePalm,
  Trophy,
  UserRound,
  Users,
  Utensils,
  Wifi,
  Zap,
} from 'lucide-react';
import type { CSSProperties } from 'react';
import { personHue } from '@/lib/look';
import type { Member } from '@/lib/types';

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  groceries: ShoppingBasket,
  'eating-out': Utensils,
  drinks: Beer,
  rent: House,
  utilities: Zap,
  internet: Wifi,
  household: SprayCan,
  help: UserRound,
  furniture: Armchair,
  taxi: Car,
  fuel: Fuel,
  travel: Plane,
  vehicle: Bike,
  stay: Hotel,
  fun: Clapperboard,
  sports: Trophy,
  shopping: ShoppingBag,
  health: HeartPulse,
  gifts: Gift,
};

const GROUP_ICONS: Record<string, LucideIcon> = {
  '🏖️': TreePalm,
  '🏔️': Mountain,
  '✈️': Plane,
  '🏠': House,
  '🍕': Pizza,
  '🎉': PartyPopper,
  '🏏': Trophy,
  '👥': Users,
};

const SIZES = {
  small: 'size-8 [&_svg]:size-4',
  medium: 'size-10 [&_svg]:size-[18px]',
  large: 'size-14 [&_svg]:size-6',
};

type TileProps = { size?: keyof typeof SIZES; className?: string };

function Tile({ Icon, size = 'medium', className = 'bg-sunken' }: TileProps & { Icon: LucideIcon }) {
  return (
    <span
      aria-hidden
      className={`flex shrink-0 items-center justify-center rounded-full ${SIZES[size]} ${className}`}
    >
      <Icon strokeWidth={1.75} />
    </span>
  );
}

export const CategoryTile = ({ category, ...props }: TileProps & { category: string }) => (
  <Tile Icon={CATEGORY_ICONS[category] ?? Receipt} {...props} />
);

export const GroupTile = ({ icon, ...props }: TileProps & { icon: string }) => (
  <Tile Icon={GROUP_ICONS[icon] ?? Users} {...props} />
);

export const PaymentTile = (props: TileProps) => <Tile Icon={ArrowLeftRight} {...props} />;

type AvatarProps = { member: Pick<Member, 'name' | 'imageUrl'>; className?: string };

export function Avatar({ member, className = 'size-9 text-sm' }: AvatarProps) {
  if (member.imageUrl) {
    return (
      // Small pictures from Clerk's own CDN, which gain nothing from Next's image service.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={member.imageUrl}
        alt=""
        className={`shrink-0 rounded-full object-cover outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10 ${className}`}
      />
    );
  }
  return (
    <span
      aria-hidden
      style={{ '--hue': personHue(member.name) } as CSSProperties}
      className={`tint flex shrink-0 items-center justify-center rounded-full font-medium ${className}`}
    >
      {[...member.name][0]?.toUpperCase()}
    </span>
  );
}

const MAX_FACES = 4;

export function AvatarStack({ members }: { members: Member[] }) {
  const extra = members.length - MAX_FACES;
  return (
    <span aria-hidden className="flex">
      {members.slice(0, MAX_FACES).map((member) => (
        <span key={member.id} className="-ml-2 rounded-full border-2 border-bg first:ml-0">
          <Avatar member={member} className="size-7 text-xs" />
        </span>
      ))}
      {extra > 0 && (
        <span className="-ml-2 flex size-8 items-center justify-center rounded-full border-2 border-bg bg-sunken text-xs font-medium">
          +{extra}
        </span>
      )}
    </span>
  );
}
