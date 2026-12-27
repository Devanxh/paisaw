'use client';

import { Check, Users } from 'lucide-react';
import type { ReactNode } from 'react';
import { leftToPay, readPayers, type Typed } from '@/lib/form';
import { findMe, nameOf } from '@/lib/people';
import { RuleError } from '@/lib/split';
import type { Group, Member } from '@/lib/types';
import { Avatar } from './icons';
import { fieldClass } from './ui';

export const SEVERAL = 'several';

type Props = {
  group: Group;
  userId: string;
  people: Member[];
  amount: number;
  payer: string;
  onPayer: (payer: string) => void;
  typed: Typed;
  onTyped: (typed: Typed) => void;
};

function leftText({ people, typed, group, amount }: Props): string {
  const ids = people.map((member) => member.id);
  try {
    return leftToPay(amount, readPayers(ids, typed, group.currency), group.currency);
  } catch (problem) {
    if (problem instanceof RuleError) return problem.message;
    throw problem;
  }
}

export function PayerPicker(props: Props) {
  const { group, userId, people, payer, onPayer, typed, onTyped } = props;
  if (payer === SEVERAL) {
    return (
      <>
        {people.map((member) => (
          <label key={member.id} className="flex items-center gap-3 py-1">
            <Avatar member={member} className="size-8 text-xs" />
            <span className="min-w-0 flex-1 truncate">{nameOf(group, member.id, userId)}</span>
            <input
              inputMode="decimal"
              autoComplete="off"
              placeholder="0"
              value={typed[member.id] ?? ''}
              onChange={(event) => onTyped({ ...typed, [member.id]: event.target.value })}
              className={`${fieldClass} max-w-32 text-right tabular-nums`}
            />
          </label>
        ))}
        <p className="mt-2 flex min-h-9 items-center justify-between gap-3 text-sm">
          <button
            type="button"
            onClick={() => onPayer(findMe(group, userId)?.id ?? people[0]?.id ?? SEVERAL)}
            className="min-h-9 font-medium underline underline-offset-4"
          >
            One person paid
          </button>
          <span aria-live="polite" className="font-medium">
            {leftText(props)}
          </span>
        </p>
      </>
    );
  }
  return (
    <div className="-mx-2">
      {people.map((member) => (
        <Choice key={member.id} chosen={member.id === payer} onClick={() => onPayer(member.id)}>
          <Avatar member={member} className="size-8 text-xs" />
          <span className="min-w-0 flex-1 truncate">{nameOf(group, member.id, userId)}</span>
        </Choice>
      ))}
      <Choice chosen={false} onClick={() => onPayer(SEVERAL)}>
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-sunken text-quiet">
          <Users className="size-4" aria-hidden />
        </span>
        <span className="flex-1">Several people</span>
      </Choice>
    </div>
  );
}

type ChoiceProps = { chosen: boolean; onClick: () => void; children: ReactNode };

function Choice({ chosen, onClick, children }: ChoiceProps) {
  return (
    <button
      type="button"
      aria-pressed={chosen}
      onClick={onClick}
      className="flex min-h-12 w-full items-center gap-3 rounded-xl px-2 text-start transition-colors hover:bg-sunken aria-pressed:font-medium"
    >
      {children}
      {chosen && <Check className="size-5 shrink-0" aria-hidden />}
    </button>
  );
}
