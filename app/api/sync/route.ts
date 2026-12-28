import { syncRequestSchema } from '@/lib/ops';
import { RuleError } from '@/lib/split';
import { respond, SignInError } from '@/server/respond';
import { sync } from '@/server/sync';

/** In seconds. A long import on a slow database still gets to finish. */
export const maxDuration = 60;

export function POST(request: Request) {
  return respond(async (db, user) => {
    const body = syncRequestSchema.safeParse(await request.json().catch(() => null));
    if (!body.success) throw new RuleError('This request could not be read.');
    if (body.data.userId !== user.id) throw new SignInError('Someone else is signed in now.');
    return sync(db, user, body.data);
  });
}
