import type { CATEGORIES } from './categories.ts';

/** Hues are OKLCH angles. The theme turns each into a set of light and dark colours. */

/** The emoji is what is stored. The screens draw a proper icon in its place. */
export const GROUP_LOOKS: Record<string, { label: string; hue: number }> = {
  '🏖️': { label: 'Beach', hue: 195 },
  '🏔️': { label: 'Mountains', hue: 255 },
  '✈️': { label: 'Travel', hue: 230 },
  '🏠': { label: 'Home', hue: 45 },
  '🍕': { label: 'Food', hue: 25 },
  '🎉': { label: 'Party', hue: 350 },
  '🏏': { label: 'Sports', hue: 145 },
  '👥': { label: 'Friends', hue: 300 },
};

export const groupHue = (icon: string) => GROUP_LOOKS[icon]?.hue ?? 255;

type CategoryId = (typeof CATEGORIES)[number]['id'];

/** Related categories share a hue: food, home, getting around, fun, and people. */
const CATEGORY_HUES: Record<CategoryId, number> = {
  groceries: 130,
  'eating-out': 45,
  drinks: 70,
  rent: 285,
  utilities: 285,
  internet: 285,
  household: 285,
  help: 285,
  furniture: 285,
  taxi: 235,
  fuel: 235,
  travel: 235,
  vehicle: 235,
  stay: 195,
  fun: 340,
  sports: 150,
  shopping: 340,
  health: 15,
  gifts: 340,
  other: 255,
};

export const categoryHue = (id: string) => CATEGORY_HUES[id] ?? 255;

/** A steady colour for each person, whatever order they are listed in. */
export function personHue(name: string): number {
  let hash = 0;
  for (const letter of name) hash = (hash * 31 + (letter.codePointAt(0) ?? 0)) % 360;
  return hash;
}
