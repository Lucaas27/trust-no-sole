/// <reference types="jest" />
// "Which role?": the page before a quick game, and what it keeps to itself.
import { button, KEY, PLAYER, doubleTap, gameAt, launch, lib, mockDisk, mockLuck, noSecrets, path, playScreen, playing, press, put, saved, skipClip, stayed, tab, words } from './app-for-tests';

import { choosePace, chooseTurn, newGame, next, type Game } from './game/flow';
import { GOAL } from '@trust-no-sole/engine';

const ROLES = ['innocent', 'mole', 'surprise'] as const;
const NAMES = { innocent: /^Innocent/, mole: /^Mole/, surprise: /^Surprise me/ };
const stored = () => JSON.parse(mockDisk.get(KEY)!) as { role?: string; player: unknown; game: Game | null };
const chosen = () => ROLES.filter((role) => button(NAMES[role], 'radio').props.accessibilityState.checked);
const plain = (value: unknown) => JSON.parse(JSON.stringify(value));
/** The phone's own box, which only the tests can press. */
function asking() {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return jest.spyOn((require('react-native') as typeof import('react-native')).Alert, 'alert').mockImplementation(() => {});
}
/** The save as it is, with this beside it. */
const keep = (more: object, game: Game | null = null) => {
  put(game);
  mockDisk.set(KEY, JSON.stringify({ ...stored(), ...more }));
};

test('Quick game opens the page, on Surprise me, and Back starts nothing', async () => {
  put(null);
  await launch();
  await press(/^Quick game/);
  expect(path()).toBe('/new-game');
  for (const line of ['Quick game', 'Which role?', 'Innocent', 'Reach Rome or name the mole', 'Mole', "Stop them, and don't get named", 'Surprise me', 'Anyone could be the mole, even you.', 'Start']) lib.screen.getAllByText(line);
  expect(words().join('\n')).not.toMatch(/chance|six/i);
  expect(chosen()).toEqual(['surprise']);
  await press(NAMES.mole, 'radio');
  expect(chosen()).toEqual(['mole']);
  await press('Back');
  expect(path()).toBe('/');
  expect([saved(), stored().role]).toEqual([null, undefined]);
});

test('New game asks as before, then opens the page, and the old game stays until Start', async () => {
  put(gameAt('energy', 2));
  await launch('/shoe');
  await press('Back');
  const ask = asking();
  const disk = mockDisk.get(KEY);
  await press(/^New game/);
  expect(path()).toBe('/');
  await lib.act(async () => ask.mock.calls[0]![2]![1]!.onPress!());
  expect(path()).toBe('/new-game');
  await press('Back');
  expect([path(), mockDisk.get(KEY)]).toEqual(['/', disk]);
  ask.mockRestore();
});

test('Play again opens the page, Back returns to the end, and Start begins a game', async () => {
  put(gameAt('again'));
  await launch();
  if (path() === '/') await press(/^Continue/);
  const disk = mockDisk.get(KEY);
  await press('Play again');
  expect(path()).toBe('/new-game');
  await press('Back');
  expect([path(), mockDisk.get(KEY)]).toEqual(['/game/again', disk]);
  await press('Play again');
  await press('Start');
  expect(path()).toBe('/game/role');
  expect([saved()!.trip.day, saved()!.at]).toEqual([1, 'role']);
});

test('each choice reaches the engine', async () => {
  for (const role of ROLES) {
    put(null);
    await launch();
    await press(/^Quick game/);
    await press(NAMES[role], 'radio');
    mockLuck.push(1234, 99);
    await press('Start');
    expect(path()).toBe('/game/role');
    expect(saved()).toEqual(plain(newGame(PLAYER, 1234, 99, role)));
    expect(stored().role).toBe(role);
    if (role === 'mole') expect(saved()!.trip.mole).toBe(0);
    if (role === 'innocent') expect(saved()!.trip.mole).not.toBe(0);
  }
});

test('the last choice is remembered after closing the app, and a finished game', async () => {
  put(null);
  await launch();
  await press(/^Quick game/);
  await press(NAMES.mole, 'radio');
  await press('Start');
  keep({ role: 'mole' });
  await launch();
  await press(/^Quick game/);
  expect(chosen()).toEqual(['mole']);
});

test('an old save, or a choice that cannot be read, is Surprise me and loses nothing else', async () => {
  for (const more of [{}, { role: 'wolf' }, { role: 3 }, { role: null }]) {
    keep(more, gameAt('energy', 2));
    const before = saved();
    await launch('/new-game');
    expect(chosen()).toEqual(['surprise']);
    await press('Back');
    await press(/^Continue/);
    expect(path()).toBe('/game/energy');
    expect([saved(), stored().player]).toEqual([before, PLAYER]);
  }
});

