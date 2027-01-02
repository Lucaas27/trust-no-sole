import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { EASY, EXTRA, GOAL, quickGame, type Trip } from '@trust-no-sole/engine';

import { firstGame as engineFirstGame } from '@trust-no-sole/engine';
import { back, canResume, choosePace, chooseTurn, firstGame, isNight, missing, newGame, next as nextStep, say, seen, UNCHOSEN, type Game, type Step } from './flow.ts';
import { endingWords, newDay, replayVotes, verdictAbout, votesTitle, yourVote } from '../words/words.ts';
import { mapNow, roadNow } from '../words/road.ts';
import { EMPTY, pack, unpack, type Save } from './save.ts';

const LENA = { name: 'Lena', shoe: 'rufus' } as const;
const start = (seed = 1) => newGame(LENA, seed, 99);
/** Most of these games aren't about the turn. In those, whoever chose nothing stays and says so. */
const answered = (game: Game) => {
  if (game.at !== 'energy') return game;
  // And whoever chose no pace takes Fast where a reward makes it cheap, or else Steady.
  if (game.pace === UNCHOSEN) game = choosePace(game, seen(game).view.you.free ? EXTRA : GOAL);
  if (game.pace === EASY || !missing(game.turn)) return game;
  const move = game.turn.follow.length ? 'slip' : 'stay';
  return chooseTurn(game, { move, alibi: move });
};
const next: typeof nextStep = (game, ...rest) => nextStep(answered(game), ...rest);

/** A whole game, with the pace for each day. */
function walk(seed: number, paces: number[], { balance }: Pick<Trip, 'balance'> = start(seed).trip) {
  let game = start(seed);
  game = { ...game, trip: { ...game.trip, balance } };
  const steps: Step[] = [];
  const games: Game[] = [];
  while (game.at !== 'again') {
    steps.push(game.at);
    games.push(game);
    if (game.at === 'energy') game = choosePace(game, paces[game.trip.day - 1]!);
    game = next(game, 0, { skip: game.pick === null });
  }
  return { steps, games: [...games, game] };
}

test('five days, in the approved order', () => {
  const { steps } = walk(1, [GOAL, EASY, GOAL, GOAL, GOAL]);
  const early = steps.includes('early') ? ['early'] : [];
  assert.deepEqual(steps.slice(0, 8 + (steps[4] === 'early' ? 1 : 0)), ['role', 'map', 'energy', 'headline', ...(steps[4] === 'early' ? early : []), 'errand', 'talk', 'suspect', 'morning']);
  // A Slow day has the same pages.
  const second = steps.indexOf('morning') + 1;
  assert.deepEqual(steps.slice(second, second + 3), ['map', 'energy', 'headline']);
  // A sabotage on the last day adds its page.
  assert.deepEqual(steps.slice(-7), ['energy', 'last', 'talk', 'verdict', 'loss', 'unmask', 'replay']);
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
      assert.deepEqual(unpack(pack({ version: 1, player: LENA, tricks: false, game })).game, game);
    }
  }
});

test('a save this version cannot read counts as empty', () => {
  for (const text of [null, '', '{', 'null', '[]', '{"version":2}']) assert.deepEqual(unpack(text), EMPTY);
  const game = start();
  assert.deepEqual(unpack(JSON.stringify({ version: 1, player: LENA, game: { ...game, at: 'verdict' } })), { version: 1, player: LENA, tricks: false, game: null });
  assert.deepEqual(unpack(JSON.stringify({ version: 1, player: LENA, game: { at: 'role' } })), EMPTY);
});

test('screens never get the trip, the seed or the mole before the end', () => {
  for (const game of walk(3, [GOAL, GOAL, GOAL, GOAL, GOAL]).games) {
    const { view, ...rest } = seen(game);
    assert.deepEqual(Object.keys(rest).sort(), ['asks', 'at', 'cheered', 'pace', 'pick', 'told', 'tracker', 'turn', 'turned', 'tutorial']);
    if (game.trip.phase !== 'over') assert.equal(view.ending, null);
    assert.ok(!('mole' in view) && !('luck' in view));
  }
});

test("a smaller pace drops the second pick, and Slow changes nothing you chose but the mole's sabotage", () => {
  let game = choosePace({ ...start(), at: 'energy' }, EXTRA);
  game = chooseTurn(game, { move: 'slip', alibi: 'stay', follow: [1, 2] });
  assert.deepEqual(choosePace(game, GOAL).turn.follow, [1]);
  assert.deepEqual(choosePace(game, EASY).turn, game.turn);
  // Slow and then another pace is as if Slow had never been tapped.
  assert.deepEqual(choosePace(choosePace(game, EASY), GOAL), choosePace(game, GOAL));
  assert.deepEqual(choosePace(choosePace(game, EASY), EXTRA), game);
  const untouched = { ...start(), at: 'energy' as const };
  assert.deepEqual(choosePace(choosePace(untouched, EASY), GOAL).turn, untouched.turn);
});

const NOTHING = { move: null, alibi: null, follow: [], row: 'nothing', trail: null, free: false } as const;

test('every day opens with nothing chosen but the pace', () => {
  for (const { at, turn } of walk(1, [GOAL, EASY, EXTRA, GOAL, GOAL]).games) assert.deepEqual(turn, NOTHING, at);
});

test('what is missing is said one thing at a time, in the order of the page', () => {
  const turn = evening('energy');
  assert.equal(missing(turn.turn), 'do');
  assert.equal(missing(chooseTurn(turn, { alibi: 'stay' }).turn), 'do');
  assert.equal(missing(chooseTurn(turn, { move: 'stay' }).turn), 'say');
  const slip = chooseTurn(turn, { move: 'slip' });
  assert.equal(missing(slip.turn), 'who');
  assert.equal(missing(chooseTurn(slip, { follow: [2] }).turn), 'say');
  assert.equal(missing(chooseTurn(slip, { follow: [2], alibi: 'stay' }).turn), null);
  assert.equal(missing(chooseTurn(turn, { move: 'stay', alibi: 'slip' }).turn), null);
});

