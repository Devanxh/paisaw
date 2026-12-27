import type { ComponentProps, ReactNode } from 'react';
import { formatMoney } from '@/lib/money';
import type { Member } from '@/lib/types';

const cx = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(' ');

const BUTTONS = {
  primary: 'bg-accent text-on-accent hover:opacity-90',
  plain: 'border border-edge bg-raised hover:bg-sunken',
  quiet: 'text-quiet hover:bg-sunken hover:text-ink',
  danger: 'border border-edge bg-raised text-danger hover:bg-sunken',
};

type ButtonProps = ComponentProps<'button'> & { look?: keyof typeof BUTTONS };

export function Button({ look = 'plain', className, type = 'button', ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={cx(
        'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-[15px] font-medium',
        'transition active:scale-[0.98] disabled:opacity-50',
        BUTTONS[look],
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
        'inline-flex size-11 shrink-0 items-center justify-center rounded-xl text-quiet transition',
        'hover:bg-sunken hover:text-ink active:scale-95',
        className,
      )}
      {...props}
    />
  );
}

export const fieldClass =
  'min-h-11 w-full min-w-0 rounded-xl border border-edge bg-raised px-3 text-ink placeholder:text-quiet/70';

/** Fields with an arrow at the end need room for it. */
export const selectClass = `${fieldClass} pr-9`;

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1.5 block text-sm text-quiet">{label}</span>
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
    <div role="group" aria-label={label} className="flex rounded-xl bg-sunken p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={cx(
            'min-h-9 min-w-0 flex-1 rounded-lg px-1 text-[13px] font-medium transition sm:text-sm',
            option.value === value ? 'bg-tab text-ink shadow-sm' : 'text-quiet hover:text-ink',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

/** Green when it is owed to you, orange when you owe it. The sign or the words beside it say the same. */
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

export function Avatar({ member }: { member: Pick<Member, 'name' | 'imageUrl'> }) {
  if (member.imageUrl) {
    // Small pictures from Clerk's own CDN, which gain nothing from Next's image service.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={member.imageUrl} alt="" className="size-9 shrink-0 rounded-full object-cover" />;
  }
  return (
    <span
      aria-hidden
      className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-sm font-semibold text-accent"
    >
      {[...member.name][0]?.toUpperCase()}
    </span>
  );
}

export function GroupIcon({ icon }: { icon: string }) {
  return (
    <span
      aria-hidden
      className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-sunken text-2xl"
    >
      {icon}
    </span>
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx('rounded-2xl border border-line bg-card', className)}>{children}</div>;
}

export function Empty({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return (
    <div className="px-6 py-14 text-center">
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mx-auto mt-1.5 max-w-sm text-quiet">{text}</p>
      {action && <div className="mt-6 flex justify-center">{action}</div>}
    </div>
  );
}

export function Problem({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="text-sm text-danger">
      {children}
    </p>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 512 512" aria-hidden className={className}>
      <rect width="512" height="512" rx="112" fill="#2f54c7" />
      <rect x="136" y="180" width="240" height="52" rx="26" fill="#fff" />
      <rect x="136" y="280" width="112" height="52" rx="26" fill="#fff" />
      <rect x="264" y="280" width="112" height="52" rx="26" fill="#a9bdf5" />
    </svg>
  );
}

export function Loading() {
  return (
    <main className="mx-auto max-w-2xl animate-pulse px-4 pt-20" aria-label="Loading">
      <div className="h-32 rounded-2xl bg-sunken" />
      <div className="mt-6 h-18 rounded-2xl bg-sunken" />
      <div className="mt-3 h-18 rounded-2xl bg-sunken" />
    </main>
  );
}

/** Keeps a form's buttons in reach at the bottom of the sheet, however long the form is. */
export function FormActions({ error, children }: { error: string | null; children: ReactNode }) {
  return (
    <div className="sticky -bottom-[max(1.25rem,env(safe-area-inset-bottom))] -mx-5 -mb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-3 border-t border-line bg-card px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
      {error && <Problem>{error}</Problem>}
      <div className="flex gap-3">{children}</div>
    </div>
  );
}
