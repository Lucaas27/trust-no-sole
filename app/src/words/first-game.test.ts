// The first game: what each day shows, its one teaching line, and Your notes. The words are the approved ones.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { EASY, EXTRA, GOAL, type Seat } from '@trust-no-sole/engine';

import { choosePace, chooseTurn, firstGame, newGame, next, seen, type Game, type Step } from '../game/flow.ts';
import { lessons, notesOf, shows } from './first-game.ts';

const LENA = { name: 'Lena', shoe: 'rufus' } as const;
type Day = { pace: number; spy?: number[]; lie?: boolean };
/** Plays to the last Verdict. `spy` are parts: 0 is the mole, then the script's others in order. */
export function firstGames(days: readonly Day[], seed = 3): Game[] {
  let game: Game = firstGame(LENA, seed, 9);
  const games = [game];
  while (game.at !== 'verdict') {
    const { pace, spy = [], lie } = days[game.trip.day - 1]!;
    if (game.at === 'energy') game = choosePace(game, pace);
    if (game.at === 'turn') {
      const move = spy.length ? 'slip' : 'stay';
      game = chooseTurn(game, { move });
      game = chooseTurn(game, { follow: spy.map((part) => game.trip.parts![part]!), ...(game.trip.day > 2 && { alibi: lie ? (move === 'slip' ? 'stay' : 'slip') : move }) });
    }
    game = next(game, 0);
    games.push(game);
  }
  return games;
}
const drawn: Day[] = [{ pace: EXTRA }, { pace: GOAL, spy: [1] }, { pace: GOAL, spy: [4] }, { pace: GOAL, spy: [3] }, { pace: EXTRA, spy: [0, 3] }];
const at = (games: Game[], step: Step, day: number) => seen(games.find((one) => one.at === step && one.trip.day === day)!);
const line = (one: { bold: string; text: string } | null) => one && `${one.bold} ${one.text}`;

test('each part comes in on its day, and an ordinary game has them all from day 1', () => {
  const games = firstGames(drawn);
  const on = (day: number) => shows(at(games, 'energy', day).view);
  assert.deepEqual(on(1), { spying: false, saying: false, sabotage: false, vote: false, rest: false, notes: false });
  assert.deepEqual(on(2), { spying: true, saying: false, sabotage: false, vote: false, rest: false, notes: false });
  assert.deepEqual(on(3), { spying: true, saying: true, sabotage: false, vote: false, rest: false, notes: true });
  assert.deepEqual(on(4), { spying: true, saying: true, sabotage: true, vote: false, rest: false, notes: true });
  assert.deepEqual(on(5), { spying: true, saying: true, sabotage: true, vote: true, rest: false, notes: true });
  // Your notes comes with the first Headline that has something to keep.
  assert.deepEqual([1, 2].map((day) => shows(at(games, 'headline', day).view).notes), [false, true]);
  assert.deepEqual(shows(seen(newGame(LENA, 3, 9)).view), { spying: true, saying: true, sabotage: true, vote: true, rest: true, notes: true });
});

test('one line teaches each day, in the approved words, and an ordinary game has none', () => {
  const games = firstGames(drawn);
  const said = (step: Step, day: number) => lessons(at(games, step, day).view);
  assert.equal(line(said('energy', 1).pace), "New: your pace. You have 7 soles for all five days, so you can't go Fast every day.");
  assert.equal(line(said('turn', 2).spying), 'New: spying. The mole has to slip away to cause trouble. Spy on a player to find out if they slipped away.');
  assert.equal(line(said('turn', 3).saying), 'New: what you say. Tonight everyone says if they stayed or slipped away. Anyone can lie, even you.');
  assert.equal(line(said('headline', 4).news), "New: sabotage. One of the 3 who slipped away did it. Anyone who stayed isn't the mole.");
  assert.equal(line(said('verdict', 5).vote), "New: your vote. Your vote decides. Name the mole and you win, even if you don't reach Rome.");
  const counts = games.filter(({ at: step }) => ['energy', 'turn', 'headline', 'last', 'verdict'].includes(step)).map((one) => {
    const all = lessons(seen(one).view);
    const here = one.at === 'energy' ? [all.pace] : one.at === 'turn' ? [all.spying, all.saying] : one.at === 'verdict' ? [all.vote] : [all.news];
    return here.filter(Boolean).length;
  });
  assert.equal(counts.reduce((a, b) => a + b), 5);
  const ordinary = lessons(seen(newGame(LENA, 3, 9)).view);
  assert.deepEqual(Object.values(ordinary).filter(Boolean), []);
});

