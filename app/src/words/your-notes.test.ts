import assert from 'node:assert/strict';
import { test } from 'node:test';

import { viewFor, type Move, type View } from '@trust-no-sole/engine';

import { playThrough } from '../../../packages/engine/src/random-games.ts';
import { A_TRICK, placeBoxes, whatEveryoneSaid, yourDays, type Line } from './your-notes.ts';

const NAMES = ['Lena', 'Otto', 'Duchess', 'Magda', 'Juno', 'Bramble'];
type Mine = { did?: Move; by?: boolean; saw?: [number, Move][] };
/** One day: how many slipped away and lied, who said they slipped away, and what you did. */
const day = (n: number, slippedAway: number, lied: number, slips: number[], struck = false, { did = 'stay', by = false, saw = [] }: Mine = {}) => ({
  open: { day: n, slippedAway, lied, sabotage: struck ? (n === 5 ? 'hidden' : 'half') : 'none', alibis: NAMES.map((_, seat) => (slips.includes(seat) ? 'slip' : 'stay')) },
  mine: { day: n, move: did, followed: by, saw: saw.map(([who, one]) => ({ who, saw: one })) },
});
/** The game in the approved pictures. */
const GAME = [
  day(1, 0, 0, []),
  day(2, 3, 1, [0, 4], false, { did: 'slip', saw: [[1, 'slip']] }),
  day(3, 3, 0, [1, 3, 4], true, { by: true }),
  day(4, 1, 1, [], false, { did: 'slip', saw: [[3, 'stay'], [5, 'stay']] }),
  day(5, 3, 1, [2, 3], true, { did: 'slip', by: true, saw: [[4, 'stay'], [1, 'stay']] }),
];
const view = (days: typeof GAME, mole = false) => ({ seat: 0, players: NAMES.map((name) => ({ name })), balance: { days: 5 }, days: days.map(({ open }) => open), you: { mole, days: days.map(({ mine }) => mine) } }) as unknown as View;
const flat = ({ text, trick, end }: Line) => `${text}${trick ? A_TRICK : ''}${end}`;

test('the first tab on day 3 and on the last day, as approved', () => {
  const third = whatEveryoneSaid(view(GAME.slice(0, 3)));
  assert.deepEqual([third.title, third.text], ['Could be the mole', 'The mole slipped away on day 3.']);
  assert.deepEqual(third.rows.map(({ name }) => name), ['Otto', 'Magda', 'Juno']);
  assert.deepEqual(third.rows[0]!.squares.map(({ day: n, said, clash }) => [n, said, clash]), [[1, 'stay', null], [2, 'stay', 'slip'], [3, 'slip', null]]);
  assert.deepEqual(third.saw, []);
  const last = whatEveryoneSaid(view(GAME));
  assert.equal(last.text, 'The mole slipped away on days 3 and 5.');
  assert.deepEqual(last.days, [1, 2, 3, 4, 5].map((n) => ({ day: n, sabotage: n === 3 || n === 5 })));
  assert.deepEqual(last.saw.map(flat), ['Day 4: you saw Magda and Bramble stay.', 'Day 5: you saw Juno and Otto stay, or a trick.']);
  for (const { ruledOut } of [third, last]) {
    assert.deepEqual([ruledOut!.title, ruledOut!.text], ["Can't be the mole", "Nobody lied on day 3, so they really stayed. Tricks can't change the Headline."]);
    assert.deepEqual(ruledOut!.rows.map(({ name }) => name), ['Duchess', 'Bramble']);
  }
});

test('every square is a whole sentence for a screen reader', () => {
  const [otto, magda] = whatEveryoneSaid(view(GAME)).rows;
  assert.equal(otto!.squares[1]!.spoken, 'Otto, day 2, said they stayed. You saw: slipped away.');
  assert.equal(otto!.squares[2]!.spoken, 'Otto, day 3, said they slipped away.');
  assert.equal(otto!.squares[4]!.spoken, 'Otto, day 5, said they stayed. You saw: stayed, or a trick.');
  assert.equal(magda!.squares[3]!.spoken, 'Magda, day 4, said they stayed. You saw: stayed.');
  assert.equal(yourDays(view(GAME)).days[4]!.spoken, 'Day 5. You slipped away and said you stayed, a lie. Someone spied on you.');
  assert.equal(yourDays(view(GAME)).days[0]!.spoken, 'Day 1. You stayed and said you stayed. Nobody spied on you.');
});

