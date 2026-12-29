import assert from 'node:assert/strict';
import { after, beforeEach, test } from 'node:test';
import { eq, sql } from 'drizzle-orm';
import { openLocalDb } from '../db/local.ts';
import { users } from '../db/schema.ts';
import { isOwnPicture } from '../lib/picture.ts';
import type { User } from '../lib/types.ts';
import { pictureSchema, readPicture, removePicture, savePicture } from './pictures.ts';
import { sync } from './sync.ts';

const GOOGLE = 'https://p/asha';
const asha: User = { id: 'user_asha', name: 'Asha', imageUrl: GOOGLE };
const ravi: User = { id: 'user_ravi', name: 'Ravi', imageUrl: null };
const jpeg = (...rest: number[]) => new Uint8Array([0xff, 0xd8, 0xff, ...rest]);
const idOf = (url: string) => url.split('/').at(-1) ?? '';
const db = await openLocalDb();
after(() => db.$client.close());

const accepts = (data: Uint8Array | string) =>
  pictureSchema.safeParse({ jpeg: typeof data === 'string' ? data : Buffer.from(data).toString('base64') })
    .success;

const imageOf = async ({ id }: User) =>
  (await db.select().from(users).where(eq(users.id, id))).map(({ imageUrl }) => imageUrl)[0];

const makeGroup = async (user: User) => {
  const groupId = crypto.randomUUID();
  const at = new Date().toISOString();
  const op = { type: 'group.create', id: crypto.randomUUID(), at, groupId, memberId: crypto.randomUUID() };
  await sync(db, user, { ops: [{ ...op, name: 'Goa', icon: '🏖️', currency: 'INR' }], known: {} });
  return groupId;
};

beforeEach(async () => {
  await db.execute(sql`truncate users, groups, members, applied_ops cascade`);
  await db.insert(users).values([asha, ravi].map((user) => ({ ...user, email: `${user.id}@example.com` })));
});

test('a new picture replaces the last one, and removing it brings back the one from Google', async () => {
  const first = await savePicture(db, asha.id, jpeg(1));
  assert.ok(isOwnPicture(first));
  assert.equal(await imageOf(asha), first);
  assert.deepEqual(await readPicture(db, idOf(first)), jpeg(1));

  const second = await savePicture(db, asha.id, jpeg(2));
  assert.notEqual(second, first, 'browsers keep the old address for good');
  assert.equal(await readPicture(db, idOf(first)), null);
  assert.deepEqual(await readPicture(db, idOf(second)), jpeg(2));

  assert.equal(await removePicture(db, asha.id), GOOGLE);
  assert.equal(await imageOf(asha), GOOGLE);
  assert.equal(await readPicture(db, idOf(second)), null);
  assert.equal(await removePicture(db, asha.id), GOOGLE, 'removing it twice changes nothing');
});

test('someone without a picture from Google goes back to none', async () => {
  await savePicture(db, ravi.id, jpeg());
  assert.equal(await removePicture(db, ravi.id), null);
  assert.equal(await imageOf(ravi), null);
});

test('their groups are fetched again with the new picture, and other groups are not', async () => {
  const mine = await makeGroup(asha);
  const other = await makeGroup(ravi);
  const url = await savePicture(db, asha.id, jpeg());
  const { changed } = await sync(db, asha, { ops: [], known: { [mine]: 1 } });
  assert.deepEqual(
    changed.map(({ id, members }) => [id, members[0]?.imageUrl]),
    [[mine, url]],
  );
  assert.deepEqual((await sync(db, ravi, { ops: [], known: { [other]: 1 } })).changed, []);
});

test('only a small JPEG is accepted, and only a real ID is looked up', async () => {
  assert.ok(accepts(jpeg(1, 2, 3)));
  assert.ok(!accepts(Buffer.from('<svg onload="alert(1)">')));
  assert.ok(!accepts('not base64!'));
  assert.ok(!accepts(''));
  assert.ok(!accepts(Buffer.concat([jpeg(), Buffer.alloc(100_100)])));
  assert.equal(await readPicture(db, 'nope'), null);
  assert.equal(await readPicture(db, crypto.randomUUID()), null);
});
