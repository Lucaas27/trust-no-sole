import assert from 'node:assert/strict';
import { test } from 'node:test';

import { play, quickGame, revealOrder, viewFor } from './index.ts';
import type { Action, Named, Seat, Trip } from './index.ts';
import { randomFrom } from './random.ts';

type Tap = Action extends infer One ? (One extends { seat: number } ? Omit<One, 'seat'> : never) : never;
const tap = (trip: Trip, ...taps: Tap[]) => taps.reduce((now, one) => play(now, { ...one, seat: 0 } as Action, 0), trip);
const DONE: Tap = { type: 'done' };

/** Takes an easy day and talk, up to the night. */
function untilNight(trip: Trip): Trip {
  let now = trip;
  while (now.phase !== 'night') now = tap(now, ...(now.phase === 'day' && viewFor(now, 0).you.tenths === null ? [{ type: 'pace', tenths: 5 } as const] : []), DONE);
  return now;
}

test('a night says who named whom, who never has, and which picks stand from an earlier night', () => {
  let trip = quickGame({ seed: 1, light: 1, name: 'Alex', shoe: 'otto' });
  assert.deepEqual(viewFor(trip, 0).nights, []);
  for (const [day, pick] of [null, 1, null, 1].entries()) {
    trip = untilNight(trip);
    if (pick !== null) trip = tap(trip, { type: 'suspect', who: pick });
    // Nothing of tonight's shows until the night is over.
    assert.equal(viewFor(trip, 1).nights.length, day);
    trip = tap(trip, DONE);
  }
  const { nights } = viewFor(trip, 2);
  assert.deepEqual(nights.map((night) => night[0]), [null, { whom: 1, tonight: true }, { whom: 1, tonight: false }, { whom: 1, tonight: true }]);
  for (const night of nights) for (const bot of night.slice(1)) assert.equal(bot?.tonight, true);
});

test('picks turn over in one order, which keeps the top two level for as long as the picks allow', () => {
  const random = randomFrom(7);
  for (let i = 0; i < 5000; i++) {
    const seats = Array.from({ length: 6 + (i % 3) }, (_, seat) => seat);
    const night = seats.map((seat): Named | null => (random.chance(10) ? null : { whom: random.pick(seats.filter((one) => one !== seat)), tonight: random.chance(80) }));
    const order = revealOrder(night);
    assert.deepEqual(
      [...order].sort((a, b) => a - b),
      seats.filter((seat) => night[seat]),
    );
    const topTwo = (shown: Seat[]) => seats.map((whom) => shown.filter((who) => night[who]!.whom === whom).length).sort((a, b) => b - a);
    const [first, second] = topTwo(order);
    // Only the leader's lead at the end can't be hidden: everything before it can leave two level.
    const [top, next] = topTwo(order.slice(0, order.length - (first! - second!)));
    assert.equal(top, next);
    // Nothing but who named whom decides it.
    assert.deepEqual(revealOrder(night.map((one) => one && { ...one, tonight: !one.tonight })), order);
  }
});
