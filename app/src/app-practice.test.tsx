/// <reference types="jest" />
// The practice mystery through its screens.
import { button, gameAt, KEY, launch, lib, mockDisk, mockFelt, mockLuck, path, PLAYER, press, put, words } from './app-for-tests';

import { travellers } from '@trust-no-sole/art';
import { PRACTICE } from './words/practice';

const SAVE = 'trust-no-sole-practice';
const page = () => words().join('\n');
const practice = () => JSON.parse(mockDisk.get(SAVE)!) as { mole: number; at: string; pair: string[] };
const NAMES = ['Pip', 'Otto'] as const;

const open = async (fontScale?: number, size?: [number, number]) => {
  await launch('/', undefined, fontScale, size);
  // With a game on, the app opens in it.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { router } = require('expo-router') as typeof import('expo-router');
  if (path() !== '/') await lib.act(() => router.dismissTo('/'));
  await press(/^Practice mystery/);
};
const choose = async (name: string, done: string) => {
  await press(name, 'radio');
  await press(done);
};

/** Who is the mole, from nothing but the words the pages showed. */
function deduce(shown: string) {
  const [, a, b] = /Only (\w+) and (\w+) stopped last night\./.exec(shown)!;
  expect(shown).toMatch('Two travellers stopped: you and one other.');
  const [, watched, what] = /You saw (\w+) (stop|keep going)\./.exec(shown)!;
  expect([a, b]).toContain(watched);
  return what === 'stop' ? watched! : watched === a ? b! : a!;
}

beforeEach(() => put(null));

test.each([0, 1].flatMap((mole) => [0, 1].flatMap((watch) => [0, 1].map((vote) => ({ mole, watch, vote })))))(
  'mole $mole, watching $watch, voting $vote: the pages alone name the mole, and the reveal says why',
  async ({ mole, watch, vote }) => {
    mockLuck.push(mole);
    await open();
    expect(path()).toBe('/practice');
    let shown = page();
    expect(shown).toMatch("You're innocent.");
    expect(shown).toMatch('The mole blew up the bridge');
    expect(shown).toMatch("Stopping isn't proof:");
    await choose(NAMES[vote]!, `Suspect ${NAMES[vote]}`);
    expect(page()).toMatch(`You told everyone you suspect ${NAMES[vote]}.`);
    await choose(NAMES[watch]!, `Watch ${NAMES[watch]}`);
    shown += page();
    for (const name of NAMES) expect(page()).toMatch(`${name}: "I kept going."`);
    expect(page()).toMatch(PRACTICE.onlyYou);
    await press('Continue');
    shown += page();
    expect(deduce(shown)).toBe(NAMES[mole]);
    await choose(NAMES[vote]!, 'Cast my vote');
    const end = page();
    expect(end).toMatch(mole === vote ? 'You got the mole' : 'Not this time');
    expect(end).toMatch(`${NAMES[mole]} is the mole.`);
    expect(end).toMatch(watch === mole ? `You saw ${NAMES[watch]} stop on night 2.` : `${NAMES[watch]} kept going on night 2, so it's ${NAMES[mole]}.`);
    expect(end).toMatch(`${NAMES[1 - mole]} had stopped to`);
    expect(end).toMatch('Full game: reach Rome or name the mole.');
    expect(end).not.toMatch(/journey is (over|lost)|you lose/i);
  },
);

test('the words keep the rules: no spy, walk, sole or fraction', () => {
  expect(JSON.stringify([PRACTICE, jest.requireActual('./words/practice').CHARACTERS])).not.toMatch(/\bsp(y|ied)\b|\bwalk|\bsoles?\b|%|\d\/\d/i);
});

test('each step survives a restart, and Back leaves for Home without undoing anything', async () => {
  mockLuck.push(1);
  await open();
  const steps = [
    () => choose('Pip', 'Suspect Pip'),
    () => choose('Otto', 'Watch Otto'),
    () => press('Continue'),
    () => choose('Otto', 'Cast my vote'),
  ];
  for (const step of steps) {
    await step();
    const [before, kept] = [page(), mockDisk.get(SAVE)];
    await launch('/practice');
    expect(page()).toBe(before);
    expect(mockDisk.get(SAVE)).toBe(kept);
    if (practice().at === 'reveal') break;
    await open();
    expect(page()).toBe(before);
    await lib.testRouter.back('/');
    expect(path()).toBe('/');
    await press(/^Practice mystery/);
    expect(page()).toBe(before);
    expect(mockDisk.get(SAVE)).toBe(kept);
  }
  expect(practice()).toMatchObject({ at: 'reveal', mole: 1 });
  // A finished one isn't carried on: the Home entry starts a new one.
  await open();
  expect(practice()).toMatchObject({ at: 'night1' });
});

test('Skip forgets the practice, and Play again draws a new mole', async () => {
  mockLuck.push(0);
  await open();
  await choose('Pip', 'Suspect Pip');
  await press('Skip practice');
  expect(path()).toBe('/');
  expect(mockDisk.get(SAVE)).toBe('');
  expect(page()).toMatch(PRACTICE.about);

  mockLuck.push(0, 1);
  await press(/^Practice mystery/);
  await choose('Pip', 'Suspect Pip');
  await choose('Pip', 'Watch Pip');
  await press('Continue');
  await choose('Pip', 'Cast my vote');
  await press('Play again');
  expect(practice()).toMatchObject({ at: 'night1', mole: 1 });
});

test('nothing is said until someone is chosen', async () => {
  mockFelt.length = 0;
  await open();
  await press('Choose a suspect');
  expect(practice().at).toBe('night1');
  await choose('Otto', 'Suspect Otto');
  await press('Choose who to watch');
  expect(practice().at).toBe('breakfast');
  expect(mockFelt).not.toContain('heavy');
  await choose('Otto', 'Watch Otto');
  expect(mockFelt).toContain('heavy');
});

test('a game in progress and the first-run page are left as they were', async () => {
  put(gameAt('energy', 2));
  const kept = mockDisk.get(KEY);
  await open();
  await choose('Pip', 'Suspect Pip');
  await choose('Pip', 'Watch Pip');
  await press('Continue');
  await choose('Pip', 'Cast my vote');
  await press('Home');
  expect(mockDisk.get(KEY)).toBe(kept);
  expect(button(/^Continue/)).toBeTruthy();

  mockDisk.clear();
  await launch('/practice');
  expect(path()).toBe('/');
  expect(mockDisk.get(SAVE)).toBeUndefined();
});

test.each(['pip', 'otto'] as const)('a player with the %s shoe has two other suspects', async (shoe) => {
  mockDisk.set(KEY, JSON.stringify({ ...JSON.parse(mockDisk.get(KEY)!), player: { ...PLAYER, shoe } }));
  await open();
  expect(practice().pair).not.toContain(shoe);
  const [a, b] = practice().pair.map((one) => travellers[one as 'juno'].name);
  expect(page()).toMatch(`Only ${a} and ${b} stopped last night.`);
});

test('large text on a small phone keeps every choice and button', async () => {
  await open(2, [375, 667]);
  await choose('Pip', 'Suspect Pip');
  expect(button('Skip practice')).toBeTruthy();
  await choose('Otto', 'Watch Otto');
  await press('Continue');
  await choose('Otto', 'Cast my vote');
  expect(button('Play again')).toBeTruthy();
});