test('a day never ends with something missing', () => {
  const turn = choosePace(evening('energy'), GOAL);
  for (const change of [{}, { alibi: 'stay' }, { move: 'stay' }, { move: 'slip' }, { move: 'slip', alibi: 'slip' }, { move: 'slip', follow: [2] }] as const) {
    const game = chooseTurn(turn, change);
    assert.equal(nextStep(game, 0), game, JSON.stringify(change));
  }
  assert.equal(nextStep(chooseTurn(turn, { move: 'slip', alibi: 'stay', follow: [2] }), 0).at, 'headline');
});

test('switching between Keep going and Stop to spy clears what you will say, and nothing else does', () => {
  const turn = evening('energy');
  // Chosen first, before what you'll do: both were deliberate.
  const said = chooseTurn(turn, { alibi: 'stay' });
  assert.equal(chooseTurn(said, { move: 'slip' }).turn.alibi, 'stay');
  const slip = chooseTurn(chooseTurn(said, { move: 'slip' }), { follow: [2] });
  assert.deepEqual(chooseTurn(slip, { move: 'slip' }), slip);
  assert.equal(chooseTurn(slip, { follow: [3] }).turn.alibi, 'stay');
  for (const pace of [EASY, GOAL, EXTRA]) assert.equal(choosePace(slip, pace).turn.alibi, 'stay');
  const stay = chooseTurn(slip, { move: 'stay' });
  assert.deepEqual([stay.turn.move, stay.turn.alibi, stay.turn.follow], ['stay', null, []]);
  assert.equal(chooseTurn(chooseTurn(stay, { alibi: 'stay' }), { move: 'slip' }).turn.alibi, null);
});

test('a Slow day counts as kept going and said so, whatever was chosen before', () => {
  const slip = chooseTurn(evening('energy'), { move: 'slip', alibi: 'slip', follow: [2] });
  for (const turn of [slip.turn, start().turn]) {
    const game = nextStep(choosePace({ ...slip, turn }, EASY), 0);
    assert.equal(game.at, 'headline');
    const { move, alibi, follows } = game.trip.history[0]!.deeds[0]!;
    assert.deepEqual([move, alibi, follows], ['stay', 'stay', []]);
  }
});

// Real saves, made by the version that filled your turn in by itself: one game, on every page.
const FILLED_IN = JSON.parse(readFileSync(new URL('before-choosing.json', import.meta.url), 'utf8')) as Record<string, Save>;

test('a game saved before nothing was filled in: Keep going clears both, and Stop to spy keeps the players and clears what you said', () => {
  const open = (name: string) => unpack(JSON.stringify(FILLED_IN[name])).game!;
  for (const name of ['turn, stay', 'turn, stay and a lie', 'energy']) assert.deepEqual(open(name).turn, NOTHING, name);
  for (const name of ['turn, slip away', 'energy, back from slip away']) assert.deepEqual(open(name).turn, { ...NOTHING, move: 'slip', follow: [2] }, name);
  assert.deepEqual(open('turn, slip away with nobody').turn, { ...NOTHING, move: 'slip' });
  // Once: what's chosen after that stays.
  for (const name of Object.keys(FILLED_IN).filter((one) => one.startsWith('turn'))) {
    const game = chooseTurn(chooseTurn(open(name), { move: 'stay' }), { alibi: 'slip' });
    assert.deepEqual(unpack(pack({ version: 1, player: LENA, tricks: true, game })).game, game);
  }
});

test('such a game opens on its page, with its days as they were, and goes on to the end', () => {
  assert.equal(new Set(Object.values(FILLED_IN).map(({ game }) => game!.at)).size, 16);
  for (const [name, save] of Object.entries(FILLED_IN)) {
    let game = unpack(JSON.stringify(save)).game!;
    const at = (save.game!.at as string) === 'turn' ? 'energy' : save.game!.at;
    assert.deepEqual({ ...game, turn: null, asks: null }, { ...save.game, at, turn: null, asks: null }, name);
    const days = structuredClone(save.game!.trip.history);
    for (let i = 0; game.at !== 'again'; i++) {
      assert.ok(i < 60, name);
      game = next(game, 0, { skip: game.pick === null });
    }
    // Its last day isn't finished until the vote.
    const done = days.slice(0, 4);
    assert.deepEqual(game.trip.history.slice(0, done.length).map(({ deeds, covered, lost }) => ({ deeds, covered, lost })), done.map(({ deeds, covered, lost }) => ({ deeds, covered, lost })), name);
  }
});

/** Plays to a step of the first evening. */
function evening(at: Step) {
  let game = start();
  while (game.at !== at) game = next(game, 0, { skip: true });
  return game;
}

test('the errand is known before the first Sole Suspect', () => {
  const errand = evening('errand');
  assert.equal(errand.trip.day, 1);
  assert.notEqual(seen(errand).view.you.errand, null);
  assert.equal(next(errand, 0).at, 'talk');
});

