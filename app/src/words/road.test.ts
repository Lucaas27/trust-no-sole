import assert from 'node:assert/strict';
import { test } from 'node:test';

import { EASY, EXTRA, GOAL, quickGame, viewFor, type Trip, type View } from '@trust-no-sole/engine';

import { choosePace, chooseTurn, newGame, next, seen, type Game } from '../game/flow.ts';
import { mapNow, roadNow, roadToday } from './road.ts';

const LENA = { name: 'Lena', shoe: 'rufus' } as const;
const SEATS = [0, 1, 2, 3, 4, 5];
const day = (covered: number | null, lost: number | null, left: number | null, sabotage: View['days'][number]['sabotage'] = lost ? 'half' : 'none') => ({ day: 1, covered, lost, left, sabotage, slippedAway: 1, lied: 0, alibis: [], suspected: null });
const at = (now: number, phase: View['phase'], left: number, ...days: View['days']) => ({ day: now, phase, left, days, balance: { rome: 1800, days: 5 } as View['balance'], ending: null });

/** Every step of a whole game. */
function steps(seed: number, role: 'innocent' | 'mole') {
  let game: Game = { ...newGame(LENA, seed, 5), trip: quickGame({ seed, light: 5, ...LENA, role }) };
  const found: Game[] = [game];
  while (game.at !== 'again') {
    if (game.at === 'energy') game = choosePace(game, game.trip.day === 2 ? EASY : seed % 2 || game.trip.day > 3 ? GOAL : EXTRA);
    if (game.at === 'energy') game = chooseTurn(game, seed % 3 ? { move: 'slip', follow: [1], alibi: 'stay', row: game.trip.day < 4 ? 'sabotage' : 'nothing' } : { move: 'stay', alibi: 'stay' });
    game = next(game, 0, { skip: game.pick === null });
    found.push(game);
  }
  return found;
}

test('by day today still counts, and at night only the days to come', () => {
  assert.deepEqual(roadNow(at(1, 'day', 1800)), { left: 1800, lost: 0, of: 0, fog: false, words: '1,800 km left to Rome', right: '5 days to go', spoken: '1,800 kilometres left to Rome. 5 days to go.' });
  assert.equal(roadNow(at(4, 'day', 520, day(480, 240, 520))).right, '2 days to go');
  assert.equal(roadNow(at(3, 'night', 520, day(480, 240, 520))).right, '2 days to go');
  assert.equal(roadNow(at(4, 'night', 220, day(300, 0, 220))).right, '1 day to go');
  // The title says that it's the last day.
  assert.deepEqual(roadNow(at(5, 'day', 220, day(300, 0, 220))), { left: 220, lost: 0, of: 0, fog: false, words: '220 km left to Rome', right: '', spoken: '220 kilometres left to Rome.' });
});

test("a day's own Headline has what the mole took, of how much, and no days to go", () => {
  const { spoken, ...road } = roadToday(at(3, 'night', 520, day(480, 240, 520)));
  assert.deepEqual(road, { left: 520, lost: 240, of: 480, fog: false, words: '520 km left to Rome', right: '' });
  assert.equal(spoken, '520 kilometres left to Rome. 240 of 480 kilometres lost.');
  assert.equal(roadToday(at(2, 'night', 760, day(440, 0, 760))).spoken, '760 kilometres left to Rome.');
  assert.equal(roadToday(at(2, 'night', 760, day(520, 520, 760, 'all'))).spoken, '760 kilometres left to Rome. 520 of 520 kilometres lost.');
  assert.equal(roadToday(at(4, 'night', 0, day(480, 240, 0))).words, "You're in Rome");
});

test("from the Last Headline until the vote is over, it stays at this morning's place in fog, whether or not the mole struck", () => {
  const morning = day(300, 0, 220);
  const [struck, quiet] = (['hidden', 'none'] as const).map((sabotage) => at(5, 'vote', 220, morning, day(null, null, null, sabotage)));
  assert.deepEqual(roadNow(struck!), { left: 220, lost: 0, of: 0, fog: true, words: '220 km left this morning', right: 'Today: after the vote', spoken: "220 kilometres left this morning. Today's distance comes after the vote." });
  for (const road of [roadNow, roadToday]) assert.deepEqual(road(struck!), road(quiet!));
  assert.deepEqual(roadToday(struck!), roadNow(struck!));
});

test('nothing undoes reaching Rome, so an early arrival has no fog', () => {
  const view = at(5, 'vote', 0, day(300, 0, 0), day(null, null, null, 'hidden'));
  assert.deepEqual(roadNow(view), { left: 0, lost: 0, of: 0, fog: false, words: "You're in Rome", right: '', spoken: "You're in Rome." });
  assert.deepEqual(roadToday(view), roadNow(view));
});

