import Link from 'next/link';
import { Excuses } from '@/components/landing/Excuses';
import { Features } from '@/components/landing/Features';
import { Hero } from '@/components/landing/Hero';
import { Install } from '@/components/landing/Install';
import { OpenAppLink } from '@/components/landing/OpenAppLink';
import { Logo } from '@/components/ui';
import { APP_NAME } from '@/lib/brand';

const navLink = 'hidden min-h-11 items-center px-3 font-medium text-quiet hover:text-ink sm:flex';

export default function HomePage() {
  return (
    <div className="mx-auto max-w-[90rem] overflow-x-clip px-3 sm:px-5">
      <header className="flex items-center gap-1 px-2 py-3 sm:py-4">
        <Link
          href="/"
          className="me-auto flex items-center gap-2.5 font-display text-2xl font-semibold tracking-[-0.01em]"
        >
          <Logo className="size-9" /> {APP_NAME}
        </Link>
        <a href="#features" className={navLink}>
          Features
        </a>
        <a href="#install" className={navLink}>
          Install
        </a>
        <OpenAppLink className="ms-2 flex min-h-11 items-center rounded-full bg-ink px-5 font-semibold text-bg">
          Sign in
        </OpenAppLink>
      </header>
      <main>
        <Hero />
        <Excuses />
        <Features />
        <div className="mt-20 sm:mt-28">
          <Install />
        </div>
        <section className="py-24 text-center sm:py-32">
          <h2 className="font-display text-[clamp(2.75rem,8vw,6.5rem)] leading-[0.98] font-semibold tracking-[-0.025em]">
            Split the bill, not the friendship.
          </h2>
          <p className="mt-5 text-lg text-quiet">Free, with no ads and no daily limits.</p>
          <OpenAppLink className="mt-8 inline-flex min-h-13 items-center rounded-full bg-brand px-7 text-[17px] font-semibold text-white transition-[background-color,scale] hover:bg-brand-hover active:scale-[0.97]">
            Start a group
          </OpenAppLink>
        </section>
      </main>
      <footer className="flex flex-wrap items-center gap-x-6 gap-y-1 border-t border-line px-2 py-6 text-quiet">
        <p className="me-auto">Made in India, between two trips.</p>
        <Link href="/privacy" className="flex min-h-11 items-center hover:text-ink">
          Privacy
        </Link>
      </footer>
    </div>
  );
}
