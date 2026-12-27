'use client';

import { Copy, Pencil } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import type { Group, Member } from '@/lib/types';
import { cleanUpi } from '@/lib/upi';
import { Button, fieldClass, IconButton, Problem } from './ui';
import { UpiCode } from './UpiCode';
import { upiFieldProps } from './UpiForm';
import { useSave } from './useSave';

type Props = {
  group: Group;
  receiver: Member;
  upi: string | null;
  /** Null until there is an amount to pay. */
  link: string | null;
  onPhone: boolean;
};

/** Where to send the money. Phones open the UPI app from the button below, computers show a code to scan. */
export function PayByUpi({ group, receiver, upi, link, onPhone }: Props) {
  const [changing, setChanging] = useState(false);
  if (!upi && receiver.userId) return <NotAdded name={receiver.name} />;
  if (!upi || changing) {
    return <AddUpi group={group} person={receiver} upi={upi ?? ''} onAdded={() => setChanging(false)} />;
  }

  const copy = async () => {
    await navigator.clipboard.writeText(upi);
    toast.success('UPI ID copied');
  };
  return (
    <div className="flex flex-col items-center gap-1">
      {!onPhone && link && <UpiCode link={link} />}
      <p className="flex max-w-full items-center text-sm text-quiet">
        <span className="truncate">
          {onPhone ? 'UPI ID' : 'Scan with any UPI app, or pay'} <span className="text-ink">{upi}</span>
        </span>
        <IconButton label="Copy UPI ID" onClick={() => void copy()}>
          <Copy className="size-4" />
        </IconButton>
        {!receiver.userId && (
          <IconButton label="Change UPI ID" onClick={() => setChanging(true)} className="-ml-2">
            <Pencil className="size-4" />
          </IconButton>
        )}
      </p>
    </div>
  );
}

function NotAdded({ name }: { name: string }) {
  return (
    <p className="text-center text-sm text-quiet">
      {name} hasn’t added a UPI ID yet. They can do it from the account menu.
    </p>
  );
}

type AddUpiProps = { group: Group; person: Member; upi: string; onAdded: () => void };

function AddUpi({ group, person, upi: before, onAdded }: AddUpiProps) {
  const [text, setText] = useState(before);
  const { save, saving, error, setError } = useSave();

  const add = async () => {
    const upi = cleanUpi(text);
    if (!upi) return setError('That doesn’t look like a UPI ID. It is like name@bank.');
    if (await save({ type: 'member.setUpi', groupId: group.id, memberId: person.id, upi })) onAdded();
    return undefined;
  };
  return (
    <div>
      <label htmlFor="upi" className="mb-1.5 block text-sm text-quiet">
        {person.name}’s UPI ID, to pay from here (optional)
      </label>
      <div className="flex gap-2">
        <input
          {...upiFieldProps}
          id="upi"
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter') return;
            event.preventDefault();
            void add();
          }}
          className={fieldClass}
        />
        <Button disabled={saving || !text.trim()} onClick={() => void add()}>
          {before ? 'Save' : 'Add'}
        </Button>
      </div>
      {error && <Problem>{error}</Problem>}
    </div>
  );
}
