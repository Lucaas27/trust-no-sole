import assert from 'node:assert/strict';
import { test } from 'node:test';

import { balances } from './balance.ts';
import { certain } from './certain.ts';
import { playThrough, type Player } from './random-games.ts';
import { suspicions } from './suspicion.ts';
import type { Action, Move, Seat, Trip, View } from './types.ts';
import { viewFor } from './view.ts';

type Mine = { did?: Move; saw?: [Seat, Move][] };
/** One day as it's told: how many slipped away and lied, who said they slipped away, and what you did. */
const day = (slippedAway: number, lied: number, slips: Seat[], struck = false, { did = 'stay', saw = [] }: Mine = {}) => ({ slippedAway, lied, slips, struck, did, saw });
const view = (days: ReturnType<typeof day>[], mole = false, players = 6) =>
  ({
    seat: 0,
    players: Array.from({ length: players }, (_, i) => ({ name: `${i}` })),
    balance: balances.quick,
    days: days.map(({ slippedAway, lied, slips, struck }, i) => ({ day: i + 1, slippedAway, lied, sabotage: struck ? 'half' : 'none', alibis: Array.from({ length: players }, (_, seat) => (slips.includes(seat) ? 'slip' : 'stay')) })),
    you: { mole, days: days.map(({ did, saw }, i) => ({ day: i + 1, move: did, saw: saw.map(([who, one]) => ({ who, saw: one })) })) },
  }) as unknown as View;
const reasons = (seen: View) => certain(seen).ruledOut.map(({ who, reason }) => [who, reason.kind]);

test('nothing is certain before the first sabotage', () => {
  const { could, ruledOut, sightings } = certain(view([day(2, 1, [0], false, { did: 'slip', saw: [[3, 'slip']] })]));
  assert.deepEqual([could, ruledOut], [[1, 2, 3, 4, 5], []]);
  assert.deepEqual(sightings, [{ day: 1, who: 3, saw: 'slip', said: 'stay', means: 'plain', trick: false }]);
});

test('each reason why somebody can\'t be the mole', () => {
  // The numbers alone, in each of their three ways.
  assert.deepEqual(certain(view([day(3, 0, [1, 3, 4], true)])).ruledOut, [{ who: [2, 5], reason: { kind: 'numbers', day: 1, why: 'none', said: 3, slippedAway: 3 } }]);
  assert.deepEqual(certain(view([day(2, 1, [1, 2, 3], true)])).ruledOut, [{ who: [4, 5], reason: { kind: 'numbers', day: 1, why: 'count', said: 3, slippedAway: 2 } }]);
  assert.deepEqual(certain(view([day(1, 2, [1], true)])).ruledOut, [{ who: [1], reason: { kind: 'numbers', day: 1, why: 'all', said: 1, slippedAway: 1 } }]);
  // You were the only one who lied.
  assert.deepEqual(reasons(view([day(3, 1, [3, 4], true, { did: 'slip', saw: [[3, 'slip']] })])), [[[1, 2, 5], 'yourLie']]);
  // Two slipped away and you were one. What you saw leaves one trick at most.
  assert.deepEqual(certain(view([day(2, 1, [0], true, { did: 'slip', saw: [[4, 'slip'], [5, 'slip']] })])).ruledOut, [{ who: [1, 2, 3], reason: { kind: 'oneOfTwo', day: 1, slips: [4, 5] } }]);
  assert.deepEqual(certain(view([day(2, 1, [0], true, { did: 'slip', saw: [[2, 'stay'], [4, 'slip']] })])).ruledOut, [{ who: [2], reason: { kind: 'bothFake', day: 1, slip: 4 } }]);
  // A Cover Story works once.
  const twice = day(3, 1, [0, 5], true, { did: 'slip', saw: [[1, 'stay']] });
  assert.deepEqual(certain(view([twice, day(0, 0, []), twice])).ruledOut, [{ who: [1], reason: { kind: 'twice', day: 3, days: [1, 3] } }]);
});

test('what each sighting is worth', () => {
  const means = (seen: View) => certain(seen).sightings.map(({ means: one, trick }) => [one, trick]);
  // Two slipped away and one was you: whoever you saw leave is the mole, or was framed.
  assert.deepEqual(means(view([day(2, 1, [0], true, { did: 'slip', saw: [[2, 'stay'], [4, 'slip']] })])), [['cant', false], ['either', true]]);
  assert.deepEqual(means(view([day(3, 1, [0, 5], true, { did: 'slip', saw: [[1, 'stay']] })])), [['stay', true]]);
  assert.deepEqual(means(view([day(3, 1, [0, 5], true, { did: 'slip', saw: [[1, 'slip']] })])), [['slip', true]]);
  // Everyone who said so really did.
  assert.deepEqual(means(view([day(3, 0, [0, 1, 2], true, { did: 'slip', saw: [[1, 'slip']] })])), [['sure', false]]);
});

