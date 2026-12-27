import type { Group } from '@/lib/types';
import { BigMoney, Money } from './ui';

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
    <section aria-label="Your total" className="flex flex-wrap gap-x-16 gap-y-8">
      {open.length === 0 && (
        <div>
          <p className="text-quiet">Nothing to pay or collect</p>
          <p className="mt-1.5 text-5xl font-medium tracking-[-0.045em]">All settled</p>
        </div>
      )}
      {open.map(([currency, { owed, owe }]) => {
        const net = owed - owe;
        return (
          <div key={currency}>
            <p className="text-quiet">{net === 0 ? 'It evens out' : net > 0 ? 'You are owed' : 'You owe'}</p>
            <BigMoney
              amount={Math.abs(net)}
              currency={currency}
              className="mt-1.5 text-[3.5rem] leading-none lg:text-[4rem]"
            />
            {owed > 0 && owe > 0 && (
              <p className="mt-3.5 flex flex-wrap gap-x-4 text-sm text-quiet">
                <span>
                  <Money amount={owed} currency={currency} className="font-medium text-plus" /> to get
                </span>
                <span>
                  <Money amount={owe} currency={currency} className="font-medium text-ink" /> to pay
                </span>
              </p>
            )}
          </div>
        );
      })}
    </section>
  );
}
