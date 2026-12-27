import type { ComponentProps, ReactNode } from 'react';
import { formatMoney } from '@/lib/money';

const cx = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(' ');

const BUTTONS = {
  primary: 'bg-accent text-on-accent hover:bg-accent-hover',
  plain: 'border border-line bg-raised shadow-xs hover:bg-sunken',
  quiet: 'text-quiet hover:bg-sunken hover:text-ink',
  danger: 'border border-line bg-raised text-minus shadow-xs hover:bg-sunken',
  /** On the dark balance panel. */
  panel: 'bg-white/14 text-on-panel hover:bg-white/22 focus-visible:outline-white',
};

const BUTTON_SIZES = {
  small: 'min-h-9 px-3 text-sm',
  medium: 'min-h-11 px-4 text-[15px]',
  large: 'min-h-13 px-6 text-base',
};

type ButtonProps = ComponentProps<'button'> & {
  look?: keyof typeof BUTTONS;
  size?: keyof typeof BUTTON_SIZES;
};

export function Button({
  look = 'plain',
  size = 'medium',
  className,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-xl font-semibold whitespace-nowrap',
        'transition-[background-color,color,scale] duration-150 disabled:opacity-50 not-disabled:active:scale-[0.98]',
        BUTTONS[look],
        BUTTON_SIZES[size],
        className,
      )}
      {...props}
    />
  );
}

export function IconButton({ label, className, ...props }: ComponentProps<'button'> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cx(
        'inline-flex size-11 shrink-0 items-center justify-center rounded-xl text-quiet',
        'transition-[background-color,color,scale] duration-150 hover:bg-sunken hover:text-ink active:scale-[0.98]',
        className,
      )}
      {...props}
    />
  );
}

export const fieldClass =
  'min-h-11 w-full min-w-0 rounded-xl border border-field bg-raised px-3 text-ink placeholder:text-quiet aria-invalid:border-minus aria-invalid:outline-minus';

/** Fields with an arrow at the end need room for it. */
export const selectClass = `${fieldClass} pr-9`;

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      {children}
    </label>
  );
}

type SegmentedProps<Value extends string> = {
  label: string;
  options: { value: Value; label: string }[];
  value: Value;
  onChange: (value: Value) => void;
};

export function Segmented<Value extends string>({ label, options, value, onChange }: SegmentedProps<Value>) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap rounded-xl bg-sunken p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={cx(
            'min-h-9 min-w-fit flex-1 rounded-lg px-2 text-[13px] font-semibold transition-colors sm:text-sm',
            option.value === value ? 'bg-tab text-ink shadow-sm' : 'text-quiet hover:text-ink',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

/** Green when it is owed to you, red when you owe it. The sign or the words beside it say the same. */
export function balanceColor(amount: number): string {
  if (amount === 0) return 'text-quiet';
  return amount > 0 ? 'text-plus' : 'text-minus';
}

export function Money({
  amount,
  currency,
  className,
}: {
  amount: number;
  currency: string;
  className?: string;
}) {
  return (
    <span className={cx('whitespace-nowrap tabular-nums', className)}>{formatMoney(amount, currency)}</span>
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cx('rounded-2xl border border-line bg-card shadow-card', className)}>{children}</div>
  );
}

type EmptyProps = { icon?: ReactNode; title: string; text: string; action?: ReactNode };

export function Empty({ icon, title, text, action }: EmptyProps) {
  return (
    <div className="px-6 py-12 text-center">
      {icon && <div className="mb-4 flex justify-center">{icon}</div>}
      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
      <p className="mx-auto mt-1.5 max-w-sm text-pretty text-quiet">{text}</p>
      {action && <div className="mt-6 flex justify-center">{action}</div>}
    </div>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-2 flex min-h-9 items-center justify-between gap-3 px-1">
      <h2 className="font-semibold tracking-tight">{children}</h2>
      {action}
    </div>
  );
}

export function Problem({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="text-sm font-medium text-minus">
      {children}
    </p>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 512 512" aria-hidden className={className}>
      <rect width="512" height="512" rx="128" fill="#ffc233" />
      <path d="M136 206h240" stroke="#1d1605" strokeWidth="52" strokeLinecap="round" />
      <path d="M136 306h86m68 0h86" stroke="#1d1605" strokeWidth="52" strokeLinecap="round" />
    </svg>
  );
}

export function Loading() {
  return (
    <main className="mx-auto max-w-2xl animate-pulse px-4 pt-20" aria-label="Loading">
      <div className="h-40 rounded-3xl bg-sunken" />
      <div className="mt-8 h-64 rounded-2xl bg-sunken" />
    </main>
  );
}

type FormActionsProps = { error: string | null; note?: ReactNode; children: ReactNode };

/** Keeps a form's buttons in reach at the bottom of the sheet, however long the form is. */
export function FormActions({ error, note, children }: FormActionsProps) {
  return (
    <div className="sticky -bottom-[max(1.25rem,env(safe-area-inset-bottom))] -mx-5 -mb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-3 border-t border-line bg-card px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
      {error && <Problem>{error}</Problem>}
      {note && !error && <p className="text-center text-sm text-quiet">{note}</p>}
      <div className="flex gap-3">{children}</div>
    </div>
  );
}
