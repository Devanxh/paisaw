'use client';

import { CircleCheck, FileSpreadsheet, TriangleAlert } from 'lucide-react';
import { type ChangeEvent, type FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { showNewGroup } from '@/client/navigate';
import { loadRates } from '@/client/rates';
import { netBalances } from '@/lib/balances';
import { dayLabel } from '@/lib/dates';
import type { OpInput } from '@/lib/ops';
import { nameOf } from '@/lib/people';
import { type Rates, rateBetween } from '@/lib/rates';
import { RuleError } from '@/lib/split';
import {
  type Currency,
  guessMe,
  importOps,
  nameFromFile,
  previewImport,
  readSplitwise,
  severalPaid,
  type SplitwiseFile,
} from '@/lib/splitwise';
import type { Group, User } from '@/lib/types';
import { GroupFields } from './GroupFields';
import { Avatar } from './icons';
import { balanceColor, Button, Field, fieldClass, FormActions, Money, Problem, selectClass } from './ui';
import { useSave } from './useSave';

const count = (number: number, word: string) => `${number} ${word}${number === 1 ? '' : 's'}`;

/** Makes a group from the spreadsheet Splitwise exports. The file is read on this device. */
export function ImportSplitwise({ user }: { user: User }) {
  const [chosen, setChosen] = useState<{ name: string; file: SplitwiseFile } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const read = async (event: ChangeEvent<HTMLInputElement>) => {
    const picked = event.target.files?.[0];
    event.target.value = '';
    if (!picked) return;
    try {
      const file = readSplitwise(await picked.text());
      setChosen({ name: nameFromFile(picked.name), file });
      setError(null);
    } catch (problem) {
      if (!(problem instanceof RuleError)) console.error(problem);
      setError(problem instanceof RuleError ? problem.message : 'This file couldn’t be opened.');
    }
  };

  if (chosen) return <Review name={chosen.name} file={chosen.file} user={user} />;
  return (
    <div className="space-y-6">
      <p className="text-pretty text-quiet">
        Brings over one group at a time, with its people, expenses, payments and balances.
      </p>
      <ol className="list-decimal space-y-2 pl-5 marker:text-quiet">
        <li>Open the group in Splitwise.</li>
        <li>
          In its settings, choose <strong className="font-semibold">Export as spreadsheet</strong>.
        </li>
        <li>Choose the downloaded CSV file here.</li>
      </ol>
      <input
        ref={input}
        type="file"
        accept=".csv,text/csv"
        aria-label="Splitwise file"
        tabIndex={-1}
        className="sr-only"
        onChange={(event) => void read(event)}
      />
      {error && <Problem>{error}</Problem>}
      <Button look="primary" size="large" className="w-full" onClick={() => input.current?.click()}>
        <FileSpreadsheet className="size-5" aria-hidden /> Choose the file
      </Button>
    </div>
  );
}

type Preview = { ops: OpInput[]; group: Group | null; problem: string | null };

const readRate = (text: string) => (/^\d*\.?\d+$/.test(text) ? Number(text) : 0);

function Review({ name: startName, file, user }: { name: string; file: SplitwiseFile; user: User }) {
  const [name, setName] = useState(startName);
  const [icon, setIcon] = useState('👥');
  const [me, setMe] = useState(() => guessMe(file.people, user.name));
  const [currency, setCurrency] = useState<Currency>(file.currencies[0] ?? 'INR');
  const [today, setToday] = useState<Rates | null>(null);
  const [typed, setTyped] = useState<Partial<Record<Currency, string>>>({});
  const { save, saving, error, setError } = useSave();
  const foreign = file.currencies.filter((code) => code !== currency);
  const hasForeign = foreign.length > 0;

  useEffect(() => {
    if (hasForeign) void loadRates().then(setToday);
  }, [hasForeign]);

  const rateText = useCallback(
    (code: Currency) => typed[code] ?? String((today && rateBetween(today, code, currency)) ?? ''),
    [typed, today, currency],
  );

  const { ops, group, problem } = useMemo((): Preview => {
    try {
      if (me === null) throw new RuleError('Choose which one is you.');
      const rates = Object.fromEntries(file.currencies.map((code) => [code, readRate(rateText(code))]));
      const made = importOps(file, { currency, me, myName: user.name, rates });
      return { ops: made, group: previewImport(made, user), problem: null };
    } catch (reason) {
      if (!(reason instanceof RuleError)) throw reason;
      return { ops: [], group: null, problem: reason.message };
    }
  }, [file, me, currency, rateText, user]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (problem) return setError(problem);
    if (!name.trim()) return setError('Give the group a name.');
    // The group is made first. Its name and icon are only known now.
    const [create, ...others] = ops;
    if (create?.type !== 'group.create') return undefined;
    if (!(await save({ ...create, name: name.trim(), icon }, ...others))) return undefined;
    showNewGroup(create.groupId);
    toast.success(`${name.trim()} is here`);
    return undefined;
  };

  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="space-y-6">
      <fieldset>
        <legend className="mb-2 text-sm text-quiet">Which one is you?</legend>
        <div className="flex flex-wrap gap-2">
          {file.people.map((person, index) => (
            <button
              // Two people can have the same name.
              // oxlint-disable-next-line react/no-array-index-key
              key={index}
              type="button"
              aria-pressed={me === index}
              onClick={() => {
                setMe(index);
                setError(null);
              }}
              className="flex min-h-10 max-w-full items-center gap-2 rounded-full bg-sunken py-1 pr-3.5 pl-1.5 text-sm font-medium transition-colors hover:bg-pressed aria-pressed:bg-brand aria-pressed:text-white"
            >
              <Avatar member={{ name: person, imageUrl: null }} className="size-7 text-xs" />
              <span className="truncate">{person}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <GroupFields name={name} onName={setName} icon={icon} onIcon={setIcon} />

      {file.currencies.length > 1 && (
        <div className="space-y-3">
          <Field label="Keep balances in">
            <select
              value={currency}
              onChange={(event) => {
                setCurrency(file.currencies.find((code) => code === event.target.value) ?? currency);
                setTyped({});
              }}
              className={selectClass}
            >
              {file.currencies.map((code) => (
                <option key={code}>{code}</option>
              ))}
            </select>
          </Field>
          {foreign.map((code) => (
            <Field key={code} label={`1 ${code} in ${currency}`}>
              <input
                inputMode="decimal"
                autoComplete="off"
                placeholder="Rate"
                value={rateText(code)}
                onChange={(event) => setTyped({ ...typed, [code]: event.target.value.trim() })}
                className={fieldClass}
              />
            </Field>
          ))}
          <p className="text-sm text-quiet">
            A group here has one currency. These are today’s rates, so change them if you agreed on others.
          </p>
        </div>
      )}

      <Result file={file} group={group} userId={user.id} />

      <FormActions error={error}>
        <Button look="primary" type="submit" disabled={saving} size="large" className="flex-1">
          {saving ? 'Importing' : 'Import group'}
        </Button>
      </FormActions>
    </form>
  );
}

function Result({ file, group, userId }: { file: SplitwiseFile; group: Group | null; userId: string }) {
  const { rows, skipped, matches } = file;
  const days = rows.map((row) => row.date).toSorted();
  const payments = rows.filter((row) => row.payment).length;
  const guessed = rows.filter(severalPaid).length;
  const balances = group && netBalances(group);

  return (
    <section aria-label="What will be imported" className="rounded-2xl border border-line p-4">
      <h3 className="font-semibold">
        {count(rows.length - payments, 'expense')}
        {payments > 0 && ` and ${count(payments, 'payment')}`}
      </h3>
      <p className="text-sm text-quiet">
        {dayLabel(days[0] ?? '')} to {dayLabel(days.at(-1) ?? '')}
      </p>

      {group && balances && (
        <ul className="mt-3 space-y-1.5 border-t border-line pt-3">
          {group.members.map(({ id }) => {
            const amount = balances.get(id) ?? 0;
            const mine = nameOf(group, id, userId) === 'You';
            const words = amount > 0 ? (mine ? 'get ' : 'gets ') : mine ? 'owe ' : 'owes ';
            return (
              <li key={id} className="flex justify-between gap-3">
                <span className="truncate">{nameOf(group, id, userId)}</span>
                <span className={`shrink-0 ${balanceColor(amount)}`}>
                  {amount === 0 ? 'even' : words}
                  {amount !== 0 && <Money amount={Math.abs(amount)} currency={group.currency} />}
                </span>
              </li>
            );
          })}
        </ul>
      )}

      {matches !== null && (
        <p className="mt-3 flex items-start gap-2 border-t border-line pt-3 text-sm">
          {matches ? (
            <CircleCheck className="mt-0.5 size-4 shrink-0 text-plus" aria-hidden />
          ) : (
            <TriangleAlert className="mt-0.5 size-4 shrink-0 text-minus" aria-hidden />
          )}
          {matches
            ? `Adds up to the same totals as Splitwise${file.currencies.length > 1 ? ', before converting' : ''}.`
            : 'This doesn’t add up to Splitwise’s totals. Check the balances before you import.'}
        </p>
      )}
      {guessed > 0 && (
        <p className="mt-2 text-sm text-quiet">
          {count(guessed, 'expense')} had several payers. Splitwise’s file doesn’t say how much each one paid,
          so that part is a guess. The balances don’t change.
        </p>
      )}
      {skipped.length > 0 && (
        <details className="mt-2 text-sm">
          <summary className="min-h-9 content-center font-medium">
            {count(skipped.length, 'row')} left out
          </summary>
          <ul className="space-y-2 pt-1">
            {skipped.map(({ date, description, reason }, index) => (
              // Rows have nothing that tells them apart, and the list never changes.
              // oxlint-disable-next-line react/no-array-index-key
              <li key={index}>
                <span className="font-medium">{description || 'No description'}</span>{' '}
                <span className="text-quiet">
                  {date}. {reason}
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
