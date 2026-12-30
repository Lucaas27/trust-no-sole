/// <reference types="jest" />
// Plays the real app through its screens: the real rules, saves and navigation, with a pretend phone underneath.
import { quickGame } from '@trust-no-sole/engine';
import type * as Library from 'expo-router/testing-library';

import { chooseTurn, newGame, next, type Game, type Step } from './game/flow';
import { pack } from './game/save';

const mockDisk = new Map<string, string>();
const mockLuck: number[] = [];
jest.mock('expo-sqlite/kv-store', () => ({
  __esModule: true,
  default: { getItemSync: (key: string) => mockDisk.get(key) ?? null, setItemSync: (key: string, value: string) => void mockDisk.set(key, value) },
}));
jest.mock('expo-crypto', () => ({ getRandomValues: (into: Uint32Array) => into.fill(mockLuck.shift() ?? 7) }));
/** Every new game gives you this role. Null leaves it to the game. */
let mockRole: 'innocent' | 'mole' | null = null;
jest.mock('@trust-no-sole/engine', () => {
  const real = jest.requireActual<typeof import('@trust-no-sole/engine')>('@trust-no-sole/engine');
  return { ...real, quickGame: (options: Parameters<typeof real.quickGame>[0]) => real.quickGame({ ...options, role: mockRole ?? options.role }) };
});
const mockFelt: string[] = [];
jest.mock('expo-haptics', () => ({
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy', Soft: 'soft', Rigid: 'rigid' },
  impactAsync: (style: string) => Promise.resolve(void mockFelt.push(style)),
}));

const KEY = 'trust-no-sole';
const PLAYER = { name: 'Lena', shoe: 'rufus' } as const;

/** What only you may see, and only inside an open cover. */
const SECRETS = [/You are (innocent|the mole)/, /Either wins/, /Find the mole\./, /You were followed/, /What you saw/, /Your errand/, /Guess if you like/, /Finish by day 4/, /False Trail/];

let lib: typeof Library;
/** Starts the app with nothing but what is saved, as after closing it. */
async function launch(url = '/') {
  await lib?.cleanup();
  jest.resetModules();
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  lib = require('expo-router/testing-library');
  await lib.renderRouter('./src/app', { initialUrl: url });
}
const path = () => (lib.screen as unknown as { getPathname: () => string }).getPathname();
type Tree = { props?: object; children?: (Tree | string)[] | null };
/** Every word on the page, also what a screen reader says. */
function words(tree = lib.screen.toJSON() as Tree | Tree[] | string | null): string[] {
  if (tree === null) return [];
  if (typeof tree === 'string') return [tree];
  if (Array.isArray(tree)) return tree.flatMap((one) => words(one));
  const { accessibilityLabel, accessibilityHint } = (tree.props ?? {}) as Record<string, string | undefined>;
  return [accessibilityLabel, accessibilityHint].filter((one) => one !== undefined).concat((tree.children ?? []).flatMap((one) => words(one)));
}
const noSecrets = () => SECRETS.forEach((secret) => expect(words().join('\n')).not.toMatch(secret));

const button = (name: string | RegExp, role: 'button' | 'radio' | 'switch' = 'button') => lib.screen.getAllByRole(role, { name }).at(-1)!;
const press = (name: string | RegExp, role?: 'radio' | 'switch') => lib.fireEvent.press(button(name, role));
/** A screen reader's double tap, which opens or shuts a cover. */
const doubleTap = (name: RegExp) => lib.fireEvent(button(name), 'accessibilityAction', { nativeEvent: { actionName: 'activate' } });
const saved = () => (JSON.parse(mockDisk.get(KEY)!) as { game: Game | null }).game;
const put = (game: Game | null) => mockDisk.set(KEY, pack({ version: 1, player: PLAYER, game }));

/** A game that has reached a step, played by its main button. */
function gameAt(step: Step, day = 1, start = newGame(PLAYER, 11, 5)): Game {
  let game: Game = { ...start, turned: true };
  while (game.at !== step || game.trip.day < day) {
    if (game.at === 'again') throw new Error(`No ${step} on day ${day}`);
    game = next(game, 0, game.pick === null);
  }
  return game;
}

