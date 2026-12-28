import assert from 'node:assert/strict';
import { test } from 'node:test';
import { retryIfDropped } from './dropped.ts';

/** Fails with each error in turn, then works. */
function flaky(...errors: Error[]) {
  let tries = 0;
  const work = async () => {
    const error = errors[tries];
    tries += 1;
    if (error) throw error;
    return tries;
  };
  return { work, tries: () => tries };
}
const coded = (code: string) => Object.assign(new Error('failed'), { code });

test('a lost connection is tried once more, however it is reported', async () => {
  const causes = [
    coded('ECONNRESET'),
    coded('57P01'),
    new Error('Connection terminated unexpectedly'),
    new Error('Client has encountered a connection error and is not queryable'),
  ];
  for (const cause of causes) {
    assert.equal(await retryIfDropped(flaky(new Error('Failed query', { cause })).work), 2);
  }
});

test('it gives up after the second time, and never repeats other errors', async () => {
  const gone = flaky(coded('ECONNRESET'), coded('ECONNRESET'));
  await assert.rejects(retryIfDropped(gone.work));
  assert.equal(gone.tries(), 2);
  const cause = new Error('Connection terminated unexpectedly');
  const switchedOff = new Error('Connection terminated due to connection timeout', { cause });
  for (const error of [coded('42703'), switchedOff]) {
    const broken = flaky(error);
    await assert.rejects(retryIfDropped(broken.work));
    assert.equal(broken.tries(), 1);
  }
});
