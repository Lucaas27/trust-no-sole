/// <reference types="jest" />
// The practice mystery through its screens.
import { button, gameAt, KEY, launch, lib, mockDisk, mockFelt, mockLuck, path, PLAYER, press, put, words } from './app-for-tests';

import { travellers } from '@trust-no-sole/art';
import { candidates, fibberOf, moleOf, newPractice, opening, stopped, type Practice, type Seat } from './game/practice';
import { PRACTICE } from './words/practice';

const SAVE = 'trust-no-sole-practice';
const NAMES = ['Pip', 'Otto', 'Juno', 'Magda'] as const;
const page = () => words().join('\n');
const practice = () => JSON.parse(mockDisk.get(SAVE)!) as Practice;
const name = (seat: Seat) => NAMES[seat];
const labels = () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { screen } = require('@testing-library/react-native') as typeof import('@testing-library/react-native');
  return (label: RegExp) => screen.queryAllByLabelText(label).length > 0;
};

const open = async (fontScale?: number, size?: [number, number]) => {
  await launch('/', undefined, fontScale, size);
  // With a game on, the app opens in it.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { router } = require('expo-router') as typeof import('expo-router');
  if (path() !== '/') await lib.act(() => router.dismissTo('/'));
  await press(/^Practice mystery/);
};
const mine = () => {
  const p = practice();
  return `I spied on ${name(p.one!)}. ${name(p.one!)} ${stopped(p, p.one!, 1) ? 'stopped too' : 'kept going'}.`;
};
const spyOne = async (seat: Seat) => {
  await press(new RegExp(`^${name(seat)}`), 'radio');
  await press(`Spy on ${name(seat)}`);
};
const spyTwo = async (a: Seat, b: Seat) => {
  await press(new RegExp(`^${name(a)}`), 'checkbox');
  await press(new RegExp(`^${name(b)}`), 'checkbox');
  await press(`Spy on ${name(a)} and ${name(b)}`);
};
const accuse = async (seat: Seat) => {
  await press(new RegExp(`^${name(seat)}\\.`), 'radio');
  await press(`Accuse ${name(seat)}`);
};
/** From the first page to the vote. */
async function toVote(one: Seat, share: boolean, two: [Seat, Seat]) {
  await press('Start night 1');
  await spyOne(one);
  await press('Continue');
  await press(share ? `Say: "${mine()}"` : 'Keep it private');
  await press('Continue');
  await spyTwo(...two);
  await press('Continue');
}

/** Chance's number for a practice, and who plays which part in it. */
const LUCK = 3;
const parts = () => newPractice(PLAYER, LUCK);
const [mole, fibber, c, d] = parts().parts;

beforeEach(() => put(null));

