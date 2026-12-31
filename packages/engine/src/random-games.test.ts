import assert from 'node:assert/strict';
import { test } from 'node:test';

import { apply, costOf, EXTRA, GOAL, settle, viewFor } from './index.ts';
import { GAMES, mixedGame } from './random-games.ts';


function everyNumber(value: unknown, check: (n: number) => void) {
  if (typeof value === 'number') check(value);
  else if (value && typeof value === 'object') Object.values(value).forEach((one) => everyNumber(one, check));
}

test(`${GAMES} random games finish with no illegal state on the way`, () => {
  for (let seed = 0; seed < GAMES; seed++) {
    const { trip, moments } = mixedGame(seed);
    let left = trip.balance.rome;
    for (const now of moments) {
      everyNumber(now, (n) => assert.ok(Number.isSafeInteger(n)));
      assert.ok(now.day >= 1 && now.day <= 5);
      assert.ok(Object.values(now.bag).every((count) => count >= 0));
      assert.ok(now.seats.every(({ energy }) => energy! >= 0));
      const view = viewFor(now, 0);
      assert.ok(view.left <= left && view.left >= 0, 'Rome never moves away');
      left = view.left;
    }
    assert.deepEqual([trip.phase, trip.history.length], ['over', 5]);

    const strikes = trip.history.flatMap(({ strike }) => strike ?? []);
    const used = (row: string) => strikes.filter((strike) => strike.row === row && (row !== 'falseTrail' || strike.trail !== null)).length;
    assert.ok(strikes.length <= 3 && used('falseTrail') <= 1 && used('coverStory') <= 1);
    assert.deepEqual(trip.bag, { sabotage: 3 - strikes.length, falseTrail: 1 - used('falseTrail'), coverStory: 1 - used('coverStory') });

    for (const { deeds, strike, covered, lost } of trip.history) {
      assert.ok(covered % 10 === 0 && lost % 10 === 0 && lost >= 0 && lost <= covered);
      if (strike) assert.equal(deeds[trip.mole]!.move, 'slip');
      else assert.equal(lost, 0);
      deeds.forEach(({ tenths, move, alibi, follows }, seat) => {
        if (tenths < GOAL) assert.deepEqual([move, alibi], ['stay', 'stay']);
        assert.equal(follows.length === 0, move === 'stay');
        assert.ok(follows.length <= (tenths === EXTRA ? 2 : 1));
        assert.ok(follows.every(({ who }) => who !== seat) && new Set(follows.map(({ who }) => who)).size === follows.length);
      });
    }
    trip.seats.forEach(({ energy, errandDone, freeUsed, vote }, seat) => {
      const deeds = trip.history.map((day) => day.deeds[seat]!);
      assert.equal(deeds.reduce((sum, { tenths, free }) => sum + (free ? 1 : costOf(tenths)), 0) + energy!, 7);
      const free = deeds.flatMap((deed, i) => (deed.free ? [i + 1] : []));
      assert.equal(free.length, freeUsed ? 1 : 0);
      assert.ok(errandDone === null || errandDone <= 4);
      if (free.length) assert.ok(errandDone !== null && free[0]! > errandDone);
      assert.notEqual(vote, seat);
    });

    const { mole, named, counts, spare, result, replay } = viewFor(trip, seed % 6).ending!;
    assert.equal(spare, trip.history.reduce((km, { covered, lost }) => km + covered - lost, 0) - 1800);
    assert.equal(named, counts.filter((count) => count === Math.max(...counts)).length === 1 ? counts.indexOf(Math.max(...counts)) : null);
    assert.equal(result, ['mole', 'named', 'rome', 'perfect'][(spare >= 0 ? 2 : 0) + (named === mole ? 1 : 0)]);
    assert.equal(replay.length, 5);
  }
});

test('a game saved and opened again after every action goes on the same', () => {
  for (let seed = 0; seed < GAMES / 10; seed++) assert.deepEqual(mixedGame(seed, { reopen: true }).trip, mixedGame(seed).trip);
});

test('the list of actions tells the whole story', () => {
  for (let seed = 0; seed < GAMES / 10; seed++) {
    const { trip, moments } = mixedGame(seed);
    assert.deepEqual(settle(trip.log.reduce((now, { action, at }) => apply(now, action, at), moments[0]!), 0), trip);
  }
});
