'use client';

import { type FormEvent, useState } from 'react';
import { toast } from 'sonner';
import type { Group, Member } from '@/lib/types';
import { DeletedExpenses } from './DeletedExpenses';
import { GroupFields } from './GroupFields';
import { People } from './People';
import { Button, Problem } from './ui';
import { useSave } from './useSave';

export function GroupSettings({ group, groups, me }: { group: Group; groups: Group[]; me: Member }) {
  const [name, setName] = useState(group.name);
  const [icon, setIcon] = useState(group.icon);
  const { save, saving, error } = useSave();
  const edited = name.trim() !== group.name || icon !== group.icon;
  const current = { type: 'group.update', groupId: group.id, name: group.name, icon: group.icon } as const;

  const saveDetails = async (event: FormEvent) => {
    event.preventDefault();
    const done = await save({ ...current, name: name.trim(), icon, simplify: group.simplify });
    if (done) toast.success('Group updated');
  };

  return (
    <div className="space-y-8">
      <People group={group} groups={groups} me={me} />

      <form onSubmit={(event) => void saveDetails(event)} className="space-y-5">
        <GroupFields name={name} onName={setName} icon={icon} onIcon={setIcon} />
        {edited && (
          <Button look="primary" type="submit" disabled={saving} className="w-full">
            Save
          </Button>
        )}
      </form>

      <label className="flex items-start gap-3">
        <input
          type="checkbox"
          aria-label="Simplify debts"
          checked={group.simplify}
          onChange={(event) => void save({ ...current, simplify: event.target.checked })}
          className="tick mt-0.5"
        />
        <span>
          <span className="font-medium">Simplify debts</span>
          <span className="block text-sm text-quiet">
            Combines debts so there are fewer payments. No one’s total changes.
          </span>
        </span>
      </label>

      <DeletedExpenses group={group} />

      {error && <Problem>{error}</Problem>}
    </div>
  );
}
