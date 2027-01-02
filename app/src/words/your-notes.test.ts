import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { viewFor, type Move, type View } from '@trust-no-sole/engine';

import { playThrough } from '../../../packages/engine/src/random-games.ts';
import { hintFor } from './hint.ts';
import { OTHERS_MAY_NOT, whatYouKnow } from './what-you-know.ts';
import { leaders, tally } from './round-table.ts';
import { A_TRICK, placeBoxes, suspectsSoFar, whatEveryoneSaid, yourDays, type Line } from './your-notes.ts';

const NAMES = ['Lena', 'Otto', 'Duchess', 'Magda', 'Juno', 'Bramble'];
type Mine = { did?: Move; by?: boolean; saw?: [number, Move][] };
/** What the group and you added on each day in the approved pictures. */
const GROUP = [480, 440, 480, 320, 480];
const YOU = [80, 40, 160, 80, 80];
/** One day: how many stopped and lied, who said they stopped, and what you did. */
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
  assert.equal(boxed(third), "It isn't Duchess or Bramble. Nobody lied on day 3, so they really kept going, while the mole stopped.");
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
  assert.deepEqual(last.saw.map(flat), ['Day 5: you saw Juno and Otto keep going, or a trick.']);
  assert.deepEqual(yourDays(view(GAME)).saw.map(flat), ['Otto stopped, but said kept going', 'Magda and Bramble kept going', 'Juno and Otto kept going']);
});

/** The approved pictures: what really happened on each day, and what the two sentences and the lines say. */
const slip = (saw: Mine['saw']) => ({ did: 'slip', saw }) as const;
const quiet = (n: number) => day(n, 0, 0, []);
const MOMENTS: [what: string, days: typeof GAME, box: string, under: string[], saw: string[]][] = [
  ['no sabotage yet', [day(1, 2, 1, [0], false, slip([[3, 'slip']])), quiet(2)], "It could be anyone. There's been no sabotage yet.", [], ['Magda stopped, but said kept going']],
  ['a sighting that clears no one', [quiet(1), day(2, 3, 1, [0, 5], true, slip([[1, 'stay']]))], `It could still be anyone. But it isn't Otto, unless you saw a trick. ${OTHERS_MAY_NOT}`, ['Day 2: you saw Otto keep going, or a trick.'], ['Otto kept going. Not the mole, unless it was a trick']],
  ['a sighting that clears someone', [quiet(1), day(2, 2, 1, [0], true, slip([[1, 'slip'], [3, 'stay']]))], `It isn't Magda. Two stopped on day 2, and one was you. You saw Otto stop and Magda keep going. One trick can't fake both. ${OTHERS_MAY_NOT}`, ['Day 2: Otto is the mole, or was framed by a trick.'], ['Otto stopped, but said kept going. Is the mole, or was framed by a trick', "Magda kept going. Can't be the mole"]],
  ['two sightings on different days', [quiet(1), day(2, 3, 1, [0, 5], true, slip([[1, 'stay']])), quiet(3), day(4, 3, 1, [0, 4], true, slip([[1, 'stay']]))], `It isn't Otto. You saw Otto keep going on days 2 and 4, both with a sabotage. The mole can fake that only once a game. ${OTHERS_MAY_NOT}`, [], ["Otto kept going. Can't be the mole", "Otto kept going. Can't be the mole"]],
  ['only two left', [quiet(1), quiet(2), day(3, 2, 1, [0], true, slip([[4, 'slip'], [5, 'slip']]))], `Only two players could be the mole. Two stopped on day 3, and one was you. You saw Juno and Bramble stop, so the mole is one of them. ${OTHERS_MAY_NOT}`, ['Day 3: Juno is the mole, or was framed by a trick.', 'Day 3: Bramble is the mole, or was framed by a trick.'], ['Juno stopped, but said kept going. Is the mole, or was framed by a trick', 'Bramble stopped, but said kept going. Is the mole, or was framed by a trick']],
  ['only one left', [quiet(1), day(2, 2, 1, [0], true, slip([[4, 'slip']])), quiet(3), day(4, 2, 1, [0], true, slip([[4, 'slip']]))], `Only one player could be the mole. Nobody else fits the numbers and what you saw. You can work out who. ${OTHERS_MAY_NOT}`, ['Day 2: you saw Juno stop, or a trick.', 'Day 4: you saw Juno stop, or a trick.'], ['Juno stopped, but said kept going', 'Juno stopped, but said kept going']],
  ['you saw nothing', [quiet(1), day(2, 2, 1, [3], true), quiet(3)], "It could still be anyone. The mole stopped on day 2, but the numbers don't rule out anyone.", [], []],
  ['your own lie clears people', [quiet(1), day(2, 3, 1, [3, 4], true, slip([[3, 'slip']]))], `Only two players could be the mole. The one who lied on day 2 was you, so Otto, Duchess and Bramble really kept going, while the mole stopped. ${OTHERS_MAY_NOT}`, [], ['Magda really stopped. Could be the mole']],
  ['someone who is the mole or was framed, and nobody ruled out', [day(1, 2, 1, [0], true, slip([[4, 'slip']]))], `It could still be anyone. The mole stopped on day 1. Juno is the mole, or was framed by a trick. ${OTHERS_MAY_NOT}`, ['Day 1: you saw Juno stop, or a trick.'], ['Juno stopped, but said kept going. Is the mole, or was framed by a trick']],
  ['someone stopped, and that rules out nobody', [day(1, 3, 1, [0, 4], true, slip([[4, 'slip']]))], "It could still be anyone. The mole stopped on day 1, but what you saw and the numbers don't rule out anyone.", [], ['Juno really stopped. Could be the mole']],
  ['the same, when it could be a trick', [day(1, 3, 2, [0, 4, 5], true, slip([[4, 'slip']]))], "It could still be anyone. The mole stopped on day 1, but what you saw and the numbers don't rule out anyone.", ['Day 1: you saw Juno stop, or a trick.'], ['Juno stopped. Could be the mole, unless it was a trick']],
];
for (const [what, days, box, under, saw] of MOMENTS)
  test(`Your notes, in the approved words: ${what}`, () => {
    const said = whatEveryoneSaid(view(days));
    assert.equal(boxed(said), box);
    assert.deepEqual(said.saw.map(flat), under);
    assert.deepEqual(yourDays(view(days)).saw.map(flat), saw);
  });