test('games saved with guesses in them open, go on to the end and ignore them', () => {
  // Real saves, made by the version from before guessing was removed.
  const saves = JSON.parse(readFileSync(new URL('old-guesses.json', import.meta.url), 'utf8')) as Record<string, Save>;
  const without = (value: unknown): unknown => JSON.parse(JSON.stringify(value), (key, one: unknown) => (key === 'row' ? 'nothing' : one));
  assert.deepEqual(Object.values(saves).map(({ game }) => game!.at), ['morning', 'turn', 'energy', 'replay']);
  for (const [name, save] of Object.entries(saves)) {
    const old = unpack(JSON.stringify(save)).game!;
    const same = { cheered: undefined, asks: undefined, turn: undefined };
    const at = (save.game!.at as string) === 'turn' ? 'energy' : save.game!.at;
    assert.deepEqual({ ...old, ...same }, { ...save.game, at, ...same }, name);
    assert.match(JSON.stringify([old.turn, old.trip.history.map(({ deeds }) => deeds[0])]), /"row":"(sabotage|falseTrail|coverStory)"/);
    // The same game, as if nobody had ever guessed. The mole's own choices stay.
    const clean = structuredClone(old);
    clean.turn = without(clean.turn) as Game['turn'];
    for (const { deeds } of clean.trip.history) deeds[0] = without(deeds[0]) as (typeof deeds)[0];
    const end = (game: Game) => {
      for (let i = 0; game.at !== 'again'; i++) {
        assert.ok(i < 60, name);
        game = next(game, 0, { skip: game.pick === null });
      }
      return seen(game).view;
    };
    assert.deepEqual(end(old), end(clean), name);
  }
});

test('a game saved when Rome was 1,680 km away keeps the rules it started with', () => {
  // Real saves, made by the version from before Rome moved. `end` is how that version finished the same game.
  const { paces, spies, end, saves } = JSON.parse(readFileSync(new URL('before-1800.json', import.meta.url), 'utf8')) as { paces: number[]; spies: number[][]; end: { days: number[][]; mine: number[]; spare: number; result: string }; saves: Record<string, Save> };
  for (const [name, save] of Object.entries(saves)) {
    let game = unpack(JSON.stringify(save)).game!;
    assert.deepEqual([game.trip.balance.rome, 'slipKeeps' in game.trip.balance, 'strikeTakes' in game.trip.balance], [1680, false, false], name);
    const maps: string[][] = [];
    while (game.at !== 'again') {
      const { day } = game.trip;
      if (game.at === 'map') maps.push([newDay(seen(game).view).line, mapNow(seen(game).view).line, roadNow(seen(game).view).words]);
      if (game.at === 'energy') game = choosePace(game, paces[day - 1]!);
      if (game.at === 'energy' && spies[day - 1]!.length) game = chooseTurn(game, { move: 'slip', alibi: 'slip', follow: spies[day - 1]! });
      game = next(game, 0, { skip: game.pick === null });
    }
    const { days, you, ending } = seen(game).view;
    assert.deepEqual({ days: days.map(({ covered, lost, left }) => [covered, lost, left]), mine: you.days.map(({ km }) => km), spare: ending!.spare, result: ending!.result }, end, name);
    // 940 km left is past Lyon, 380 isn't yet Pisa, which was at 350.
    assert.deepEqual(maps, [['Next town: Milan', 'Next town: Milan', '940 km left to Rome'], ['Next town: Pisa', 'Next town: Pisa', '380 km left to Rome'], ['Fog hides the road ahead', 'Fog hides the road ahead', '40 km left to Rome']], name);
  }
});

test('a game saved when the errand came after Sole Suspect goes on, and shows the errand once', () => {
  const before = ({ told: _, ...game }: Game) => unpack(pack({ version: 1, player: LENA, tricks: false, game: game as Game })).game!;
  const night = before(evening('suspect'));
  assert.equal(night.at, 'suspect');
  // It hadn't shown the errand yet, so that page still comes.
  const errand = before(next(night, 0, { skip: true }));
  assert.deepEqual([errand.at, errand.trip.day, errand.trip.phase], ['errand', 2, 'day']);
  assert.equal(next(errand, 0).at, 'morning');
  // One that was still on the Headline gets the new order.
  assert.equal(next(before(evening('headline')), 0).at, 'errand');
});

/** Every game a hundred seeds give, with a pace that has a turn each day and a new lie each day. */
function* played() {
  for (let seed = 1; seed <= 150; seed++) {
    let game = start(seed);
    const games: Game[] = [];
    for (let i = 0; game.at !== 'again'; i++) {
      assert.ok(i < 80);
      games.push(game);
      if (game.at === 'energy') {
        const slip = (game.trip.day + seed) % 2 === 0;
        game = chooseTurn(game, { move: slip ? 'slip' : 'stay', follow: slip ? [2] : [], alibi: slip ? 'stay' : 'slip' });
      }
      game = next(game, 0, { skip: game.pick === null });
    }
    yield games;
  }
}

test('a finished errand gets a page of its own, once, at the right moment', () => {
  const found = { night: 0, day: 0, never: 0 };
  for (const games of played()) {
    const at = games.flatMap((game, i) => (game.at === 'finished' ? [i] : []));
    const { errandDone } = games.at(-1)!.trip.seats[0]!;
    assert.equal(at.length, errandDone === null ? 0 : 1);
    if (!at.length) {
      found.never++;
      continue;
    }
    const [i] = at as [number];
    const { trip } = games[i]!;
    const { errand } = seen(games[i]!).view.you.errand!;
    if ([3, 4, 6].includes(errand)) {
      assert.deepEqual([games[i - 1]!.at, games[i + 1]!.at, trip.phase, trip.day], ['morning', 'map', 'day', errandDone! + 1]);
      found.day++;
    } else {
      assert.ok(['headline', 'early'].includes(games[i - 1]!.at));
      assert.deepEqual([games[i + 1]!.at, trip.phase, trip.day], ['talk', 'talk', errandDone]);
      found.night++;
    }
  }
  for (const [when, n] of Object.entries(found)) assert.ok(n > 0, when);
});

test('the green buttons say Done only after that page, and Time is up from the day 4 Headline', () => {
  const said = new Set<string>();
  for (const games of played()) {
    const page = games.findIndex(({ at }) => at === 'finished');
    games.forEach((game, i) => {
      const { tracker, view } = seen(game);
      // Nobody has heard of errands before their page on day 1.
      const known = games.slice(0, i).some(({ at }) => at === 'errand');
      const want = !known ? null : page >= 0 && i > page ? 'done' : view.days.length < 4 ? 'open' : 'up';
      assert.equal(tracker, want, `${game.at}, day ${view.day}`);
      said.add(String(tracker));
    });
  }
  assert.deepEqual([...said].sort(), ['done', 'null', 'open', 'up']);
});

