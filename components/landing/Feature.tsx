'use client';

import type { CSSProperties, ReactNode } from 'react';
import SpotlightCard from '../bits/SpotlightCard';

type Look = 'plain' | 'brand' | 'night' | 'leaf';
type Props = { title: string; text: string; look?: Look; className?: string; children: ReactNode };

const LOOKS: Record<Look, { surface: string; light: string }> = {
  plain: { surface: 'var(--card)', light: '#6d5cff' },
  brand: { surface: 'var(--brand)', light: '#ffffff' },
  night: { surface: '#1b1a2b', light: '#8f83ff' },
  leaf: { surface: '#0b6b4f', light: '#7dffcf' },
};

/** What the app does, shown with the piece of the app that does it. */
export function Feature({ title, text, look = 'plain', className = '', children }: Props) {
  const { surface, light } = LOOKS[look];
  const plain = look === 'plain';
  const style = {
    '--spotlight-card-surface': surface,
    '--spotlight-card-border': plain ? 'var(--line)' : 'transparent',
    '--spotlight-card-shadow': 'none',
  } as CSSProperties;
  return (
    <SpotlightCard
      theme={plain ? 'light' : 'dark'}
      spotlightColor={light}
      spotlightSize={320}
      style={style}
      className={`flex flex-col justify-between gap-8 p-6! sm:p-7! ${plain ? '' : 'on-colour text-white'} ${className}`}
    >
      <div>
        <h3 className="font-display text-2xl leading-tight font-semibold tracking-[-0.01em]">{title}</h3>
        <p className={`mt-2 max-w-md text-pretty ${plain ? 'text-quiet' : 'text-white/90'}`}>{text}</p>
      </div>
      <div aria-hidden>{children}</div>
    </SpotlightCard>
  );
}