/** Who really stopped and who lied each day, and what you were told. The Headline's numbers and what everyone said come from that. */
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

test('someone seen stopping on two sabotage days while saying they kept going is never cleared by a day they kept going', () => {
  const now = truth(OTTO);
  const said = whatEveryoneSaid(now);
  assert.equal(boxed(said), `It could still be anyone. You saw Otto stop on days 3 and 5, both with a sabotage, but they said they kept going. On day 4 you saw them keep going, or a trick. ${OTHERS_MAY_NOT}`);
  assert.equal(said.ruledOut, null);
  assert.deepEqual(said.saw.map(flat), ['Day 3: you saw Otto stop, or a trick.', 'Day 4: you saw Otto and Rufus keep going, or a trick.', 'Day 5: you saw Otto stop, or a trick.']);
  assert.deepEqual(yourDays(now).saw.map((line) => `${line.day} ${flat(line)}`), [
    '2 Juno kept going',
    '3 Juno really stopped. Could be the mole',
    '3 Otto stopped, but said kept going. Could be the mole, unless it was a trick',
    '4 Otto kept going, unless it was a trick',
    '4 Rufus kept going. Not the mole, unless it was a trick',
    '5 Otto stopped, but said kept going. Could be the mole, unless it was a trick',
  ]);
  // The mole reads only what everybody can work out.
  assert.equal(boxed(whatEveryoneSaid(truth(OTTO, true))), "It could still be anyone. The mole stopped on day 5, but the numbers don't rule out anyone.");
});

