/** The code Postgres or the network gave an error, however deeply it is wrapped. */
export function errorCode(error: unknown): string {
  if (typeof error !== 'object' || !error) return '';
  if ('code' in error && typeof error.code === 'string') return error.code;
  return 'cause' in error ? errorCode(error.cause) : '';
}

/** Every message, from the outermost error to the one that started it. */
const messages = (error: unknown): string[] =>
  error instanceof Error ? [error.message, ...messages(error.cause)] : [];

function isDropped(error: unknown): boolean {
  const texts = messages(error);
  // It never connected. The database is switched off, and waiting for it twice helps no one.
  if (texts.some((text) => text.endsWith('connection timeout'))) return false;
  if (/^(08|57P0|ECONN|EPIPE)/.test(errorCode(error))) return true;
  // `pg` gives these no code. The second is what a transaction says when it can't even be rolled back.
  return texts.some((text) => /^Connection terminated|is not queryable$/.test(text));
}

/** Tries once more if the database went away in the middle. Only for work that is safe to repeat. */
export async function retryIfDropped<Result>(work: () => Promise<Result>): Promise<Result> {
  try {
    return await work();
  } catch (error) {
    if (!isDropped(error)) throw error;
    return work();
  }
}
