import './globals.css';
import { ClerkProvider } from '@clerk/nextjs';
import { GeistSans } from 'geist/font/sans';
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Toaster } from 'sonner';
import { ServiceWorker } from '@/components/ServiceWorker';

export const metadata: Metadata = {
  title: 'Evenly',
  description: 'Split trips and household expenses with friends.',
  appleWebApp: { capable: true, title: 'Evenly', statusBarStyle: 'default' },
  // iPhones otherwise turn long amounts into phone links.
  formatDetection: { telephone: false },
  robots: { index: false },
};

export const viewport: Viewport = {
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f3f3f8' },
    { media: '(prefers-color-scheme: dark)', color: '#0b0b10' },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <ClerkProvider>
      <html lang="en-IN" className={GeistSans.variable}>
        <body className="font-sans">
          {children}
          <Toaster
            position="top-center"
            toastOptions={{
              style: {
                background: 'var(--raised)',
                color: 'var(--ink)',
                borderColor: 'var(--line)',
                borderRadius: '1rem',
                font: 'inherit',
                fontSize: '0.9375rem',
              },
            }}
          />
          <ServiceWorker />
        </body>
      </html>
    </ClerkProvider>
  );
}
