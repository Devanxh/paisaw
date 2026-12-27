import type { OpInput } from './ops.ts';
import type { Group, Member } from './types.ts';

/** name@bank, as shown in every UPI app. */
export const UPI_PATTERN = /^[a-z0-9._-]{2,64}@[a-z][a-z0-9]{1,63}$/;

/** Some UPI apps refuse a payment whose name or note has symbols in it. */
const plain = (text: string) =>
  text
    .replaceAll(/[^\p{L}\p{M}\p{N} ]/gu, '')
    .trim()
    .slice(0, 50);

type Payment = { upi: string; name: string; paise: number; note: string };

/**
 * Opens the payer's UPI app with everything filled in. The app only fills it in: the payer still
 * checks the name and enters their PIN there, and nothing comes back to say whether they did.
 */
export function upiLink({ upi, name, paise, note }: Payment): string {
  const fields = { pa: upi, pn: plain(name), am: (paise / 100).toFixed(2), cu: 'INR', tn: plain(note) };
  // Spaces as %20, because some UPI apps show the plus signs that URLSearchParams would write.
  const query = Object.entries(fields).map(([key, value]) => `${key}=${encodeURIComponent(value)}`);
  return `upi://pay?${query.join('&')}`;
}

/** Someone's UPI ID, from this group or any other you share with them. */
export function findUpi(groups: Group[], member: Member): string | null {
  if (member.upi || !member.userId) return member.upi ?? null;
  for (const group of groups) {
    const same = group.members.find((other) => other.userId === member.userId && other.upi);
    if (same) return same.upi;
  }
  return null;
}

/** What was typed, ready to save. Null when empty, undefined when it isn't a UPI ID. */
export function cleanUpi(text: string): string | null | undefined {
  const upi = text.trim().toLowerCase();
  if (upi === '') return null;
  return UPI_PATTERN.test(upi) ? upi : undefined;
}

/** Your UPI ID is the same in every group, so changing it changes them all. */
export function setUpiEverywhere(groups: Group[], userId: string, upi: string | null): OpInput[] {
  return groups.flatMap((group) =>
    group.members
      .filter((member) => member.userId === userId && !member.removed && (member.upi ?? null) !== upi)
      .map((member): OpInput => ({ type: 'member.setUpi', groupId: group.id, memberId: member.id, upi })),
  );
}
