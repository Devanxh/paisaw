'use client';

import { type FormEvent, useState } from 'react';
import { showNewGroup } from '@/client/navigate';
import { CURRENCIES } from '@/lib/money';
import type { OpInput } from '@/lib/ops';
import { GroupFields } from './GroupFields';
import { Button, Field, fieldClass, Problem, selectClass } from './ui';
import { useSave } from './useSave';

const currencyNames = new Intl.DisplayNames('en-IN', { type: 'currency' });

export function NewGroup() {
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('🏖️');
  const [currency, setCurrency] = useState<(typeof CURRENCIES)[number]>('INR');
  const [people, setPeople] = useState('');
  const { save, saving, error } = useSave();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const groupId = crypto.randomUUID();
    const names = new Map(
      people
        .split(/[,\n]/)
        .map((person) => person.trim().slice(0, 60))
        .filter(Boolean)
        .map((person) => [person.toLowerCase(), person]),
    );
    const added: OpInput[] = [...names.values()].map((person) => ({
      type: 'member.add',
      groupId,
      memberId: crypto.randomUUID(),
      name: person,
      userId: null,
    }));
    const memberId = crypto.randomUUID();
    const done = await save(
      { type: 'group.create', groupId, name: name.trim(), icon, currency, memberId },
      ...added,
    );
    if (done) showNewGroup(groupId);
  };

  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-5">
      <GroupFields name={name} onName={setName} icon={icon} onIcon={setIcon} />
      <Field label="Who else is in it? (names, separated by commas)">
        <input
          placeholder="Asha, Ravi, Meera"
          value={people}
          onChange={(event) => setPeople(event.target.value)}
          className={fieldClass}
        />
      </Field>
      <Field label="Currency (can’t be changed later)">
        <select
          value={currency}
          onChange={(event) => setCurrency(CURRENCIES.find((item) => item === event.target.value) ?? 'INR')}
          className={selectClass}
        >
          {CURRENCIES.map((code) => (
            <option key={code} value={code}>
              {code} · {currencyNames.of(code)}
            </option>
          ))}
        </select>
      </Field>
      {error && <Problem>{error}</Problem>}
      <Button look="primary" type="submit" disabled={saving} className="w-full">
        Create group
      </Button>
    </form>
  );
}
