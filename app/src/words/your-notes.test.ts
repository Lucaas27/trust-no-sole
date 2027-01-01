import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { viewFor, type Move, type View } from '@trust-no-sole/engine';

import { playThrough } from '../../../packages/engine/src/random-games.ts';
import { hintFor } from './hint.ts';
import { OTHERS_MAY_NOT, whatYouKnow } from './what-you-know.ts';
import { A_TRICK, placeBoxes, suspectsSoFar, whatEveryoneSaid, yourDays, type Line } from './your-notes.ts';

const NAMES = ['Lena', 'Otto', 'Duchess', 'Magda', 'Juno', 'Bramble'];
type Mine = { did?: Move; by?: boolean; saw?: [number, Move][] };
/** What the group and you added on each day in the approved pictures. */
const GROUP = [480, 440, 480, 320, 480];
const YOU = [80, 40, 160, 80, 80];
/** One day: how many slipped away and lied, who said they slipped away, and what you did. */
const day = (n: number, slippedAway: number, lied: number, slips: number[], struck = false, { did = 'stay', by = false, saw = [] }: Mine = {}) => ({
  open: { day: n, covered: n === 5 ? null : GROUP[n - 1], slippedAway, lied, sabotage: struck ? (n === 5 ? 'hidden' : 'half') : 'none', alibis: NAMES.map((_, seat) => (slips.includes(seat) ? 'slip' : 'stay')) },
  mine: { day: n, km: YOU[n - 1], move: did, followed: by, saw: saw.map(([who, one]) => ({ who, saw: one })) },
});
/** The game in the approved pictures. */
const GAME = [
  day(1, 0, 0, []),
  day(2, 3, 1, [0, 4], false, { did: 'slip', saw: [[1, 'slip']] }),
  day(3, 3, 0, [1, 3, 4], true, { by: true }),
  day(4, 1, 1, [], false, { did: 'slip', saw: [[3, 'stay'], [5, 'stay']] }),
  day(5, 3, 1, [2, 3], true, { did: 'slip', by: true, saw: [[4, 'stay'], [1, 'stay']] }),
];
const BALANCE = { days: 5, bag: { sabotage: 3, falseTrail: 1, coverStory: 1 } };
const view = (days: typeof GAME, mole = false) => ({ seat: 0, players: NAMES.map((name) => ({ name })), balance: BALANCE, days: days.map(({ open }) => open), you: { mole, days: days.map(({ mine }) => mine) } }) as unknown as View;
const flat = ({ text, trick, end }: Line) => `${text}${trick ? A_TRICK : ''}${end}`;

const boxed = ({ box: { bold, text, yours } }: ReturnType<typeof whatEveryoneSaid>) => `${bold} ${text.join(A_TRICK)}${yours ? ` ${OTHERS_MAY_NOT}` : ''}`;

test('the first tab on day 3, when the numbers alone rule out two players', () => {
  const third = whatEveryoneSaid(view(GAME.slice(0, 3)));
  assert.equal(boxed(third), "It isn't Duchess or Bramble. Nobody lied on day 3, so they really stayed, while the mole slipped away.");
  assert.deepEqual(third.rows.map(({ name }) => name), ['Otto', 'Magda', 'Juno']);
  assert.deepEqual(third.rows[0]!.squares.map(({ day: n, said, clash }) => [n, said, clash]), [[1, 'stay', null], [2, 'stay', 'slip'], [3, 'slip', null]]);
  assert.deepEqual(third.saw, []);
  assert.deepEqual([third.ruledOut!.title, third.ruledOut!.text, third.ruledOut!.rows.map(({ name }) => name)], ["Can't be the mole", '', ['Duchess', 'Bramble']]);
});

test('with one player left it never says who, on either tab', () => {
  const last = whatEveryoneSaid(view(GAME));
  assert.equal(boxed(last), `Only one player could be the mole. Nobody else fits the numbers. You can work out who. ${OTHERS_MAY_NOT}`);
  assert.deepEqual([last.ruledOut, last.rows.length], [null, 5]);
  assert.deepEqual(last.days, [1, 2, 3, 4, 5].map((n) => ({ day: n, sabotage: n === 3 || n === 5 })));
  assert.deepEqual(last.saw.map(flat), ['Day 5: you saw Juno and Otto stay, or a trick.']);
  assert.deepEqual(yourDays(view(GAME)).saw.map(flat), ['Otto slipped away, but said stayed', 'Magda and Bramble stayed', 'Juno and Otto stayed']);
});