test('with one player left it says that, and nothing about any sighting that would name them', () => {
  const seen = view([day(2, 1, [0], true, { did: 'slip', saw: [[4, 'slip']] }), day(2, 1, [0], true, { did: 'slip', saw: [[4, 'slip']] })]);
  const { could, sightings, bySight } = certain(seen);
  assert.deepEqual([could, bySight], [[4], true]);
  assert.deepEqual(sightings.map(({ means, trick }) => [means, trick]), [['bare', true], ['bare', true]]);
});

test('for the mole only what everybody was told counts, and no sighting means anything', () => {
  const seen = view([day(2, 1, [0], true, { did: 'slip', saw: [[4, 'slip'], [5, 'slip']] }), day(3, 0, [0, 3, 4], true, { did: 'slip', saw: [[3, 'slip']] })], true);
  assert.deepEqual(reasons(seen), [[[1, 2, 5], 'numbers']]);
  assert.ok(certain(seen).sightings.every(({ means, trick }) => means === 'plain' && !trick));
});

/** Every possible story, tried one at a time and as plainly as possible. For each sighting: could it be fake, and could an innocent player really have slipped away? */
function everyStory({ seat, players, days, you }: View) {
  const n = players.length;
  const could: Seat[] = [];
  const facts: Record<string, { fake: boolean; honest: boolean }> = {};
  for (let mole = 0; mole < n; mole++) {
    if (mole === seat) continue;
    /** For each struck day, each trick with the truth about whom you saw. */
    const options = days.flatMap(({ day: on, sabotage, alibis, slippedAway, lied }, i) => {
      if (sabotage === 'none') return [];
      const mine = you.days[i]!;
      const found = new Map<string, { on: number; trick: string; truth: { who: Seat; saw: Move; really: Move }[] }>();
      for (let mask = 0; mask < 2 ** n; mask++) {
        const moves = players.map((_, who): Move => (Math.floor(mask / 2 ** who) % 2 ? 'slip' : 'stay'));
        if (moves[mole] !== 'slip' || moves[seat] !== mine.move) continue;
        if (moves.filter((move) => move === 'slip').length !== slippedAway || moves.filter((move, who) => move !== alibis[who]).length !== lied) continue;
        for (const [trick, framed] of [['none', null], ['cover', null], ...players.map((_, who) => ['trail', who] as const).filter(([, who]) => who !== mole)] as [string, Seat | null][]) {
          const looks = (who: Seat): Move => (framed === who ? 'slip' : trick === 'cover' && who === mole ? 'stay' : moves[who]!);
          if (mine.saw.some(({ who, saw }) => looks(who) !== saw)) continue;
          const truth = mine.saw.map(({ who, saw }) => ({ who, saw, really: moves[who]! }));
          found.set(JSON.stringify([trick, truth]), { on, trick, truth });
        }
      }
      return [[...found.values()]];
    });
    const tell = (i: number, story: (typeof options)[number]) => {
      if (['cover', 'trail'].some((trick) => story.filter((one) => one.trick === trick).length > 1)) return;
      if (i < options.length) return options[i]!.forEach((one) => tell(i + 1, [...story, one]));
      if (!could.includes(mole)) could.push(mole);
      for (const { on, truth } of story)
        for (const { who, saw, really } of truth) {
          const fact = (facts[`${on} ${who}`] ??= { fake: false, honest: false });
          if (really !== saw) fact.fake = true;
          else if (who !== mole) fact.honest = true;
        }
    };
    tell(0, []);
  }
  return { could, facts };
}

/** Always spies, first on whoever could still be the mole. It finds out more than anybody else. */
const spyDaily = (seen: View): Action[] => {
  const { you, balance, day: now, light, days, players } = seen;
  const tenths = you.energy! > balance.days - now + 1 ? 20 : you.energy! > 0 ? 10 : 5;
  const { could } = certain(seen);
  const how = suspicions(seen, 1 + light);
  const follow = players.map((_, who) => who).filter((who) => who).sort((a, b) => Number(could.includes(b)) - Number(could.includes(a)) || how[b]! - how[a]!).slice(0, tenths / 10);
  if (tenths === 5) return [{ type: 'pace', seat: 0, tenths }, { type: 'done', seat: 0 }];
  return [{ type: 'pace', seat: 0, tenths }, { type: 'turn', seat: 0, turn: { move: 'slip', follow, alibi: days.length % 2 ? 'stay' : 'slip', row: 'nothing', trail: null, free: false } }, { type: 'done', seat: 0 }];
};

