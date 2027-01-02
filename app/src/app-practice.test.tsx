/// <reference types="jest" />
// The practice mystery through its screens.
import { button, gameAt, KEY, launch, lib, mockDisk, mockFelt, mockLuck, path, PLAYER, press, put, words } from './app-for-tests';

import { candidates, newPractice, SEATS, type Pair, type Practice, type Seat } from './game/practice';
import {
  accuseButton, claim, clueRows, happened, nameOf, newsRows, PRACTICE, replies, roadLines, sayButton, says, sawYesterday, shareButton, spyButton, talkOpening, verdict,
} from './words/practice';

const SAVE = 'trust-no-sole-practice';
const page = () => words().join('\n');
const practice = () => JSON.parse(mockDisk.get(SAVE)!) as Practice;
const has = (...texts: string[]) => texts.forEach((text) => expect(page()).toContain(text));
const labelled = (label: string) => lib.screen.queryAllByLabelText(label).length > 0;

const open = async (fontScale?: number, size?: [number, number]) => {
  await launch('/', undefined, fontScale, size);
  // With a game on, the app opens in it.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { router } = require('expo-router') as typeof import('expo-router');
  if (path() !== '/') await lib.act(() => router.dismissTo('/'));
  await press(/^Practice mystery/);
};

type Choices = { one: Seat; lie1: boolean; share: boolean; two: Pair; lie2: boolean; vote: Seat };
const done = (seed: number, c: Choices, you = PLAYER.shoe as Practice['you']): Practice => ({ ...newPractice(you, seed), ...c, at: 'reveal' });
/** A seed and choices whose reveal says this. */
function find(note: RegExp, right: boolean, lie = false) {
  for (let seed = 1; seed < 400; seed++) {
    for (const one of SEATS) {
      for (const vote of SEATS) {
        const two: Pair = [(one + 1) % 7, (one + 3) % 7];
        const c: Choices = { one, lie1: lie, share: !lie, two, lie2: lie, vote };
        const v = verdict(done(seed, c));
        if (v.right === right && note.test(v.note)) return { seed, c };
      }
    }
  }
  throw new Error(`No path says ${note}`);
}

const who = (seat: Seat) => nameOf(practice(), seat);
const choose = (seat: Seat, role: 'radio' | 'checkbox' = 'radio') => press(who(seat), role);
const say = async (kept: boolean) => {
  await press(kept ? PRACTICE.say.kept : PRACTICE.say.stopped, 'radio');
  await press(sayButton(kept));
};
/** What each page asks of you, in order. */
const steps = (c: Choices): (() => Promise<unknown>)[] => [
  () => press(PRACTICE.meet.go),
  () => press(PRACTICE.meet.choose),
  async () => { await choose(c.one); await press(spyButton([who(c.one)])); },
  () => say(c.lie1),
  () => press(PRACTICE.news.see),
  () => press(PRACTICE.next),
  () => press(c.share ? shareButton(practice()) : PRACTICE.talk.keep),
  () => press(PRACTICE.next),
  () => press(PRACTICE.gift.choose),
  async () => { await choose(c.two[0], 'checkbox'); await choose(c.two[1], 'checkbox'); await press(spyButton(c.two.map(who))); },
  () => say(c.lie2),
  () => press(PRACTICE.news.see),
  () => press(PRACTICE.saw.vote),
  async () => { await choose(c.vote); await press(accuseButton(who(c.vote))); },
];
const play = async (c: Choices, upTo = 14) => { for (const step of steps(c).slice(0, upTo)) await step(); };

const C: Choices = { one: 0, lie1: false, share: true, two: [1, 2], lie2: false, vote: 3 };
const SEED = 3;
const BANNED = /night \d|\b\d(st|nd|rd|th) night|both nights|calais|paris|lyon|geneva|turin|florence/i;

beforeEach(() => put(null));

