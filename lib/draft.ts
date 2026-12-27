import type { OpOf } from './ops.ts';
import type { Entry } from './split.ts';
import type { Expense, SplitMethod } from './types.ts';

/** What the expense form starts from: a new expense, a saved one, or a change that was refused. */
export type Draft = {
  expenseId: string;
  baseRev: number;
  description: string;
  amount: number | null;
  category: string | null;
  date: string;
  note: string;
  method: SplitMethod;
  payers: Entry[];
  entries: Entry[];
};

const pad = (value: number) => String(value).padStart(2, '0');

/** Today as YYYY-MM-DD in the person's own time zone. */
export function today(): string {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function newDraft(myId: string, memberIds: string[]): Draft {
  return {
    expenseId: crypto.randomUUID(),
    baseRev: 0,
    description: '',
    amount: null,
    category: null,
    date: today(),
    note: '',
    method: 'equal',
    payers: [{ memberId: myId, value: 0 }],
    entries: memberIds.map((memberId) => ({ memberId, value: 1 })),
  };
}

export function draftFromExpense(expense: Expense): Draft {
  return {
    ...expense,
    expenseId: expense.id,
    baseRev: expense.rev,
    payers: expense.shares
      .filter((share) => share.paid > 0)
      .map((share) => ({ memberId: share.memberId, value: share.paid })),
    entries: expense.shares.flatMap((share) =>
      share.input === null ? [] : [{ memberId: share.memberId, value: share.input }],
    ),
  };
}

/** Enters a refused change again: on top of the newest version, or as a new expense if it is gone. */
export function draftFromRefused(op: OpOf<'expense.save'>, current: Expense | undefined): Draft {
  const usable = current && !current.deleted;
  return {
    ...op,
    expenseId: usable ? op.expenseId : crypto.randomUUID(),
    baseRev: usable ? current.rev : 0,
  };
}