test('a day opens with no pace chosen, unless there are no soles left for anything but Slow', () => {
  let none = 0;
  // Nobody runs out on Steady, so one game here hurries for three days.
  for (const games of [...played(), walk(1, [EXTRA, EXTRA, EXTRA, GOAL, EASY]).games])
    for (const game of games.filter(({ at }) => at === 'energy')) {
      const { energy } = seen(game).view.you;
      assert.equal(game.pace, energy ? UNCHOSEN : EASY);
      if (!energy) none++;
    }
  assert.ok(none > 0);
});

test('Done does nothing before a pace is chosen, and choosing one keeps what was answered', () => {
  const day = { ...start(), at: 'energy' as const, pace: UNCHOSEN };
  assert.equal(nextStep(day, 0), day);
  const game = choosePace(day, GOAL);
  assert.equal(nextStep(chooseTurn(game, { move: 'stay', alibi: 'stay' }), 0).at, 'headline');
});

const TRIPS = JSON.parse(readFileSync(new URL('../../../packages/engine/data/old-saves.json', import.meta.url), 'utf8')) as Record<string, Trip>;
/** A save from before the reward changed, as the phone has it. */
const reopened = (trip: string, rest: Partial<Game>) => {
  const game = { ...start(), trip: TRIPS[trip]!, turned: true, told: true, ...rest } as Partial<Game>;
  delete game.cheered;
  delete game.asks;
  return unpack(JSON.stringify({ version: 1, player: LENA, game })).game!;
};

test('a free extra mile switched on before the update becomes the Extra mile it was, for the same energy', () => {
  const free = { move: 'slip', follow: [1, 2], alibi: 'stay', row: 'nothing', trail: null, free: true } as const;
  for (const at of ['turn', 'energy']) {
    const old = reopened('switchedOn', { at: at as Step, pace: GOAL, turn: { ...free, follow: [1, 2] } });
    assert.deepEqual([old.pace, old.turn.free, old.turn.follow], [EXTRA, false, [1, 2]]);
    const energy = seen(old).view.you.energy!;
    const game = next(chooseTurn(old, { alibi: 'stay' }), 0);
    const { you } = seen(game).view;
    assert.deepEqual([you.energy, you.free, you.days.at(-1)!.saw.length], [energy - 1, false, 2]);
  }
});

test('an errand finished before the update counts as shown, except on the page it came with', () => {
  const day = reopened('unused', { at: 'energy', pace: GOAL });
  assert.equal(seen(day).tracker, 'done');
  // The pace that was chosen stays.
  assert.equal(day.pace, GOAL);
  const morning = reopened('unused', { at: 'morning', pace: GOAL });
  assert.equal(next(morning, 0).at, 'finished');
  assert.equal(next(next(morning, 0), 0).at, 'map');
  assert.equal(next(reopened('used', { at: 'morning', pace: GOAL }), 0).at, 'map');
});

test('the map opens every day, once each, right before Choose a pace', () => {
  for (const games of played()) {
    const maps = games.flatMap((game, i) => (game.at === 'map' ? [i] : []));
    assert.deepEqual(maps.map((i) => games[i]!.trip.day), [1, 2, 3, 4, 5]);
    for (const i of maps) {
      assert.equal(games[i + 1]!.at, 'energy');
      assert.equal(games[i]!.trip.phase, 'day');
      // Night ends before day begins: whatever comes in the morning comes first.
      assert.ok((games[i]!.trip.day === 1 ? ['role'] : ['morning', 'finished']).includes(games[i - 1]!.at));
      assert.ok(isNight(games[i - 1]!.at) && !isNight('map'));
      // It only looks: the game itself stays as it was.
      assert.deepEqual({ ...games[i + 1]!, at: 'map' }, games[i]);
    }
  }
});

test('the map goes from one Headline to the next, with only what everyone was told', () => {
  const found = { still: 0, fog: 0, rome: 0, romeLast: 0 };
  for (let seed = 1; seed <= 150; seed++) {
    const { games } = walk(seed, [EXTRA, EXTRA, GOAL, GOAL, EASY]);
    let before = 1800;
    for (const game of games.filter(({ at }) => at === 'map')) {
      const { view } = seen(game);
      const { title, from, to, line, fog } = newDay(view);
      assert.deepEqual([from, to], [before, view.days.at(-1)?.left ?? 1800]);
      if (view.day > 1) assert.equal(title, view.day === 5 ? 'Last day' : `Day ${view.day} of 5`);
      assert.equal(fog, view.day === 5 && to > 0);
      if (view.day === 1) assert.deepEqual([title, line], ['Reach Rome together', 'The mole wants the trip to fail']);
      else if (!to) assert.equal(line, "Name the mole too, and it's a perfect win");
      else if (fog) assert.equal(line, 'Fog hides the road ahead');
      else if (from === to) assert.equal(line, 'No closer than yesterday');
      else assert.match(line, /^Next town: (Paris|Lyon|Milan|Pisa|Rome)$/);
      if (view.day > 1 && from === to && to && !fog) found.still++;
      if (fog) found.fog++;
      if (!to) found[view.day === 5 ? 'romeLast' : 'rome']++;
      before = to;
      // Another role, errand or secret turn changes nothing here.
      const other = structuredClone(game);
      other.trip.mole = 0;
      other.trip.errands[0] = other.trip.errands[0] === 1 ? 2 : 1;
      for (const { deeds } of other.trip.history) Object.assign(deeds[0]!, { follows: [], row: 'sabotage' });
      assert.deepEqual(newDay(seen(other).view), newDay(view));
    }
  }
  for (const [what, n] of Object.entries(found)) assert.ok(n > 0, what);
});

