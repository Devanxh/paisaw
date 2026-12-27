'use client';

import { ChevronRight, FileInput, Plus, X } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { openSheet, showNewGroup } from '@/client/navigate';
import { CURRENCIES } from '@/lib/money';
import type { OpInput } from '@/lib/ops';
import { knownPeople } from '@/lib/people';
import type { Group } from '@/lib/types';
import { GroupFields } from './GroupFields';
import { Avatar } from './icons';
import { Button, Field, fieldClass, FormActions, selectClass } from './ui';
import { useSave } from './useSave';

const currencyNames = new Intl.DisplayNames('en-IN', { type: 'currency' });

type Person = { name: string; userId: string | null; imageUrl: string | null };

const named = (name: string): Person => ({ name, userId: null, imageUrl: null });

type Props = { groups: Group[]; userId: string; inCard?: boolean };

export function NewGroup({ groups, userId, inCard = false }: Props) {
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('🏖️');
  const [currency, setCurrency] = useState<(typeof CURRENCIES)[number]>('INR');
  const [people, setPeople] = useState<Person[]>([]);
  const [typing, setTyping] = useState('');
  const { save, saving, error, setError } = useSave();
  const known = knownPeople(groups, null, userId).filter(
    (person) => !people.some((item) => item.name === person.name),
  );

  /** Commas work too, so a list can be pasted in. */
  const withTyped = (text: string): Person[] => {
    const names = text.split(',').map((part) => part.trim().slice(0, 60));
    const added = [...people];
    for (const next of names) {
      const taken = added.some((person) => person.name.toLowerCase() === next.toLowerCase());
      if (next && !taken) added.push(named(next));
    }
    return added;
  };
  const addTyped = () => {
    setPeople(withTyped(typing));
    setTyping('');
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return setError('Give the group a name.');
    const groupId = crypto.randomUUID();
    const added = withTyped(typing).map((person): OpInput => ({
      type: 'member.add',
      groupId,
      memberId: crypto.randomUUID(),
      name: person.name,
      userId: person.userId,
    }));
    const memberId = crypto.randomUUID();
    const done = await save(
      { type: 'group.create', groupId, name: name.trim(), icon, currency, memberId },
      ...added,
    );
    if (done) showNewGroup(groupId);
    return undefined;
  };

  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="space-y-6">
      <button
        type="button"
        onClick={() => openSheet('import')}
        className="flex min-h-13 w-full items-center gap-3 rounded-xl bg-sunken px-3.5 text-start text-[15px] font-medium transition-colors hover:bg-pressed"
      >
        <FileInput className="size-5 shrink-0 text-quiet" aria-hidden />
        <span className="flex-1">Import it from Splitwise</span>
        <ChevronRight className="size-4 shrink-0 text-quiet" aria-hidden />
      </button>
      <GroupFields name={name} onName={setName} icon={icon} onIcon={setIcon} />

      <div>
        <Field label="Who else is in it?">
          <span className="flex gap-2">
            <input
              placeholder="Add a name"
              autoComplete="off"
              value={typing}
              onChange={(event) => setTyping(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== 'Enter' || !typing.trim()) return;
                event.preventDefault();
                addTyped();
              }}
              className={fieldClass}
            />
            <Button disabled={!typing.trim()} onClick={addTyped}>
              Add
            </Button>
          </span>
        </Field>
        {people.length + known.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {people.map((person) => (
              <button
                key={person.name}
                type="button"
                aria-label={`Remove ${person.name}`}
                onClick={() => setPeople(people.filter((item) => item !== person))}
                className="flex min-h-10 max-w-full items-center gap-2 rounded-full bg-sunken py-1 pr-3 pl-1.5 text-sm font-medium transition-colors hover:bg-line"
              >
                <Avatar member={person} className="size-7 text-xs" />
                <span className="truncate">{person.name}</span>
                <X className="size-3.5 shrink-0 text-quiet" aria-hidden />
              </button>
            ))}
            {known.map((person) => (
              <button
                key={person.id}
                type="button"
                onClick={() => setPeople([...people, person])}
                className="flex min-h-10 max-w-full items-center gap-2 rounded-full border border-dashed border-field py-1 pr-3 pl-1.5 text-sm font-medium transition-colors hover:bg-sunken"
              >
                <Avatar member={person} className="size-7 text-xs" />
                <span className="truncate">{person.name}</span>
                <Plus className="size-3.5 shrink-0 text-quiet" aria-hidden />
              </button>
            ))}
          </div>
        )}
        <p className="mt-2 text-sm text-quiet">
          They don’t need an account. You can send an invite link later.
        </p>
      </div>

      <Field label="Currency">
        <select
          value={currency}
          onChange={(event) => setCurrency(CURRENCIES.find((item) => item === event.target.value) ?? 'INR')}
          className={selectClass}
        >
          {CURRENCIES.map((code) => (
            <option key={code} value={code}>
              {currencyNames.of(code)} ({code})
            </option>
          ))}
        </select>
        <span className="mt-2 block text-sm text-quiet">This can’t be changed later.</span>
      </Field>

      <FormActions error={error} inCard={inCard}>
        <Button look="primary" type="submit" disabled={saving} size="large" className="flex-1">
          Create group
        </Button>
      </FormActions>
    </form>
  );
}