/** Is a clip playing? Then a tap anywhere ends it. */
const playing = () => lib.screen.queryAllByRole('button', { name: 'Skip' }).at(-1);
const skipClip = async () => {
  const over = playing();
  // The Sole Suspect screen has a Skip of its own.
  if (over && saved()!.at !== 'suspect') await lib.fireEvent.press(over);
};
/** What the phone tells the app when you leave it and come back. */
async function phone(state: 'inactive' | 'active') {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { AppState } = require('react-native') as typeof import('react-native');
  const listeners = (AppState.addEventListener as jest.Mock).mock.calls.filter(([name]) => name === 'change').map(([, tell]) => tell as (state: string) => void);
  await lib.act(async () => listeners.forEach((tell) => tell(state)));
}

/** Does what a player does on each screen, until its main button. */
async function playScreen() {
  await skipClip();
  const { at, trip, pick } = saved()!;
  switch (at) {
    case 'role':
      await doubleTap(/^Your role/);
      await doubleTap(/^Your role/);
      return press('Continue');
    case 'energy':
      if (trip.day === 2) await press(/^Easy/, 'radio');
      return press('Continue');
    case 'turn':
      await press('Slip away', 'radio');
      await press(/^Done$/);
      lib.screen.getByText('Pick one player to follow.');
      await press(new RegExp(`^${trip.players[2]!.name}, bot`));
      await press('Done');
      // The laces close, and then the Headline comes.
      return skipClip();
    case 'suspect':
      if (trip.day === 3) return press('Skip');
      // It starts on the last pick, and a second tap would take that away.
      if (pick !== 3) await press(new RegExp(`^${trip.players[3]!.name}, bot`));
      return press('Save');
    case 'last':
      return press('Vote now');
    case 'verdict':
      return press('Cast my vote');
    case 'unmask':
      return press('See what really happened');
    default:
      return press('Continue');
  }
}

jest.setTimeout(60_000);
beforeEach(() => {
  mockDisk.clear();
  mockLuck.length = 0;
  mockRole = null;
});

test('someone new plays a whole game, from the first opening to the replay and Home', async () => {
  await launch();
  lib.screen.getByText(/One of you is lying\./);
  await press('Play');
  expect(path()).toBe('/shoe');
  await press('Continue');
  lib.screen.getByText('Enter your name.');
  await press(/^Otto/);
  await lib.fireEvent.changeText(lib.screen.getByLabelText('Your name'), 'Lena ');
  await press('Continue');
  expect(saved()!.trip.players[0]).toEqual({ name: 'Lena', shoe: 'otto', bot: false });

  const steps: Step[] = [];
  while (saved()!.at !== 'again') {
    const { at } = saved()!;
    steps.push(at);
    expect(path()).toBe(`/game/${at}`);
    noSecrets();
    await playScreen();
  }
  expect(steps.filter((at) => at === 'headline')).toHaveLength(4);
  expect(steps.slice(-4)).toEqual(['last', 'verdict', 'unmask', 'replay']);
  expect(steps.filter((at) => at === 'errand')).toHaveLength(1);

  await press('Done');
  expect(path()).toBe('/');
  expect(saved()).toBeNull();
  lib.screen.getByText('Quick game');
});

test('closing the app anywhere comes back to the same page, with every cover shut', async () => {
  put(newGame(PLAYER, 21, 5));
  await launch();
  let pages = 0;
  while (saved()!.at !== 'again') {
    const { at } = saved()!;
    await skipClip();
    const before = words();
    if (at !== 'unmask' && at !== 'replay') noSecrets();
    await launch();
    expect(path()).toBe(`/game/${at}`);
    expect(words()).toEqual(before);
    await playScreen();
    pages++;
  }
  expect(pages).toBeGreaterThan(25);
});