test('every page says what the path says, with no numbered nights or town names', async () => {
  mockLuck.push(SEED);
  await open();
  const p = () => practice();
  const looks = [
    () => has(PRACTICE.meet.title, says(nameOf(p(), 5), PRACTICE.meet.notMe)),
    () => roadLines(p()).forEach((one) => expect(labelled(says(nameOf(p(), one.seat), one.line))).toBe(true)),
    () => has(PRACTICE.spy.one),
    () => has(PRACTICE.say.ask, PRACTICE.say.note),
    () => { has(PRACTICE.news.first, newsRows(p())[0]!.counted); expect(page()).not.toContain(PRACTICE.onlyYou); },
    () => has(sawYesterday(p()).about, PRACTICE.onlyYou),
    () => talkOpening(p()).forEach((one) => has(says(nameOf(p(), one.seat), one.line))),
    () => { replies(p()).forEach((one) => has(says(nameOf(p(), one.seat), one.line))); has(PRACTICE.opinions); },
    () => has(PRACTICE.gift.title, PRACTICE.gift.note, PRACTICE.gift.without),
    () => has(PRACTICE.spy.two, PRACTICE.spy.gift),
    () => has(PRACTICE.say.ask),
    () => has(PRACTICE.news.again, newsRows(p())[1]!.counted, PRACTICE.news.onlyYou),
    () => has(PRACTICE.saw.today, ...clueRows(p()).filter((row) => row.day === 'today').map((row) => row.line.replace(/ today$/, ''))),
    () => has(PRACTICE.vote.ask, PRACTICE.clues.title),
    () => has(verdict(p()).spoken, verdict(p()).note),
  ];
  const acts = steps(C);
  for (let i = 0; i < looks.length; i++) {
    looks[i]!();
    expect(page()).not.toMatch(BANNED);
    expect(button(PRACTICE.leave)).toBeTruthy();
    await acts[i]?.();
  }
  expect(practice()).toMatchObject({ at: 'reveal', ...C });
});

test.each([
  ['right, proven', /^Only you and \w+ stopped today/, true],
  ['right, a clue from yesterday', /A good clue, not proof\./, true],
  ['right, a guess', /^Good guess\. Your clues left \d suspects\./, true],
  ['wrong, though you saw the mole stop', /That had to be the mole\./, false],
  ['wrong, though you saw them keep going', /keep going\. The mole had to stop\./, false],
  ['wrong, and open', /^It could have been \w+\. Your clues left \d suspects\./, false],
  ['wrong, having seen a stop', /You saw \w+ stop yesterday, but only to spy\./, false],
  ['wrong, an admitted stop', /did stop yesterday, but only to spy\./, false],
] as const)('the reveal when %s', async (_, note, right) => {
  const { seed, c } = find(note, right);
  mockLuck.push(seed);
  await open();
  await play(c);
  const v = verdict(practice());
  expect(v.right).toBe(right);
  expect(v.note).toMatch(note);
  has(v.note);
  expect(labelled(v.spoken)).toBe(true);
  expect(v.spoken.startsWith(right ? 'Right. ' : 'Wrong. ')).toBe(true);
  expect(labelled(says(who(c.vote), PRACTICE.reveal.told))).toBe(!right);
  await press(PRACTICE.reveal.happened);
  const story = happened(practice());
  [...story.yesterday, ...story.today].forEach((part) => expect(labelled(`${part.who === 'you' ? PRACTICE.you : who(part.who)}. ${part.line}`)).toBe(true));
  has(PRACTICE.reveal.full);
  await press(PRACTICE.close);
  has(v.note);
});

test.each([
  [false, false, false],
  [false, true, true],
  [true, false, true],
  [true, true, false],
])('said kept going %s then %s, shared %s: both sightings, the replies and your clues', async (lie1, lie2, share) => {
  for (const stops of [true, false]) {
    mockDisk.delete(SAVE);
    const seed = 11;
    const p = newPractice(PLAYER.shoe, seed);
    const one = SEATS.find((seat) => (seat === p.deal.mole || seat === p.deal.liar) === stops)!;
    const c: Choices = { one, lie1, share, two: [p.deal.mole, (p.deal.mole + 1) % 7], lie2, vote: p.deal.mole };
    mockLuck.push(seed);
    await open();
    await play(c, 5);
    expect(sawYesterday(practice()).stopped).toBe(stops);
    has(sawYesterday(practice()).about);
    await play5to(c, 7);
    replies(practice()).forEach((reply) => has(says(who(reply.seat), reply.line)));
    await play5to(c, 13, 7);
    await press(PRACTICE.clues.title);
    const rows = clueRows(practice());
    rows.forEach((row) => expect(labelled(row.cleared ? `${row.line}. ${PRACTICE.clues.notMole}` : row.line)).toBe(true));
    newsRows(practice()).forEach((row) => expect(labelled(`${row.day}: ${row.counted}`)).toBe(true));
    const said = claim(practice());
    expect(labelled(`${says(who(said.seat), said.line)} ${PRACTICE.clues.lie}`)).toBe(true);
    await press(PRACTICE.close);
    await play5to(c, 14, 13);
    await press(PRACTICE.reveal.happened);
    const story = happened(practice());
    expect(story.yesterday[2]!.line.endsWith(', then lied')).toBe(lie1);
    expect(story.today[1]!.line.endsWith(', then lied')).toBe(lie2);
    has(story.yesterday[2]!.line, story.today[1]!.line);
    expect(candidates(practice())).toContain(practice().deal.mole);
  }
});
/** The pages from one to another. */
async function play5to(c: Choices, to: number, from = 5) {
  for (const step of steps(c).slice(from, to)) await step();
}