const CAUGHT: [what: string, days: (Truth & { calm?: boolean })[], box: string][] = [
  ['once', [{ slips: [M] }, { slips: [0, M, O], lies: [O], saw: [[O, 'slip']] }], 'It could still be anyone. On day 2 you saw Otto stop, or a trick. They said they kept going.'],
  ['once, and seen to keep going on another day', [{ slips: [0, M, J, O], lies: [M, O], saw: [[O, 'slip']] }, { slips: [0, J, O], lies: [O], saw: [[O, 'stay']] }], 'It could still be anyone. On day 1 you saw Otto stop, or a trick. They said they kept going. On day 2 you saw them keep going, or a trick.'],
  ['once, and someone else seen to keep going', [{ slips: [0, M, D, O], lies: [O, D], saw: [[O, 'slip'], [R, 'stay']] }], "It could still be anyone. But it isn't Rufus, unless you saw a trick. On day 1 you saw Otto stop, or a trick. They said they kept going."],
  ['once each, on two days', [{ slips: [0, M, D, J, O], lies: [M, D, J, O], saw: [[O, 'slip']] }, { slips: [] }, { ...ALL_LIE, saw: [[J, 'slip']] }], 'It could still be anyone. You saw Otto stop on day 1 and Juno on day 3, but they said they kept going. Only one of those can be a trick.'],
  ['once each, on one day', [{ ...ALL_LIE, saw: [[J, 'slip'], [O, 'slip']] }], 'It could still be anyone. You saw Juno and Otto stop on day 1, but they said they kept going. Only one of those can be a trick.'],
  ['twice, and never seen to keep going', [{ slips: [] }, { ...ALL_LIE, saw: [[O, 'slip']] }, { ...ALL_LIE, saw: [[O, 'slip']] }], 'It could still be anyone. You saw Otto stop on days 2 and 3, both with a sabotage, but they said they kept going. Only one of those can be a trick.'],
  ['three times', [1, 2, 3].map(() => ({ ...ALL_LIE, saw: [[O, 'slip']] as [number, Move][] })), 'It could still be anyone. You saw Otto stop on days 1, 2 and 3, all with a sabotage, but they said they kept going. Only one of those can be a trick.'],
  ['two players, equally often', [{ ...ALL_LIE, saw: [[J, 'slip'], [O, 'slip']] }, { slips: [] }, { ...ALL_LIE, saw: [[J, 'slip'], [O, 'slip']] }], 'It could still be anyone. You saw both Juno and Otto stop on two days with a sabotage, but they said they kept going. Only one of those can be a trick.'],
  ['twice, with others ruled out for certain', [{ slips: [M] }, { slips: [0, D, J, O], lies: [J, O], saw: [[O, 'slip']] }, { slips: [0, D, J, O], lies: [J, O], saw: [[O, 'slip']] }, { slips: [J, O, D], saw: [[M, 'stay']] }], "It isn't Magda or Rufus. Nobody lied on day 4, so they really kept going, while the mole stopped. Otto looks the most suspicious. You saw them stop on days 2 and 3, but they said they kept going."],
];
for (const [what, days, box] of CAUGHT) test(`the box for someone caught ${what}`, () => assert.equal(boxed(whatEveryoneSaid(truth(days))), `${box} ${OTHERS_MAY_NOT}`));

const picked = (...whom: (number | null)[]) => whom.map((one) => (one === null ? null : { whom: one, tonight: true }));
const suspects = (names: string[], suspected: boolean[], ...nights: (number | null)[][]) =>
  suspectsSoFar({ seat: 0, players: names.map((name) => ({ name })), days: suspected.map((one, i) => ({ day: i + 1, suspected: one ? [] : null })), nights: nights.map((night) => picked(...night)) } as unknown as View);
const FOUR = ['Lena', 'Magda', 'Rufus', 'Juno'];

test('Suspects has a row for each player, you first, with their pick on every night so far, oldest first', () => {
  const { nights, rows } = suspectsSoFar({ seat: 1, players: FOUR.map((name) => ({ name })), days: [{ day: 1, suspected: [] }, { day: 2, suspected: [] }], nights: [picked(2, 2, null, 2), picked(1, 0, null, 0)] } as unknown as View);
  assert.deepEqual(nights, [1, 2]);
  assert.deepEqual(rows.map(({ name, seat, picks }) => [name, seat, picks]), [['You', 1, [2, 0]], ['Lena', 0, [2, 1]], ['Rufus', 2, [null, null]], ['Juno', 3, [2, 0]]]);
});

test('a screen reader hears each row as one sentence, also after a changed pick, a pick repeated after a gap and no pick', () => {
  const said = suspects(FOUR, [true, true, true], [1, 2, null, 0], [2, 0, null, null], [1, 0, null, 0]).rows.map((row) => row.said);
  assert.deepEqual(said, [
    'You suspected Magda on nights 1 and 3, and Rufus on night 2.',
    'Magda suspected Rufus on night 1, and you on nights 2 and 3.',
    "Rufus hasn't picked anyone.",
    'Juno suspected you on nights 1 and 3.',
  ]);
  assert.equal(suspects(FOUR, [true, true, true], [null, 0, null, null], [null, 2, null, null], [null, 3, null, null]).rows[1]!.said, 'Magda suspected you on night 1, Rufus on night 2, and Juno on night 3.');
  assert.equal(suspects(FOUR, [true], [null, null, null, null]).rows[0]!.said, "You haven't picked anyone.");
});