/** Every statement of a whole game, after each Headline, against what really happened. */
function check(trip: Trip, seat: Seat, seen: Record<string, number>, brute: boolean) {
  const full = viewFor(trip, seat);
  const count = (what: string) => (seen[what] = (seen[what] ?? 0) + 1);
  const truth = (on: number, who: Seat) => trip.history[on - 1]!.deeds[who]!.move;
  for (let n = 1; n <= full.days.length; n++) {
    const now: View = { ...full, days: full.days.slice(0, n), you: { ...full.you, days: full.you.days.slice(0, n) } };
    const { could, ruledOut, sightings } = certain(now);
    const what = `game ${trip.seed}, ${trip.players.length} players, day ${n}`;
    assert.ok(could.includes(trip.mole), what);
    assert.deepEqual([...could, ...ruledOut.flatMap(({ who }) => who), seat].sort(), trip.players.map((_, who) => who), what);
    count(`${trip.players.length} players`);
    if (could.length < 3) count(`${could.length} left`);
    for (const { who, reason } of ruledOut) {
      count(reason.kind);
      const { slippedAway, lied, alibis } = now.days[reason.day - 1]!;
      const mine = now.you.days[reason.day - 1]!;
      if (reason.kind === 'numbers' || reason.kind === 'yourLie') for (const one of who) assert.equal(truth(reason.day, one), 'stay', what);
      if (reason.kind === 'yourLie') assert.ok(lied === 1 && mine.move !== alibis[seat], what);
      if (reason.kind === 'oneOfTwo') assert.ok(slippedAway === 2 && mine.move === 'slip' && reason.slips.includes(trip.mole), what);
      if (reason.kind === 'bothFake') assert.ok(slippedAway === 2 && mine.move === 'slip' && who.length === 1, what);
    }
    for (const { day: on, who, saw, said, means, trick } of sightings) {
      count(means);
      const really = truth(on, who);
      assert.equal(said, now.days[on - 1]!.alibis[who]);
      if (!trick) assert.equal(really, saw, what);
      if (means === 'cant') assert.notEqual(who, trip.mole, what);
      // "Not the mole, unless it was a trick"
      if (means === 'stay' && really === saw) assert.notEqual(who, trip.mole, what);
      // "Is the mole, or was framed by a trick"
      if (means === 'either') assert.ok(who === trip.mole || really !== saw, what);
    }
    if (!brute || !now.days.some(({ sabotage }) => sabotage !== 'none')) continue;
    count('compared');
    const { could: all, facts } = everyStory(now);
    assert.deepEqual(could, all, what);
    for (const { day: on, who, saw, means, trick } of sightings) {
      if (means === 'plain' || means === 'bare') continue;
      const { fake, honest } = facts[`${on} ${who}`]!;
      const right = !could.includes(who) ? 'cant' : saw === 'stay' ? 'stay' : !fake ? 'sure' : honest ? 'slip' : 'either';
      assert.deepEqual([means, trick], [right, right === 'stay' || fake], what);
    }
  }
}

test('over thousands of simulated games it never rules out the mole and never says anything false, and it finds what trying every story finds', () => {
  const seen: Record<string, number> = {};
  for (let seed = 0; seed < 10000; seed++) {
    const cast = 4 + (seed % 5);
    const how = (['chance', 'bot', 'spy'] as const)[Math.floor(seed / 5) % 3]!;
    const { trip } = playThrough(seed, (how === 'chance' ? how : 'bot') as Player, { role: 'innocent', talk: false, cast, others: Math.floor(seed / 15) % 2 ? 'chance' : 'bot', days: how === 'spy' ? spyDaily : null });
    for (const { strike } of trip.history) if (strike) seen[strike.row] = (seen[strike.row] ?? 0) + 1;
    check(trip, 0, seen, seed % 8 < 2);
  }
  for (const what of ['4 players', '5 players', '6 players', '7 players', '8 players', 'falseTrail', 'coverStory', 'compared', '1 left', '2 left', 'numbers', 'yourLie', 'yourDay', 'oneOfTwo', 'bothFake', 'sawDay', 'twice', 'all', 'cant', 'stay', 'sure', 'slip', 'either', 'bare']) assert.ok(seen[what]! > 20, `${what}: ${JSON.stringify(seen)}`);
});