test('the number after the sabotage is 2 if you stayed', () => {
  const games = firstGames([{ pace: EXTRA }, { pace: GOAL }, { pace: GOAL }, { pace: GOAL }, { pace: EXTRA }]);
  assert.match(line(lessons(at(games, 'headline', 4).view).news)!, /^New: sabotage\. One of the 2 who slipped away did it\./);
});

test('going Slow moves the lessons: spying waits for the next Your turn, and lying goes to the Headline', () => {
  const slow = (...days: number[]) => firstGames(drawn.map((one, i) => (days.includes(i + 1) ? { pace: EASY } : one)));
  const turn = (games: Game[], day: number) => {
    const { spying, saying } = lessons(at(games, 'turn', day).view);
    return [!!spying, !!saying];
  };
  const people = 'New: what people say. Anyone can lie. The Headline counts the lies, but not who told them.';
  const second = slow(2);
  assert.deepEqual([turn(second, 3), turn(second, 4)], [[true, true], [false, false]]);
  assert.equal(lessons(at(second, 'headline', 3).view).news, null);
  const third = slow(3);
  assert.equal(line(lessons(at(third, 'headline', 3).view).news), people);
  assert.deepEqual([turn(third, 2), turn(third, 4)], [[true, false], [false, false]]);
  const both = slow(2, 3);
  assert.equal(line(lessons(at(both, 'headline', 3).view).news), people);
  assert.deepEqual([turn(both, 4), turn(both, 5)], [[true, false], [false, false]]);
  assert.deepEqual(turn(slow(2, 3, 4), 5), [true, false]);
});

const notes = (games: Game[], step: Step, day: number) => {
  const { view } = at(games, step, day);
  const name = (part: Seat) => view.players[games[0]!.trip.parts![part]!]!.name;
  return { ...notesOf(view), name };
};

test('Your notes say what you saw, and from day 4 what it proves', () => {
  const games = firstGames(drawn);
  const second = notes(games, 'headline', 2);
  const { name } = second;
  assert.deepEqual([second.box, second.saw, second.none], [null, [{ day: 2, lines: [`${name(1)} slipped away`] }], null]);
  assert.deepEqual(notes(games, 'headline', 3).saw.at(-1), { day: 3, lines: [`${name(4)} stayed`] });
  const fourth = notes(games, 'headline', 4);
  assert.equal(fourth.box!.bold, 'Only two players could be the mole.');
  assert.match(fourth.box!.text, /^Nobody lied on day 4, so \w+, \w+ and \w+ really stayed, while the mole slipped away\.$/);
  for (const part of [1, 2, 4]) assert.ok(fourth.box!.text.includes(name(part)));
  assert.deepEqual(fourth.saw.at(-1), { day: 4, lines: [`${name(3)} slipped away. Could be the mole`] });
  const last = notes(games, 'verdict', 5);
  assert.deepEqual(last.box, { bold: 'Only one player could be the mole.', text: 'Nobody else fits the numbers and what you saw. You can work out who.' });
  assert.deepEqual(new Set(last.saw.at(-1)!.lines), new Set([`${name(0)} slipped away, but said stayed`, `${name(3)} stayed. Can't be the mole`]));
});

test('with nobody spied on, Your notes say so, and only suggest it while there are days left', () => {
  const games = firstGames([{ pace: EXTRA }, { pace: GOAL }, { pace: GOAL }, { pace: GOAL }, { pace: EASY }]);
  for (const day of [2, 3, 4]) assert.equal(notes(games, 'headline', day).none, "You didn't spy on anyone. Slip away one day to spy on someone.");
  assert.equal(notes(games, 'last', 5).none, "You didn't spy on anyone.");
  assert.ok(notes(games, 'last', 5).box);
});

test('whatever you do, Your notes never speak of a trick, and the box never waits for one', () => {
  const choices: Day[] = [{ pace: EASY }, { pace: GOAL }, ...[0, 1, 2, 3, 4].flatMap((part) => [{ pace: GOAL, spy: [part] }, { pace: GOAL, spy: [part], lie: true }]), { pace: GOAL, lie: true }];
  for (const third of choices) for (const fourth of choices) for (const fifth of choices) {
    const games = firstGames([{ pace: EASY }, { pace: GOAL, spy: [0] }, third, fourth, fifth]);
    for (const one of games.filter(({ at: step, trip }) => trip.day > 1 && ['headline', 'last', 'verdict'].includes(step))) {
      const { view } = seen(one);
      const { box, saw } = notesOf(view);
      const all = [box?.bold, box?.text, ...saw.flatMap(({ lines }) => lines)].join('\n');
      assert.doesNotMatch(all, /trick|framed|unless|really slipped|undefined|others may not/);
      assert.equal(box !== null, view.day >= 4);
      assert.doesNotMatch(view.day < 4 ? all : '', /mole|sabotage/);
    }
  }
});
