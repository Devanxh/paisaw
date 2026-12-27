import { Avatar, CategoryTile } from './icons';
import { Money } from './ui';

const EXPENSES = [
  { item: 'Beach shack dinner', payer: 'You', category: 'eating-out', amount: 428000, net: 321000 },
  { item: 'Scooter rental', payer: 'Ravi', category: 'vehicle', amount: 180000, net: -45000 },
  { item: 'Scuba diving', payer: 'You', category: 'fun', amount: 900000, net: 675000 },
];

const PEOPLE = ['Ravi', 'Meera', 'Kabir'];

/** An example of what is inside, for people who arrive from an invite. Wide screens only. */
export function SignInPreview() {
  return (
    <aside className="m-4 hidden flex-col justify-center rounded-3xl bg-panel px-12 text-on-panel lg:flex">
      <h2 className="max-w-[14ch] text-5xl leading-[1.1] font-semibold tracking-tight">
        Enjoy the trip. Settle up later.
      </h2>
      <div aria-hidden className="mt-10 max-w-md rounded-2xl bg-card p-2 text-ink shadow-2xl">
        <div className="flex items-center justify-between px-3 py-3">
          <div>
            <p className="text-sm text-quiet">You are owed</p>
            <Money
              amount={951000}
              currency="INR"
              className="text-2xl font-semibold tracking-tight text-plus"
            />
          </div>
          <div className="flex -space-x-2">
            {PEOPLE.map((name) => (
              <Avatar key={name} member={{ name, imageUrl: null }} />
            ))}
          </div>
        </div>
        {EXPENSES.map(({ item, payer, category, amount, net }) => (
          <div key={item} className="flex items-center gap-3 border-t border-line px-3 py-3">
            <CategoryTile category={category} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{item}</p>
              <p className="text-sm text-quiet">
                {payer} paid <Money amount={amount} currency="INR" />
              </p>
            </div>
            <div className={`text-end ${net > 0 ? 'text-plus' : 'text-minus'}`}>
              <p className="text-xs">{net > 0 ? 'you lent' : 'you borrowed'}</p>
              <Money amount={Math.abs(net)} currency="INR" className="font-semibold" />
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
}
