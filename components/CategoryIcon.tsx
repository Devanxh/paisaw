import {
  Armchair,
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
  Plane,
  Receipt,
  ShoppingBag,
  ShoppingBasket,
  SprayCan,
  Trophy,
  UserRound,
  Utensils,
  Wifi,
  Zap,
} from 'lucide-react';

const ICONS: Record<string, LucideIcon> = {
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

export function CategoryIcon({ category }: { category: string }) {
  const Icon = ICONS[category] ?? Receipt;
  return (
    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-sunken text-quiet">
      <Icon className="size-5" aria-hidden />
    </span>
  );
}
