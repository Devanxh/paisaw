import assert from 'node:assert/strict';
import { after, beforeEach, test } from 'node:test';
import { eq, sql } from 'drizzle-orm';
import sharp from 'sharp';
import { openLocalDb } from '../db/local.ts';
import { groups, members, users } from '../db/schema.ts';
import { isOwnPicture, PICTURE_SIZE } from '../lib/picture.ts';
import { RuleError } from '../lib/split.ts';
import type { User } from '../lib/types.ts';
import { acceptInvite } from './invites.ts';
import { changePicture, readPicture, removePicture, savePicture, undoPicture } from './pictures.ts';
import { SignInError } from './same-user.ts';
import { sync } from './sync.ts';

const GOOGLE = 'https://p/asha';
const asha: User = { id: 'user_asha', name: 'Asha', imageUrl: GOOGLE };
const ravi: User = { id: 'user_ravi', name: 'Ravi', imageUrl: null };
const jpeg = (...rest: number[]) => new Uint8Array([0xff, 0xd8, 0xff, ...rest]);
const idOf = (url: string) => url.split('/').at(-1) ?? '';
const db = await openLocalDb();
after(() => db.$client.close());

const photo = ({ width = PICTURE_SIZE, height = PICTURE_SIZE } = {}) =>
  sharp({ create: { width, height, channels: 3, background: '#7a5cff' } })
    .jpeg()
    .toBuffer();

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
  assert.deepEqual(await readPicture(db, asha.id, idOf(first)), jpeg(1));

  const second = await savePicture(db, asha.id, jpeg(2));
  assert.notEqual(second, first, 'browsers keep the old address for good');
  assert.equal(await readPicture(db, asha.id, idOf(first)), null);
  assert.deepEqual(await readPicture(db, asha.id, idOf(second)), jpeg(2));

  assert.equal(await removePicture(db, asha.id), GOOGLE);
  assert.equal(await imageOf(asha), GOOGLE);
  assert.equal(await readPicture(db, asha.id, idOf(second)), null);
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
    changed.map((group) => [group.id, group.members[0]?.imageUrl]),
    [[mine, url]],
  );
  assert.deepEqual((await sync(db, ravi, { ops: [], known: { [other]: 1 } })).changed, []);
});

test('someone else signing in on another tab can’t have their picture changed or removed', async () => {
  const mine = await savePicture(db, ravi.id, jpeg(1));
  const other = { userId: asha.id, jpeg: (await photo()).toString('base64') };
  await assert.rejects(changePicture(db, ravi, other), SignInError);
  await assert.rejects(undoPicture(db, ravi, { userId: asha.id }), SignInError);
  await assert.rejects(undoPicture(db, ravi, {}), RuleError);
  assert.equal(await imageOf(ravi), mine);
  assert.equal(await imageOf(asha), GOOGLE);

  const changed = await changePicture(db, asha, other);
  assert.equal(await imageOf(asha), changed);
  assert.equal(await undoPicture(db, asha, { userId: asha.id }), GOOGLE);
});

test('saves and removals at the same time never leave an address without a picture', async () => {
  for (let round = 0; round < 5; round += 1) {
    await Promise.all([
      savePicture(db, asha.id, jpeg(1)),
      removePicture(db, asha.id),
      savePicture(db, asha.id, jpeg(2)),
      removePicture(db, asha.id),
      savePicture(db, asha.id, jpeg(3)),
    ]);
    const url = (await imageOf(asha)) ?? '';
    if (isOwnPicture(url)) assert.ok(await readPicture(db, asha.id, idOf(url)));
    assert.equal(await removePicture(db, asha.id), GOOGLE, 'the original is still the one from Google');
  }
});

test('only the person and those in a group with them can see a picture', async () => {
  const groupId = await makeGroup(asha);
  const id = idOf(await savePicture(db, asha.id, jpeg()));
  const sees = async (user: User) => (await readPicture(db, user.id, id)) !== null;
  assert.ok(await sees(asha));
  assert.ok(!(await sees(ravi)), 'never shared a group');

  const [group] = await db.select().from(groups).where(eq(groups.id, groupId));
  await acceptInvite(db, ravi, group?.inviteCode ?? '', null);
  assert.ok(await sees(ravi));

  const setRemoved = (user: User, removed: boolean) =>
    db.update(members).set({ removed }).where(eq(members.userId, user.id));
  await setRemoved(ravi, true);
  assert.ok(!(await sees(ravi)), 'left the last group they shared');
  await setRemoved(ravi, false);
  await setRemoved(asha, true);
  assert.ok(await sees(ravi), 'old expenses still show the person who left');
  await setRemoved(asha, false);
  await db.update(groups).set({ deletedAt: new Date().toISOString() }).where(eq(groups.id, groupId));
  assert.ok(!(await sees(ravi)), 'the group was deleted');
  assert.ok(await sees(asha));
});

test('only a whole JPEG of the right size is accepted', async () => {
  const good = await photo();
  const accepts = (data: Uint8Array | string) =>
    changePicture(db, asha, {
      userId: asha.id,
      jpeg: typeof data === 'string' ? data : Buffer.from(data).toString('base64'),
    }).then(
      () => true,
      (error: unknown) => {
        assert.ok(error instanceof RuleError, String(error));
        return false;
      },
    );
  assert.ok(await accepts(good));
  const kept = await imageOf(asha);

  assert.ok(!(await accepts(jpeg(1, 2, 3))), 'only starts like one');
  assert.ok(!(await accepts(good.subarray(0, good.length / 2))), 'cut short');
  assert.ok(!(await accepts(Buffer.from('<svg onload="alert(1)">'))));
  assert.ok(!(await accepts(await photo({ width: 512 }))), 'not square');
  assert.ok(!(await accepts(await photo({ width: 2000, height: 2000 }))), 'too large');
  assert.ok(!(await accepts(await sharp(good).png().toBuffer())), 'another format');
  assert.ok(!(await accepts('not base64!')));
  assert.ok(!(await accepts('')));
  // Bytes after the end of a JPEG are ignored, so only the length can be what is wrong with these.
  const padded = (length: number) => Buffer.concat([good, Buffer.alloc(length - good.length)]);
  assert.ok(!(await accepts(padded(100_001))), 'one byte over, though its Base64 is no longer');
  assert.ok(!(await accepts(padded(150_000))));
  assert.equal(await imageOf(asha), kept, 'a refused one leaves the last one in place');
  assert.ok(await accepts(padded(100_000)));
});

test('only a real ID is looked up', async () => {
  assert.equal(await readPicture(db, asha.id, 'nope'), null);
  assert.equal(await readPicture(db, asha.id, crypto.randomUUID()), null);
});
