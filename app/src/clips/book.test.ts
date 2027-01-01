import assert from 'node:assert/strict';
import { test } from 'node:test';

import { barFrame, bridgeMove, headlineFrame, headlineLayers, lightOrder, ROLE_WAITS_AT, UNMASK_SECONDS, UNMASK_STILLS } from '@trust-no-sole/art';
import { EASY, EXTRA, GOAL, quickGame, viewFor, type Trip } from '@trust-no-sole/engine';

import clips from '../../../design/handoff/clips.json' with { type: 'json' };
import { choosePace, chooseTurn, newGame, next, type Game } from '../game/flow.ts';
import { roadToday } from '../words/road.ts';
import { BUZZ_MS, headlineClip, roleClip, roleCues, slipClip, unmaskClip, type Clip } from './book.ts';

const LENA = { name: 'Lena', shoe: 'rufus' } as const;
const SEATS = [0, 1, 2, 3, 4, 5];
const listed = (id: string) => clips.clips.find((one) => one.id === id)!;

/** Every trip on the way through a game, when a Headline or the ending shows. */
function trips(seed: number, role: 'innocent' | 'mole') {
  let game: Game = { ...newGame(LENA, seed, 5), trip: quickGame({ seed, light: 5, ...LENA, role }) };
  const found: Trip[] = [];
  while (game.at !== 'again') {
    if (game.at === 'energy') game = choosePace(game, game.trip.day === 2 ? EASY : seed % 2 || game.trip.day > 3 ? GOAL : EXTRA);
    if (game.at === 'energy') game = chooseTurn(game, seed % 3 ? { move: 'slip', follow: [1], alibi: 'stay', row: game.trip.day < 4 ? 'sabotage' : 'nothing' } : { move: 'stay', alibi: 'stay' });
    game = next(game, 0, game.pick === null);
    if (game.at === 'headline' || game.at === 'last' || game.at === 'unmask') found.push(game.trip);
  }
  return found;
}

test('each clip has the length and still pictures of the approved list', () => {
  const all: [string, Clip][] = [['slip', slipClip], ['headline', headlineClip({ sabotage: 'none' })], ['headline', headlineClip({ sabotage: 'half' })], ['unmask', unmaskClip({ spare: 0 })], ['unmask', unmaskClip({ spare: -20 })]];
  for (const [id, clip] of all) {
    assert.equal(clip.seconds, listed(id).seconds);
    assert.deepEqual(clip.stills, listed(id).short);
    assert.equal(clip.stills.at(-1)!.at, clip.seconds);
  }
  assert.equal(roleClip.seconds, ROLE_WAITS_AT);
  assert.equal(roleClip.stills.at(-1)!.at, ROLE_WAITS_AT);
  assert.equal(unmaskClip({ spare: 0 }).seconds, UNMASK_SECONDS);
  assert.deepEqual(unmaskClip({ spare: 0 }).stills.map(({ at }) => at), UNMASK_STILLS.map(([at]) => at));
});

test('every cue is in order, inside its clip and one of the five vibrations', () => {
  for (const { cues, seconds } of [slipClip, roleClip, headlineClip({ sabotage: 'none' }), headlineClip({ sabotage: 'all' }), unmaskClip({ spare: 0 }), unmaskClip({ spare: -20 })]) {
    assert.ok(cues.length > 0);
    cues.forEach(({ at, buzz }, i) => assert.ok(at > (cues[i - 1]?.at ?? 0) && at <= seconds && BUZZ_MS[buzz] > 0, `${buzz} at ${at}`));
  }
  for (const step of ['holding', 'open', 'closed'] as const) assert.ok(roleCues(step).length > 0);
});

test('whoever holds the phone, mole or not, a clip has the same length, vibration and picture', () => {
  let struck = 0;
  let quiet = 0;
  for (let seed = 1; seed <= 40; seed++) {
    for (const role of ['innocent', 'mole'] as const) {
      for (const trip of trips(seed, role)) {
        const pictures = SEATS.map((seat) => {
          const view = viewFor(trip, seat);
          const shoes = view.players.map(({ shoe }) => shoe);
          if (view.ending) return { clip: unmaskClip(view.ending), order: lightOrder(view.light, view.ending.mole, 6) };
          const today = view.days.at(-1)!;
          const blown = today.sabotage !== 'none';
          if (blown) struck++;
          else quiet++;
          return {
            clip: headlineClip(today),
            layers: headlineLayers(390, 844, shoes, view.days.at(-2)?.left ?? view.balance.rome, view.balance.rome, view.phase === 'vote'),
            frames: [1, 3, 5.9, 7].map((t) => headlineFrame(t, { w: 390, h: 844, struck: blown, bridge: bridgeMove(390, 169, false), rise: [420, 370, 300] })),
            road: roadToday(view),
            bar: [1, 3, 5.9, 7].map((t) => barFrame(t, { w: 350, high: 16, rome: view.balance.rome, ...roadToday(view) }, { from: view.days.at(-2)?.left ?? view.balance.rome, covered: today.covered, lost: today.lost ?? 0 })),
          };
        });
        for (const one of pictures) assert.deepEqual(one, pictures[0]);
      }
    }
  }
  assert.ok(struck > 300 && quiet > 300);
});

test('how much was lost never changes the vibration, and the last day does not either', () => {
  assert.equal(headlineClip({ sabotage: 'half' }), headlineClip({ sabotage: 'all' }));
  assert.equal(headlineClip({ sabotage: 'hidden' }), headlineClip({ sabotage: 'all' }));
});

test('a Headline that leaves something out does not vibrate for it either', () => {
  const at = (parts: Parameters<typeof headlineClip>[1], sabotage: 'none' | 'all' = 'none') => headlineClip({ sabotage }, parts).cues.map((cue) => cue.at);
  const all = at(undefined);
  assert.deepEqual(at({ spying: true, saying: true, sabotage: true }), all);
  // Day 1 has only the distance, day 2 also how many slipped away, and day 3 everything but the box.
  assert.deepEqual(at({ spying: false, saying: false, sabotage: false }), all.filter((t) => t < 3.5 || t === 5));
  assert.deepEqual(at({ spying: true, saying: false, sabotage: false }), all.filter((t) => t < 4 || t === 5));
  assert.deepEqual(at({ spying: true, saying: true, sabotage: false }), all.filter((t) => t !== 5.8));
  assert.deepEqual(at({ spying: true, saying: true, sabotage: true }, 'all'), at(undefined, 'all'));
});