test('at the end it says the real place, and all that the mole took', () => {
  const over = (spare: number, ...days: View['days']) => roadNow({ ...at(5, 'over', Math.max(0, -spare), ...days), ending: { spare } });
  assert.deepEqual(over(-20, day(480, 240, 520), day(400, 200, 20)), { left: 20, lost: 0, of: 0, fog: false, words: '20 km short of Rome', right: '440 km lost to the mole', spoken: '20 kilometres short of Rome. 440 kilometres lost to the mole.' });
  assert.equal(over(40, day(480, 240, 0)).words, "You're in Rome");
  assert.equal(over(0, day(480, 0, 0)).right, '');
});

test('the map says what the bar says, with the day and what comes next', () => {
  const words = (view: Parameters<typeof mapNow>[0]) => {
    const { title, distance, under, line, fog } = mapNow(view);
    return [title, distance, under, line, fog];
  };
  assert.deepEqual(words(at(1, 'day', 1800)), ['Day 1 of 5', '1,800 km', 'left to Rome', 'Next town: Paris', false]);
  assert.deepEqual(words(at(4, 'day', 520, day(480, 240, 520))), ['Day 4 of 5', '520 km', 'left to Rome', 'Next town: Pisa', false]);
  // Also after a day that nobody got any closer: which day would that be, at night?
  assert.deepEqual(words(at(3, 'night', 520, day(480, 240, 520), day(480, 480, 520))), ['Day 3 of 5', '520 km', 'left to Rome', 'Next town: Pisa', false]);
  // The last morning has the fog of that morning's map, which the bar doesn't need.
  assert.deepEqual(words(at(5, 'day', 200, day(480, 0, 200))), ['Last day', '200 km', 'left to Rome', 'Fog hides the road ahead', true]);
  const hidden = at(5, 'vote', 200, day(480, 0, 200), day(null, null, null, 'hidden'));
  assert.deepEqual(words(hidden), ['Last day', '200 km', 'left this morning', 'Today: after the vote', true]);
  for (const [now, phase] of [[4, 'night'], [5, 'day'], [5, 'vote']] as const) assert.deepEqual(words(at(now, phase, 0, day(480, 0, 0))), [now === 5 ? 'Last day' : 'Day 4 of 5', "You're in Rome", '', "Name the mole too, and it's a perfect win", false]);
  const over = (spare: number, ...days: View['days']) => words({ ...at(5, 'over', Math.max(0, -spare), ...days), ending: { spare } });
  assert.deepEqual(over(-20, day(480, 240, 520), day(400, 200, 20)), ['Last day', '20 km', 'short of Rome', '440 km lost to the mole', false]);
  assert.deepEqual(over(40, day(480, 240, 0)), ['Last day', "You're in Rome", '', '240 km lost to the mole', false]);
  assert.deepEqual(over(-20, day(480, 0, 20)), ['Last day', '20 km', 'short of Rome', '', false]);
  assert.equal(mapNow(at(4, 'day', 520, day(480, 240, 520))).spoken, '520 kilometres left to Rome');
  assert.equal(mapNow(hidden).spoken, '200 kilometres left this morning');
  assert.equal(mapNow(at(4, 'night', 0, day(480, 0, 0))).spoken, "You're in Rome");
});

test('it is the same for every player, mole or not, on every page of whole games, and says nothing before the Headline does', () => {
  let foggy = 0;
  for (let seed = 1; seed <= 40; seed++) {
    for (const role of ['innocent', 'mole'] as const) {
      for (const { at: step, trip } of steps(seed, role)) {
        const bars = SEATS.map((seat) => {
          const view = viewFor(trip, seat);
          return [roadNow(view), view.days.length ? roadToday(view) : null, mapNow(view)] as const;
        });
        for (const one of bars) assert.deepEqual(one, bars[0]);
        // The map is where the bar is, and says no other distance.
        assert.equal(bars[0]![2].left, bars[0]![0].left);
        if (bars[0]![0].left) assert.equal(bars[0]![0].words, `${bars[0]![2].distance} ${bars[0]![2].under}`);
        // The last night, in Table Talk or at the vote.
        if (trip.day !== trip.balance.days || (trip.phase !== 'talk' && trip.phase !== 'vote')) continue;
        foggy++;
        // Whatever really happened on the last day, the bar can't tell.
        const other = (covered: number, lost: number): Trip => ({ ...trip, history: trip.history.map((one, i) => (i === trip.history.length - 1 ? { ...one, covered, lost, strike: lost ? { strength: 'half', row: 'sabotage', trail: null } : null } : one)) });
        for (const changed of [other(960, 0), other(240, 120), other(480, 480)]) {
          assert.deepEqual(roadNow(viewFor(changed, 0)), bars[0]![0], step);
          assert.deepEqual(mapNow(viewFor(changed, 0)), bars[0]![2], step);
        }
      }
    }
  }
  assert.ok(foggy > 80);
});

test('trying a pace or a plan never moves it', () => {
  for (const game of steps(3, 'innocent').filter(({ at }) => at === 'energy')) {
    const before = roadNow(seen(game).view);
    for (const pace of [EASY, GOAL, EXTRA]) assert.deepEqual(roadNow(seen(choosePace(game, pace)).view), before);
    assert.deepEqual(roadNow(seen(chooseTurn(game, { move: 'slip', follow: [1], row: 'sabotage' })).view), before);
  }
});
