import { clerkMiddleware } from '@clerk/nextjs/server';

// Pages hold no data, so only the API needs to know who is calling. Leaving pages out keeps them
// static and lets them open offline.
export const proxy = clerkMiddleware();

export const config = { matcher: ['/api/(.*)'] };
