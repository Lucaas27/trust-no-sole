import assert from 'node:assert/strict';
import { test } from 'node:test';

import { scrollFor } from './into-view.ts';

const room = { from: 20, to: 500 };

test('what is in view already stays where it is', () => {
  assert.equal(scrollFor({ top: 100, bottom: 200 }, room, 0), null);
  assert.equal(scrollFor({ top: 420, bottom: 560 }, room, 100), null);
});

test('what is under the buttons comes up to just above them', () => {
  assert.equal(scrollFor({ top: 420, bottom: 560 }, room, 0), 68);
});

test('what is above the page comes down to the top', () => {
  assert.equal(scrollFor({ top: 100, bottom: 200 }, room, 300), 72);
  // Never past the start of the page.
  assert.equal(scrollFor({ top: 10, bottom: 60 }, room, 300), 0);
});

test('of what is taller than the room, the top shows', () => {
  assert.equal(scrollFor({ top: 400, bottom: 1000 }, room, 0), 372);
});
