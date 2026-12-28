'use client';

import { type FormEvent, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { changeNow } from '@/client/groups';
import { closeSheet } from '@/client/navigate';
import { netBalances } from '@/lib/balances';
import { APP_NAME } from '@/lib/brand';
import { dayLabel } from '@/lib/dates';
import { findCopies, guessMatches, importIntoOps, isInvolved, undoOps } from '@/lib/import-into';
import { formatMoney } from '@/lib/money';
import type { OpInput } from '@/lib/ops';
import { activeMembers, findMe, nameOf } from '@/lib/people';
import { RuleError } from '@/lib/split';
import { previewImport, type SplitwiseFile, titleOf } from '@/lib/splitwise';
import type { Group, User } from '@/lib/types';
import { balanceColor, Button, FormActions, Money, selectClass } from '../ui';
import { useSave } from '../useSave';
import { ChooseFile, type Chosen } from './ChooseFile';
import { FileChecks, RowsSummary } from './FileSummary';
import { RateFields } from './RateFields';
import { useImportRates } from './useImportRates';

const UNDO_FOR = 20_000;
const entries = (number: number) => `${number} ${number === 1 ? 'entry' : 'entries'}`;

type Props = { group: Group; user: User };

/** Adds the expenses in a spreadsheet to a group that is already here. */
export function ImportInto({ group, user }: Props) {
  const [chosen, setChosen] = useState<Chosen | null>(null);
  if (chosen) return <Review file={chosen.file} group={group} user={user} />;
  return (
    <ChooseFile onChoose={setChosen}>
      <p className="text-pretty text-quiet">
        Adds the expenses and payments from a CSV file to {group.name}. Nothing already here changes, and you
        can check everything first.
      </p>
      <ul className="list-disc space-y-2 pl-5 marker:text-quiet">
        <li>
          From Splitwise: in the group’s settings, choose{' '}
          <strong className="font-semibold">Export as spreadsheet</strong>.
        </li>
        <li>
          From {APP_NAME}: in the group’s menu, choose{' '}
          <strong className="font-semibold">Download spreadsheet</strong>.
        </li>
      </ul>
    </ChooseFile>
  );
}

type Preview = { ops: OpInput[]; after: Group | null; problem: string | null };

function Review({ file, group, user }: Props & { file: SplitwiseFile }) {
  const [matches, setMatches] = useState(() => guessMatches(file, group));
  const copies = useMemo(() => findCopies(file, group), [file, group]);
  const [wanted, setWanted] = useState<ReadonlySet<number>>(new Set());
  const { fields, rates, setRate } = useImportRates(file.currencies, group.currency);
  const { save, saving, error, setError } = useSave();

  const leftOut = useMemo(() => new Set(copies.filter((index) => !wanted.has(index))), [copies, wanted]);
  const rows = file.rows.filter((_, index) => !leftOut.has(index));
  const { ops, after, problem } = useMemo((): Preview => {
    try {
      const made = importIntoOps(file, group, { matches, leftOut, rates });
      return { ops: made, after: previewImport(made, user, group), problem: null };
    } catch (reason) {
      if (!(reason instanceof RuleError)) throw reason;
      return { ops: [], after: null, problem: reason.message };
    }
  }, [file, group, matches, leftOut, rates, user]);

  const toggle = (index: number) => {
    const next = new Set(wanted);
    if (!next.delete(index)) next.add(index);
    setWanted(next);
    setError(null);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (problem) return setError(problem);
    if (!(await save(...ops))) return undefined;
    closeSheet();
    toast.success(`${entries(rows.length)} added to ${group.name}`, {
      duration: UNDO_FOR,
      // It stays a while, so it keeps out of the way of the header and the new balance.
      position: 'bottom-center',
      action: { label: 'Undo', onClick: () => void changeNow(...undoOps(ops)) },
    });
    return undefined;
  };

  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="space-y-6">
      <People
        file={file}
        group={group}
        userId={user.id}
        matches={matches}
        onMatch={(index, id) => {
          setMatches(matches.with(index, id));
          setError(null);
        }}
      />
      {fields.length > 0 && (
        <div className="space-y-3">
          <RateFields fields={fields} into={group.currency} onRate={setRate} />
        </div>
      )}

      <section aria-label="What will be added" className="rounded-2xl border border-line p-4">
        <RowsSummary rows={rows} />
        {after && <NewBalances before={group} after={after} userId={user.id} />}
        {copies.length > 0 && (
          <details className="mt-3 border-t border-line pt-1.5">
            <summary data-base-ui-swipe-ignore className="min-h-9 content-center text-sm font-medium">
              {entries(leftOut.size)} already here, left out
            </summary>
            <p className="text-sm text-quiet">Same day, name and amount. Tick any that are really new.</p>
            <ul className="mt-1">
              {copies.map((index) => {
                const row = file.rows[index];
                return (
                  row && (
                    <li key={index}>
                      <label className="flex min-h-11 items-center gap-3">
                        <input
                          type="checkbox"
                          checked={wanted.has(index)}
                          onChange={() => toggle(index)}
                          className="tick"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate">{titleOf(row)}</span>
                          <span className="block text-sm text-quiet">{dayLabel(row.date)}</span>
                        </span>
                        <Money amount={row.amount} currency={row.currency} />
                      </label>
                    </li>
                  )
                );
              })}
            </ul>
          </details>
        )}
        <FileChecks file={file} />
      </section>

      <FormActions error={error ?? (rows.length > 0 ? problem : null)}>
        <Button
          look="primary"
          type="submit"
          disabled={saving || rows.length === 0}
          size="large"
          className="flex-1"
        >
          {rows.length === 0 ? 'Nothing new to add' : saving ? 'Adding' : `Add ${entries(rows.length)}`}
        </Button>
      </FormActions>
    </form>
  );
}