/** The approved pictures: what really happened on each day, and what the two sentences and the lines say. */
const slip = (saw: Mine['saw']) => ({ did: 'slip', saw }) as const;
const quiet = (n: number) => day(n, 0, 0, []);
const MOMENTS: [what: string, days: typeof GAME, box: string, under: string[], saw: string[]][] = [
  ['no sabotage yet', [day(1, 2, 1, [0], false, slip([[3, 'slip']])), quiet(2)], "It could be anyone. There's been no sabotage yet.", [], ['Magda slipped away, but said stayed']],
  ['a sighting that clears no one', [quiet(1), day(2, 3, 1, [0, 5], true, slip([[1, 'stay']]))], `It could still be anyone. But it isn't Otto, unless you saw a trick. ${OTHERS_MAY_NOT}`, ['Day 2: you saw Otto stay, or a trick.'], ['Otto stayed. Not the mole, unless it was a trick']],
  ['a sighting that clears someone', [quiet(1), day(2, 2, 1, [0], true, slip([[1, 'slip'], [3, 'stay']]))], `It isn't Magda. Two slipped away on day 2, and one was you. You saw Otto slip away and Magda stay. One trick can't fake both. ${OTHERS_MAY_NOT}`, ['Day 2: Otto is the mole, or was framed by a trick.'], ['Otto slipped away, but said stayed. Is the mole, or was framed by a trick', "Magda stayed. Can't be the mole"]],
  ['two sightings on different days', [quiet(1), day(2, 3, 1, [0, 5], true, slip([[1, 'stay']])), quiet(3), day(4, 3, 1, [0, 4], true, slip([[1, 'stay']]))], `It isn't Otto. You saw Otto stay on days 2 and 4, both with a sabotage. The mole can fake that only once a game. ${OTHERS_MAY_NOT}`, [], ["Otto stayed. Can't be the mole", "Otto stayed. Can't be the mole"]],
  ['only two left', [quiet(1), quiet(2), day(3, 2, 1, [0], true, slip([[4, 'slip'], [5, 'slip']]))], `Only two players could be the mole. Two slipped away on day 3, and one was you. You saw Juno and Bramble slip away, so the mole is one of them. ${OTHERS_MAY_NOT}`, ['Day 3: Juno is the mole, or was framed by a trick.', 'Day 3: Bramble is the mole, or was framed by a trick.'], ['Juno slipped away, but said stayed. Is the mole, or was framed by a trick', 'Bramble slipped away, but said stayed. Is the mole, or was framed by a trick']],
  ['only one left', [quiet(1), day(2, 2, 1, [0], true, slip([[4, 'slip']])), quiet(3), day(4, 2, 1, [0], true, slip([[4, 'slip']]))], `Only one player could be the mole. Nobody else fits the numbers and what you saw. You can work out who. ${OTHERS_MAY_NOT}`, ['Day 2: you saw Juno slip away, or a trick.', 'Day 4: you saw Juno slip away, or a trick.'], ['Juno slipped away, but said stayed', 'Juno slipped away, but said stayed']],
  ['you saw nothing', [quiet(1), day(2, 2, 1, [3], true), quiet(3)], "It could still be anyone. The mole slipped away on day 2, but the numbers don't rule out anyone.", [], []],
  ['your own lie clears people', [quiet(1), day(2, 3, 1, [3, 4], true, slip([[3, 'slip']]))], `Only two players could be the mole. The one who lied on day 2 was you, so Otto, Duchess and Bramble really stayed, while the mole slipped away. ${OTHERS_MAY_NOT}`, [], ['Magda really slipped away. Could be the mole']],
  ['someone who is the mole or was framed, and nobody ruled out', [day(1, 2, 1, [0], true, slip([[4, 'slip']]))], `It could still be anyone. The mole slipped away on day 1. Juno is the mole, or was framed by a trick. ${OTHERS_MAY_NOT}`, ['Day 1: you saw Juno slip away, or a trick.'], ['Juno slipped away, but said stayed. Is the mole, or was framed by a trick']],
  ['someone slipped away, and that rules out nobody', [day(1, 3, 1, [0, 4], true, slip([[4, 'slip']]))], "It could still be anyone. The mole slipped away on day 1, but what you saw and the numbers don't rule out anyone.", [], ['Juno really slipped away. Could be the mole']],
  ['the same, when it could be a trick', [day(1, 3, 2, [0, 4, 5], true, slip([[4, 'slip']]))], "It could still be anyone. The mole slipped away on day 1, but what you saw and the numbers don't rule out anyone.", ['Day 1: you saw Juno slip away, or a trick.'], ['Juno slipped away. Could be the mole, unless it was a trick']],
];
for (const [what, days, box, under, saw] of MOMENTS)
  test(`Your notes, in the approved words: ${what}`, () => {
    const said = whatEveryoneSaid(view(days));
    assert.equal(boxed(said), box);
    assert.deepEqual(said.saw.map(flat), under);
    assert.deepEqual(yourDays(view(days)).saw.map(flat), saw);
  });

