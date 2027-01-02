/// <reference types="jest" />
// Your role, for both roles: the rows, and what the mole does with them.
import { button, doubleTap, everyoneIs, gameAt, launch, lib, noSecrets, paced, press, put, saved, tab, words } from './app-for-tests';

import { choosePace, chooseTurn, next, type Game } from './game/flow';
import { EASY, EXTRA, GOAL } from '@trust-no-sole/engine';

type Role = 'innocent' | 'mole';
/** Day 3, with a pace chosen. Seat 0 is you. */
function day(role: Role, change: (game: Game) => Game = (game) => game): Game {
  everyoneIs(role);
  const game = change(paced(gameAt('energy', 3)));
  everyoneIs(null);
  return game;
}
async function opened(game: Game) {
  put(game);
  await launch('/', undefined, 1);
  await doubleTap(/^Your role\. Hold/);
}
const NAMES = [/^No sabotage/, /^Sabotage, /, /^Sabotage \+ False Trail/, /^Sabotage \+ Cover Story/];
const row = (i: number) => button(NAMES[i]!);
const tap = (i: number) => lib.fireEvent.press(row(i));
const states = () => NAMES.map((_, i) => row(i).props.accessibilityState as { expanded: boolean; selected: boolean; disabled: boolean });
const openRows = () => states().flatMap((state, i) => (state.expanded ? [i] : []));
const text = () => words().join('\n');
const picker = () => lib.screen.queryByText(/Who should look guilty/);
const face = () => {
  const { players } = saved()!.trip;
  return button(new RegExp(`^${players[1]!.name}, bot`));
};

test("an innocent's rows open on a tap, one at a time, and choose nothing", async () => {
  await opened(day('innocent'));
  expect(openRows()).toEqual([]);
  expect(NAMES.map((_, i) => row(i).props.accessibilityLabel)).toEqual(['No sabotage.', 'Sabotage, 3 uses.', 'Sabotage + False Trail, 1 use.', 'Sabotage + Cover Story, 1 use.']);
  expect(text()).not.toMatch(/Blows up|The mole does nothing today/);
  const what = [/The mole does nothing today/, /or all of it if the mole went Fast/, /Someone else looks as if they stopped/, /The mole looks as if they kept going/];
  for (const i of [0, 1, 2, 3]) {
    await tap(i);
    expect(openRows()).toEqual([i]);
    what.forEach((line, at) => (at === i ? expect(text()).toMatch(line) : expect(text()).not.toMatch(line)));
    expect(picker()).toBeNull();
    expect(states().some((state) => state.selected)).toBe(false);
  }
  expect(saved()!.turn).toMatchObject({ row: 'nothing', trail: null });
});

