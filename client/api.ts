let getToken: (() => Promise<string | null>) | null = null;

/** Clerk's login tokens last a minute, so each request asks for a current one. */
export function setTokenSource(source: typeof getToken): void {
  getToken = source;
}

export const canCallServer = () => getToken !== null;

/** The server answered and said no. Any other failure means it couldn't be reached. */
export class ApiError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function callApi<Result>(path: string, body?: unknown): Promise<Result> {
  const token = await getToken?.();
  const response = await fetch(path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: {
      ...(token && { Authorization: `Bearer ${token}` }),
      ...(body !== undefined && { 'Content-Type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(20_000),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new ApiError(response.status, data?.error ?? 'Something went wrong. Try again.');
  return data as Result;
}
