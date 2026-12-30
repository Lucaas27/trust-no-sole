import assert from 'node:assert/strict';
import { test } from 'node:test';

import { pickNext } from './pick.ts';

test('the first pick is 1 and the next is 2', () => {
  assert.deepEqual(pickNext([], 4, 2), [4]);
  assert.deepEqual(pickNext([4], 2, 2), [4, 2]);
});

test('removing 1 makes 2 the new 1', () => {
  assert.deepEqual(pickNext([4, 2], 4, 2), [2]);
});

test('a third pick replaces the second', () => {
  assert.deepEqual(pickNext([4, 2], 3, 2), [4, 3]);
});

test('with one pick, the next replaces it and a second tap takes it away', () => {
  assert.deepEqual(pickNext([4], 2, 1), [2]);
  assert.deepEqual(pickNext([4], 4, 1), []);
});