test('games saved before the map existed open where they were, and go on to the end', () => {
  for (let seed = 1; seed <= 20; seed++)
    for (const game of walk(seed, [GOAL, GOAL, EXTRA, GOAL, GOAL]).games) {
      // That version had every step but this one.
      if (game.at === 'map') continue;
      let one = unpack(pack({ version: 1, player: LENA, tricks: false, game })).game!;
      assert.equal(one.at, game.at);
      const { day } = one.trip;
      const maps: number[] = [];
      for (let i = 0; one.at !== 'again'; i++) {
        assert.ok(i < 60);
        if (one.at === 'map') maps.push(one.trip.day);
        one = next(one, 0, { skip: one.pick === null });
      }
      // The morning it was in still gets its map, and so does your role on day 1. A day that has begun doesn't.
      const from = game.at === 'role' ? 1 : game.trip.phase === 'over' || game.trip.phase === 'vote' ? 6 : ['morning', 'finished'].includes(game.at) && game.trip.phase === 'day' ? day : day + 1;
      assert.deepEqual(maps, [1, 2, 3, 4, 5].filter((n) => n >= from), `${game.at}, day ${day}`);
    }
});

test('the arrow only goes back to a screen of the same part of the day', () => {
  const from = (at: Step, phase = 'talk', day = 2) => back({ at, view: { phase, day, balance: { days: 5 } } } as Parameters<typeof back>[0]);
  assert.deepEqual([from('suspect'), from('verdict'), from('talk'), from('tricks')], ['talk', 'talk', 'headline', 'headline']);
  assert.deepEqual([from('talk', 'talk', 5), from('tricks', 'talk', 5)], ['last', 'last']);
  // A game saved before Table Talk had screens has no talk to go back to.
  assert.deepEqual([from('suspect', 'night'), from('verdict', 'vote', 5), from('tricks', 'night'), from('tricks', 'vote', 5)], ['headline', 'last', 'headline', 'last']);
  for (const at of ['role', 'energy', 'headline', 'last', 'early', 'errand', 'finished', 'morning', 'map', 'unmask', 'replay'] as const) assert.equal(from(at), undefined);
});

test("the page about the mole's tricks comes after the first Headline with a sabotage, until this phone has shown it, whatever you did", () => {
  for (let seed = 1; seed <= 300; seed++) {
    let knows = false;
    let game = newGame(LENA, seed, 1);
    let shown = 0;
    while (game.at !== 'again') {
      const was = game;
      const struck = was.trip.history.at(-1)?.strike;
      game = next(was, 0, { skip: was.pick === null, knows });
      if (game.at === 'tricks') {
        shown++;
        assert.ok(was.at === 'headline' || was.at === 'last');
        assert.ok(struck, `seed ${seed}`);
        assert.equal(was.trip.history.filter(({ strike }) => strike).length, 1, 'the first one');
        // It's saved and opened again like any other page, and goes on as if it hadn't been there.
        assert.deepEqual(unpack(pack({ version: 1, player: LENA, tricks: false, game })).game, game);
        assert.equal(back(seen(game)), was.at);
        assert.deepEqual(next(game, 0), next(was, 0, { skip: was.pick === null }));
        knows = true;
      } else if (was.at === 'headline' || was.at === 'last') assert.ok(knows || !struck);
    }
    assert.equal(shown, game.trip.history.some(({ strike }) => strike) ? 1 : 0);
  }
});

test('having seen that page is remembered apart from the game', () => {
  assert.equal(unpack(JSON.stringify({ version: 1, player: LENA, game: null })).tricks, false);
  for (const game of [null, newGame(LENA, 1, 1), { ...newGame(LENA, 1, 1), at: 'verdict' as Step }]) assert.equal(unpack(pack({ version: 1, player: LENA, game, tricks: true })).tricks, true);
  assert.equal(unpack(JSON.stringify({ version: 1, player: LENA, game: null, tricks: 'yes' })).tricks, false);
});

test('you always play as an innocent', () => {
  for (let seed = 1; seed <= 50; seed++) assert.notEqual(start(seed).trip.mole, 0);
  assert.equal(quickGame({ seed: 1, light: 1, ...LENA, role: 'mole' }).mole, 0);
});

/** Every game on the way, by step. */
const at = (games: Game[], step: Step) => games.filter((game) => game.at === step);
const yours = (game: Game) => seen(game).view.said.filter(({ seat, night }) => seat === 0 && night === game.trip.day);
const ALL_FIVE = [GOAL, GOAL, GOAL, GOAL, GOAL];

test('Table Talk comes every night, after the Headline and before Sole Suspect or the Verdict', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const { steps, games } = walk(seed, ALL_FIVE);
    assert.equal(at(games, 'talk').length, 5);
    assert.deepEqual(steps.filter((one) => ['headline', 'last', 'talk', 'suspect', 'verdict'].includes(one)), [...Array(4).fill(['headline', 'talk', 'suspect']).flat(), 'last', 'talk', 'verdict']);
    for (const game of at(games, 'talk')) assert.equal(game.trip.phase, 'talk');
    // The bots have had their say by the time the page opens, and it stays.
    assert.ok(at(games, 'talk').some((game) => seen(game).view.said.length));
  }
});

test('the arrow goes back from Sole Suspect to what was said, and from there to the Headline', () => {
  const { games } = walk(1, ALL_FIVE);
  const [talk, suspect, verdict] = [at(games, 'talk')[0]!, at(games, 'suspect')[0]!, at(games, 'verdict')[0]!];
  assert.equal(back(seen(suspect)), 'talk');
  assert.equal(back(seen(talk)), 'headline');
  assert.equal(back(seen(verdict)), 'talk');
  assert.equal(back(seen(at(games, 'talk').at(-1)!)), 'last');
  const again = next({ ...talk, at: 'headline' }, 5);
  assert.deepEqual(again.trip.said, talk.trip.said);
});

