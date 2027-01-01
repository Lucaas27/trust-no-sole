/// <reference types="jest" />
// The first game on its pages: one new thing a day, and nothing before its day.
import { KEY, PLAYER, button, doubleTap, gameAt, launch, lib, mockDisk, noSecrets, path, phone, playing, press, put, saved, skipClip, words } from './app-for-tests';

import { choosePace, chooseTurn, firstGame, next, type Game, type Step } from './game/flow';

const SLOW = 5;
const all = () => words().join('\n');
/** The first game at a step. On every day but the first you spy on someone, unless that day is Slow. */
function firstAt(step: Step, day = 1, slow: readonly number[] = []): Game {
  let game: Game = { ...firstGame(PLAYER, 11, 5), turned: true };
  while (game.at !== step || game.trip.day < day) {
    if (game.at === 'again') throw new Error(`No ${step} on day ${day}`);
    if (game.at === 'energy' && slow.includes(game.trip.day)) game = choosePace(game, SLOW);
    if (game.at === 'turn') game = chooseTurn(chooseTurn(game, { move: 'slip' }), { follow: [2], alibi: 'slip' });
    if (game.at === 'verdict') game = { ...game, pick: 1 };
    game = next(game, 0);
  }
  return game;
}
const open = async (game: Game, fontScale?: number) => {
  put(game, false);
  await launch('/', undefined, fontScale);
  if (path() === '/') await press(/^Continue/);
  await skipClip();
};