/** Who really slipped away and who lied each day, and what you were told. The Headline's numbers and what everyone said come from that. */
type Truth = { slips: number[]; lies?: number[]; saw?: [number, Move][] };
const PEOPLE = ['You', 'Magda', 'Juno', 'Duchess', 'Otto', 'Rufus'];
const [M, J, D, O, R] = [1, 2, 3, 4, 5];
/** Days with something to see had a sabotage, unless they're `calm`. */
const truth = (days: readonly (Truth & { calm?: boolean })[], mole = false) =>
  ({
    seat: 0,
    players: PEOPLE.map((name) => ({ name })),
    balance: BALANCE,
    days: days.map(({ slips, lies = [], saw = [], calm = !saw.length }, i) => ({ day: i + 1, covered: 400, slippedAway: slips.length, lied: lies.length, sabotage: calm ? 'none' : 'half', alibis: PEOPLE.map((_, who) => (slips.includes(who) === lies.includes(who) ? 'stay' : 'slip')) })),
    you: { mole, days: days.map(({ slips, saw = [] }, i) => ({ day: i + 1, km: 80, move: slips.includes(0) ? 'slip' : 'stay', followed: false, saw: saw.map(([who, one]) => ({ who, saw: one })) })) },
  }) as unknown as View;
/** The reported game: Otto was the mole, and day 4 was a Cover Story. */
const OTTO: (Truth & { calm?: boolean })[] = [
  { slips: [M] },
  { slips: [0], lies: [0], saw: [[J, 'stay']], calm: true },
  { slips: [0, M, J, O], lies: [M, O], saw: [[J, 'slip'], [O, 'slip']] },
  { slips: [0, J, O], lies: [O], saw: [[O, 'stay'], [R, 'stay']] },
  { slips: [0, O, R], lies: [0, O], saw: [[O, 'slip']] },
];
const ALL_LIE = { slips: [0, M, D, J, O], lies: [M, D, J, O] };

test('someone seen slipping away on two sabotage days while saying they stayed is never cleared by a day they stayed', () => {
  const now = truth(OTTO);
  const said = whatEveryoneSaid(now);
  assert.equal(boxed(said), `It could still be anyone. You saw Otto slip away on days 3 and 5, both with a sabotage, but they said they stayed. On day 4 you saw them stay, or a trick. ${OTHERS_MAY_NOT}`);
  assert.equal(said.ruledOut, null);
  assert.deepEqual(said.saw.map(flat), ['Day 3: you saw Otto slip away, or a trick.', 'Day 4: you saw Otto and Rufus stay, or a trick.', 'Day 5: you saw Otto slip away, or a trick.']);
  assert.deepEqual(yourDays(now).saw.map((line) => `${line.day} ${flat(line)}`), [
    '2 Juno stayed',
    '3 Juno really slipped away. Could be the mole',
    '3 Otto slipped away, but said stayed. Could be the mole, unless it was a trick',
    '4 Otto stayed, unless it was a trick',
    '4 Rufus stayed. Not the mole, unless it was a trick',
    '5 Otto slipped away, but said stayed. Could be the mole, unless it was a trick',
  ]);
  // The mole reads only what everybody can work out.
  assert.equal(boxed(whatEveryoneSaid(truth(OTTO, true))), "It could still be anyone. The mole slipped away on day 5, but the numbers don't rule out anyone.");
});