test('the mole chooses a row, with counts of what is left, and it survives closing the app', async () => {
  await opened(day('mole'));
  lib.screen.getByText('You are the mole');
  lib.screen.getByText("Stop the group reaching Rome, and don't get named. You need both.");
  lib.screen.getByText('What you can do today');
  expect(row(1).props.accessibilityLabel).toBe('Sabotage, 3 left.');
  await tap(1);
  expect(saved()!.turn).toMatchObject({ row: 'sabotage', trail: null });
  expect(row(1).props.accessibilityLabel).toBe('Sabotage, 3 left. Chosen.');
  expect(text()).toMatch(/Blows up the bridge\. The group loses most of today's distance\./);
  await launch('/', undefined, 1);
  await doubleTap(/^Your role\. Hold/);
  expect(openRows()).toEqual([1]);
  expect(states()[1]!.selected).toBe(true);
  await tap(0);
  expect(saved()!.turn).toMatchObject({ row: 'nothing', trail: null });
  lib.screen.getByText('Nothing happens today.');
});

test('a sabotage on a Fast day takes all, and only works if you stop', async () => {
  await opened(day('mole', (game) => chooseTurn(choosePace(game, EXTRA), { move: 'stay' })));
  await tap(3);
  expect(text()).toMatch(/Anyone spying on you sees you keep going\./);
  await tap(1);
  expect(text()).toMatch(/loses all of today's distance/);
  lib.screen.getByText('This only works if you stop.');
  await press('Hide');
  await press(/^Stop to spy, /, 'radio');
  await doubleTap(/^Your role\. Hold/);
  expect(text()).not.toMatch(/This only works if you stop/);
});

test('a False Trail takes a face, or goes without one', async () => {
  await opened(day('mole'));
  await tap(2);
  expect(picker()).not.toBeNull();
  lib.screen.getByText("Pick someone, or the trail isn't used.");
  expect(saved()!.turn).toMatchObject({ row: 'falseTrail', trail: null });
  await lib.fireEvent.press(face());
  expect(saved()!.turn).toMatchObject({ row: 'falseTrail', trail: 1 });
  expect(text()).not.toMatch(/Pick someone/);
  await tap(1);
  expect(saved()!.turn).toMatchObject({ row: 'sabotage', trail: null });
});

test("a row with nothing left says so and can't be opened, and tricks need a sabotage left", async () => {
  const empty = (bag: Partial<Record<'sabotage' | 'falseTrail' | 'coverStory', number>>) => day('mole', (game) => (Object.assign(game.trip.bag, bag), game));
  for (const [bag, off] of [[{ falseTrail: 0 }, [2]], [{ sabotage: 0 }, [1, 2, 3]]] as const) {
    await opened(empty(bag));
    for (const i of off) {
      expect(row(i).props.accessibilityLabel).toMatch(/, none left\.$/);
      expect(states()[i]!.disabled).toBe(true);
      await tap(i);
    }
    expect(openRows()).toEqual([]);
    expect(saved()!.turn.row).toBe('nothing');
    expect(lib.screen.getAllByText('None left')).toHaveLength(off.length);
  }
});

test("on a Slow day the mole can't act, and is told inside Your role", async () => {
  await opened(day('mole', (game) => chooseTurn(game, { row: 'sabotage' })));
  await press('Hide');
  await press(/^Slow, /, 'radio');
  expect(saved()!.turn).toMatchObject({ row: 'nothing', trail: null });
  expect(text()).not.toMatch(/can't sabotage/);
  await doubleTap(/^Your role\. Hold/);
  lib.screen.getByText("You can't sabotage on a Slow day.");
  await tap(1);
  expect(openRows()).toEqual([1]);
  expect(states()[1]!.selected).toBe(false);
  expect(saved()!.turn.row).toBe('nothing');
  // Back to another pace, it isn't chosen again by itself.
  await press('Hide');
  await press(/^Steady, /, 'radio');
  expect(saved()!.turn.row).toBe('nothing');
});

test('an innocent is told nothing about a Slow day', async () => {
  await opened(day('innocent', (game) => choosePace(game, EASY)));
  expect(text()).not.toMatch(/can't sabotage/);
});

test("once they've reached Rome, the mole's goal changes", async () => {
  await opened(day('mole', (game) => (Object.assign(game.trip.history[0]!, { covered: game.trip.balance.rome }), game)));
  lib.screen.getByText("They've reached Rome, so you can't win. Don't get named, or it's a perfect win for them.");
});

test('shut, the page is the same for both roles, before and after a choice', async () => {
  for (const pace of [GOAL, EXTRA, EASY]) {
    const pages: string[] = [];
    for (const role of ['innocent', 'mole'] as const) {
      // The same days for both, so that only the secret differs.
      const game = structuredClone(choosePace(paced(gameAt('energy', 3)), pace));
      expect(game.trip.mole).not.toBe(0);
      if (role === 'mole') game.trip.mole = 0;
      put(game);
      await launch('/', undefined, 1);
      // React's own ids count up with every drawing ever made, and mean nothing on screen.
      const page = () => JSON.stringify(lib.screen.toJSON()).replace(/_r_\w+_/g, '_');
      noSecrets();
      pages.push(page());
      await doubleTap(/^Your role\. Hold/);
      await tap(2);
      if (role === 'mole' && pace !== EASY) await lib.fireEvent.press(face());
      await press('Hide');
      noSecrets();
      pages.push(page());
    }
    expect(new Set(pages).size).toBe(1);
  }
});

test('a whole day as the mole reaches the rules and the Headline', async () => {
  await opened(day('mole', (game) => chooseTurn(game, { move: 'slip', follow: [1], alibi: 'stay' })));
  await tap(1);
  await press('Done');
  expect(saved()!.trip.history.at(-1)!.deeds[0]).toMatchObject({ row: 'sabotage' });
});

test('Your days tell the mole what their sabotage did, day by day, and an innocent nothing new', async () => {
  for (const [role, told] of [['mole', true], ['innocent', false]] as const) {
    everyoneIs(role);
    let game = gameAt('energy', 1);
    game = chooseTurn(choosePace(game, GOAL), { move: 'slip', alibi: 'stay', follow: [2], row: told ? 'sabotage' : 'nothing' });
    put(gameAt('suspect', 1, next(game, 0)));
    await launch();
    if (lib.screen.queryByRole('button', { name: /^Continue/ })) await press(/^Continue/);
    await doubleTap(/^Your notes/);
    await lib.fireEvent.press(tab(1));
    const page = words().join('\n');
    if (told) expect(page).toMatch(/You blew up the bridge/);
    else expect(page).not.toMatch(/blew up the bridge/);
    // They spied on someone, so there is no "nobody" line.
    expect(page).not.toMatch(/didn.t spy on anyone/);
    expect(/Not much use|blame/.test(page)).toBe(told);
  }
});

test('Your days say when the mole spied on nobody', async () => {
  everyoneIs('mole');
  put(gameAt('suspect', 1));
  await launch();
  if (lib.screen.queryByRole('button', { name: /^Continue/ })) await press(/^Continue/);
  await doubleTap(/^Your notes/);
  await lib.fireEvent.press(tab(1));
  expect(words()).toContain("You didn't spy on anyone.");
  expect(words().join('\n')).not.toMatch(/You haven't spied on anyone/);
});
