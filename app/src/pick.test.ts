import assert from 'node:assert/strict';
import { test } from 'node:test';

import { pickNext } from './pick.ts';

test('the first pick is 1 and the next is 2', () => {
  assert.deepEqual(pickNext([], 'Magda'), ['Magda']);
  assert.deepEqual(pickNext(['Magda'], 'Pip'), ['Magda', 'Pip']);
});

test('removing 1 makes 2 the new 1', () => {
  assert.deepEqual(pickNext(['Magda', 'Pip'], 'Magda'), ['Pip']);
});

test('a third pick replaces the second', () => {
  assert.deepEqual(pickNext(['Magda', 'Pip'], 'Otto'), ['Magda', 'Otto']);
});
