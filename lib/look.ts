/** Hues are OKLCH angles, which the theme turns into colours. */

/** The emoji is what is stored. The screens draw a proper icon in its place. */
export const GROUP_LOOKS: Record<string, { label: string; hue: number }> = {
  '🏖️': { label: 'Beach', hue: 195 },
  '🏔️': { label: 'Mountains', hue: 160 },
  '✈️': { label: 'Travel', hue: 240 },
  '🏠': { label: 'Home', hue: 35 },
  '🍕': { label: 'Food', hue: 15 },
  '🎉': { label: 'Party', hue: 350 },
  '🏏': { label: 'Sports', hue: 140 },
  '👥': { label: 'Friends', hue: 310 },
};

export const groupHue = (icon: string) => GROUP_LOOKS[icon]?.hue ?? 285;

export type Kind = 'home' | 'food' | 'travel' | 'other' | 'fun';

/** The categories in five kinds, few enough to tell apart by colour. Charts keep this order. */
export const KINDS: { id: Kind; label: string; categories: string[] }[] = [
  {
    id: 'home',
    label: 'Home and bills',
    categories: ['rent', 'utilities', 'internet', 'household', 'help', 'furniture'],
  },
  { id: 'food', label: 'Food and drinks', categories: ['groceries', 'eating-out', 'drinks'] },
  { id: 'travel', label: 'Travel', categories: ['taxi', 'fuel', 'travel', 'vehicle', 'stay'] },
  { id: 'other', label: 'Everything else', categories: ['health', 'other'] },
  { id: 'fun', label: 'Fun and shopping', categories: ['fun', 'sports', 'shopping', 'gifts'] },
];

const kindOf = new Map(KINDS.flatMap(({ id, categories }) => categories.map((item) => [item, id])));

export const categoryKind = (category: string): Kind => kindOf.get(category) ?? 'other';

/** A steady colour for each person, whatever order they are listed in. */
export function personHue(name: string): number {
  let hash = 0;
  for (const letter of name) hash = (hash * 31 + (letter.codePointAt(0) ?? 0)) % 360;
  return hash;
}
