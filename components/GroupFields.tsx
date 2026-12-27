'use client';

import { Field, fieldClass } from './ui';

const ICONS = [
  { icon: '🏖️', label: 'Beach' },
  { icon: '🏔️', label: 'Mountains' },
  { icon: '✈️', label: 'Travel' },
  { icon: '🏠', label: 'Home' },
  { icon: '🍕', label: 'Food' },
  { icon: '🎉', label: 'Party' },
  { icon: '🏏', label: 'Sports' },
  { icon: '👥', label: 'Friends' },
];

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
        <legend className="mb-1.5 text-sm text-quiet">Icon</legend>
        <div className="grid grid-cols-8 gap-1.5">
          {ICONS.map((item) => (
            <button
              key={item.icon}
              type="button"
              aria-label={item.label}
              aria-pressed={icon === item.icon}
              onClick={() => onIcon(item.icon)}
              className="flex aspect-square items-center justify-center rounded-xl text-2xl transition hover:bg-sunken aria-pressed:bg-accent-soft aria-pressed:outline-2 aria-pressed:outline-accent"
            >
              {item.icon}
            </button>
          ))}
        </div>
      </fieldset>
    </>
  );
}
