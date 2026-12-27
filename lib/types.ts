/** All money is in whole minor units (paise). Percentages and share ratios are in hundredths. */

export const SPLIT_METHODS = ['equal', 'exact', 'percent', 'shares', 'adjust'] as const;
export type SplitMethod = (typeof SPLIT_METHODS)[number];

export type Share = {
  memberId: string;
  paid: number;
  owed: number;
  /** What was typed for this person, or null if they only paid. */
  input: number | null;
};

export type Expense = {
  id: string;
  kind: 'expense' | 'payment';
  description: string;
  amount: number;
  category: string;
  /** Calendar day, YYYY-MM-DD. */
  date: string;
  note: string;
  method: SplitMethod;
  shares: Share[];
  /** Goes up by one on every change, so an edit made against an old copy can be refused. */
  rev: number;
  createdBy: string;
  createdAt: string;
  updatedBy: string;
  updatedAt: string;
  deleted: boolean;
};

export type Member = {
  id: string;
  name: string;
  userId: string | null;
  imageUrl: string | null;
  removed: boolean;
};

export type Group = {
  id: string;
  name: string;
  icon: string;
  currency: string;
  simplify: boolean;
  ownerId: string;
  /** Null until the server has created the group. */
  inviteCode: string | null;
  version: number;
  members: Member[];
  expenses: Expense[];
};

export type User = { id: string; name: string; imageUrl: string | null };

export type Invite = {
  groupId: string;
  name: string;
  icon: string;
  joined: boolean;
  unclaimed: { id: string; name: string }[];
};
