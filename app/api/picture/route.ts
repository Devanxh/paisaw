import { headers } from 'next/headers';
import { getAuth, refreshLogin } from '@/server/auth';
import { changePicture, undoPicture } from '@/server/pictures';
import { respond } from '@/server/respond';

/** Replaces your picture with one of your own. */
export function PUT(request: Request) {
  return respond(async (db, user) => {
    await changePicture(db, user, await request.json().catch(() => null));
    await refreshLogin(await getAuth(), await headers());
    return {};
  });
}

/** Goes back to the one from Google. */
export function DELETE(request: Request) {
  return respond(async (db, user) => {
    await undoPicture(db, user, await request.json().catch(() => null));
    await refreshLogin(await getAuth(), await headers());
    return {};
  });
}
