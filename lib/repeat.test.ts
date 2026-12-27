import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nextDate } from './repeat.ts';
import { cleanUpi, upiLink } from './upi.ts';

test('a monthly expense keeps its day, and uses the last day of shorter months', () => {
  assert.equal(nextDate('2026-12-31', 'month', 31), '2027-01-31');
  assert.equal(nextDate('2027-01-31', 'month', 31), '2027-02-28');
  assert.equal(nextDate('2027-02-28', 'month', 31), '2027-03-31');
  assert.equal(nextDate('2028-01-30', 'month', 30), '2028-02-29');
  assert.equal(nextDate('2026-12-05', 'month', 5), '2027-01-05');
});

test('a weekly expense is due seven days later', () => {
  assert.equal(nextDate('2026-12-28', 'week', 28), '2027-01-04');
});

test('a UPI link carries the amount in rupees and has no symbols in its text', () => {
  const link = upiLink({ upi: 'ravi@okaxis', name: 'Ravi K.', paise: 123450, note: 'Goa & back!' });
  assert.equal(link, 'upi://pay?pa=ravi%40okaxis&pn=Ravi%20K&am=1234.50&cu=INR&tn=Goa%20%20back');
});

test('UPI IDs are checked before saving', () => {
  assert.equal(cleanUpi(' Ravi.K@OkAxis '), 'ravi.k@okaxis');
  assert.equal(cleanUpi(''), null);
  assert.equal(cleanUpi('ravi@gmail.com'), undefined);
  assert.equal(cleanUpi('ravi'), undefined);
});
