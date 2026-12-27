/** The emoji is what is stored. The screens draw a line icon in its place. */
export const GROUP_LOOKS: Record<string, string> = {
  '🏖️': 'Beach',
  '🏔️': 'Mountains',
  '✈️': 'Travel',
  '🏠': 'Home',
  '🍕': 'Food',
  '🎉': 'Party',
  '🏏': 'Sports',
  '👥': 'Friends',
};

/** A steady colour for each person, whatever order they are listed in. */
export function personHue(name: string): number {
  let hash = 0;
  for (const letter of name) hash = (hash * 31 + (letter.codePointAt(0) ?? 0)) % 360;
  return hash;
}
