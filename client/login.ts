import { callApi } from './api';

// Better Auth has a browser library for this, but these three requests are all we need from it.

/** The ID of whoever is signed in, or null. */
export async function readLogin(): Promise<string | null> {
  const session = await callApi<{ user: { id: string } } | null>('/api/auth/get-session');
  return session?.user.id ?? null;
}

/** Leaves for Google, which sends the person back to `returnTo`. */
export async function signIn(returnTo: string): Promise<void> {
  const { url } = await callApi<{ url: string }>('/api/auth/sign-in/social', {
    provider: 'google',
    callbackURL: returnTo,
    errorCallbackURL: `/sign-in?redirect_url=${encodeURIComponent(returnTo)}`,
  });
  window.location.assign(url);
}

export async function signOut(): Promise<void> {
  await callApi('/api/auth/sign-out', {});
}
