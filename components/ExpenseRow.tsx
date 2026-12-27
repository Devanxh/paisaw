'use client';

import { Clock, HandCoins } from 'lucide-react';
import { memo } from 'react';
import { openSheet } from '@/client/navigate';
import { findMe, objectName, payerText } from '@/lib/people';
import type { Expense, Group } from '@/lib/types';
import { CategoryTile, hueStyle } from './icons';
import { balanceColor, Money } from './ui';

type Props = {
  expense: Expense;
  group: Group;
  userId: string;
  waiting?: boolean;
  /** Shown instead of who paid, where expenses from several groups are listed together. */
  showGroup?: boolean;
  onOpen?: () => void;
};

export const ExpenseRow = memo(function ExpenseRow(props: Props) {
  const { expense, group, userId, waiting = false, showGroup = false, onOpen } = props;
  const payment = expense.kind === 'payment';
  const mine = expense.shares.find((share) => share.memberId === findMe(group, userId)?.id);
  const net = mine ? mine.paid - mine.owed : 0;
  const receiver = expense.shares.find((share) => share.owed > 0);
  const payer = payerText(group, expense, userId);
  const title = payment
    ? `${payer} paid ${receiver ? objectName(group, receiver.memberId, userId) : ''}`
    : expense.description;

  return (
    <button
      type="button"
      onClick={onOpen ?? (() => openSheet(`expense.${expense.id}`))}
      className="flex w-full items-center gap-3 px-4 py-3 text-start transition-colors [contain-intrinsic-size:auto_66px] [content-visibility:auto] hover:bg-sunken/60"
    >
      {payment ? (
        <span
          aria-hidden
          style={hueStyle(160)}
          className="tint flex size-10 shrink-0 items-center justify-center rounded-xl"
        >
          <HandCoins className="size-5" />
        </span>
      ) : (
        <CategoryTile category={expense.category} />
      )}
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <span className="truncate font-medium">{title}</span>
          {waiting && (
            <Clock className="size-3.5 shrink-0 text-quiet" role="img" aria-label="Waiting to be sent" />
          )}
        </span>
        <span className="block truncate text-sm text-quiet">
          {showGroup && group.name}
          {!showGroup && payment && 'Payment'}
          {!showGroup && !payment && (
            <>
              {payer} paid <Money amount={expense.amount} currency={group.currency} />
            </>
          )}
        </span>
      </span>
      {payment ? (
        <Money amount={expense.amount} currency={group.currency} className="font-semibold" />
      ) : (
        <span className={`shrink-0 text-end ${balanceColor(net)}`}>
          <span className="block text-xs">
            {!mine ? 'not involved' : net === 0 ? 'nothing owed' : net > 0 ? 'you lent' : 'you borrowed'}
          </span>
          {net !== 0 && <Money amount={Math.abs(net)} currency={group.currency} className="font-semibold" />}
        </span>
      )}
    </button>
  );
});
