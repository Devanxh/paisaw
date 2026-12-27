'use client';

import { ArrowLeftRight, Trash2 } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { toast } from 'sonner';
import { closeSheet } from '@/client/navigate';
import { transfers } from '@/lib/balances';
import { today } from '@/lib/dates';
import { currencyDigits, currencySymbol, parseDecimal, toDecimal } from '@/lib/money';
import { findMe, nameOf } from '@/lib/people';
import type { Expense, Group, Member } from '@/lib/types';
import { Avatar } from './icons';
import { Button, Field, fieldClass, FormActions, IconButton, selectClass } from './ui';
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
  const choices = { group, userId, people };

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
    <form noValidate onSubmit={(event) => void submit(event)} className="space-y-5">
      {!start && <p className="text-quiet">Everyone is settled up, but you can still record a payment.</p>}
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-end gap-1.5">
        <PersonSelect label="Who paid" value={payer} onChange={setPayer} {...choices} />
        <IconButton
          label="Swap the two people"
          onClick={() => {
            setPayer(receiver);
            setReceiver(payer);
          }}
        >
          <ArrowLeftRight className="size-5" />
        </IconButton>
        <PersonSelect label="Who got it" value={receiver} onChange={setReceiver} {...choices} />
      </div>
      <Field label="Amount">
        <span className="flex items-center gap-3 rounded-2xl border-2 border-field bg-raised px-4 transition-[border-color,box-shadow] duration-150 focus-within:border-ink focus-within:shadow-[0_0_0_4px_var(--accent)]">
          <span aria-hidden className="text-3xl font-medium text-quiet">
            {currencySymbol(group.currency)}
          </span>
          <input
            inputMode={digits > 0 ? 'decimal' : 'numeric'}
            autoComplete="off"
            placeholder="0"
            aria-required
            value={amountText}
            onChange={(event) => setAmountText(event.target.value)}
            className="min-h-18 w-full min-w-0 bg-transparent text-[2.5rem] font-semibold tracking-tight tabular-nums outline-none placeholder:text-quiet/60"
          />
        </span>
      </Field>
      <Field label="Date">
        <input
          type="date"
          required
          value={date}
          onChange={(event) => event.target.value && setDate(event.target.value)}
          className={fieldClass}
        />
      </Field>
      <FormActions error={error} note="This only keeps a record. Pay by UPI or cash.">
        {payment && (
          <Button look="danger" disabled={saving} onClick={() => void remove()}>
            <Trash2 className="size-4" aria-hidden /> Delete
          </Button>
        )}
        <Button look="primary" type="submit" disabled={saving} className="flex-1">
          {payment ? 'Save changes' : 'Record payment'}
        </Button>
      </FormActions>
    </form>
  );
}

type PersonSelectProps = {
  label: string;
  value: string;
  onChange: (id: string) => void;
  group: Group;
  userId: string;
  people: Member[];
};

function PersonSelect({ label, value, onChange, group, userId, people }: PersonSelectProps) {
  const person = people.find((member) => member.id === value);
  return (
    <div className="flex min-w-0 flex-col items-center gap-2 text-center">
      {person && <Avatar member={person} className="size-14 text-xl" />}
      <Field label={label}>
        <select value={value} onChange={(event) => onChange(event.target.value)} className={selectClass}>
          {people.map((member) => (
            <option key={member.id} value={member.id}>
              {nameOf(group, member.id, userId)}
            </option>
          ))}
        </select>
      </Field>
    </div>
  );
}
