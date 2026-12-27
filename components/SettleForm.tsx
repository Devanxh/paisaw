'use client';

import { Trash2 } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { toast } from 'sonner';
import { closeSheet } from '@/client/navigate';
import { transfers } from '@/lib/balances';
import { today } from '@/lib/draft';
import { currencyDigits, currencySymbol, parseDecimal, toDecimal } from '@/lib/money';
import { findMe, nameOf, objectName } from '@/lib/people';
import type { Expense, Group } from '@/lib/types';
import { Button, Field, fieldClass, Problem } from './ui';
import { useSave } from './useSave';

type Props = { group: Group; userId: string; from?: string; to?: string; payment?: Expense };

/** The payment to suggest: the pair asked for, else one of yours, else the largest in the group. */
function suggest(group: Group, userId: string, from?: string, to?: string) {
  const plan = transfers(group);
  if (from && to) {
    return plan.find((item) => item.from === from && item.to === to) ?? { from, to, amount: 0 };
  }
  const me = findMe(group, userId)?.id;
  return plan.find((item) => item.from === me) ?? plan.find((item) => item.to === me) ?? plan[0];
}

export function SettleForm({ group, userId, from, to, payment }: Props) {
  const digits = currencyDigits(group.currency);
  const [expenseId] = useState(() => payment?.id ?? crypto.randomUUID());
  const [baseRev] = useState(payment?.rev ?? 0);
  const [start] = useState(() =>
    payment
      ? {
          from: payment.shares.find((share) => share.paid > 0)?.memberId ?? '',
          to: payment.shares.find((share) => share.owed > 0)?.memberId ?? '',
          amount: payment.amount,
        }
      : suggest(group, userId, from, to),
  );
  const people = group.members.filter(
    (member) => !member.removed || member.id === start?.from || member.id === start?.to,
  );
  const [payer, setPayer] = useState(start?.from ?? people[0]?.id ?? '');
  const [receiver, setReceiver] = useState(start?.to ?? people[1]?.id ?? '');
  const [amountText, setAmountText] = useState(start?.amount ? toDecimal(start.amount, digits) : '');
  const [date, setDate] = useState(payment?.date ?? today());
  const { save, saving, error, setError } = useSave();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const amount = parseDecimal(amountText, digits) ?? 0;
    if (amount <= 0) return setError('Enter the amount.');
    if (payer === receiver) return setError('Choose two different people.');
    const done = await save({
      type: 'expense.save',
      groupId: group.id,
      expenseId,
      baseRev,
      kind: 'payment',
      description: 'Payment',
      amount,
      category: 'other',
      date,
      note: '',
      method: 'exact',
      payers: [{ memberId: payer, value: amount }],
      entries: [{ memberId: receiver, value: amount }],
    });
    if (!done) return undefined;
    closeSheet();
    if (!payment) toast.success('Payment recorded');
    return undefined;
  };

  const remove = async () => {
    const target = { groupId: group.id, expenseId };
    if (!(await save({ type: 'expense.delete', ...target, baseRev }))) return;
    closeSheet();
    toast('Payment deleted', {
      action: {
        label: 'Undo',
        onClick: () => void save({ type: 'expense.restore', ...target, baseRev: baseRev + 1 }),
      },
    });
  };

  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-5">
      {!start && <p className="text-quiet">Everyone is settled up, but you can still record a payment.</p>}
      <div className="grid grid-cols-2 gap-3">
        <Field label="Who paid">
          <select value={payer} onChange={(event) => setPayer(event.target.value)} className={fieldClass}>
            {people.map((member) => (
              <option key={member.id} value={member.id}>
                {nameOf(group, member.id, userId)}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Who received it">
          <select
            value={receiver}
            onChange={(event) => setReceiver(event.target.value)}
            className={fieldClass}
          >
            {people.map((member) => (
              <option key={member.id} value={member.id}>
                {objectName(group, member.id, userId)}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label={`Amount (${currencySymbol(group.currency)})`}>
          <input
            inputMode={digits > 0 ? 'decimal' : 'numeric'}
            autoComplete="off"
            placeholder="0"
            required
            value={amountText}
            onChange={(event) => setAmountText(event.target.value)}
            className={`${fieldClass} font-semibold tabular-nums`}
          />
        </Field>
        <Field label="Date">
          <input
            type="date"
            required
            value={date}
            onChange={(event) => setDate(event.target.value)}
            className={fieldClass}
          />
        </Field>
      </div>
      <p className="text-sm text-quiet">This records the payment. Send the money yourself, by UPI or cash.</p>
      {error && <Problem>{error}</Problem>}
      <div className="flex gap-3">
        {payment && (
          <Button look="danger" disabled={saving} onClick={() => void remove()}>
            <Trash2 className="size-4" aria-hidden /> Delete
          </Button>
        )}
        <Button look="primary" type="submit" disabled={saving} className="flex-1">
          {payment ? 'Save changes' : 'Record payment'}
        </Button>
      </div>
    </form>
  );
}