const CAUGHT: [what: string, days: (Truth & { calm?: boolean })[], box: string][] = [
  ['once', [{ slips: [M] }, { slips: [0, M, O], lies: [O], saw: [[O, 'slip']] }], 'It could still be anyone. On day 2 you saw Otto slip away, or a trick. They said they stayed.'],
  ['once, and seen to stay on another day', [{ slips: [0, M, J, O], lies: [M, O], saw: [[O, 'slip']] }, { slips: [0, J, O], lies: [O], saw: [[O, 'stay']] }], 'It could still be anyone. On day 1 you saw Otto slip away, or a trick. They said they stayed. On day 2 you saw them stay, or a trick.'],
  ['once, and someone else seen to stay', [{ slips: [0, M, D, O], lies: [O, D], saw: [[O, 'slip'], [R, 'stay']] }], "It could still be anyone. But it isn't Rufus, unless you saw a trick. On day 1 you saw Otto slip away, or a trick. They said they stayed."],
  ['once each, on two days', [{ slips: [0, M, D, J, O], lies: [M, D, J, O], saw: [[O, 'slip']] }, { slips: [] }, { ...ALL_LIE, saw: [[J, 'slip']] }], 'It could still be anyone. You saw Otto slip away on day 1 and Juno on day 3, but they said they stayed. Only one of those can be a trick.'],
  ['once each, on one day', [{ ...ALL_LIE, saw: [[J, 'slip'], [O, 'slip']] }], 'It could still be anyone. You saw Juno and Otto slip away on day 1, but they said they stayed. Only one of those can be a trick.'],
  ['twice, and never seen to stay', [{ slips: [] }, { ...ALL_LIE, saw: [[O, 'slip']] }, { ...ALL_LIE, saw: [[O, 'slip']] }], 'It could still be anyone. You saw Otto slip away on days 2 and 3, both with a sabotage, but they said they stayed. Only one of those can be a trick.'],
  ['three times', [1, 2, 3].map(() => ({ ...ALL_LIE, saw: [[O, 'slip']] as [number, Move][] })), 'It could still be anyone. You saw Otto slip away on days 1, 2 and 3, all with a sabotage, but they said they stayed. Only one of those can be a trick.'],
  ['two players, equally often', [{ ...ALL_LIE, saw: [[J, 'slip'], [O, 'slip']] }, { slips: [] }, { ...ALL_LIE, saw: [[J, 'slip'], [O, 'slip']] }], 'It could still be anyone. You saw both Juno and Otto slip away on two days with a sabotage, but they said they stayed. Only one of those can be a trick.'],
  ['twice, with others ruled out for certain', [{ slips: [M] }, { slips: [0, D, J, O], lies: [J, O], saw: [[O, 'slip']] }, { slips: [0, D, J, O], lies: [J, O], saw: [[O, 'slip']] }, { slips: [J, O, D], saw: [[M, 'stay']] }], "It isn't Magda or Rufus. Nobody lied on day 4, so they really stayed, while the mole slipped away. Otto looks the most suspicious. You saw them slip away on days 2 and 3, but they said they stayed."],
];
for (const [what, days, box] of CAUGHT) test(`the box for someone caught ${what}`, () => assert.equal(boxed(whatEveryoneSaid(truth(days))), `${box} ${OTHERS_MAY_NOT}`));

