/** The code Postgres or the network gave an error, however deeply it is wrapped. */
export function errorCode(error: unknown): string {
  if (typeof error !== 'object' || !error) return '';
  if ('code' in error && typeof error.code === 'string') return error.code;
  return 'cause' in error ? errorCode(error.cause) : '';
}

/** `pg` gives these no code. The second is what a transaction says when it can't even be rolled back. */
function saysTerminated(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  return /^Connection terminated|is not queryable$/.test(error.message) || saysTerminated(error.cause);
}

const isDropped = (error: unknown) =>
  /^(08|57P0|ECONN|EPIPE)/.test(errorCode(error)) || saysTerminated(error);

/** Tries once more if the database went away in the middle. Only for work that is safe to repeat. */
export async function retryIfDropped<Result>(work: () => Promise<Result>): Promise<Result> {
  try {
    return await work();
  } catch (error) {
    if (!isDropped(error)) throw error;
    return work();
  }
}
