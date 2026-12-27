'use client';

import { Download } from 'lucide-react';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Button, Segmented } from '../ui';

const STEPS = {
  iphone: ['Open this page in Safari.', 'Tap Share.', 'Choose Add to Home Screen.'],
  android: ['Open this page in Chrome.', 'Tap the three dots.', 'Choose Add to Home screen, then Install.'],
  computer: [
    'Open this page in Chrome or Edge.',
    'Click the install icon in the address bar.',
    'Click Install.',
  ],
};
type Device = keyof typeof STEPS;

const DEVICES: { value: Device; label: string }[] = [
  { value: 'iphone', label: 'iPhone' },
  { value: 'android', label: 'Android' },
  { value: 'computer', label: 'Computer' },
];

/** Chrome's own install question, which it lets a page ask later. Not in TypeScript's list of events. */
type InstallEvent = Event & { prompt: () => Promise<unknown> };

const never = () => () => {};

function thisDevice(): Device {
  if (/iphone|ipad/i.test(navigator.userAgent)) return 'iphone';
  return /android/i.test(navigator.userAgent) ? 'android' : 'computer';
}

export function Install() {
  const detected = useSyncExternalStore(never, thisDevice, () => 'iphone' as const);
  const [chosen, setChosen] = useState<Device | null>(null);
  const device = chosen ?? detected;
  const [question, setQuestion] = useState<InstallEvent | null>(null);

  useEffect(() => {
    const keep = (event: Event) => {
      event.preventDefault();
      setQuestion(event as InstallEvent);
    };
    window.addEventListener('beforeinstallprompt', keep);
    return () => window.removeEventListener('beforeinstallprompt', keep);
  }, []);

  const install = async () => {
    await question?.prompt();
    // The browser allows each question to be asked once.
    setQuestion(null);
  };

  return (
    <section
      id="install"
      className="grid scroll-mt-6 gap-x-16 gap-y-10 rounded-[2rem] bg-coin p-6 text-[#2b2000] sm:rounded-[2.5rem] sm:p-12 lg:grid-cols-2"
    >
      <div>
        <h2 className="font-display text-[clamp(2.25rem,5vw,4rem)] leading-[1.02] font-semibold tracking-[-0.025em]">
          Skip the app store.
        </h2>
        <p className="mt-4 max-w-md text-lg text-pretty">
          Paisaw installs from your browser. It gets its own icon, opens full screen, works offline and never
          asks you to update.
        </p>
        {question && (
          <Button size="large" className="mt-7 bg-[#2b2000]! text-white!" onClick={() => void install()}>
            <Download className="size-5" aria-hidden /> Install Paisaw
          </Button>
        )}
      </div>
      <div className="rounded-3xl bg-card p-5 text-ink sm:p-6">
        <Segmented label="Your device" options={DEVICES} value={device} onChange={setChosen} />
        <ol className="mt-5 space-y-4">
          {STEPS[device].map((step, index) => (
            <li key={step} className="flex items-center gap-4 text-lg">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sunken font-display font-semibold">
                {index + 1}
              </span>
              {step}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