test('Suspects has the totals of every night so far, you first, and never who picked whom', () => {
  const nights = (...suspected: (number[] | null | undefined)[]) => ({ seat: 1, balance: { days: 5 }, players: ['Otto', 'Lena', 'Juno'].map((name) => ({ name })), days: suspected.map((one, i) => ({ day: i + 1, suspected: one })) }) as unknown as View;
  const two = suspectsSoFar(nights([2, 0, 1], [1, 1, 0], null));
  assert.deepEqual(two.nights.map(({ night, counts, most }) => [night, counts, most]), [[1, [2, 0, 1], 2], [2, [1, 1, 0], 1]]);
  assert.deepEqual(two.rows.map(({ seat, name, spoken }) => [seat, name, spoken]), [
    [1, 'You', 'You. Night 1, 0. Night 2, 1, the most that night.'],
    [0, 'Otto', 'Otto. Night 1, 2, the most that night. Night 2, 1, the most that night.'],
    [2, 'Juno', 'Juno. Night 1, 1. Night 2, 0.'],
  ]);
  assert.deepEqual([two.nobody, two.key], [null, true]);
  // A night without picks marks nobody.
  const none = suspectsSoFar(nights([0, 0, 0]));
  assert.deepEqual([none.nobody, none.key, none.rows[0]!.spoken], ['Nobody picked a suspect on night 1.', false, 'You. Night 1, 0.']);
  assert.equal(suspectsSoFar(nights([0, 0, 0], [0, 0, 0], [0, 1, 0])).nobody, 'Nobody picked a suspect on nights 1 and 2.');
  // Before the first morning, and a night that was saved without totals.
  assert.deepEqual(suspectsSoFar(nights(null)).nights, []);
  assert.deepEqual(suspectsSoFar(nights(undefined, [1, 0, 0])).nights.map(({ night }) => night), [2]);
});

test('by night, for large text: the most first, and players with none share a line', () => {
  const game = { seat: 1, balance: { days: 5 }, players: ['Otto', 'Lena', 'Juno', 'Pip'].map((name) => ({ name })), days: [{ day: 1, suspected: [1, 0, 2, 1] }, { day: 2, suspected: [0, 0, 0, 0] }, { day: 3, suspected: [1, 1, 1, 1] }] } as unknown as View;
  assert.deepEqual(suspectsSoFar(game).nights.map(({ lines }) => lines), [
    [{ name: 'Juno', count: 2 }, { name: 'Otto', count: 1 }, { name: 'Pip', count: 1 }, { name: 'Everyone else', count: 0 }],
    [],
    [{ name: 'You', count: 1 }, { name: 'Otto', count: 1 }, { name: 'Juno', count: 1 }, { name: 'Pip', count: 1 }],
  ]);
});

test('the newest reason is in the box, and older ones are under Can\'t be the mole', () => {
  const { ruledOut, ...said } = whatEveryoneSaid(view([day(1, 3, 0, [1, 3, 4], true), day(2, 2, 1, [0], true, slip([[1, 'slip'], [3, 'stay']]))]));
  assert.equal(boxed({ ruledOut, ...said }), `Only two players could be the mole. Two slipped away on day 2, and one was you. You saw Otto slip away and Magda stay. One trick can't fake both. ${OTHERS_MAY_NOT}`);
  assert.equal(ruledOut!.text, 'Nobody lied on day 1, so Duchess and Bramble really stayed, while the mole slipped away.');
});

test('every square is a whole sentence for a screen reader', () => {
  const [otto, , magda] = whatEveryoneSaid(view(GAME)).rows;
  assert.equal(otto!.squares[1]!.spoken, 'Otto, day 2, said they stayed. You saw something else: slipped away.');
  assert.equal(otto!.squares[2]!.spoken, 'Otto, day 3, said they slipped away.');
  assert.equal(otto!.squares[4]!.spoken, 'Otto, day 5, said they stayed. You saw the same, or a trick.');
  assert.equal(magda!.squares[3]!.spoken, 'Magda, day 4, said they stayed. You saw the same.');
  assert.equal(yourDays(view(GAME)).days[4]!.spoken, 'Day 5. You slipped away and said you stayed, a lie. Someone spied on you.');
  assert.equal(yourDays(view(GAME)).days[0]!.spoken, 'Day 1. You stayed and said you stayed. Nobody spied on you.');
});

test('the same facts as words, for large text', () => {
  const { rows } = whatEveryoneSaid(view(GAME));
  assert.deepEqual([...rows[0]!.said, ...rows[0]!.saw.map(flat)], ['Said they slipped away: day 3', 'Said they stayed: days 1, 2, 4 and 5', 'You saw: slipped away, day 2', 'You saw: stayed, day 5, or a trick']);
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
  assert.deepEqual(saw.map(({ day: n }) => n), [2, 4, 5]);
  assert.equal(tip, null);
});

