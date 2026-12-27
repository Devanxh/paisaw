'use client';

import { type FormEvent, useState } from 'react';
import { toast } from 'sonner';
import { goHome } from '@/client/navigate';
import type { Group, Member } from '@/lib/types';
import { DeletedExpenses } from './DeletedExpenses';
import { ExportButton } from './ExportButton';
import { GroupFields } from './GroupFields';
import { People } from './People';
import { Button, Problem } from './ui';
import { useSave } from './useSave';

export function GroupSettings({ group, groups, me }: { group: Group; groups: Group[]; me: Member }) {
  const [name, setName] = useState(group.name);
  const [icon, setIcon] = useState(group.icon);
  const [asking, setAsking] = useState(false);
  const { save, saving, error } = useSave();
  const isOwner = group.ownerId === me.userId;
  const edited = name.trim() !== group.name || icon !== group.icon;
  const current = { type: 'group.update', groupId: group.id, name: group.name, icon: group.icon } as const;

  const saveDetails = async (event: FormEvent) => {
    event.preventDefault();
    const done = await save({ ...current, name: name.trim(), icon, simplify: group.simplify });
    if (done) toast.success('Group updated');
  };

  const leave = async () => {
    const done = await save(
      isOwner
        ? { type: 'group.delete', groupId: group.id }
        : { type: 'member.remove', groupId: group.id, memberId: me.id },
    );
    if (done) goHome();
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

      <ExportButton group={group} />

      <DeletedExpenses group={group} />

      <section className="border-t border-line pt-5">
        {asking ? (
          <>
            <p className="font-medium">
              {isOwner ? `Delete ${group.name} for everyone?` : `Leave ${group.name}?`}
            </p>
            <p className="mt-1 text-sm text-quiet">
              {isOwner
                ? 'All its expenses and balances go too, for every person in it.'
                : 'You will stop seeing it. Someone can send you the link to come back.'}
            </p>
            <div className="mt-3 flex gap-2">
              <Button onClick={() => setAsking(false)}>Cancel</Button>
              <Button look="danger" disabled={saving} onClick={() => void leave()}>
                {isOwner ? 'Delete group' : 'Leave group'}
              </Button>
            </div>
          </>
        ) : (
          <Button look="danger" onClick={() => setAsking(true)}>
            {isOwner ? 'Delete group' : 'Leave group'}
          </Button>
        )}
        {error && (
          <div className="mt-3">
            <Problem>{error}</Problem>
          </div>
        )}
      </section>
    </div>
  );
}