test('choices that are not finished survive closing the app', async () => {
  put(gameAt('energy', 2));
  await launch();
  await press(/^Extra mile/, 'radio');
  await press('Continue');
  await press('Slip away', 'radio');
  const [, , first, second] = saved()!.trip.players;
  await press(new RegExp(`^${first!.name}, bot`));
  await press(new RegExp(`^${second!.name}, bot`));
  await press('I stayed', 'radio');
  await launch();
  expect(path()).toBe('/game/turn');
  button(`${first!.name}, bot, pick 1`);
  button(`${second!.name}, bot, pick 2`);
  expect(button('I stayed', 'radio').props.accessibilityState).toEqual({ checked: true });

  // The arrow goes back to the pace, and a smaller one drops the second pick.
  await press('Back');
  expect(path()).toBe('/game/energy');
  expect(saved()!.at).toBe('energy');
  await press(/^Goal/, 'radio');
  await press('Continue');
  expect(saved()!.turn.follow).toEqual([2]);
});

test('Home says Continue during a game, and goes back to it', async () => {
  put(gameAt('energy', 3));
  await launch();
  await press('Back');
  expect(path()).toBe('/');
  lib.screen.getByText('Quick game, day 3 of 5');
  await press(/^Continue/);
  expect(path()).toBe('/game/energy');
});

test('Notes, Your role and How to play go back to the same page, with its choices', async () => {
  put(gameAt('energy', 2));
  await launch();
  await press(/^Extra mile/, 'radio');
  const before = words();
  for (const [name, at, out] of [['Notes', '/notes', 'Back'], ['Your role', '/panel', 'Done'], ['How to play', '/howto', 'Back to the game'], ['How to play', '/howto', 'Back']] as const) {
    await press(name);
    expect(path()).toBe(at);
    noSecrets();
    await press(out);
    expect(path()).toBe('/game/energy');
    expect(words()).toEqual(before);
  }
});