test('what you added, of what everyone added, and never the last day before the vote', () => {
  const { days, waits } = yourDays(view(GAME));
  assert.deepEqual(days.map(({ km, of }) => [km, of]), [[80, 480], [40, 440], [160, 480], [80, 320], [80, null]]);
  assert.equal(days[3]!.added, "You added 80 of the group's 320 kilometres.");
  assert.equal(days[4]!.added, "You added 80 kilometres. The group's kilometres for day 5 come after the vote.");
  assert.equal(waits, "The group's km for day 5 come after the vote.");
  assert.equal(yourDays(view(GAME.slice(0, 4))).waits, null);
});

test('a mark on everything you saw: the same as they said, or not', () => {
  const marks = (days: typeof GAME) => whatEveryoneSaid(view(days)).rows.map(({ name, squares }) => [name, squares.map(({ mark }) => mark)]);
  assert.deepEqual(marks(GAME), [['Otto', [null, 'other', null, null, 'same']], ['Duchess', [null, null, null, null, null]], ['Magda', [null, null, null, 'same', null]], ['Juno', [null, null, null, null, 'same']], ['Bramble', [null, null, null, 'same', null]]]);
  assert.deepEqual(whatEveryoneSaid(view(GAME)).saw.map(({ mark }) => mark), ['same']);
  // Players who can't be the mole have them too, and so do the lines in large text.
  assert.deepEqual(whatEveryoneSaid(view(GAME.slice(0, 4))).ruledOut!.rows.map(({ squares, saw }) => [squares[3]!.mark, saw[0]?.mark]), [[null, undefined], ['same', 'same']]);
  assert.deepEqual(whatEveryoneSaid(view(GAME)).rows[0]!.saw.map(({ mark }) => mark), ['other', 'same']);
});

test('a mark never says that someone lied', () => {
  const said = JSON.stringify([whatEveryoneSaid(view(GAME)).rows, whatEveryoneSaid(view(GAME)).saw]);
  assert.doesNotMatch(said, /\b(lie|lied|liar|untrue)\b/i);
});

