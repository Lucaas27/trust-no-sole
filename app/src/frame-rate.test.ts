import assert from 'node:assert/strict';
import { test } from 'node:test';

import { passes, rate } from './frame-rate.ts';

test('steady frames pass', () => {
  const r = rate(Array(600).fill(1000 / 60));
  assert.equal(Math.round(r.fps), 60);
  assert.equal(r.late, 0);
  assert.ok(passes(r));
});

test('one long wait is counted, and too many of them fail', () => {
  assert.equal(rate([16, 16, 100, 16]).late, 1);
  assert.equal(rate([16, 16, 100, 16]).slowest, 100);
  assert.ok(!passes(rate(Array(60).fill(20))));
});

test('nothing measured is never a pass', () => assert.ok(!passes(rate([]))));

test('one freeze fails, however smooth the rest is', () => {
  const r = rate([...Array(800).fill(1000 / 60), 980]);
  assert.ok(r.fps >= 55);
  assert.ok(!passes(r));
});
