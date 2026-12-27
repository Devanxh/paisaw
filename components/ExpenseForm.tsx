'use client';

import { Trash2 } from 'lucide-react';
import { type FormEvent, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { closeSheet } from '@/client/navigate';
import { CATEGORIES, suggestCategory } from '@/lib/categories';
import type { Draft } from '@/lib/draft';
import { hasTicks, leftToPay, readEntries, readPayers, type Typed, typedFrom, typedSplit } from '@/lib/form';
import { currencyDigits, currencySymbol, parseDecimal, toDecimal } from '@/lib/money';
import { nameOf } from '@/lib/people';
import { buildShares, RuleError } from '@/lib/split';
import type { Expense, Group, SplitMethod } from '@/lib/types';
import { SplitEditor } from './SplitEditor';
import { Button, Field, fieldClass, Problem } from './ui';
import { useSave } from './useSave';

type Props = { group: Group; userId: string; draft: Draft; saved?: Expense; onSaved: () => void };

const SEVERAL = 'several';
const dateTime = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

export function ExpenseForm({ group, userId, draft, saved, onSaved }: Props) {
  // The form keeps the version it opened with. If a friend changes the expense meanwhile, saving is
  // refused instead of overwriting theirs.
  const [start] = useState(draft);
  const { currency } = group;
  const digits = currencyDigits(currency);
  const { save, saving, error, setError } = useSave();

  const [description, setDescription] = useState(start.description);
  const [amountText, setAmountText] = useState(start.amount === null ? '' : toDecimal(start.amount, digits));
  const [date, setDate] = useState(start.date);
  const [note, setNote] = useState(start.note);
  const [chosenCategory, setChosenCategory] = useState(start.category);
  const [payer, setPayer] = useState(start.payers.length === 1 ? (start.payers[0]?.memberId ?? '') : SEVERAL);
  const [paidTyped, setPaidTyped] = useState<Typed>(typedFrom(start.payers, digits));
  const [method, setMethod] = useState(start.method);
  const [included, setIncluded] = useState(new Set(start.entries.map((entry) => entry.memberId)));
  const [typed, setTyped] = useState<Typed>(typedSplit(start, currency));

  const people = useMemo(() => {
    const onExpense = new Set([...start.payers, ...start.entries].map((entry) => entry.memberId));
    return group.members.filter((member) => !member.removed || onExpense.has(member.id));
  }, [group.members, start]);
  const ids = people.map((member) => member.id);
  const category = chosenCategory ?? suggestCategory(description) ?? 'other';
  const amount = parseDecimal(amountText, digits) ?? 0;

  const read = () => {
    if (amount <= 0) throw new RuleError('Enter the amount.');
    const payers =
      payer === SEVERAL ? readPayers(ids, paidTyped, currency) : [{ memberId: payer, value: amount }];
    const entries = readEntries(method, ids, included, typed, currency);
    return { payers, entries, shares: buildShares(amount, method, payers, entries) };
  };

  const changeMethod = (next: SplitMethod) => {
    // Amounts, percentages and shares mean different things, so what was typed doesn't carry over.
    setTyped(next === 'shares' ? Object.fromEntries(ids.map((id) => [id, '1'])) : {});
    if (hasTicks(next) && !hasTicks(method)) setIncluded(new Set(ids));
    setMethod(next);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    try {
      const { payers, entries } = read();
      const done = await save({
        type: 'expense.save',
        groupId: group.id,
        expenseId: start.expenseId,
        baseRev: start.baseRev,
        kind: 'expense',
        description: description.trim(),
        amount,
        category,
        date,
        note: note.trim(),
        method,
        payers,
        entries,
      });
      if (done) onSaved();
    } catch (problem) {
      if (!(problem instanceof RuleError)) throw problem;
      setError(problem.message);
    }
  };

  const remove = async () => {
    const target = { groupId: group.id, expenseId: start.expenseId };
    if (!(await save({ type: 'expense.delete', ...target, baseRev: start.baseRev }))) return;
    closeSheet();
    toast('Expense deleted', {
      action: {
        label: 'Undo',
        onClick: () => void save({ type: 'expense.restore', ...target, baseRev: start.baseRev + 1 }),
      },
    });
  };

  const paidLeft = () => {
    try {
      return leftToPay(amount, readPayers(ids, paidTyped, currency), currency);
    } catch {
      return 'Check the amounts';
    }
  };

  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-5">
      <Field label="Amount">
        <span className="flex items-center rounded-xl border border-edge bg-raised pl-4 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent">
          <span className="text-2xl text-quiet">{currencySymbol(currency)}</span>
          <input
            inputMode={digits > 0 ? 'decimal' : 'numeric'}
            autoComplete="off"
            placeholder="0"
            required
            // A new expense starts with its amount. Opening a saved one shouldn't raise the keyboard.
            data-focus={!saved || undefined}
            value={amountText}
            onChange={(event) => setAmountText(event.target.value)}
            className="min-h-14 w-full min-w-0 bg-transparent px-2 text-3xl font-semibold tabular-nums outline-none placeholder:text-quiet/50"
          />
        </span>
      </Field>

      <Field label="What was it for?">
        <input
          required
          maxLength={120}
          placeholder="Dinner, taxi, groceries"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          className={fieldClass}
        />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Category">
          <select
            value={category}
            onChange={(event) => setChosenCategory(event.target.value)}
            className={fieldClass}
          >
            {CATEGORIES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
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

      <Field label="Paid by">
        <select value={payer} onChange={(event) => setPayer(event.target.value)} className={fieldClass}>
          {people.map((member) => (
            <option key={member.id} value={member.id}>
              {nameOf(group, member.id, userId)}
            </option>
          ))}
          <option value={SEVERAL}>Several people</option>
        </select>
      </Field>
      {payer === SEVERAL && (
        <div className="rounded-2xl border border-line px-4 py-2">
          {people.map((member) => (
            <label key={member.id} className="flex items-center gap-3 py-1.5">
              <span className="min-w-0 flex-1 truncate">{nameOf(group, member.id, userId)}</span>
              <input
                inputMode="decimal"
                autoComplete="off"
                placeholder="0"
                value={paidTyped[member.id] ?? ''}
                onChange={(event) => setPaidTyped({ ...paidTyped, [member.id]: event.target.value })}
                className={`${fieldClass} max-w-32 text-right tabular-nums`}
              />
            </label>
          ))}
          <p className="py-2 text-right text-sm text-quiet">{paidLeft()}</p>
        </div>
      )}

      <SplitEditor
        group={group}
        userId={userId}
        people={people}
        amount={amount}
        method={method}
        onMethod={changeMethod}
        included={included}
        onIncluded={setIncluded}
        typed={typed}
        onTyped={setTyped}
      />

      <Field label="Note (optional)">
        <textarea
          rows={2}
          maxLength={1000}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          className={`${fieldClass} py-2.5`}
        />
      </Field>

      {saved && (
        <p className="text-sm text-quiet">
          Added by {nameOf(group, saved.createdBy, userId)}, {dateTime.format(new Date(saved.createdAt))}
          {saved.rev > 1 && (
            <>
              <br />
              Last changed by {nameOf(group, saved.updatedBy, userId)},{' '}
              {dateTime.format(new Date(saved.updatedAt))}
            </>
          )}
        </p>
      )}
      {error && <Problem>{error}</Problem>}
      <div className="flex gap-3">
        {saved && (
          <Button look="danger" disabled={saving} onClick={() => void remove()}>
            <Trash2 className="size-4" aria-hidden /> Delete
          </Button>
        )}
        <Button look="primary" type="submit" disabled={saving} className="flex-1">
          {saved ? 'Save changes' : 'Add expense'}
        </Button>
      </div>
    </form>
  );
}
