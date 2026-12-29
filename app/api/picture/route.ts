import { RuleError } from '@/lib/split';
import { pictureSchema, removePicture, savePicture } from '@/server/pictures';
import { respond } from '@/server/respond';
import { refreshLogin } from '@/server/user';

/** Replaces your picture with one of your own. */
export function PUT(request: Request) {
  return respond(async (db, user) => {
    const body = pictureSchema.safeParse(await request.json().catch(() => null));
    if (!body.success) throw new RuleError('This picture can’t be used. Try another one.');
    await refreshLogin(await savePicture(db, user.id, body.data.jpeg));
    return {};
  });
}

/** Goes back to the one from Google. */
export function DELETE() {
  return respond(async (db, user) => {
    await refreshLogin(await removePicture(db, user.id));
    return {};
  });
}