test('on day 1 only, someone who stayed is told what slipping away is for', () => {
  assert.match(yourDays(view(GAME.slice(0, 1))).tip!, /^You didn't spy on anyone\. Slip away one day/);
  assert.equal(yourDays(view([day(1, 1, 0, [0], false, { did: 'slip', saw: [[1, 'stay']] })])).tip, null);
});

test('a trick is mentioned only after a sabotage, and whatever the mole really did the words are the same', () => {
  for (let seed = 0; seed < 400; seed++) {
    const { trip } = playThrough(seed, 'chance', { role: 'innocent' });
    const seen = viewFor(trip, 0);
    const struck = new Set(seen.days.filter(({ sabotage }) => sabotage !== 'none').map((one) => one.day));
    for (const line of [...whatEveryoneSaid(seen).saw, ...yourDays(seen).saw]) if (line.trick) assert.ok(struck.has(line.day));
    // Another trick on the same days, with the same sightings, reads the same.
    const other = structuredClone(trip);
    for (const { strike } of other.history) if (strike) Object.assign(strike, { row: strike.row === 'sabotage' ? 'falseTrail' : 'sabotage', trail: null });
    const theirs = viewFor(other, 0);
    assert.deepEqual([whatEveryoneSaid(theirs), yourDays(theirs)], [whatEveryoneSaid(seen), yourDays(seen)]);
  }
});

test('the mole gets what everybody can work out and what they saw, and nothing about what it means', () => {
  for (const days of [GAME.slice(0, 3), GAME.slice(0, 4), GAME, ...MOMENTS.map(([, one]) => one)]) {
    const mole = view(days, true);
    const { bold, text, out } = hintFor(mole);
    const said = whatEveryoneSaid(mole);
    assert.equal(boxed(said), `${bold} ${text}`);
    assert.deepEqual(said.ruledOut?.rows.map(({ seat }) => seat) ?? [], out);
    assert.equal(said.ruledOut?.text ?? '', '');
    assert.deepEqual(said.saw, []);
    assert.ok(yourDays(mole).saw.every((line) => !line.trick && !/mole|trick/.test(line.text)));
    assert.doesNotMatch(JSON.stringify(said.rows), /a trick/);
  }
});

test('over many games of 4 to 8 players: the hint never knows more, the last player is never named, and "the others may not know this" is true', () => {
  const kinds: Record<string, number> = {};
  for (let seed = 0; seed < 1500; seed++) {
    const { trip } = playThrough(seed, seed % 2 ? 'bot' : 'chance', { role: 'innocent', talk: false, cast: 4 + (seed % 5), others: seed % 3 ? 'bot' : 'chance' });
    const full = viewFor(trip, 0);
    for (let n = 1; n <= 5; n++) {
      const now = { ...full, days: full.days.slice(0, n), you: { ...full.you, days: full.you.days.slice(0, n) } };
      const [hint, said, known] = [hintFor(now), whatEveryoneSaid(now), whatYouKnow(now)];
      const words = [boxed(said), said.ruledOut?.text, ...said.saw.map(flat), ...yourDays(now).saw.map(flat)].join(' ');
      assert.doesNotMatch(words, /undefined|NaN|\bnull\b/);
      const one = said.box.bold.startsWith('Only one');
      if (!one) for (const seat of hint.out) assert.ok(known.out.includes(seat));
      if (one) {
        assert.equal(said.ruledOut, null);
        for (const { name } of now.players.slice(1)) assert.ok(!boxed(said).includes(name));
        assert.doesNotMatch(yourDays(now).saw.map(flat).join(' '), /mole/);
        for (const { squares } of said.rows) for (const { day: on, mark, spoken } of squares) if (mark) assert.equal(spoken.includes('or a trick'), now.days[on - 1]!.sabotage !== 'none');
      }
      // Someone caught on a sabotage day is never cleared by another day, and nobody ruled out is pointed at.
      const struck = new Set(now.days.filter(({ sabotage }) => sabotage !== 'none').map((day) => day.day));
      const caught = now.you.days.flatMap(({ day: on, saw }) => saw.filter(({ who, saw: what }) => struck.has(on) && what === 'slip' && now.days[on - 1]!.alibis[who] === 'stay').map(({ who }) => who));
      const unless = `${boxed(said)} ${yourDays(now).saw.map(flat).join('. ')}`;
      for (const who of caught) if (!known.out.includes(who)) assert.doesNotMatch(unless, new RegExp(`But it isn't [^.]*${now.players[who]!.name}|${now.players[who]!.name}[^.]* stayed\\. (Not|Neither)`));
      const points = /([A-Z]\w+)(?: and ([A-Z]\w+))? looks? the most suspicious/.exec(boxed(said));
      if (points) {
        kinds.points = (kinds.points ?? 0) + 1;
        assert.ok(known.out.length || said.box.bold.startsWith('Only two'));
        for (const name of points.slice(1).filter(Boolean)) {
          const who = now.players.findIndex((one) => one.name === name);
          assert.ok(!known.out.includes(who) && caught.filter((one) => one === who).length > 1);
        }
      }
      if (!said.box.yours && hint.kind !== 'one') assert.ok(!said.ruledOut || said.ruledOut.rows.every(({ seat }) => hint.out.includes(seat)));
      kinds[said.box.bold.split(' ').slice(0, 4).join(' ')] = (kinds[said.box.bold.split(' ').slice(0, 4).join(' ')] ?? 0) + 1;
    }
  }
  assert.ok(kinds['Only one player could']! > 50 && kinds['Only two players could']! > 50 && kinds['It could still be']! > 50 && kinds.points! > 5, JSON.stringify(kinds));
});

test('the hint and the pages never import what only you know', () => {
  for (const file of ['hint.ts', 'words.ts', 'road.ts', 'tricks.ts', '../screens/vote.tsx', '../screens/headline.tsx']) assert.doesNotMatch(readFileSync(new URL(file, import.meta.url), 'utf8'), /from '.*what-you-know|\bcertain\(/, file);
});

test('a box sits under its day, stays inside the row, and never touches another', () => {
  assert.deepEqual(placeBoxes([{ column: 1, width: 100 }], 5, 270), [{ x: 31, line: 0, at: 81 }]);
  assert.equal(placeBoxes([{ column: 0, width: 100 }], 5, 270)[0]!.x, 0);
  assert.equal(placeBoxes([{ column: 4, width: 100 }], 5, 270)[0]!.x, 170);
  assert.deepEqual(placeBoxes([{ column: 1, width: 100 }, { column: 2, width: 100 }, { column: 4, width: 100 }], 5, 270).map(({ line }) => line), [0, 1, 0]);
});