test('a correct accusation with proof: the result, the sighting that settled it and the mole out of its shoe', async () => {
  mockLuck.push(LUCK);
  await open();
  expect(page()).toMatch('One of us is the mole.');
  expect(page()).toMatch("You're innocent.");
  expect(page()).toMatch('Road to Rome: 5 days');
  await press('Start night 1');
  expect(page()).toMatch('In a real trip, stopping costs you distance.');
  await spyOne(fibber);
  expect(page()).toMatch('3 stopped');
  expect(page()).toMatch('2 lied');
  expect(page()).toMatch(`You saw ${name(fibber)} stop.`);
  expect(page()).toMatch(PRACTICE.onlyYou);
  expect(page()).toMatch(PRACTICE.claims);
  await press('Continue');
  expect(page()).toMatch('Anyone can lie.');
  await press(`Say: "${mine()}"`);
  await press('Continue');
  expect(page()).toMatch(PRACTICE.opinions);
  expect(page()).toMatch('In a real trip you only spy on two if you walk double your goal.');
  await spyTwo(mole, c);
  expect(page()).toMatch('2 stopped');
  expect(page()).toMatch('1 lied');
  expect(page()).toMatch('Someone spied on you today.');
  await press('Continue');
  expect(labels()(new RegExp(`^${name(mole)}\\. ${PRACTICE.onlyYou}\\. Night 2: Stopped`))).toBe(true);
  await accuse(mole);
  expect(page()).toMatch('You got the mole');
  expect(page()).toMatch(`${name(mole)} is the mole.`);
  expect(page()).toMatch(`You saw ${name(mole)} stop on night 2, when only you and one other did.`);
  expect(page()).toMatch(`${name(fibber)} stopped on night 1 to spy on ${name(d)}, then lied.`);
  expect(page()).toMatch('Real trips: 5 days, lies and mole tricks.');
  expect(labels()(/Night 1: Stopped, Spied on/)).toBe(false);
  await press(PRACTICE.reveal.both);
  expect(labels()(new RegExp(`^${name(mole)}\\. Night 1: Stopped, Spied on ${name(c)}, Sabotaged, Lied\\. Night 2: Stopped, Spied on you, Sabotaged, Lied\\.`))).toBe(true);
  expect(labels()(new RegExp(`^${name(fibber)}\\. Night 1: Stopped, Spied on ${name(d)}, Lied\\. Night 2: Kept going\\.`))).toBe(true);
  expect(labels()(/^You\. Night 1: Stopped/)).toBe(true);
});

test('seeing only people who kept going can leave one: that is proof too', async () => {
  mockLuck.push(LUCK);
  await open();
  await toVote(d, false, [c, fibber]);
  await accuse(mole);
  expect(page()).toMatch('You got the mole');
  expect(page()).toMatch(`so only ${name(mole)} was left.`);
});

test('a right guess without proof is called a guess, and says which two were left', async () => {
  mockLuck.push(LUCK);
  await open();
  await toVote(mole, false, [c, d]);
  await accuse(mole);
  expect(page()).toMatch('Good guess');
  expect(page()).not.toMatch('You got the mole');
  expect(page()).toMatch(/Your clues left \w+ and \w+\. Either could have done it\./);
});

test('wrong with proof in hand: the clues did point to the mole, and what the accused really did', async () => {
  mockLuck.push(LUCK);
  await open();
  await toVote(c, true, [mole, d]);
  await accuse(fibber);
  expect(page()).toMatch('Not this time');
  expect(page()).toMatch(`Your clues did point to ${name(mole)}.`);
  expect(page()).toMatch(`${name(fibber)} stopped on night 1 to spy on ${name(d)}, then lied. ${name(fibber)} kept going on night 2, so could not have sabotaged that night.`);
  expect(page()).toMatch(PRACTICE.reveal.notSeen);
});

test('wrong without proof: the two that were possible, and no claim that anything was proven', async () => {
  mockLuck.push(LUCK);
  await open();
  await toVote(fibber, false, [c, d]);
  await accuse(c);
  expect(candidates(practice())).toHaveLength(2);
  expect(page()).toMatch('Not this time');
  expect(page()).not.toMatch('did point');
  expect(page()).toMatch(/Your clues left \w+ and \w+\./);
  expect(page()).toMatch(`${name(c)} kept going both nights. A mole has to stop to sabotage.`);
});

test('sharing a stop is denied and turns suspicion on you; a private clue says nothing', async () => {
  mockLuck.push(LUCK);
  await open();
  await press('Start night 1');
  await spyOne(mole);
  await press('Continue');
  await press(`Say: "${mine()}"`);
  expect(page()).toMatch("That's not true!");
  expect(page()).toMatch(`I think it's ${name(mole)}.`);
  await press('Continue');
  expect(labels()(new RegExp(`^${name(mole)} suspects you\\.`))).toBe(true);

  mockLuck.push(LUCK);
  await press('Skip practice');
  await press(/^Practice mystery/);
  await press('Start night 1');
  await spyOne(c);
  await press('Continue');
  await press('Keep it private');
  expect(page()).toMatch('Nobody learns your clue.');
  expect(page()).not.toMatch('I spied on');
  await press('Continue');
  expect(labels()(new RegExp(`^${name(opening(practice()).think.by)} suspects`))).toBe(true);
});

