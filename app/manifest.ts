import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Evenly',
    short_name: 'Evenly',
    description: 'Split trips and household expenses with friends.',
    start_url: '/',
    display: 'standalone',
    background_color: '#f3f3f8',
    theme_color: '#f3f3f8',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