test('the tutorial and a first game that skips it are innocent, show no page and change no choice', async () => {
  // Your shoe, with no name yet on a phone that has played.
  mockDisk.set(KEY, JSON.stringify({ version: 1, player: null, game: null, tricks: true, role: 'mole' }));
  await launch('/shoe');
  await lib.fireEvent.changeText(lib.screen.getByLabelText('Your name'), PLAYER.name);
  mockLuck.push(1234, 99);
  await press('Continue');
  expect(path()).toBe('/game/role');
  expect([saved()!.trip.mole !== 0, stored().role]).toEqual([true, 'mole']);

  for (const label of ['Skip the tutorial', 'Play the tutorial']) {
    mockDisk.clear();
    await launch();
    await press('Play');
    await lib.fireEvent.changeText(lib.screen.getByLabelText('Your name'), 'Lena');
    await press('Continue');
    mockLuck.push(1234, 99);
    await press(label);
    expect(path()).toBe('/game/role');
    expect([saved()!.trip.mole !== 0, stored().role]).toEqual([true, undefined]);
  }

  keep({ role: 'mole' });
  await launch('/howto');
  await press('Play the tutorial. Learn by playing, with a guide');
  expect(path()).toBe('/game/role');
  expect([saved()!.trip.mole !== 0, stored().role]).toEqual([true, 'mole']);
});

/** What is on the page, without React's own ids, which mean nothing on screen. */
const page = () => JSON.stringify(lib.screen.toJSON()).replace(/_r_\w+_/g, '_');

test('after Start, Surprise me and both roles look the same with the covers shut', async () => {
  const pages = new Set<string>();
  for (const role of ROLES) {
    put(null, false);
    await launch();
    await press(/^Quick game/);
    await press(NAMES[role], 'radio');
    mockLuck.push(1234, 99);
    await press('Start');
    await skipClip();
    noSecrets();
    pages.add(page());
  }
  expect(pages.size).toBe(1);
});

test('the same game looks the same with the covers shut, whichever role is yours, up to the Verdict', async () => {
  put(newGame(PLAYER, 21, 5), false);
  await launch();
  const states: Game[] = [];
  for (;;) {
    await skipClip();
    states.push(saved()!);
    if (saved()!.at === 'verdict') break;
    await playScreen();
  }
  expect(states.length).toBeGreaterThan(20);
  for (const state of states) {
    const pages = new Set<string>();
    for (const mole of [state.trip.mole, 0]) {
      const game = structuredClone(state);
      game.trip.mole = mole;
      put(game, false);
      await launch();
      if (path() === '/') await press(/^Continue/);
      await skipClip();
      expect(playing() && game.at !== 'suspect').toBeFalsy();
      noSecrets();
      pages.add(page());
    }
    expect([state.at, state.trip.day, pages.size]).toEqual([state.at, state.trip.day, 1]);
  }
});

/** Ticks and "not equal" marks that hang beside a word, into the next day's room. */
const hanging = () => {
  let count = 0;
  const walk = (node: unknown) => {
    if (Array.isArray(node)) return node.forEach(walk);
    if (!node || typeof node !== 'object') return;
    const { props, children } = node as { props?: { style?: unknown }; children?: unknown };
    if ([props?.style].flat(3).some((style) => (style as { left?: unknown } | undefined)?.left === '100%')) count++;
    walk(children);
  };
  walk(lib.screen.toJSON());
  return count;
};

test('with more than three days, a mark in What everyone said sits under its word', async () => {
  const spying = (days: number) => {
    let game = gameAt('energy', 1);
    while (game.trip.day < days) {
      if (game.at === 'energy') game = game.trip.day === 1 ? chooseTurn(choosePace(game, GOAL), { move: 'slip', alibi: 'slip', follow: [2] }) : stayed(game);
      game = next(game, 0, { skip: game.pick === null });
    }
    // Someone you spied on says they stopped.
    game.trip.history[0]!.deeds[2]!.alibi = 'slip';
    return game;
  };
  for (const [days, beside] of [[3, true], [4, false]] as const) {
    put(gameAt('suspect', days, spying(days)));
    // Text of the usual size, so that it's a table.
    await launch('/', undefined, 1);
    if (path() === '/') await press(/^Continue/);
    await doubleTap(/^Your notes/);
    await lib.fireEvent.press(tab(0));
    expect(words().join('\n')).toMatch(/said they stopped/);
    expect(hanging() > 0).toBe(beside);
  }
});
