import type { User } from '../lib/types.ts';

export class SignInError extends Error {}

/** Another tab may have signed in as someone else since this page was drawn. */
export function checkSameUser(user: User, shownId: string): void {
  if (shownId !== user.id) throw new SignInError('Someone else is signed in now.');
}