test('Top suspect is the most picked each night, with a tie, and nobody when they are all picked once', () => {
  const { tops } = suspects(FOUR, [true, true, true, true], [3, 3, 1, null], [1, 0, 1, 0], [1, 2, 3, 0], [null, null, null, null]);
  assert.deepEqual(tops, [
    { night: 1, seats: [3], picks: 2, said: 'Night 1. Top suspect: Juno, 2 picks.' },
    { night: 2, seats: [0, 1], picks: 2, said: 'Night 2. Top suspects: you and Magda, 2 picks each.' },
    { night: 3, seats: [], picks: 0, said: 'Night 3. Nobody agreed.' },
    { night: 4, seats: [], picks: 0, said: 'Night 4. Nobody agreed.' },
  ]);
});

test('Top suspect says what the round table said that night', () => {
  const eight = ['Lena', 'Magda', 'Rufus', 'Juno', 'Otto', 'Pip', 'Bramble', 'Duchess'];
  for (const night of [[1, 0, 1, 0, 2, 2, null, null], [3, 3, 3, 0, 3, 3, 3, 3], [1, 2, 3, 4, 5, 6, 7, 0]]) {
    const { rows, tops } = suspects(eight, [true], night);
    assert.equal(rows.length, 8);
    assert.deepEqual(tops[0]!.seats, leaders(tally(picked(...night), 8)));
  }
});

test('Suspects waits for the first morning, and leaves out a night saved without picks', () => {
  assert.deepEqual(suspects(FOUR, [false]), { nights: [], rows: suspects(FOUR, []).rows, tops: [] });
  assert.deepEqual(suspects(FOUR, [false, true], [1, null, null, null]).nights, [2]);
  assert.deepEqual(suspects(FOUR, [false, true], [1, null, null, null]).tops.map(({ said }) => said), ['Night 2. Nobody agreed.']);
});

test('the newest reason is in the box, and older ones are under Can\'t be the mole', () => {
  const { ruledOut, ...said } = whatEveryoneSaid(view([day(1, 3, 0, [1, 3, 4], true), day(2, 2, 1, [0], true, slip([[1, 'slip'], [3, 'stay']]))]));
  assert.equal(boxed({ ruledOut, ...said }), `Only two players could be the mole. Two stopped on day 2, and one was you. You saw Otto stop and Magda keep going. One trick can't fake both. ${OTHERS_MAY_NOT}`);
  assert.equal(ruledOut!.text, 'Nobody lied on day 1, so Duchess and Bramble really kept going, while the mole stopped.');
});

test('every square is a whole sentence for a screen reader', () => {
  const [otto, , magda] = whatEveryoneSaid(view(GAME)).rows;
  assert.equal(otto!.squares[1]!.spoken, 'Otto, day 2, said they kept going. You saw something else: stopped.');
  assert.equal(otto!.squares[2]!.spoken, 'Otto, day 3, said they stopped.');
  assert.equal(otto!.squares[4]!.spoken, 'Otto, day 5, said they kept going. You saw the same, or a trick.');
  assert.equal(magda!.squares[3]!.spoken, 'Magda, day 4, said they kept going. You saw the same.');
  assert.equal(yourDays(view(GAME)).days[4]!.spoken, 'Day 5. You stopped and said you kept going, a lie. Someone spied on you.');
  assert.equal(yourDays(view(GAME)).days[0]!.spoken, 'Day 1. You kept going and said you kept going. Nobody spied on you.');
});

