import { getDb } from '@/db/client';
import { readPicture } from '@/server/pictures';
import { getUser } from '@/server/user';

/** A picture someone chose, for them and the people in their groups. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser();
  if (!user) return new Response(null, { status: 401 });
  const jpeg = await readPicture(await getDb(), user.id, (await params).id);
  if (!jpeg) return new Response(null, { status: 404 });
  return new Response(jpeg, {
    headers: {
      'Content-Type': 'image/jpeg',
      // A new picture gets a new address, so this one never changes.
      'Cache-Control': 'private, max-age=31536000, immutable',
    },
  });
}