/** Never in a first game, until everything is over. */
const SECOND_GAME = /errand|trick|Sole Suspect|group suspects|[Ss]uspect|What everyone said|Your days|framed|False Trail|Cover Story/;
/** What a page may not say yet, by the day it comes in. */
const COMES_IN: [day: number, what: RegExp][] = [
  [2, /\bspy|Spy|slip|Slip|Your notes|No spying|your turn/],
  [3, /\blie|\blied|\bsay\b|\bsaid\b|tell everyone|I stayed/],
  [4, /abotage|blew up|blow up|bridge|could be the mole|Could be|Can't be/],
  [5, /must slip away to|[Vv]ote/],
];
const PAGES: readonly Step[] = ['map', 'energy', 'turn', 'headline', 'last', 'verdict'];
function nothingEarly({ at, trip: { day } }: Game) {
  const page = all();
  expect(page).not.toMatch(SECOND_GAME);
  expect(lib.screen.queryAllByRole('tab')).toHaveLength(0);
  if (at !== 'role') expect(page).not.toMatch(/Your role/);
  if (PAGES.includes(at)) for (const [first, what] of COMES_IN) if (day < first) expect(page).not.toMatch(what);
}

test('someone new plays the first game: nothing is on a page before its day, shut or open, seen or heard', async () => {
  for (const slow of [[], [2, 3]]) {
    mockDisk.clear();
    await launch();
    lib.screen.getByText(/One of you is the mole\./);
    await press('Play');
    expect(path()).toBe('/shoe');
    await press('Continue');
    lib.screen.getByText('Enter your name.');
    await press(/^Otto/);
    await lib.fireEvent.changeText(lib.screen.getByLabelText('Your name'), 'Lena ');
    await press('Continue');
    expect(saved()!.trip.players[0]).toEqual({ name: 'Lena', shoe: 'otto', bot: false });
    const steps: Step[] = [];
    while (saved()!.at !== 'unmask') {
      const now = saved()!;
      steps.push(now.at);
      // While the clip plays, and after it.
      nothingEarly(now);
      await skipClip();
      nothingEarly(now);
      noSecrets();
      // Closing the app here comes back to the same page.
      const before = mockDisk.get(KEY);
      await launch();
      if (path() === '/') await press(/^Continue/);
      expect(path()).toBe(`/game/${now.at}`);
      expect(mockDisk.get(KEY)).toBe(before);
      nothingEarly(now);
      const notes = lib.screen.queryAllByRole('button', { name: /^Your notes/ });
      const { day } = now.trip;
      expect([now.at, day, notes.length]).toEqual([now.at, day, ['energy', 'turn', 'headline', 'last', 'verdict'].includes(now.at) && (day > 2 || (day === 2 && now.at === 'headline')) ? 1 : 0]);
      if (notes.length) {
        await doubleTap(/^Your notes/);
        lib.screen.getByText('What you saw');
        nothingEarly(now);
        await doubleTap(/^Your notes/);
      }
      if (now.at === 'role') {
        await doubleTap(/^Your role/);
        await doubleTap(/^Your role/);
      }
      if (now.at === 'energy' && slow.includes(day)) await press(/^Slow/, 'radio');
      if (now.at === 'turn') {
        await press(/^Slip away\. /, 'radio');
        await press(new RegExp(`^${now.trip.players[2]!.name}, bot`));
        if (day > 2) await press('I slipped away', 'radio');
        nothingEarly(now);
      }
      if (now.at === 'verdict') await press(new RegExp(`^${now.trip.players[1]!.name}, bot`));
      await press(now.at === 'turn' ? 'Done' : now.at === 'last' ? 'Vote now' : now.at === 'verdict' ? 'Cast my vote' : 'Continue');
      if (now.at === 'turn') await skipClip();
    }
    expect(steps.filter((at) => ['tricks', 'errand', 'finished', 'suspect', 'morning'].includes(at))).toEqual([]);
    expect(steps.filter((at) => at === 'turn')).toHaveLength(slow.length ? 2 : 4);
  }
  // The second game still shows the page about the tricks.
  expect((JSON.parse(mockDisk.get(KEY)!) as { tricks: boolean }).tricks).toBe(false);
  await skipClip();
  for (const go of ['See what really happened', 'Continue', 'Play again']) await press(go);
  expect(saved()!.trip.parts).toBeUndefined();
});

test('Choose a pace: day 1 opens on Fast and only has distances, and day 2 adds spying', async () => {
  await open(firstAt('energy', 1));
  lib.screen.getByLabelText("New: your pace. You have 7 soles for all five days, so you can't go Fast every day.");
  expect(button('Fast, adds 160 kilometres, uses 2 soles.', 'radio').props.accessibilityState).toEqual({ checked: true });
  expect(lib.screen.queryByTestId('energy-room', { includeHiddenElements: true })).toBeNull();
  await press('Slow, adds 40 kilometres, uses 0 soles.', 'radio');
  expect(saved()!.pace).toBe(SLOW);
  await open(firstAt('energy', 2));
  expect(all()).not.toMatch(/New:/);
  expect(button('Steady, adds 80 kilometres, uses 1 sole. Spy on 1 player.', 'radio').props.accessibilityState).toEqual({ checked: true });
  lib.screen.getByText('You add less if you spy on the next page.');
});

test('Your turn: day 2 only asks what you do, and day 3 also what you say', async () => {
  const spying = 'New: spying. The mole has to slip away to cause trouble. Spy on a player to find out if they slipped away.';
  const saying = 'New: what you say. Tonight everyone says if they stayed or slipped away. Anyone can lie, even you.';
  const first = (game: Game) => game.trip.players[2]!.name;
  await open(firstAt('turn', 2));
  lib.screen.getByLabelText(spying);
  await press('Done');
  lib.screen.getByText("Choose what you'll do.");
  await press(/^Slip away\. /, 'radio');
  await press('Done');
  lib.screen.getByText('Pick one player to spy on.');
  await press(new RegExp(`^${first(saved()!)}, bot`));
  await press('Done');
  await skipClip();
  expect(saved()!.at).toBe('headline');

  await open(firstAt('turn', 3));
  expect(lib.screen.queryByLabelText(spying)).toBeNull();
  lib.screen.getByLabelText(saying);
  await press(/^Stay/, 'radio');
  await press('Done');
  lib.screen.getByText("Choose what you'll tell everyone.");

  // Going Slow on day 2 puts both lines on the page, each above its own question.
  await open(firstAt('turn', 3, [2]));
  const page = words();
  const at = [spying, "What you'll do", saying, "What you'll tell everyone"].map((one) => page.indexOf(one));
  expect(at).toEqual([...at].sort((a, b) => a - b));
  expect(at[0]).toBeGreaterThan(-1);

  await open(firstAt('turn', 4));
  expect(all()).not.toMatch(/New:/);
});

test('the mole must slip away: only on day 5, and alone', async () => {
  for (const day of [2, 3, 4, 5]) {
    await open(chooseTurn(firstAt('turn', day), { move: 'slip' }));
    expect(all()).not.toMatch(/You'll find out if they slipped away too/);
    expect(lib.screen.queryAllByText('The mole must slip away to blow up the bridge.')).toHaveLength(day === 5 ? 1 : 0);
  }
});

test('the Headline says a little more each day', async () => {
  const counts = () => words().filter((one) => one === 'slipped away' || one === 'lied');
  await open(firstAt('headline', 1));
  expect([counts(), /New:|No sabotage|say they/.test(all())]).toEqual([[], false]);
  await open(firstAt('headline', 2));
  expect([counts(), /New:|No sabotage|say they/.test(all())]).toEqual([['slipped away'], false]);
  await open(firstAt('headline', 3));
  expect(counts()).toEqual(['slipped away', 'lied']);
  expect(all()).toMatch(/say they stayed/);
  expect(all()).not.toMatch(/New:|No sabotage/);
  await open(firstAt('headline', 3, [3]));
  lib.screen.getByLabelText('New: what people say. Anyone can lie. The Headline counts the lies, but not who told them.');
  await open(firstAt('headline', 4));
  lib.screen.getByText('The mole blew up the bridge');
  lib.screen.getByLabelText("New: sabotage. One of the 3 who slipped away did it. Anyone who stayed isn't the mole.");
  expect(all()).not.toMatch(/who slipped away did it$/m);
  // The last Headline is the ordinary one.
  await open(firstAt('last', 5));
  lib.screen.getByText(/^One of the \d who slipped away did it$/);
  expect(all()).not.toMatch(/New:/);
});

test('the Verdict teaches the vote once, in place of its usual line', async () => {
  await open(firstAt('verdict', 5));
  lib.screen.getByLabelText("New: your vote. Your vote decides. Name the mole and you win, even if you don't reach Rome.");
  expect(all().match(/even if you don't reach Rome/g)).toHaveLength(2); // once to see and once to hear
  lib.screen.getByText(/Your notes add what only you know\./);
});

test('Your notes: what you saw each day, and what it proves from day 4, also in large text and for a screen reader', async () => {
  for (const fontScale of [1, 1.6]) {
    for (const [step, day] of [['headline', 2], ['energy', 3], ['turn', 3], ['headline', 3], ['headline', 4], ['energy', 5], ['last', 5], ['verdict', 5]] as const) {
      const game = firstAt(step, day);
      await open(game, fontScale);
      const shut = words();
      await doubleTap(/^Your notes/);
      const name = game.trip.players[2]!.name;
      for (const one of game.trip.history.slice(1).keys()) lib.screen.getByLabelText(new RegExp(`^Day ${one + 2}\\. ${name} (stayed|slipped away)`));
      expect(lib.screen.queryAllByText(/^Only (one|two) players? could be the mole\.$/)).toHaveLength(game.trip.history.length > 3 ? 1 : 0);
      expect(all()).not.toMatch(SECOND_GAME);
      await phone('inactive');
      expect(words()).toEqual(shut);
    }
  }
});

test('an ordinary game has none of it', async () => {
  for (const [step, day] of [['energy', 1], ['turn', 1], ['turn', 3], ['headline', 1], ['headline', 2], ['verdict', 5]] as const) {
    await open(gameAt(step, day));
    expect(all()).not.toMatch(/New:/);
    lib.screen.getByRole('button', { name: /^Your notes/ });
  }
});

test('with everything shut, the pages of a first game are the same whoever the mole is', async () => {
  for (const [step, day] of [['role', 1], ['energy', 1], ['turn', 2], ['turn', 3], ['headline', 2], ['headline', 3], ['energy', 5]] as const) {
    const pages = new Set<string>();
    for (const mole of [1, 2, 3]) {
      const game = structuredClone(firstAt(step, day));
      game.trip.mole = mole;
      await open(game);
      expect(playing()).toBeUndefined();
      pages.add(JSON.stringify(lib.screen.toJSON()));
    }
    expect(pages.size).toBe(1);
  }
});
