import type { Group } from '@/lib/types';
import { Money } from './ui';

type Props = { balances: { group: Group; balance: number }[] };

/** The final figure over all groups. Currencies are listed apart, because they can't be added up. */
export function Overall({ balances }: Props) {
  const totals = new Map<string, { owed: number; owe: number }>();
  for (const { group, balance } of balances) {
    const total = totals.get(group.currency) ?? { owed: 0, owe: 0 };
    if (balance > 0) total.owed += balance;
    else total.owe -= balance;
    totals.set(group.currency, total);
  }
  const open = [...totals].filter(([, { owed, owe }]) => owed > 0 || owe > 0);

  return (
    <section
      aria-label="Your total"
      className="rounded-3xl bg-panel px-6 py-7 text-on-panel [&>*+*]:mt-7 [&>*+*]:border-t [&>*+*]:border-white/12 [&>*+*]:pt-7"
    >
      {open.length === 0 && (
        <div>
          <p className="text-3xl font-semibold tracking-tight">You’re all settled up</p>
          <p className="mt-1 text-panel-quiet">No one owes you, and you owe no one.</p>
        </div>
      )}
      {open.map(([currency, { owed, owe }]) => {
        const net = owed - owe;
        return (
          <div key={currency}>
            <p className="text-panel-quiet">
              {net === 0 ? 'Overall, it evens out' : net > 0 ? 'Overall, you are owed' : 'Overall, you owe'}
            </p>
            <Money
              amount={Math.abs(net)}
              currency={currency}
              className={`mt-1 block text-5xl leading-[1.1] font-semibold tracking-tight ${net < 0 ? 'text-panel-minus' : 'text-panel-plus'}`}
            />
            {owed > 0 && owe > 0 && (
              <>
                <div aria-hidden className="mt-5 flex h-2 gap-0.5">
                  <span className="rounded-full bg-panel-plus" style={{ flexGrow: owed }} />
                  <span className="rounded-full bg-panel-minus" style={{ flexGrow: owe }} />
                </div>
                <p className="mt-2.5 flex flex-wrap justify-between gap-x-6 text-sm text-panel-quiet">
                  <span>
                    Owed to you{' '}
                    <Money amount={owed} currency={currency} className="font-semibold text-on-panel" />
                  </span>
                  <span>
                    You owe <Money amount={owe} currency={currency} className="font-semibold text-on-panel" />
                  </span>
                </p>
              </>
            )}
          </div>
        );
      })}
    </section>
  );
}
