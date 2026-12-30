import assert from 'node:assert/strict';
import { test } from 'node:test';

import { EASY, EXTRA, GOAL, quickGame } from '@trust-no-sole/engine';

import { BACK, canResume, choosePace, chooseTurn, newGame, next, seen, type Game, type Step } from './flow.ts';
import { EMPTY, pack, unpack } from './save.ts';

const LENA = { name: 'Lena', shoe: 'rufus' } as const;
const start = (seed = 1) => newGame(LENA, seed, 99);

/** A whole game, with the pace for each day. */
function walk(seed: number, paces: number[]) {
  let game = start(seed);
  const steps: Step[] = [];
  const games: Game[] = [];
  while (game.at !== 'again') {
    steps.push(game.at);
    games.push(game);
    if (game.at === 'energy') game = choosePace(game, paces[game.trip.day - 1]!);
    game = next(game, 0, game.pick === null);
  }
  return { steps, games: [...games, game] };
}

test('five days, in the approved order', () => {
  const { steps } = walk(1, [GOAL, EASY, GOAL, GOAL, GOAL]);
  const early = steps.includes('early') ? ['early'] : [];
  assert.deepEqual(steps.slice(0, 7 + (steps[4] === 'early' ? 1 : 0)), ['role', 'energy', 'turn', 'headline', ...(steps[4] === 'early' ? early : []), 'errand', 'suspect', 'morning']);
  // An Easy day has no turn.
  const second = steps.indexOf('morning') + 1;
  assert.deepEqual(steps.slice(second, second + 2), ['energy', 'headline']);
  assert.deepEqual(steps.slice(-5), ['turn', 'last', 'verdict', 'unmask', 'replay']);
  assert.equal(steps.filter((at) => at === 'headline').length, 4);
});

test('Rome is announced once, on the night the group gets there', () => {
  let found = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const { steps, games } = walk(seed, [EXTRA, EXTRA, EXTRA, GOAL, EASY]);
    const nights = games.filter(({ at }) => at === 'headline').map((game) => seen(game).view.days.at(-1)!.left);
    assert.equal(steps.filter((at) => at === 'early').length, nights.includes(0) ? 1 : 0);
    if (nights.includes(0)) found++;
  }
  assert.ok(found > 0);
});

test('every step of a game survives saving', () => {
  for (let seed = 1; seed <= 20; seed++) {
    for (const game of walk(seed, [GOAL, EXTRA, GOAL, EASY, GOAL]).games) {
      assert.ok(canResume(game), game.at);
      assert.deepEqual(unpack(pack({ version: 1, player: LENA, game })).game, game);
    }
  }
});

test('a save this version cannot read counts as empty', () => {
  for (const text of [null, '', '{', 'null', '[]', '{"version":2}']) assert.deepEqual(unpack(text), EMPTY);
  const game = start();
  assert.deepEqual(unpack(JSON.stringify({ version: 1, player: LENA, game: { ...game, at: 'verdict' } })), { version: 1, player: LENA, game: null });
  assert.deepEqual(unpack(JSON.stringify({ version: 1, player: LENA, game: { at: 'role' } })), EMPTY);
});

test('screens never get the trip, the seed or the mole before the end', () => {
  for (const game of walk(3, [GOAL, GOAL, GOAL, GOAL, GOAL]).games) {
    const { view, ...rest } = seen(game);
    assert.deepEqual(Object.keys(rest).sort(), ['at', 'pace', 'pick', 'told', 'turn', 'turned']);
    if (game.trip.phase !== 'over') assert.equal(view.ending, null);
    assert.ok(!('mole' in view) && !('luck' in view));
  }
});

test('a smaller pace drops the second pick, and Easy drops the turn', () => {
  let game = choosePace({ ...start(), at: 'energy' }, EXTRA);
  game = chooseTurn(game, { move: 'slip', alibi: 'stay', follow: [1, 2], row: 'sabotage' });
  assert.deepEqual(choosePace(game, GOAL).turn.follow, [1]);
  assert.deepEqual(choosePace(game, EASY).turn, { move: 'stay', alibi: 'stay', follow: [], row: 'sabotage', trail: null, free: false });
});

test('a guess made before changing to Easy is kept', () => {
  let game = chooseTurn(next({ ...start(), at: 'energy' }, 0), { row: 'sabotage', move: 'slip', follow: [1] });
  game = next(choosePace({ ...game, at: 'energy' }, EASY), 0);
  while (game.at !== 'again') game = next(game, 0, game.pick === null);
  assert.deepEqual(seen(game).view.ending!.guesses, ['sabotage', 'nothing', 'nothing', 'nothing', 'nothing']);
});

/** Plays to a step of the first evening. */
function evening(at: Step) {
  let game = start();
  while (game.at !== at) game = next(game, 0, true);
  return game;
}

test('the errand is known before the first Sole Suspect', () => {
  const errand = evening('errand');
  assert.equal(errand.trip.day, 1);
  assert.notEqual(seen(errand).view.you.errand, null);
  assert.equal(next(errand, 0).at, 'suspect');
});

test('a guess made on the errand page is for the next day', () => {
  let game = next(chooseTurn(evening('errand'), { row: 'coverStory' }), 0);
  game = next(game, 0, true);
  assert.deepEqual([game.at, game.trip.day, game.turn.row], ['morning', 2, 'coverStory']);
  while (game.at !== 'again') game = next(game, 0, game.pick === null);
  assert.deepEqual(seen(game).view.ending!.guesses, ['nothing', 'coverStory', 'nothing', 'nothing', 'nothing']);
});

test('a game saved when the errand came after Sole Suspect goes on, and shows the errand once', () => {
  const before = ({ told: _, ...game }: Game) => unpack(pack({ version: 1, player: LENA, game: game as Game })).game!;
  const night = before(evening('suspect'));
  assert.equal(night.at, 'suspect');
  // It hadn't shown the errand yet, so that page still comes.
  const errand = before(next(night, 0, true));
  assert.deepEqual([errand.at, errand.trip.day, errand.trip.phase], ['errand', 2, 'day']);
  assert.equal(next(errand, 0).at, 'morning');
  // One that was still on the Headline gets the new order.
  assert.equal(next(before(evening('headline')), 0).at, 'errand');
});

test('a free extra mile gives a second pick, and turning it off takes it away', () => {
  let game = chooseTurn({ ...start(), pace: GOAL }, { move: 'slip', free: true, follow: [1, 2] });
  assert.deepEqual(game.turn.follow, [1, 2]);
  game = chooseTurn(game, { free: false });
  assert.deepEqual(game.turn.follow, [1]);
});

test('the arrow only goes back to a screen of the same part of the day', () => {
  assert.deepEqual(BACK, { turn: 'energy', suspect: 'headline', verdict: 'last' });
});

test('you always play as an innocent', () => {
  for (let seed = 1; seed <= 50; seed++) assert.notEqual(start(seed).trip.mole, 0);
  assert.equal(quickGame({ seed: 1, light: 1, ...LENA, role: 'mole' }).mole, 0);
});