test('what you say is saved, is yours once a night, and can be skipped', () => {
  const talk = at(walk(1, ALL_FIVE).games, 'talk')[1]!;
  assert.equal(seen(talk).view.you.sayLeft, 1);
  const said = say(talk, { type: 'accuse', who: 1 }, null, 0);
  assert.deepEqual(yours(said).map(({ line }) => line), [{ type: 'accuse', who: 1 }]);
  assert.equal(seen(said).view.you.sayLeft, 0);
  // A second tap changes nothing.
  assert.equal(say(said, { type: 'trust', who: 1 }, null, 0), said);
  const save = { version: 1 as const, player: LENA, tricks: false, game: said };
  assert.deepEqual(unpack(pack(save)).game, said);
  assert.equal(next(said, 0).at, 'suspect');
  assert.equal(next(talk, 0).at, 'suspect');
});

test('on the last night you have three things to say, and then the vote', () => {
  let talk = at(walk(1, ALL_FIVE).games, 'talk').at(-1)!;
  assert.equal(seen(talk).view.you.sayLeft, 3);
  for (const who of [1, 2, 3]) talk = say(talk, { type: 'accuse', who }, null, 0);
  assert.equal(yours(talk).length, 3);
  assert.equal(seen(talk).view.you.sayLeft, 0);
  const verdict = next(talk, 0);
  assert.equal(verdict.at, 'verdict');
  assert.equal(next(verdict, 0, { skip: true }).trip.phase, 'over');
});

test('what is said to you can be answered once', () => {
  let found = 0;
  for (let seed = 1; seed <= 60 && !found; seed++) {
    for (const talk of at(walk(seed, ALL_FIVE).games, 'talk')) {
      const open = seen(talk).view.you.answer;
      if (!open) continue;
      found++;
      const answered = say(talk, open.lines[0]!, open.to, 0);
      assert.equal(yours(answered)[0]!.to, open.to);
      assert.notEqual(seen(answered).view.you.answer?.to, open.to);
    }
  }
  assert.ok(found);
});

// Made by the version from before Table Talk had screens: one game, saved during an evening, at the next day, and on the last night.
const BEFORE_SCREENS = JSON.parse(readFileSync(new URL('before-table-talk.json', import.meta.url), 'utf8')) as { end: string; saves: Record<string, Save> };
/** What was covered and lost, whom everyone suspected each night, and the votes. */
const summary = ({ history, seats }: Trip) => {
  const digits = (picks: (number | null)[] | null) => picks?.map((who) => who ?? '-').join('') ?? '';
  return [...history.map(({ covered, lost, suspects }) => `${covered}-${lost} ${digits(suspects)}`), digits(seats.map(({ vote }) => vote))].join(', ');
};

test('a game saved before Table Talk had screens goes on without that night\'s talk', () => {
  assert.deepEqual(Object.keys(BEFORE_SCREENS.saves), ['headline', 'before-suspect', 'suspect', 'energy', 'last', 'verdict']);
  for (const [name, save] of Object.entries(BEFORE_SCREENS.saves)) {
    let game = unpack(JSON.stringify(save)).game!;
    assert.deepEqual([game.at, game.trip], [save.game!.at, save.game!.trip], name);
    const { day, phase } = game.trip;
    const talked: number[] = [];
    while (game.at !== 'again') {
      if (game.at === 'talk') talked.push(game.trip.day);
      if (game.at === 'suspect' && game.trip.day === day && phase === 'night') assert.equal(back(seen(game)), 'headline', name);
      if (game.at === 'energy') game = choosePace(game, GOAL);
      game = next(game, 0, { skip: game.pick === null });
    }
    // A night that had already begun stays quiet. Every later one has its talk.
    assert.deepEqual(talked, [1, 2, 3, 4, 5].filter((one) => one > day || (one === day && phase === 'day')), name);
    if (name === 'last' || name === 'verdict') assert.equal(summary(game.trip), BEFORE_SCREENS.end, name);
  }
});

// A save from before the rules of Table Talk carries its own numbers.
const BEFORE_TALK = JSON.parse(readFileSync(new URL('before-talk.json', import.meta.url), 'utf8')) as { saves: Record<string, Save> };

test('a game saved before Table Talk\'s rules opens where it was and ends', () => {
  for (const [name, save] of Object.entries(BEFORE_TALK.saves)) {
    let game = unpack(JSON.stringify(save)).game!;
    assert.deepEqual([game.at, game.trip], [name, save.game!.trip]);
    while (game.at !== 'again') {
      if (game.at === 'energy') game = choosePace(game, GOAL);
      game = next(game, 0, { skip: game.pick === null });
    }
  }
});

// Made by the version from before your vote decided: one game on its last four pages, where you vote for the mole and the group names somebody else.
const BEFORE_ONE_VOTE = JSON.parse(readFileSync(new URL('before-one-vote.json', import.meta.url), 'utf8')) as { votes: number[]; named: number; spare: number; result: string; saves: Record<string, Save> };
const said = (parts: { text: string }[]) => parts.map(({ text }) => text).join('');

