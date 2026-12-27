import type { ComponentProps, ReactNode } from 'react';
import { formatMoney, moneyParts } from '@/lib/money';

const cx = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(' ');

const BUTTONS = {
  primary: 'bg-ink text-bg hover:opacity-85',
  plain: 'bg-sunken hover:bg-pressed',
  quiet: 'text-quiet hover:bg-sunken hover:text-ink',
  danger: 'bg-sunken text-minus hover:bg-pressed',
};

const BUTTON_SIZES = {
  small: 'min-h-9 px-3.5 text-sm',
  medium: 'min-h-11 px-5 text-[15px]',
  large: 'min-h-13 px-7 text-base',
};

type Look = keyof typeof BUTTONS;
type Size = keyof typeof BUTTON_SIZES;

/** Also for links that look like a button. */
export const buttonClass = (look: Look, size: Size) =>
  cx(
    'inline-flex items-center justify-center gap-2 rounded-full font-medium whitespace-nowrap',
    'transition-[background-color,color,opacity,scale] duration-150 disabled:opacity-50 not-disabled:active:scale-[0.98]',
    BUTTONS[look],
    BUTTON_SIZES[size],
  );

type ButtonProps = ComponentProps<'button'> & { look?: Look; size?: Size };

export function Button({
  look = 'plain',
  size = 'medium',
  className,
  type = 'button',
  ...props
}: ButtonProps) {
  return <button type={type} className={cx(buttonClass(look, size), className)} {...props} />;
}

export function IconButton({ label, className, ...props }: ComponentProps<'button'> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cx(
        'inline-flex size-11 shrink-0 items-center justify-center rounded-full text-quiet',
        'transition-[background-color,color,scale] duration-150 hover:bg-sunken hover:text-ink active:scale-[0.98]',
        className,
      )}
      {...props}
    />
  );
}

export const fieldClass =
  'min-h-12 w-full min-w-0 rounded-xl bg-sunken px-3.5 text-ink placeholder:text-quiet focus-visible:outline-offset-0 aria-invalid:outline-2 aria-invalid:outline-minus';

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
    <div role="group" aria-label={label} className="flex flex-wrap rounded-xl bg-sunken p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={cx(
            'min-h-9 min-w-fit flex-1 rounded-lg px-2 text-[13px] font-medium transition-colors sm:text-sm',
            option.value === value ? 'bg-tab text-ink shadow-xs' : 'text-quiet hover:text-ink',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

/** Only money coming to you has a colour. The words beside it say which way it goes. */
export const balanceColor = (amount: number) => (amount > 0 ? 'text-plus' : 'text-ink');

type MoneyProps = { amount: number; currency: string; className?: string };

export function Money({ amount, currency, className }: MoneyProps) {
  return (
    <span className={cx('whitespace-nowrap tabular-nums', className)}>{formatMoney(amount, currency)}</span>
  );
}

/** The one large figure on a screen, with the symbol and decimals set small. */
export function BigMoney({ amount, currency, className }: MoneyProps) {
  return (
    <span className={cx('block font-medium tracking-[-0.045em] whitespace-nowrap tabular-nums', className)}>
      {moneyParts(amount, currency).map(({ type, text }) =>
        type === 'main' ? (
          text
        ) : (
          <span key={type} className="mx-[0.06em] align-[0.62em] text-[0.45em] tracking-[-0.02em]">
            {text}
          </span>
        ),
      )}
    </span>
  );
}

type TabsProps<Value extends string> = Omit<SegmentedProps<Value>, 'options'> & {
  options: readonly { value: Value; label: string }[];
};

/** Plain words with a line under the current one. */
export function Tabs<Value extends string>({ label, options, value, onChange }: TabsProps<Value>) {
  return (
    <div role="group" aria-label={label} className="flex gap-6 border-b border-line">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className="-mb-px min-h-11 border-b-2 border-transparent text-[15px] font-medium text-quiet transition-colors hover:text-ink aria-pressed:border-ink aria-pressed:text-ink"
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

/** Rows on the plain page, with a hairline between them. They reach past the text when hovered. */
export function Rows({ children }: { children: ReactNode }) {
  return (
    <div className="-mx-3 [&>*+*]:relative [&>*+*]:before:absolute [&>*+*]:before:inset-x-3 [&>*+*]:before:top-0 [&>*+*]:before:h-px [&>*+*]:before:bg-line">
      {children}
    </div>
  );
}

export const rowClass = 'flex w-full items-center gap-3.5 rounded-xl px-3 py-3 text-start transition-colors';

type EmptyProps = { icon?: ReactNode; title: string; text: string; action?: ReactNode };

export function Empty({ icon, title, text, action }: EmptyProps) {
  return (
    <div className="px-6 py-14 text-center">
      {icon && <div className="mb-4 flex justify-center">{icon}</div>}
      <h2 className="text-lg font-medium tracking-tight">{title}</h2>
      <p className="mx-auto mt-1.5 max-w-sm text-pretty text-quiet">{text}</p>
      {action && <div className="mt-6 flex justify-center">{action}</div>}
    </div>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-1 flex min-h-9 items-center justify-between gap-3">
      <h2 className="text-[17px] font-medium tracking-tight">{children}</h2>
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
      <rect width="512" height="512" rx="128" className="fill-ink" />
      <path d="M136 206h240" className="stroke-bg" strokeWidth="52" strokeLinecap="round" />
      <path d="M136 306h86m68 0h86" className="stroke-bg" strokeWidth="52" strokeLinecap="round" />
    </svg>
  );
}

export function Loading() {
  return (
    <main className="mx-auto max-w-2xl animate-pulse px-4 pt-20" aria-label="Loading">
      <div className="h-4 w-28 rounded-full bg-sunken" />
      <div className="mt-4 h-12 w-56 rounded-2xl bg-sunken" />
      <div className="mt-14 space-y-6">
        {[1, 2, 3].map((row) => (
          <div key={row} className="flex items-center gap-3.5">
            <div className="size-10 rounded-full bg-sunken" />
            <div className="h-4 flex-1 rounded-full bg-sunken" />
          </div>
        ))}
      </div>
    </main>
  );
}

type FormActionsProps = { error: string | null; note?: ReactNode; children: ReactNode };

/** Keeps a form's buttons in reach at the bottom of the sheet, however long the form is. */
export function FormActions({ error, note, children }: FormActionsProps) {
  return (
    <div className="sticky -bottom-[max(1.25rem,env(safe-area-inset-bottom))] -mx-5 -mb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-3 bg-raised px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
      {error && <Problem>{error}</Problem>}
      {note && !error && <p className="text-center text-sm text-quiet">{note}</p>}
      <div className="flex gap-3">{children}</div>
    </div>
  );
}
