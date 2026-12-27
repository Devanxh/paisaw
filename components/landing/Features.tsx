import { ArrowRight, Check, CloudOff, House, ScanLine, Utensils } from 'lucide-react';
import type { ReactNode } from 'react';
import { hueStyle } from '../icons';
import { Feature } from './Feature';

const HUES = { Asha: 20, Kabir: 250, Riya: 150 };
type Name = keyof typeof HUES;

const Face = ({ name }: { name: Name }) => (
  <span
    style={hueStyle(HUES[name])}
    className="face flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold"
  >
    {name[0]}
  </span>
);

const Panel = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <div className={`rounded-2xl bg-sunken p-4 ${className}`}>{children}</div>
);

const BILL: { id: string; name: string; price: string; who: Name[] }[] = [
  { id: 'paneer', name: 'Paneer tikka', price: '₹320', who: ['Asha', 'Riya'] },
  { id: 'biryani', name: 'Chicken biryani', price: '₹410', who: ['Kabir'] },
  { id: 'lassi', name: 'Sweet lassi', price: '₹120', who: ['Riya'] },
];

const HISTORY: { id: string; who: Name; text: string }[] = [
  { id: 'added', who: 'Asha', text: 'Asha added this' },
  { id: 'edit', who: 'Kabir', text: 'Kabir changed the amount from ₹900 to ₹90' },
  { id: 'said', who: 'Asha', text: '“Nice try.”' },
];

export function Features() {
  return (
    <section id="features" className="scroll-mt-6">
      <h2 className="max-w-5xl font-display text-[clamp(2.25rem,5vw,4rem)] leading-[1.02] font-semibold tracking-[-0.025em]">
        For the friend who always ends up with the spreadsheet.
      </h2>
      <div className="mt-10 grid gap-4 md:grid-cols-6">
        <Feature
          title="Two things to type"
          look="brand"
          text="The amount and what it was. Everyone in the group splits it equally unless you say otherwise."
          className="md:col-span-2"
        >
          <Panel>
            <p className="text-center font-display text-5xl font-semibold tracking-[-0.025em]">
              <span className="text-[0.6em]">₹</span>2,400
            </p>
            <p className="mt-3 flex items-center gap-2.5 border-t border-line pt-3 font-medium">
              <Utensils className="size-5 text-brand-text" /> Dinner at the dhaba
            </p>
          </Panel>
        </Feature>
        <Feature
          title="You only had the lassi"
          text="Photograph the bill, then tap who had what. Tax and tip follow in proportion. The photo never leaves your phone."
          className="md:col-span-4"
        >
          <Panel>
            <p className="flex items-center gap-2 text-sm text-quiet">
              <ScanLine className="size-4" /> Read from the photo
            </p>
            <ul className="mt-2 divide-y divide-line">
              {BILL.map(({ id, name, price, who }) => (
                <li key={id} className="flex items-center gap-3 py-2.5">
                  <span className="min-w-0 flex-1 truncate font-medium">{name}</span>
                  <span className="flex -space-x-2">
                    {who.map((person) => (
                      <Face key={person} name={person} />
                    ))}
                  </span>
                  <span className="w-12 text-end tabular-nums">{price}</span>
                </li>
              ))}
            </ul>
          </Panel>
        </Feature>
        <Feature
          title="Fewer payments"
          text="If Asha owes Kabir and Kabir owes Riya the same, Asha just pays Riya."
          className="md:col-span-3"
        >
          <Panel className="space-y-3">
            <p className="flex items-center gap-3 text-quiet">
              <Face name="Asha" /> <ArrowRight className="size-4" /> <Face name="Kabir" />{' '}
              <ArrowRight className="size-4" /> <Face name="Riya" />
              <span className="ms-auto line-through">₹500, twice</span>
            </p>
            <p className="flex items-center gap-3 font-medium">
              <Face name="Asha" /> <ArrowRight className="size-4" /> <Face name="Riya" />
              <span className="ms-auto">₹500, once</span>
            </p>
          </Panel>
        </Feature>
        <Feature
          title="No signal, no problem"
          look="night"
          text="Add expenses on the trek. They wait on your phone and go out when the internet comes back."
          className="md:col-span-3"
        >
          <Panel className="flex items-center gap-3">
            <CloudOff className="size-5 shrink-0 text-quiet" />
            <span className="min-w-0 flex-1">
              <span className="block font-medium">Maggi at 4,000 m</span>
              <span className="block text-sm text-quiet">Waiting for internet</span>
            </span>
            <span className="tabular-nums">₹360</span>
          </Panel>
        </Feature>
        <Feature
          title="Nobody edits quietly"
          text="Every change is kept with a name on it, comments sit beside it, and deleted expenses can come back."
          className="md:col-span-4"
        >
          <Panel className="space-y-3">
            {HISTORY.map(({ id, who, text }) => (
              <p key={id} className="flex items-center gap-3">
                <Face name={who} /> <span className="min-w-0">{text}</span>
              </p>
            ))}
          </Panel>
        </Feature>
        <Feature
          title="Pay in baht, owe in rupees"
          look="leaf"
          text="Fourteen currencies at the day’s rate, or the rate your bank really gave you."
          className="md:col-span-2"
        >
          <Panel className="text-center">
            <p className="text-lg text-quiet">฿1,200 in Phuket</p>
            <p className="mt-1 font-display text-4xl font-semibold tracking-[-0.025em]">₹3,280</p>
          </Panel>
        </Feature>
        <Feature
          title="Rent adds itself"
          text="Set it once. It turns up every month, or every week."
          className="md:col-span-3"
        >
          <Panel className="flex items-center gap-3">
            <House className="size-5 shrink-0 text-brand-text" />
            <span className="flex-1 font-medium">Rent, on the 1st</span>
            <span className="tabular-nums">₹36,000</span>
          </Panel>
        </Feature>
        <Feature
          title="Settle with UPI"
          text="One tap opens your UPI app with the amount filled in. A computer shows a QR code to scan."
          className="md:col-span-3"
        >
          <Panel className="flex items-center gap-3">
            <Face name="Kabir" />
            <span className="flex-1 font-medium">Paid Kabir ₹1,250</span>
            <Check className="size-5 text-plus" />
          </Panel>
        </Feature>
      </div>
    </section>
  );
}