test("a game saved before your vote decided keeps everyone's votes, its words and its result, before the vote and after", () => {
  const { saves, ...end } = BEFORE_ONE_VOTE;
  assert.deepEqual(Object.keys(saves), ['last', 'verdict', 'unmask', 'replay']);
  for (const [at, save] of Object.entries(saves)) {
    let game = unpack(JSON.stringify(save)).game!;
    assert.deepEqual([game.at, game.trip], [at, save.game!.trip]);
    assert.equal(verdictAbout(seen(game).view), 'Whoever gets the most votes is named. A tie names nobody.');
    while (game.at !== 'again') game = next({ ...game, pick: end.votes[0]! }, 0);
    const { ending, players } = seen(game).view;
    const { votes, named, spare, result } = ending!;
    assert.deepEqual({ votes, named, spare, result }, end, at);
    assert.deepEqual([ending!.oneVote, votesTitle(ending!)], [false, 'Who voted for whom']);
    assert.equal(votes[0], ending!.mole);
    assert.equal(endingWords(ending!, players, 0).join(' '), `The mole wins You were ${-spare} km short, and you blamed ${players[named!]!.name}.`);
    assert.equal(replayVotes(ending!, players, 0).length, 3);
  }
});

test('the same last day in a new game: your vote alone wins it or loses it, and only yours is shown', () => {
  const { saves, spare } = BEFORE_ONE_VOTE;
  const old = unpack(JSON.stringify(saves.verdict)).game!;
  const { mole, players, balance } = old.trip;
  const today = { ...old, trip: { ...old.trip, balance: { ...balance, oneVote: start().trip.balance.oneVote! } } };
  assert.equal(verdictAbout(seen(today).view), "If you're innocent, your vote decides. If you're the mole, the most votes decide.");
  for (const pick of [1, 2, 3, 4, 5]) {
    const { ending } = seen(next({ ...today, pick }, 0)).view;
    const name = players[pick]!.name;
    const right = pick === mole;
    assert.deepEqual([ending!.named, ending!.result, votesTitle(ending!)], [pick, right ? 'named' : 'mole', 'Your vote']);
    assert.equal(endingWords(ending!, players, 0).join(' '), right ? "You win You didn't reach Rome, but you named the mole." : `The mole wins You were ${-spare} km short, and you blamed ${name}.`);
    assert.equal(said(yourVote(ending!, players)!.said), `You voted for ${name}`);
    assert.deepEqual(replayVotes(ending!, players, 0).map((one) => [one.seat, said(one.said)]), [[pick, `You voted for ${name}${right ? ', the mole' : ''}`]]);
  }
});

test('in Rome your vote decides only between a win and a perfect win', () => {
  let game = start();
  while (game.at !== 'verdict') game = next(game, 0, { skip: true });
  const near = { ...game, trip: { ...game.trip, balance: { ...game.trip.balance, rome: 100 } } };
  for (const pick of [1, 2, 3, 4, 5]) {
    const { ending, players } = seen(next({ ...near, pick }, 0)).view;
    assert.equal(endingWords(ending!, players, 0).join(' '), pick === game.trip.mole ? 'A perfect win You reached Rome and named the mole.' : 'You win You reached Rome, though you blamed the wrong player.');
  }
});

/** A first game as saved before it became the tutorial: no errands and no suspects. */
function oldFirst(seed: number, light: number): Game {
  const game = firstGame(LENA, seed, light);
  return { ...game, trip: engineFirstGame({ seed, light, ...LENA }) };
}
/** A whole first game. From day 1 you keep going and say so, unless the day is Slow. */
function playFirst(start: Game, paces: number[], knows = false) {
  let game = start;
  const steps: Step[] = [];
  while (game.at !== 'again') {
    assert.ok(steps.length < 80, steps.join(' '));
    steps.push(game.at);
    // Saving and opening it again changes nothing.
    assert.deepEqual(unpack(pack({ version: 1, player: LENA, game, tricks: knows })).game, game);
    assert.equal(canResume(game), true);
    if (game.at === 'energy') {
      game = choosePace(game, paces[game.trip.day - 1]!);
      if (game.pace !== EASY) game = chooseTurn(game, { move: 'stay', alibi: 'stay' });
    }
    if (game.at === 'verdict') game = { ...game, pick: 1 };
    game = nextStep(game, 0, { knows, skip: game.pick === null });
  }
  return { steps, game };
}

test('a new first game is the tutorial: the pages of a real game, Table Talk and all, without tricks', () => {
  for (const knows of [true, false]) {
    const { steps } = playFirst(firstGame(LENA, 5, 99), [GOAL, GOAL, GOAL, GOAL, GOAL], knows);
    assert.deepEqual(steps.slice(0, 9), ['role', 'map', 'energy', 'headline', 'errand', 'talk', 'suspect', 'morning', 'map']);
    assert.equal(steps.filter((one) => one === 'suspect').length, 4);
    assert.equal(steps.filter((one) => one === 'morning').length, 4);
    assert.equal(steps.filter((one) => one === 'talk').length, 5);
    assert.ok(!steps.includes('tricks'), steps.join(' '));
  }
  const start = firstGame(LENA, 5, 99);
  assert.equal(seen(start).tutorial, true);
  assert.equal(seen(newGame(LENA, 5, 99)).tutorial, false);
});

test('a tutorial saved before it had Table Talk, in the middle of a night, opens there and finishes', () => {
  for (const page of ['headline', 'errand', 'suspect'] as const) {
    let game = firstGame(LENA, 5, 99);
    while (game.at !== page) {
      if (game.at === 'energy') game = choosePace(game, EASY);
      game = next(game, 0, { skip: true });
    }
    // Then the night began at once, with no talk in it.
    const saved: Game = { ...game, trip: { ...game.trip, phase: 'night', said: [] } };
    assert.equal(canResume(saved), true);
    let on = unpack(pack({ version: 1, player: LENA, game: saved, tricks: false })).game!;
    on = next(on, 0, { skip: true });
    assert.notEqual(on.at, 'talk');
    assert.equal(playFirst(on, [EASY, EASY, EASY, EASY, EASY]).game.at, 'again');
  }
});

