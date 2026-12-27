'use client';

import { GROUP_LOOKS } from '@/lib/look';
import { GroupTile } from './icons';
import { Field, fieldClass } from './ui';

type Props = { name: string; onName: (name: string) => void; icon: string; onIcon: (icon: string) => void };

export function GroupFields({ name, onName, icon, onIcon }: Props) {
  return (
    <>
      <Field label="Name">
        <input
          required
          maxLength={60}
          placeholder="Goa trip"
          value={name}
          onChange={(event) => onName(event.target.value)}
          className={fieldClass}
        />
      </Field>
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">Icon</legend>
        <div className="grid grid-cols-8 gap-1.5">
          {Object.entries(GROUP_LOOKS).map(([key, { label }]) => (
            <button
              key={key}
              type="button"
              aria-label={label}
              aria-pressed={icon === key}
              onClick={() => onIcon(key)}
              className="flex min-h-12 items-center justify-center rounded-xl transition-colors hover:bg-sunken aria-pressed:bg-sunken aria-pressed:outline-2 aria-pressed:-outline-offset-2 aria-pressed:outline-ink"
            >
              <GroupTile icon={key} size="small" />
            </button>
          ))}
        </div>
      </fieldset>
    </>
  );
}