test('sharing that someone kept going clears them in the others’ eyes', async () => {
  mockLuck.push(LUCK);
  await open();
  await press('Start night 1');
  await spyOne(c);
  await press('Continue');
  await press(`Say: "${mine()}"`);
  expect(page()).toMatch(`${name(c)} looks relieved.`);
  await press('Continue');
  expect(labels()(new RegExp(`suspects ${name(c)}\\.`))).toBe(false);
});

test('each step survives a restart, and Back leaves for Home without undoing anything', async () => {
  mockLuck.push(LUCK);
  await open();
  const steps = [
    () => press('Start night 1'),
    () => spyOne(0),
    () => press('Continue'),
    () => press('Keep it private'),
    () => press('Continue'),
    () => spyTwo(1, 2),
    () => press('Continue'),
    () => accuse(3),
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
  expect(practice()).toMatchObject({ at: 'reveal', vote: 3 });
  // A finished one isn't carried on: the Home entry starts a new one.
  await open();
  expect(practice()).toMatchObject({ at: 'intro' });
});

test('an older saved practice starts fresh', async () => {
  mockDisk.set(SAVE, JSON.stringify({ version: 1, pair: ['pip', 'otto'], rest: ['juno', 'magda', 'bramble'], mole: 0, at: 'breakfast', suspect: 0 }));
  await open();
  expect(practice()).toMatchObject({ version: 2, at: 'intro' });
});

test('Skip forgets the practice, and Play again draws again', async () => {
  mockLuck.push(LUCK);
  await open();
  await press('Start night 1');
  await press('Skip practice');
  expect(path()).toBe('/');
  expect(mockDisk.get(SAVE)).toBe('');
  expect(page()).toMatch(PRACTICE.about);

  mockLuck.push(LUCK, 11);
  await press(/^Practice mystery/);
  await toVote(0, false, [1, 2]);
  await accuse(0);
  await press('Play again');
  expect(practice()).toMatchObject({ at: 'intro', seed: 11 });
});

test('nothing happens until someone is chosen, and spying and accusing are felt', async () => {
  mockFelt.length = 0;
  await open();
  await press('Start night 1');
  await press('Choose who to spy on');
  expect(practice().at).toBe('night1');
  await spyOne(0);
  expect(mockFelt).toContain('heavy');
  await press('Continue');
  await press('Keep it private');
  await press('Continue');
  await press(/^Otto/, 'checkbox');
  await press('Choose two to spy on');
  expect(practice().at).toBe('morning');
});

test('a game in progress and the first-run page are left as they were', async () => {
  put(gameAt('energy', 2));
  const kept = mockDisk.get(KEY);
  await open();
  await toVote(0, true, [1, 2]);
  await accuse(0);
  await press('Home');
  expect(mockDisk.get(KEY)).toBe(kept);
  expect(button(/^Continue/)).toBeTruthy();

  mockDisk.clear();
  await launch('/practice');
  expect(path()).toBe('/');
  expect(mockDisk.get(SAVE)).toBeUndefined();
});

test.each(['pip', 'magda'] as const)('a player with the %s shoe meets four other travellers', async (shoe) => {
  mockDisk.set(KEY, JSON.stringify({ ...JSON.parse(mockDisk.get(KEY)!), player: { ...PLAYER, shoe } }));
  await open();
  expect(practice().four).not.toContain(shoe);
  for (const one of practice().four) expect(page()).toMatch(travellers[one].name);
});

test('large text on a small phone keeps every choice and button', async () => {
  mockLuck.push(LUCK);
  await open(2, [375, 667]);
  expect(button('Skip practice')).toBeTruthy();
  await toVote(moleOf(parts()), true, [fibberOf(parts()), c]);
  await accuse(mole);
  await press(PRACTICE.reveal.both);
  expect(button('Play again')).toBeTruthy();
});
