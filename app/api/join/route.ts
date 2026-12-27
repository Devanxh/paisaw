import { z } from 'zod';
import { RuleError } from '@/lib/split';
import { acceptInvite, readInvite } from '@/server/invites';
import { respond } from '@/server/respond';

const joinSchema = z.object({ code: z.string().min(1).max(100), memberId: z.uuid().nullable() });

export function GET(request: Request) {
  const code = new URL(request.url).searchParams.get('code') ?? '';
  return respond((db, user) => readInvite(db, user, code));
}

export function POST(request: Request) {
  return respond(async (db, user) => {
    const body = joinSchema.safeParse(await request.json().catch(() => null));
    if (!body.success) throw new RuleError('This request could not be read.');
    return { groupId: await acceptInvite(db, user, body.data.code, body.data.memberId) };
  });
}