test('each step survives a restart, and leaving keeps progress', async () => {
  mockLuck.push(SEED);
  await open();
  for (const step of steps(C)) {
    await step();
    const [before, kept] = [page(), mockDisk.get(SAVE)];
    await launch('/practice');
    expect(page()).toBe(before);
    expect(mockDisk.get(SAVE)).toBe(kept);
    if (practice().at === 'reveal') break;
    await open();
    expect(page()).toBe(before);
    await press(PRACTICE.leave);
    expect(path()).toBe('/');
    await press(/^Practice mystery/);
    expect(page()).toBe(before);
    expect(mockDisk.get(SAVE)).toBe(kept);
  }
  expect(practice()).toMatchObject({ at: 'reveal', vote: 3 });
  // A finished one isn't carried on: the Home entry starts a new one.
  await open();
  expect(practice()).toMatchObject({ at: 'meet' });
});

test.each([
  JSON.stringify({ version: 2, four: ['pip', 'otto', 'juno', 'magda'], parts: [0, 1, 2, 3], at: 'intro', seed: 1 }),
  JSON.stringify({ ...newPractice('rufus', 1), at: 'vote' }),
  '{',
])('an older or broken save counts as none: %s', async (text) => {
  mockDisk.set(SAVE, text);
  await launch('/practice');
  expect(path()).toBe('/');
  await open();
  expect(practice()).toMatchObject({ version: 3, at: 'meet' });
});

test('Skip forgets the practice, and Play again draws again', async () => {
  mockLuck.push(SEED);
  await open();
  await press(PRACTICE.meet.go);
  await press(PRACTICE.skip);
  expect(path()).toBe('/');
  expect(mockDisk.get(SAVE)).toBe('');
  has(PRACTICE.about);

  mockLuck.push(SEED, 11);
  await press(/^Practice mystery/);
  await play(C);
  await press(PRACTICE.reveal.again);
  expect(practice()).toMatchObject({ at: 'meet', seed: 11 });
});

test('nothing happens until someone is chosen, panels say what is selected, and choices are felt', async () => {
  mockFelt.length = 0;
  mockLuck.push(SEED);
  await open();
  await play(C, 2);
  await press(PRACTICE.spy.chooseOne);
  expect(practice().at).toBe('spy1');
  await choose(0);
  expect(button(who(0), 'radio').props.accessibilityState).toMatchObject({ checked: true });
  expect(button(who(1), 'radio').props.accessibilityState).toMatchObject({ checked: false });
  await press(spyButton([who(0)]));
  expect(mockFelt).toContain('heavy');
  await press(PRACTICE.say.choose);
  expect(practice().at).toBe('say1');
  await play5to(C, 9, 3);
  await choose(1, 'checkbox');
  await press(PRACTICE.spy.chooseTwo);
  expect(practice().at).toBe('spy2');
  // A third takes the place of the first.
  await choose(2, 'checkbox');
  await choose(4, 'checkbox');
  await press(spyButton([who(2), who(4)]));
  expect(practice().two).toEqual([2, 4]);
});

test('a game in progress is left as it was, and no player means no practice', async () => {
  put(gameAt('energy', 2));
  const kept = mockDisk.get(KEY);
  mockLuck.push(SEED);
  await open();
  await play(C);
  await press(PRACTICE.leave);
  expect(mockDisk.get(KEY)).toBe(kept);
  expect(button(/^Continue/)).toBeTruthy();

  mockDisk.clear();
  await launch('/practice');
  expect(path()).toBe('/');
  expect(mockDisk.get(SAVE)).toBeUndefined();
});

test.each(['pip', 'magda'] as const)('a player with the %s shoe meets Rufus in its place', async (shoe) => {
  mockDisk.set(KEY, JSON.stringify({ ...JSON.parse(mockDisk.get(KEY)!), player: { ...PLAYER, shoe } }));
  mockLuck.push(SEED);
  await open();
  await play(C, 2);
  const names = SEATS.map(who);
  expect(names).toContain('Rufus');
  expect(names.map((n) => n.toLowerCase())).not.toContain(shoe);
});

test.each([[375, 667], [320, 568]])('large text on a %s x %s phone keeps every choice and button', async (w, h) => {
  mockLuck.push(SEED);
  await open(2, [w, h]);
  expect(button(PRACTICE.skip)).toBeTruthy();
  await play(C);
  await press(PRACTICE.reveal.happened);
  await press(PRACTICE.close);
  expect(button(PRACTICE.reveal.again)).toBeTruthy();
});