test('the same facts as words, for large text', () => {
  const { rows } = whatEveryoneSaid(view(GAME));
  assert.deepEqual([...rows[0]!.said, ...rows[0]!.saw.map(flat)], ['Said they slipped away: day 3', 'Said they stayed: days 1, 2, 4 and 5', 'You saw: slipped away, day 2', 'You saw: stayed, day 5, or a trick']);
});

test('without a name to rule out there are no groups, and everyone stays in the table', () => {
  const none = whatEveryoneSaid(view(GAME.slice(0, 2)));
  assert.deepEqual([none.title, none.text, none.ruledOut, none.rows.length], ['It could be anyone.', "There's been no sabotage yet.", null, 5]);
  const two = whatEveryoneSaid(view([day(1, 2, 0, [0, 1], true)]));
  assert.deepEqual([two.title, two.ruledOut, two.rows.length], ['Only two players could be the mole.', null, 5]);
});

test('the second tab, as approved', () => {
  const { days, saw, tip } = yourDays(view(GAME));
  assert.deepEqual(days.map(({ did, said, lie, spied, slippedAway, lied }) => [did, said, lie, spied, slippedAway, lied]), [
    ['stay', 'stay', false, false, 0, 0],
    ['slip', 'slip', false, false, 3, 1],
    ['stay', 'stay', false, true, 3, 0],
    ['slip', 'stay', true, false, 1, 1],
    ['slip', 'stay', true, true, 3, 1],
  ]);
  assert.deepEqual(saw.map((line) => [line.day, flat(line)]), [[2, 'Otto slipped away, but said stayed'], [4, 'Magda and Bramble stayed'], [5, 'Juno and Otto stayed. Probably not the mole, unless it was a trick']]);
  assert.equal(tip, null);
  assert.deepEqual(yourDays(view([day(1, 2, 0, [0, 1], true, { did: 'slip', saw: [[1, 'slip']] })])).saw.map(flat), ['Otto slipped away. Could be the mole, unless it was a trick']);
});

test('on day 1 only, someone who stayed is told what slipping away is for', () => {
  assert.match(yourDays(view(GAME.slice(0, 1))).tip!, /^You didn't spy on anyone\. Slip away one day/);
  assert.equal(yourDays(view([day(1, 1, 0, [0], false, { did: 'slip', saw: [[1, 'stay']] })])).tip, null);
});

test('a trick is mentioned on every sabotage day and on no other, so it never says that one was used', () => {
  for (let seed = 0; seed < 400; seed++) {
    const { trip } = playThrough(seed, 'chance', { role: 'innocent' });
    const seen = viewFor(trip, 0);
    const struck = new Set(seen.days.filter(({ sabotage }) => sabotage !== 'none').map((one) => one.day));
    for (const line of [...whatEveryoneSaid(seen).saw, ...yourDays(seen).saw]) assert.equal(line.trick, struck.has(line.day));
    // Another trick on the same days, with the same sightings, reads the same.
    const other = structuredClone(trip);
    for (const { strike } of other.history) if (strike) Object.assign(strike, { row: strike.row === 'sabotage' ? 'falseTrail' : 'sabotage', trail: null });
    const theirs = viewFor(other, 0);
    assert.deepEqual([whatEveryoneSaid(theirs), yourDays(theirs)], [whatEveryoneSaid(seen), yourDays(seen)]);
  }
});

test('the mole gets what they saw, and nothing about what it means', () => {
  const mole = view(GAME, true);
  assert.ok([...whatEveryoneSaid(mole).saw, ...yourDays(mole).saw].every((line) => !line.trick && !/mole|trick/.test(line.text)));
  const words = ({ title, text, ruledOut }: ReturnType<typeof whatEveryoneSaid>) => [title, text, ruledOut?.text, ruledOut?.rows.map(({ name }) => name)];
  assert.deepEqual(words(whatEveryoneSaid(mole)), words(whatEveryoneSaid(view(GAME))));
});

test('a box sits under its day, stays inside the row, and never touches another', () => {
  assert.deepEqual(placeBoxes([{ column: 1, width: 100 }], 5, 270), [{ x: 31, line: 0, at: 81 }]);
  assert.equal(placeBoxes([{ column: 0, width: 100 }], 5, 270)[0]!.x, 0);
  assert.equal(placeBoxes([{ column: 4, width: 100 }], 5, 270)[0]!.x, 170);
  assert.deepEqual(placeBoxes([{ column: 1, width: 100 }, { column: 2, width: 100 }, { column: 4, width: 100 }], 5, 270).map(({ line }) => line), [0, 1, 0]);
});
