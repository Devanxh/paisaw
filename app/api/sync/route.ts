import { syncRequestSchema } from '@/lib/ops';
import { RuleError } from '@/lib/split';
import { respond } from '@/server/respond';
import { sync } from '@/server/sync';

export function POST(request: Request) {
  return respond(async (db, user) => {
    const body = syncRequestSchema.safeParse(await request.json().catch(() => null));
    if (!body.success) throw new RuleError('This request could not be read.');
    return sync(db, user, body.data);
  });
}
