import assert from 'node:assert/strict';
import { test } from 'node:test';

// Real saves from before the reward was changed, when it was a switch on a Goal day. In each, seat 0 finished errand 1 on day 2.
import saves from '../data/old-saves.json' with { type: 'json' };
import { play, viewFor } from './index.ts';
import type { Action, Trip, Turn } from './index.ts';

const open = (name: keyof typeof saves) => structuredClone(saves[name]) as unknown as Trip;
type Tap = Action extends infer One ? (One extends { seat: number } ? Omit<One, 'seat'> : never) : never;
const tap = (trip: Trip, ...taps: Tap[]) => taps.reduce((now, one) => play(now, { ...one, seat: 0 } as Action, 0), trip);
const pace = (tenths: number): Tap => ({ type: 'pace', tenths });
const DONE: Tap = { type: 'done' };
const you = (trip: Trip) => viewFor(trip, 0).you;
const TWO: Turn = { move: 'slip', follow: [1, 2], alibi: 'slip', row: 'nothing', trail: null, free: false };

/** Goes on with easy days until the end. */
function finish(trip: Trip): Trip {
  let now = trip;
  while (now.phase !== 'over') now = tap(now, ...(now.phase === 'day' && you(now).tenths === null ? [pace(5)] : []), DONE);
  return now;
}

test('every old save opens, shows its game and goes on to the end', () => {
  for (const name of Object.keys(saves) as (keyof typeof saves)[]) {
    const { ending } = viewFor(finish(open(name)), 0);
    assert.equal(ending!.replay.length, 5, name);
  }
});

test('an unused free extra mile becomes an Extra mile for 1 energy', () => {
  const trip = open('unused');
  assert.deepEqual([you(trip).energy, you(trip).free], [5, true]);
  const after = you(tap(trip, pace(20), { type: 'turn', turn: TWO }, DONE));
  assert.deepEqual([after.energy, after.free, after.days[2]!.saw.length], [4, false, 2]);
});

test('an Extra mile chosen before the update costs 1 when the day ends', () => {
  const after = you(tap(open('extraMileChosen'), DONE));
  assert.deepEqual([after.energy, after.free], [4, false]);
});

test('a free extra mile switched on before the update still works, for the same 1 energy', () => {
  const after = you(tap(open('switchedOn'), DONE));
  assert.deepEqual([after.energy, after.free, after.days[2]!.saw.length], [4, false, 2]);
  // The update can arrive when the switch is on but the rules haven't heard yet.
  const late = you(tap(open('unused'), pace(10), { type: 'turn', turn: { ...TWO, free: true } }, DONE));
  assert.deepEqual([late.energy, late.free, late.days[2]!.saw.length], [4, false, 2]);
});

test('a free extra mile already used gives nothing more', () => {
  const trip = open('used');
  assert.deepEqual([you(trip).energy, you(trip).free], [4, false]);
  assert.equal(you(tap(trip, pace(20), DONE)).energy, 2);
});

test('an old save with 1 energy and an unused free extra mile can go the extra mile', () => {
  const after = you(tap(open('oneEnergyLeft'), pace(20), DONE));
  assert.deepEqual([after.energy, after.free], [0, false]);
});

/** Saved before the tutorial's script: no errands, and nights that picked nobody. */
test('a first game saved before the tutorial goes on as it was', () => {
  for (const name of ['firstAtNight', 'firstOver'] as const) {
    const trip = finish(open(name));
    assert.deepEqual([you(trip).errand, viewFor(trip, 0).ending!.errands], [null, []], name);
    assert.ok(trip.history.every(({ suspects }) => !suspects || suspects.every((who) => who === null)), name);
  }
});

test('a save from before named picks says who named whom', () => {
  // Made on night 2: seat 0 named seat 1 the first night, and had just named seat 2.
  let trip = tap(open('twoPicks'), DONE);
  // These saves don't say which night a pick was made, so each counts as that night's.
  assert.deepEqual(viewFor(trip, 0).nights.map((night) => night[0]), [{ whom: 1, tonight: true }, { whom: 2, tonight: true }]);
  trip = tap(trip, pace(5), DONE, DONE, DONE);
  assert.deepEqual(viewFor(trip, 0).nights[2]![0], { whom: 2, tonight: false });
});