test('the question mark opens the topic for its page', async () => {
  for (const [step, text] of [['energy', /Every player gets 7 energy/], ['headline', /These facts are always true/], ['suspect', /You can't vote for yourself/]] as const) {
    put(gameAt(step));
    await launch();
    await press('How to play');
    lib.screen.getByText(text);
  }
  put(null);
  await launch();
  await press(/^How to play/);
  expect(lib.screen.queryByText(/Every player gets 7 energy/)).toBeNull();
  expect(lib.screen.queryByText('Back to the game')).toBeNull();
});

test('a cover holds nothing until it opens, and shuts when you leave the page or the app', async () => {
  put(gameAt('turn', 2));
  await launch();
  noSecrets();
  await doubleTap(/^Your role\. Hold/);
  lib.screen.getByText('You are innocent');
  lib.screen.getByText('Your errand');
  await press('How to play');
  noSecrets();
  await press('Back');
  noSecrets();

  put(gameAt('headline', 2));
  await launch();
  noSecrets();
  await doubleTap(/^Only for you/);
  expect(words().join('\n')).toMatch(/You stayed/);
  await phone('inactive');
  expect(words().join('\n')).not.toMatch(/Slip away one day to follow someone/);
});

test('with every cover shut, the mole sees the same pages as everyone else', async () => {
  for (const step of ['role', 'energy', 'turn', 'errand'] as const) {
    const pages: string[] = [];
    for (const role of ['innocent', 'mole'] as const) {
      const game = gameAt(step, 1, { ...newGame(PLAYER, 11, 5), trip: quickGame({ seed: 11, light: 5, ...PLAYER, role }) });
      put(game);
      await launch();
      pages.push(JSON.stringify(lib.screen.toJSON()));
    }
    expect(pages[1]).toBe(pages[0]);
  }
});

/** Plays from this step up to the start of the next clip. */
const CLIPS = [
  { name: 'the lacing', from: () => gameAt('turn', 2), start: 'Done', path: '/game/turn', then: '/game/headline' },
  { name: 'the Last Headline', from: () => gameAt('turn', 5), start: 'Done', path: '/game/turn', then: '/game/last' },
  { name: 'the unmasking', from: () => gameAt('verdict'), start: 'Cast my vote', path: '/game/unmask', then: '/game/unmask' },
] as const;

test('a clip plays once, over a game that is already saved, and closing the app during it loses nothing', async () => {
  for (const clip of CLIPS) {
    put(clip.from());
    await launch();
    if (clip.start === 'Cast my vote') await press(new RegExp(`^${saved()!.trip.players[2]!.name}, bot`));
    await press(clip.start);
    expect(playing()).toBeDefined();
    expect(path()).toBe(clip.path);
    expect(`/game/${saved()!.at}`).toBe(clip.then);
    const before = mockDisk.get(KEY);
    await launch();
    expect(path()).toBe(clip.then);
    expect(playing()).toBeUndefined();
    expect(mockDisk.get(KEY)).toBe(before);
  }
});

test('the replay shows your own guesses, on the days you made one', async () => {
  let game = newGame(PLAYER, 11, 5);
  while (game.at !== 'replay') {
    if (game.at === 'turn' && game.trip.day === 2) game = chooseTurn(game, { row: 'falseTrail' });
    game = next(game, 0, game.pick === null);
  }
  put(game);
  await launch();
  expect(lib.screen.getAllByText(/^Your guess/).map((one) => one.props.children)).toEqual(['Your guess: Sabotage + False Trail.']);
});

test('the mole is not on show under the unmasking, until the clip gets there', async () => {
  put(gameAt('verdict'));
  await launch();
  await press(new RegExp(`^${saved()!.trip.players[2]!.name}, bot`));
  await press('Cast my vote');
  expect(playing()).toBeDefined();
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { StyleSheet } = require('react-native') as typeof import('react-native');
  const shown = () => {
    const name = lib.screen.getAllByText(/^It was /, { includeHiddenElements: true }).at(-1)!;
    const opacities: number[] = [];
    for (let one: typeof name | null = name; one; one = one.parent) {
      const { style, jestAnimatedStyle } = one.props as { style?: object; jestAnimatedStyle?: { value?: object } };
      for (const each of [style, jestAnimatedStyle?.value]) opacities.push((StyleSheet.flatten(each) as { opacity?: number } | undefined)?.opacity ?? 1);
    }
    return opacities.filter((opacity) => opacity === 0).length;
  };
  // Hidden once for its own entrance, and once more with everything around it.
  expect(shown()).toBeGreaterThanOrEqual(2);
});

test('leaving the app ends a clip in silence, and it goes on only once you are back', async () => {
  put(gameAt('turn', 2));
  await launch();
  await press('Done');
  expect(playing()).toBeDefined();
  mockFelt.length = 0;
  await phone('inactive');
  expect(path()).toBe('/game/turn');
  await phone('active');
  expect(path()).toBe('/game/headline');
  // The Headline's own clip starts now that somebody is looking, and leaving ends that one too.
  expect(playing()).toBeDefined();
  await phone('inactive');
  expect(playing()).toBeUndefined();
  expect(path()).toBe('/game/headline');
  expect(mockFelt).toEqual([]);
});

test('the choices are off the page before the laces move', async () => {
  put(gameAt('turn', 2));
  await launch();
  await press('Slip away', 'radio');
  await press(new RegExp(`^${saved()!.trip.players[2]!.name}, bot`));
  await press('I stayed', 'radio');
  await press('Done');
  expect(words().join('\n')).not.toMatch(/I stayed|Slip away|, bot/);
});

test('the role reveal looks and feels the same for the mole, until the shoe is turned over', async () => {
  const seen: string[][] = [];
  for (const role of ['innocent', 'mole'] as const) {
    mockRole = role;
    mockFelt.length = 0;
    put(null);
    await launch('/shoe');
    await lib.fireEvent.changeText(lib.screen.getByLabelText('Your name'), 'Lena');
    await press('Continue');
    expect(saved()!.trip.mole === 0).toBe(role === 'mole');
    expect(path()).toBe('/game/role');
    expect(playing()).toBeDefined();
    noSecrets();
    const during = JSON.stringify(lib.screen.toJSON());
    await skipClip();
    noSecrets();
    seen.push([during, JSON.stringify(lib.screen.toJSON()), mockFelt.join()]);
  }
  expect(seen[1]).toEqual(seen[0]);
});
