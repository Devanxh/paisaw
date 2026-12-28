'use client';

import { type FormEvent, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { showNewGroup } from '@/client/navigate';
import { netBalances } from '@/lib/balances';
import type { OpInput } from '@/lib/ops';
import { nameOf } from '@/lib/people';
import { RuleError } from '@/lib/split';
import {
  type Currency,
  guessMe,
  importOps,
  nameFromFile,
  previewImport,
  type SplitwiseFile,
} from '@/lib/splitwise';
import type { Group, User } from '@/lib/types';
import { GroupFields } from '../GroupFields';
import { Avatar } from '../icons';
import { balanceColor, Button, Field, FormActions, Money, selectClass } from '../ui';
import { useSave } from '../useSave';
import { ChooseFile, type Chosen } from './ChooseFile';
import { FileChecks, RowsSummary } from './FileSummary';
import { RateFields } from './RateFields';
import { useImportRates } from './useImportRates';

/** Makes a new group from a spreadsheet. */
export function ImportGroup({ user }: { user: User }) {
  const [chosen, setChosen] = useState<Chosen | null>(null);
  if (chosen) return <Review name={nameFromFile(chosen.name)} file={chosen.file} user={user} />;
  return (
    <ChooseFile onChoose={setChosen}>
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
    </ChooseFile>
  );
}

type Preview = { ops: OpInput[]; group: Group | null; problem: string | null };

function Review({ name: startName, file, user }: { name: string; file: SplitwiseFile; user: User }) {
  const [name, setName] = useState(startName);
  const [icon, setIcon] = useState('👥');
  const [me, setMe] = useState(() => guessMe(file.people, user.name));
  const [currency, setCurrency] = useState<Currency>(file.currencies[0] ?? 'INR');
  const { fields, rates, setRate, resetRates } = useImportRates(file.currencies, currency);
  const { save, saving, error, setError } = useSave();

  const { ops, group, problem } = useMemo((): Preview => {
    try {
      if (me === null) throw new RuleError('Choose which one is you.');
      const made = importOps(file, { currency, me, myName: user.name, rates });
      return { ops: made, group: previewImport(made, user), problem: null };
    } catch (reason) {
      if (!(reason instanceof RuleError)) throw reason;
      return { ops: [], group: null, problem: reason.message };
    }
  }, [file, me, currency, rates, user]);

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
                resetRates();
              }}
              className={selectClass}
            >
              {file.currencies.map((code) => (
                <option key={code}>{code}</option>
              ))}
            </select>
          </Field>
          <RateFields fields={fields} into={currency} onRate={setRate} />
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
  const balances = group && netBalances(group);

  return (
    <section aria-label="What will be imported" className="rounded-2xl border border-line p-4">
      <RowsSummary rows={file.rows} />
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

      <FileChecks file={file} />
    </section>
  );
}