test('in the tutorial every choice is there from day 1, and you may lie', () => {
  let game = firstGame(LENA, 5, 99);
  while (game.at !== 'energy') game = nextStep(game, 0);
  game = choosePace(game, GOAL);
  assert.equal(nextStep(game, 0).at, 'energy');
  assert.equal(missing(game.turn), 'do');
  game = chooseTurn(game, { move: 'stay' });
  assert.equal(missing(game.turn), 'say');
  game = nextStep(chooseTurn(game, { alibi: 'slip' }), 0);
  assert.deepEqual([game.at, seen(game).view.days[0]!.lied > 0], ['headline', true]);
});

test('a first game saved without errands goes straight from page to page, and finishes', () => {
  assert.equal(seen(oldFirst(5, 99)).tutorial, false);
  const day = ['map', 'energy', 'headline'];
  const end = ['map', 'energy', 'last', 'verdict', 'loss', 'unmask', 'replay'];
  for (const paces of [[EXTRA, GOAL, GOAL, GOAL, GOAL], [EASY, EASY, EASY, GOAL, EASY]]) {
    for (const knows of [true, false]) assert.deepEqual(playFirst(oldFirst(5, 99), paces, knows).steps, ['role', ...day, ...day, ...day, ...day, ...end]);
  }
});

test('a finished guide is saved with the game', () => {
  const game = { ...firstGame(LENA, 5, 99), guides: ['pace' as const] };
  assert.deepEqual(unpack(pack({ version: 1, player: LENA, game, tricks: false })).game!.guides, ['pace']);
});

// Real saves, made by the last version with a page for the pace and another for your turn.
const TWO_PAGES = JSON.parse(readFileSync(new URL('before-one-page.json', import.meta.url), 'utf8')) as Record<string, Save>;

test('a game saved on either of the two old pages opens on the one page, with its choices, and goes on to the end', () => {
  assert.deepEqual(new Set(Object.values(TWO_PAGES).map(({ game }) => game!.at as string)), new Set(['energy', 'turn']));
  for (const [name, save] of Object.entries(TWO_PAGES)) {
    const old = unpack(JSON.stringify(save)).game!;
    assert.deepEqual(old, { ...save.game, at: 'energy' }, name);
    const { day } = old.trip;
    let game = next(old, 0);
    assert.equal(game.at, day === 5 ? 'last' : 'headline', name);
    const { move, alibi, follows } = game.trip.history.at(-1)!.deeds[0]!;
    const slow = old.pace === EASY;
    const slips = !slow && old.turn.follow.length > 0;
    assert.deepEqual([move, follows.map(({ who }) => who)], slips ? ['slip', old.turn.follow] : ['stay', []], name);
    if (!slow && old.turn.alibi) assert.equal(alibi, old.turn.alibi, name);
    for (let i = 0; game.at !== 'again'; i++) {
      assert.ok(i < 60, name);
      game = next(game, 0, { skip: game.pick === null });
    }
  }
});

test('Done sends the pace and the turn together', () => {
  const whole = chooseTurn(choosePace(evening('energy'), EXTRA), { move: 'slip', follow: [1, 2], alibi: 'stay' });
  const night = nextStep(whole, 0);
  const { tenths, move, alibi, follows } = night.trip.history[0]!.deeds[0]!;
  assert.deepEqual([tenths, move, alibi, follows.map(({ who }) => who)], [EXTRA, 'slip', 'stay', [1, 2]]);
  // Nothing chosen on the day's page is known to the rules before that.
  assert.deepEqual(whole.trip, evening('energy').trip);
  assert.equal(night.at, 'headline');
});

test('the last day has a page for what the mole took, only after a sabotage that day', () => {
  const { games } = walk(1, [GOAL, EASY, GOAL, GOAL, GOAL]);
  const atVerdict = games.find((game) => game.at === 'verdict')!;
  for (const [strike, pages] of [
    [{ strength: 'half', row: 'sabotage', trail: null }, ['loss', 'unmask', 'replay']],
    [{ strength: 'all', row: 'sabotage', trail: null }, ['loss', 'unmask', 'replay']],
    [null, ['unmask', 'replay']],
  ] as const) {
    let game = structuredClone(atVerdict);
    Object.assign(game.trip.history.at(-1)!, { covered: 800, lost: strike ? (strike.strength === 'all' ? 800 : 400) : 0, strike });
    const seen: Step[] = [];
    while (game.at !== 'replay') {
      game = next(game, 0, { skip: game.pick === null });
      seen.push(game.at);
    }
    assert.deepEqual(seen, pages);
  }
});

test("a Slow day drops the mole's choice, and it doesn't come back with another pace", () => {
  const chosen = chooseTurn(choosePace(newGame({ name: 'Lena', shoe: 'rufus' }, 11, 5), GOAL), { row: 'falseTrail', trail: 2 });
  assert.deepEqual([chosen.turn.row, chosen.turn.trail], ['falseTrail', 2]);
  const slow = choosePace(chosen, EASY);
  assert.deepEqual([slow.turn.row, slow.turn.trail], ['nothing', null]);
  const back = choosePace(slow, GOAL);
  assert.deepEqual([back.turn.row, back.turn.trail], ['nothing', null]);
  assert.deepEqual([chooseTurn(slow, { row: 'sabotage' }).turn.row], ['nothing']);
});

test('only a False Trail keeps a player to frame', () => {
  const chosen = chooseTurn(choosePace(newGame({ name: 'Lena', shoe: 'rufus' }, 11, 5), GOAL), { row: 'falseTrail', trail: 2 });
  assert.equal(chooseTurn(chosen, { row: 'sabotage' }).turn.trail, null);
});

test('only a phone that never started a game is marked new: a save without the mark has played', () => {
  assert.equal(unpack(null).newcomer, true);
  assert.equal(unpack(JSON.stringify({ version: 1, player: LENA, game: null, tricks: false })).newcomer, undefined);
  assert.equal(unpack(pack({ ...EMPTY, player: LENA })).newcomer, true);
});