test('the same facts as words, for large text', () => {
  const { rows } = whatEveryoneSaid(view(GAME));
  assert.deepEqual([...rows[0]!.said, ...rows[0]!.saw.map(flat)], ['Said they stopped: day 3', 'Said they kept going: days 1, 2, 4 and 5', 'You saw: stopped, day 2', 'You saw: kept going, day 5, or a trick']);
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

test('on day 1 only, someone who kept going is told what stopping is for', () => {
  assert.match(yourDays(view(GAME.slice(0, 1))).tip!, /^You haven't spied on anyone\. Stop one day/);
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
      for (const who of caught) if (!known.out.includes(who)) assert.doesNotMatch(unless, new RegExp(`But it isn't [^.]*${now.players[who]!.name}|${now.players[who]!.name}[^.]* kept going\\. (Not|Neither)`));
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

type Own = { row?: string; sabotaged?: boolean; trail?: number | null };
/** What you did as the mole: `days`, with what only the mole is told about each. */
const asMole = (days: readonly (Truth & { calm?: boolean; own?: Own; followed?: boolean; noSabotage?: string })[]) => {
  const plain = truth(days, true);
  const mine = days.map(({ own, followed = false, noSabotage = null }, i) => ({ ...plain.you.days[i]!, followed, noSabotage, own: { row: 'nothing', sabotaged: false, trail: null, ...own } }));
  return { ...plain, days: plain.days.map((one, i) => ({ ...one, sabotage: days[i]!.own?.sabotaged ? 'half' : 'none' })), you: { mole: true, days: mine } } as unknown as View;
};
const blew = (row = 'sabotage', trail: number | null = null): Own => ({ row, sabotaged: true, trail });

test("Your days tells the mole what their own sabotage did", () => {
  const { days } = yourDays(asMole([
    { slips: [0], own: blew(), followed: true },
    { slips: [0], own: blew('falseTrail', J), followed: true },
    { slips: [0], own: blew('coverStory'), followed: true },
    { slips: [], own: { row: 'sabotage' }, noSabotage: 'sabotage' },
    { slips: [], own: { row: 'falseTrail' }, noSabotage: 'falseTrail' },
    { slips: [], own: { row: 'coverStory' }, noSabotage: 'coverStory' },
    { slips: [0], own: blew() },
    { slips: [] },
  ]));
  assert.deepEqual(days.map(({ mine }) => mine), [
    { title: 'You blew up the bridge', lines: ['Someone saw you stop.'] },
    { title: 'You blew up the bridge', lines: ['False Trail on Juno.', 'Someone saw you stop.'] },
    { title: 'You blew up the bridge', lines: ['Cover Story. Anyone spying on you saw you keep going.'] },
    { title: "Your sabotage didn't happen", lines: ["You kept going, so the sabotage didn't happen and wasn't used up."] },
    { title: "Your sabotage didn't happen", lines: ["You kept going, so the sabotage and False Trail didn't happen and weren't used up."] },
    { title: "Your sabotage didn't happen", lines: ["You kept going, so the sabotage and Cover Story didn't happen and weren't used up."] },
    { title: 'You blew up the bridge', lines: [] },
    null,
  ]);
  assert.match(days[0]!.spoken, /Someone spied on you\. You blew up the bridge\.$/);
  assert.match(days[3]!.spoken, /Nobody spied on you\. Your sabotage didn't happen\.$/);
  assert.match(days[7]!.spoken, /Nobody spied on you\.$/);
});

test("the mole's sightings say who they could blame", () => {
  const saw = (days: Parameters<typeof asMole>[0]) => yourDays(asMole(days)).saw.map(({ day, text, trick, end }) => `${day} ${text}${trick ? '?' : ''}${end}`);
  assert.deepEqual(saw([
    { slips: [0, M], own: blew(), saw: [[M, 'slip'], [J, 'stay']] },
    { slips: [0, M], lies: [M], own: blew(), saw: [[M, 'slip']] },
    { slips: [0], own: blew('falseTrail', J), saw: [[J, 'stay']] },
    { slips: [M], saw: [[M, 'slip']] },
  ]), [
    '1 Magda stopped. You could blame them. The bridge blew up on a day they stopped.',
    '1 Juno kept going. Hard to blame. The bridge blew up, but they kept going.',
    '2 Said they kept going, a lie. Magda stopped. You could blame them. The bridge blew up on a day they stopped.',
    '3 Juno kept going. Your False Trail made them look as if they stopped.',
    '4 Magda stopped. Not much use to you. No sabotage that day.',
  ]);
});

test('an innocent is told nothing of the sort', () => {
  const { days } = yourDays(truth([{ slips: [0] }]));
  assert.ok(!('mine' in days[0]!));
  assert.match(days[0]!.spoken, /Nobody spied on you\.$/);
});
