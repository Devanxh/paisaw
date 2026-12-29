import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { after, afterEach, before, beforeEach, test } from 'node:test';
import { type BrowserContext, type Browser, chromium, type Page, type Route } from 'playwright-core';

/** Runs the built app in Chrome. Every API answer is made up here, so it needs no database or login. */
const PORT = 4361;
const SITE = `http://localhost:${PORT}`;
const GOOGLE = '/icon-192.png';
const me = { id: 'asha', name: 'Asha' };
const groupId = '0f8fad5b-d9cb-469f-a165-70867728950e';

const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '--port', `${PORT}`]);
let browser: Browser;
let context: BrowserContext;
let page: Page;
let imageUrl: string;
let version: number;
/** What reached the server, in order. */
let calls: { method: string; userId: string }[];
/** Uploads wait for this before they are answered. */
let answer: Promise<void>;
let release: () => void;

const group = () => ({
  id: groupId,
  name: 'Goa',
  icon: '🏖️',
  currency: 'INR',
  simplify: true,
  ownerId: me.id,
  inviteCode: 'code',
  version,
  members: [
    {
      id: crypto.randomUUID(),
      name: me.name,
      userId: me.id,
      imageUrl,
      upi: null,
      removed: false,
      archived: false,
    },
  ],
  expenses: [],
});

async function api(route: Route) {
  const request = route.request();
  const { pathname } = new URL(request.url());
  if (pathname === '/api/auth/get-session') return route.fulfill({ json: { user: me } });
  if (pathname === '/api/sync') {
    return route.fulfill({
      json: { user: { ...me, imageUrl }, results: [], groupIds: [groupId], changed: [group()] },
    });
  }
  if (pathname === '/api/picture') {
    const method = request.method();
    calls.push({ method, userId: request.postDataJSON().userId });
    await answer;
    imageUrl = method === 'PUT' ? `/api/picture/${calls.length}` : GOOGLE;
    version += 1;
    return route.fulfill({ json: {} });
  }
  if (/^\/api\/picture\/\d+$/.test(pathname)) return route.fulfill({ path: 'public/icon-192.png' });
  return route.fulfill({ status: 404, body: '' });
}

before(async () => {
  for (let tries = 0; !(await fetch(`${SITE}/app`).catch(() => null))?.ok; tries += 1) {
    assert.ok(tries < 100, 'The app didn’t start. Run npm run build first.');
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  browser = await chromium.launch({ channel: 'chrome' });
});

after(async () => {
  await browser?.close();
  server.kill();
});

beforeEach(async () => {
  imageUrl = GOOGLE;
  version = 1;
  calls = [];
  ({ promise: answer, resolve: release } = Promise.withResolvers<void>());
  context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1100, height: 800 } });
  page = await context.newPage();
  page.setDefaultTimeout(8000);
  await page.route('**/api/**', api);
  await page.goto(`${SITE}/app`);
});

afterEach(async () => {
  release();
  await context.close();
});

const input = () => page.getByLabel('Photo of you');
const pick = async (colour: string) => {
  const url = await page.evaluate((fill) => {
    const canvas = document.createElement('canvas');
    canvas.width = 600;
    canvas.height = 400;
    const drawing = canvas.getContext('2d');
    if (drawing) drawing.fillStyle = fill;
    drawing?.fillRect(0, 0, 600, 400);
    return canvas.toDataURL('image/png');
  }, colour);
  return { name: 'me.png', mimeType: 'image/png', buffer: Buffer.from(url.split(',')[1] ?? '', 'base64') };
};
const open = async () => {
  await page.getByRole('button', { name: 'Account' }).first().click();
  await page.getByRole('button', { name: 'Your picture' }).click();
  await input().waitFor({ state: 'attached' });
};
const reached = async (count: number) => {
  for (let tries = 0; calls.length < count; tries += 1) {
    assert.ok(tries < 80, `Only ${calls.length} of ${count} requests were made.`);
    await page.waitForTimeout(50);
  }
};
test('a second choice and Remove have to wait, from the moment a photo is picked', async () => {
  imageUrl = '/api/picture/0';
  version += 1;
  await page.reload();
  await open();
  // Holds the first photo while it is being decoded.
  await page.evaluate(() => {
    const decode = window.createImageBitmap.bind(window);
    const held = Promise.withResolvers<void>();
    Object.assign(window, { finishDecoding: held.resolve });
    window.createImageBitmap = (async (...args: Parameters<typeof decode>) => {
      await held.promise;
      return decode(...args);
    }) as typeof decode;
  });
  await input().setInputFiles(await pick('green'));
  await page.getByRole('button', { name: 'Saving…' }).waitFor();
  assert.ok(await page.getByRole('button', { name: 'Saving…' }).isDisabled());
  assert.ok(await page.getByRole('button', { name: 'Remove' }).isDisabled());
  assert.ok(await input().isDisabled());
  assert.equal(calls.length, 0);

  release();
  await page.evaluate(() => (window as unknown as { finishDecoding: () => void }).finishDecoding());
  await page.getByText('Picture saved').waitFor();
  assert.deepEqual(calls, [{ method: 'PUT', userId: me.id }]);
});

test('a photo that can’t be read says so, and another can be chosen', async () => {
  await open();
  await input().setInputFiles({ name: 'x.png', mimeType: 'image/png', buffer: Buffer.from('junk') });
  await page.getByText('That photo couldn’t be read').waitFor();
  release();
  await input().setInputFiles(await pick('green'));
  await page.getByText('Picture saved').waitFor();
  assert.equal(new URL(page.url()).searchParams.get('sheet'), null, 'the form closes when it is done');
});

test('an upload that finishes late leaves the expense being entered alone', async () => {
  await open();
  await input().setInputFiles(await pick('green'));
  await reached(1);
  await page.getByRole('button', { name: 'Close' }).click();
  await input().waitFor({ state: 'detached' });
  await page.evaluate(() => window.history.pushState(null, '', '/app?sheet=expense'));
  const amount = page.getByRole('dialog').getByRole('textbox').first();
  await amount.fill('250');

  release();
  await page.getByText('Picture saved').waitFor();
  await page.waitForTimeout(400);
  assert.equal(new URL(page.url()).searchParams.get('sheet'), 'expense');
  assert.equal(await amount.inputValue(), '250');
});

test('closing the form and choosing again keeps the newest choice', async () => {
  await open();
  await input().setInputFiles(await pick('green'));
  await reached(1);
  await page.getByRole('button', { name: 'Close' }).click();
  await input().waitFor({ state: 'detached' });
  await open();
  await input().setInputFiles(await pick('blue'));
  await page.waitForTimeout(400);
  assert.equal(calls.length, 1, 'the second waits for the first');

  release();
  await reached(2);
  await page.locator('button[aria-label=Account] img[src="/api/picture/2"]').first().waitFor();
});

test('a picture that can’t be loaded gives way to the initial', async () => {
  imageUrl = '/api/picture/gone';
  version += 1;
  await page.reload();
  const account = page.getByRole('button', { name: 'Account' }).first();
  await account.getByText('A', { exact: true }).waitFor();
  assert.equal(await account.locator('img').count(), 0);
});
