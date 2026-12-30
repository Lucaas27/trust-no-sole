import assert from 'node:assert/strict';
import { test } from 'node:test';

import { CLOSED, move, type Holding, type Kind, type Move } from './holding.ts';

const run = (kind: Kind, ...steps: Move[]) => steps.reduce<Holding>((now, step) => move(kind, now, step), CLOSED);
const press = (at = 0): Move => ({ type: 'press', at });
const release = (at: number): Move => ({ type: 'release', at });

test('holding opens, and letting go shuts a peek', () => {
  assert.equal(run('peek', press(), { type: 'held' }).open, 'held');
  assert.deepEqual(run('peek', press(), { type: 'held' }, release(900)), CLOSED);
});

test('holding a stay cover keeps it open after the finger lifts', () => {
  assert.equal(run('stay', press(), { type: 'held' }, release(900)).open, 'kept');
});

test('one tap opens nothing', () => {
  assert.equal(run('peek', press(), release(80)).open, 'no');
  assert.equal(run('stay', press(), release(80)).open, 'no');
});

test('two quick taps open either kind, and two slow ones do not', () => {
  for (const kind of ['peek', 'stay'] as const) {
    assert.equal(run(kind, press(), release(80), press(300), release(380)).open, 'kept');
    assert.equal(run(kind, press(), release(80), press(900), release(980)).open, 'no');
  }
});

test('a tap that shuts it is never the first of two taps', () => {
  const open = [press(), release(80), press(200), release(280)];
  assert.deepEqual(run('peek', ...open, press(1000), release(1080)), CLOSED);
  assert.equal(run('peek', ...open, press(1000), release(1080), press(1200), release(1280)).open, 'no');
});

test('leaving the app shuts it, even with a finger still down', () => {
  assert.deepEqual(run('peek', press(), { type: 'held' }, { type: 'close' }), CLOSED);
  assert.deepEqual(run('peek', press(), { type: 'held' }, { type: 'close' }, release(2000)), CLOSED);
  assert.equal(run('peek', press(), { type: 'close' }, { type: 'held' }).open, 'no');
});