type PeopleProps = {
  file: SplitwiseFile;
  group: Group;
  userId: string;
  matches: (string | null)[];
  onMatch: (index: number, id: string | null) => void;
};

function People({ file, group, userId, matches, onMatch }: PeopleProps) {
  const involved = isInvolved(file);
  const me = findMe(group, userId)?.id ?? null;
  const missingMe = !matches.some((id, index) => id === me && involved[index]);
  return (
    <fieldset>
      <legend className="mb-2 text-sm text-quiet">Who is who? In the file, and in {group.name}</legend>
      <ul className="space-y-2">
        {file.people.map(
          (person, index) =>
            involved[index] && (
              // Two people can have the same name.
              // oxlint-disable-next-line react/no-array-index-key
              <li key={index} className="grid grid-cols-2 items-center gap-3">
                <span className="truncate font-medium">{person}</span>
                <select
                  aria-label={`${person} is`}
                  value={matches[index] ?? ''}
                  onChange={(event) => onMatch(index, event.target.value || null)}
                  className={selectClass}
                >
                  <option value="">New person</option>
                  {activeMembers(group).map(({ id, name }) => (
                    <option key={id} value={id}>
                      {nameOf(group, id, userId) === 'You' ? `${name} (you)` : name}
                    </option>
                  ))}
                </select>
              </li>
            ),
        )}
      </ul>
      {missingMe && (
        <p className="mt-3 text-sm text-pretty text-quiet">
          None of these is set to you. If you’re in the file, choose your name beside it.
        </p>
      )}
    </fieldset>
  );
}

/** Everyone's balance once the file is in, and what it was. */
function NewBalances({ before, after, userId }: { before: Group; after: Group; userId: string }) {
  const old = netBalances(before);
  const now = netBalances(after);
  const words = (amount: number, mine: boolean) => {
    if (amount === 0) return 'even';
    const verb = amount > 0 ? 'get' : 'owe';
    return `${mine ? verb : `${verb}s`} ${formatMoney(Math.abs(amount), after.currency)}`;
  };
  return (
    <ul className="mt-3 space-y-2 border-t border-line pt-3">
      {activeMembers(after).map(({ id }) => {
        const name = nameOf(after, id, userId);
        const amount = now.get(id) ?? 0;
        const was = old.get(id);
        return (
          <li key={id} className="flex items-baseline justify-between gap-3">
            <span className="min-w-0 truncate">{name}</span>
            <span className="shrink-0 text-end tabular-nums">
              <span className={balanceColor(amount)}>{words(amount, name === 'You')}</span>
              <span className="block text-sm text-quiet">
                {was === undefined
                  ? 'new here'
                  : was === amount
                    ? 'no change'
                    : `before: ${words(was, name === 'You')}`}
              </span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
