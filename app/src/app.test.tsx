/// <reference types="jest" />
// Plays the real app through its screens: the real rules, saves and navigation, with a pretend phone underneath.
import { quickGame } from '@trust-no-sole/engine';
import type * as Library from 'expo-router/testing-library';

import { chooseTurn, newGame, next, type Game, type Step } from './game/flow';
import { pack } from './game/save';
import { TRICKS, trickSpoken } from './words/tricks';
import { SPY_ONE_DAY, TABS } from './words/your-notes';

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
const SECRETS = [/You are (innocent|the mole)/, /Either wins/, /Reach Rome or name the mole/, /Day \d: (?!Said|Nobody|\d)/, /^(Could|Can't) be the mole/m, /What everyone said|What you saw|[Yy]ou saw\b|a trick\b|unless it was|a lie\b/, /Slip away one day/, /\bYou (did|slipped|stayed|didn't spy)\b/, /You said$/m, /[Ss]pied on you/, /Your days will show/, /You added|group's/, /Your errand/, /The mole does nothing today/, /Finish by day 4/, /False Trail/, /Not done yet|nights? done|\d of 2\./, /The others may not know this/, /before you got this errand/, /can't be finished/, /^(Done|Not finished)\.$/m, /Errand done|Your reward|used your reward|cheaper Fast day/, /next Fast day costs 1 energy instead of 2\.$/m];

/** What the paces were called before they became Slow, Steady and Fast. */
const OLD_NAMES = /extra mile|\b(Goal|Easy)\b/i;

let lib: typeof Library;
/** Starts the app with nothing but what is saved, as after closing it. */
async function launch(url = '/', calm?: 'isReduceMotionEnabled' | 'isScreenReaderEnabled', fontScale?: number, [width, height] = [390, 844]) {
  await lib?.cleanup();
  jest.resetModules();
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  if (calm) jest.spyOn((require('react-native') as typeof import('react-native')).AccessibilityInfo, calm).mockResolvedValue(true);
  // The pretend phone has large text, unless a test asks for another size.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  if (fontScale) (require('react-native') as typeof import('react-native')).Dimensions.set({ window: { width, height, scale: 3, fontScale } });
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
const noSecrets = () => {
  const page = words();
  // The page that gives out the errand has it as its title, for everyone.
  if (path() === '/game/errand') page.splice(page.indexOf('Your errand'), 1);
  // The page about the tricks says only the rules, to everyone.
  const rules = path() === '/game/tricks' ? [...TRICKS.list.map((one) => trickSpoken(one)), ...TRICKS.list.map(({ name }) => name), ...words().filter((one) => /it could be a trick|Can you trust what you saw/.test(one))] : [];
  rules.forEach((one) => page.includes(one) && page.splice(page.indexOf(one), 1));
  SECRETS.forEach((secret) => expect(page.join('\n')).not.toMatch(secret));
};

const button = (name: string | RegExp, role: 'button' | 'radio' | 'switch' = 'button') => lib.screen.getAllByRole(role, { name }).at(-1)!;
const press = (name: string | RegExp, role?: 'radio' | 'switch') => lib.fireEvent.press(button(name, role));
/** A screen reader's double tap, which opens or shuts a cover. */
const doubleTap = (name: RegExp) => lib.fireEvent(button(name), 'accessibilityAction', { nativeEvent: { actionName: 'activate' } });
const saved = () => (JSON.parse(mockDisk.get(KEY)!) as { game: Game | null }).game;
/** `tricks`: this phone has already shown the page about the mole's tricks. */
const put = (game: Game | null, tricks = true) => mockDisk.set(KEY, pack({ version: 1, player: PLAYER, game, tricks }));

/** Your turn with everything chosen, so that Done ends the day. */
const stayed = (game: Game) => chooseTurn(game, { move: 'stay', alibi: 'stay' });
/** A game that has reached a step, played by its main button. */
function gameAt(step: Step, day = 1, start = newGame(PLAYER, 11, 5)): Game {
  let game: Game = { ...start, turned: true };
  while (game.at !== step || game.trip.day < day) {
    if (game.at === 'again') throw new Error(`No ${step} on day ${day}`);
    game = next(game.at === 'turn' ? stayed(game) : game, 0, { skip: game.pick === null });
  }
  return game;
}

/** One of the two tabs in Your notes. */
const tab = (i: 0 | 1) => lib.screen.getByRole('tab', { name: TABS[i] });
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
      if (trip.day === 2) await press(/^Slow/, 'radio');
      return press('Continue');
    case 'turn':
      await press(/^Done$/);
      lib.screen.getByText("Choose what you'll do.");
      await press(/^Slip away\. /, 'radio');
      await press(/^Done$/);
      lib.screen.getByText('Pick one player to spy on.');
      await press(new RegExp(`^${trip.players[2]!.name}, bot`));
      await press(/^Done$/);
      lib.screen.getByText("Choose what you'll tell everyone.");
      await press('I slipped away', 'radio');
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
  while (saved()!.at !== 'again') {
    const { at } = saved()!;
    steps.push(at);
    expect(path()).toBe(`/game/${at}`);
    // Nothing is secret any more on the last page.
    if (at !== 'replay') noSecrets();
    expect(words().join('\n')).not.toMatch(OLD_NAMES);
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
    // The map moves only the first time, so here it's opened again already.
    if (at === 'map') await launch();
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
  await press(/^Fast/, 'radio');
  await press('Continue');
  await press(/^Slip away\. /, 'radio');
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
  await press(/^Steady/, 'radio');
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

test('How to play goes back to the same page, with its choices', async () => {
  put(gameAt('energy', 2));
  await launch();
  await press(/^Fast/, 'radio');
  const before = words();
  for (const out of ['Back to the game', 'Back']) {
    await press('How to play');
    expect(path()).toBe('/howto');
    noSecrets();
    await press(out);
    expect(path()).toBe('/game/energy');
    expect(words()).toEqual(before);
  }
});

test('Your role opens at the top of Choose a pace, without the errand, and shuts when you hide it, leave the page or leave the app', async () => {
  for (const fontScale of [1, 1.6]) {
    put(gameAt('energy', 3));
    await launch('/', undefined, fontScale);
    const shut = words();
    noSecrets();
    expect(button(/^Your role/).props.accessibilityLabel).toBe('Your role. Hold, or tap twice');
    expect(button(/^Your role/).props.accessibilityState).toEqual({ expanded: false });
    const open = async () => {
      await doubleTap(/^Your role/);
      expect(path()).toBe('/game/energy');
      for (const line of ['You are innocent', 'What the mole can do']) lib.screen.getByText(line);
      expect(words().join('\n')).not.toMatch(/Your errand/);
    };
    const isShut = () => {
      expect(path()).toBe('/game/energy');
      noSecrets();
      expect(words()).toEqual(shut);
    };
    await open();
    await press('Hide');
    isShut();
    await open();
    await press('How to play');
    expect(words().join('\n')).not.toMatch(/You are innocent|The mole does nothing today/);
    await press('Back');
    isShut();
    await open();
    await phone('inactive');
    isShut();
  }
});

test('holding Your notes shows them only for as long as the finger stays, and two taps keep them open for 30 seconds', async () => {
  put(gameAt('energy', 3));
  await launch('/', undefined, 1);
  const touch = (name: string, timestamp: number) => lib.fireEvent(button(/^Your notes/), name, { nativeEvent: { timestamp } });
  await touch('responderGrant', 1000);
  noSecrets();
  await lib.act(async () => jest.advanceTimersByTime(350));
  lib.screen.getByText(TABS[0]);
  await touch('responderRelease', 1400);
  noSecrets();
  // One tap isn't enough. Two are.
  await touch('responderGrant', 3000);
  await touch('responderRelease', 3050);
  noSecrets();
  await touch('responderGrant', 3300);
  await touch('responderRelease', 3350);
  lib.screen.getByText(TABS[0]);
  // A tap inside starts the 30 seconds again, also when a screen reader makes it.
  await lib.act(async () => jest.advanceTimersByTime(20_000));
  await lib.fireEvent.press(tab(1));
  await lib.act(async () => jest.advanceTimersByTime(20_000));
  expect(tab(1).props.accessibilityState).toEqual({ selected: true });
  await lib.act(async () => jest.advanceTimersByTime(11_000));
  noSecrets();
});

test('Your role still shuts after 15 seconds', async () => {
  put(gameAt('energy', 3));
  await launch('/', undefined, 1);
  await doubleTap(/^Your role/);
  await lib.act(async () => jest.advanceTimersByTime(14_000));
  lib.screen.getByText('You are innocent');
  await lib.act(async () => jest.advanceTimersByTime(1_500));
  noSecrets();
});

test('a game saved before the paces were renamed keeps its choice and goes on to the end', async () => {
  const { turn } = require('./game/old-guesses.json') as { turn: { game: Game } };
  // As the phone wrote it: 0.5, 1 and 2 goals.
  for (const [pace, name] of [[20, 'Fast'], [10, 'Steady'], [5, 'Slow']] as const) {
    mockDisk.set(KEY, JSON.stringify({ ...turn, game: { ...turn.game, at: 'energy', pace } }));
    await launch();
    if (path() === '/') await press(/^Continue/);
    expect(button(new RegExp(`^${name}, `), 'radio').props.accessibilityState).toEqual({ checked: true });
  }
  while (saved()!.at !== 'again') {
    expect(words().join('\n')).not.toMatch(OLD_NAMES);
    await playScreen();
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
  expect(words().join('\n')).not.toMatch(/Your errand/);
  await press('How to play');
  noSecrets();
  await press('Back');
  noSecrets();

  put(gameAt('headline', 2));
  await launch();
  noSecrets();
  await doubleTap(/^Your notes/);
  await lib.fireEvent.press(tab(1));
  expect(lib.screen.getAllByText('You did')).toHaveLength(2);
  await phone('inactive');
  noSecrets();
});

test('with every cover shut, the mole sees the same pages as everyone else', async () => {
  for (const [step, day] of [['role', 1], ['energy', 1], ['turn', 1], ['turn', 3], ['headline', 2], ['tricks', 2], ['suspect', 2], ['morning', 3], ['errand', 1]] as const) {
    const pages: string[] = [];
    for (const role of ['innocent', 'mole'] as const) {
      // The same days for both, so that only the secret differs.
      const game = structuredClone(step === 'tricks' ? { ...gameAt('headline', day), at: step } : gameAt(step, day));
      expect(game.trip.mole).not.toBe(0);
      if (role === 'mole') game.trip.mole = 0;
      put(game);
      await launch();
      pages.push(JSON.stringify(lib.screen.toJSON()));
    }
    expect(pages[1]).toBe(pages[0]);
  }
});

/** The same game with your errand going some other way. Everything but that stays. */
function withErrand(game: Game, errand: number, seat: Partial<Game['trip']['seats'][0]> = {}, rest: Partial<Game> = {}): Game {
  const other = structuredClone(game);
  other.trip.errands[0] = errand as (typeof other.trip.errands)[0];
  Object.assign(other.trip.seats[0]!, { errandDone: null, freeUsed: false, ...seat });
  return { ...other, cheered: false, ...rest };
}

/** A game in which you spied on two players every day so far, so there is a lot to read. */
function spied(game: Game): Game {
  const other = structuredClone(game);
  other.trip.history.forEach(({ deeds }, i) =>
    Object.assign(deeds[0]!, { move: 'slip', alibi: 'slip', follows: [1 + (i % 5), 1 + ((i + 1) % 5)].map((who) => ({ who, saw: deeds[who]!.move })) }),
  );
  return other;
}
/** The part that scrolls around these words: what is in it, and how many things sit beside it. */
function scroller(text: RegExp) {
  let up = lib.screen.getAllByText(text)[0]!.parent;
  while (up && !/ScrollView/.test(String(up.type))) up = up.parent;
  return { inside: words(up!.toJSON() as Tree), beside: up!.parent!.children.length - 1 };
}

/** The days inside an open cover, in the order they are read. */
const daysShown = () => lib.screen.queryAllByText(/^Day \d$/).map((one) => words(one.toJSON() as Tree).join(''));
test('the clock on the green buttons is the same whatever your errand is, and whether or not it can still be done', async () => {
  for (const [step, day, left] of [['energy', 2, '3 days left'], ['turn', 3, '2 days left'], ['headline', 3, '1 day left'], ['suspect', 1, '3 days left'], ['morning', 4, '1 day left'], ['headline', 4, 'Time is up'], ['last', 5, 'Time is up'], ['verdict', 5, 'Time is up']] as const) {
    const pages = new Set<string>();
    for (const errand of [1, 3, 4, 5, 6, 7, 8]) {
      put(withErrand(gameAt(step, day), errand));
      await launch();
      noSecrets();
      lib.screen.getByText(left);
      pages.add(JSON.stringify(lib.screen.toJSON()));
    }
    expect(pages.size).toBe(1);
  }
});

test('before the page that gives out the errands, no button mentions them', async () => {
  for (const step of ['energy', 'turn', 'headline', 'errand'] as const) {
    put(gameAt(step));
    await launch();
    expect(words().join('\n')).not.toMatch(/Errands?\b.*(left|Done|up)|days? left/);
  }
  for (const step of ['energy', 'turn', 'headline'] as const) {
    put(gameAt(step));
    await launch();
    await doubleTap(/^Your notes/);
    expect(words().join('\n')).not.toMatch(/Your errand/);
  }
});

test('your errand and how far along it is are inside Your notes, on every page that has it and in both tabs', async () => {
  for (const [step, day] of [['energy', 2], ['turn', 2], ['headline', 2], ['suspect', 2], ['morning', 3], ['last', 5], ['verdict', 5]] as const) {
    for (const fontScale of [1, 1.6]) {
      put(withErrand(gameAt(step, day), 7));
      await launch('/', undefined, fontScale);
      noSecrets();
      await doubleTap(/^Your notes/);
      for (const one of [0, 1] as const) {
        await lib.fireEvent.press(tab(one));
        const page = words().join(' ').replace(/ +/g, ' ');
        expect(page).toMatch(/Your errand: Have someone spy on you on a day you stayed\./);
        expect(page).toMatch(day === 5 ? /Not finished\. Time is up\. It costs you nothing\./ : /Not done yet\. \d days? left\./);
      }
      // At ordinary sizes it stays in place while the rest scrolls.
      if (fontScale === 1) {
        const { inside, beside } = scroller(/^Day 1$/);
        expect(inside.join()).not.toContain('Your errand');
        expect(beside).toBe(1);
      }
    }
  }
  // Certain, though the clock outside still runs.
  put(withErrand(gameAt('energy', 4), 3));
  await launch();
  lib.screen.getByText('1 day left');
  await doubleTap(/^Your notes/);
  expect(words().join(' ')).toMatch(/This can't be finished now\./);
});

test('spying on the same person twice: day 1 was before the errand, and Your notes says so to whoever spied then', async () => {
  const line = /Day 1 was before you got this errand\./;
  const pages = new Set<string>();
  for (const days of [[1, 2], [2]]) {
    const game = withErrand(gameAt('energy', 3), 5, { energy: 3 });
    game.trip.history.forEach(({ deeds }, i) => Object.assign(deeds[0]!, days.includes(i + 1) ? { move: 'slip', alibi: 'slip', follows: [1, 2].map((who) => ({ who, saw: deeds[who]!.move })) } : { move: 'stay', alibi: 'stay', follows: [] }));
    put(game);
    await launch();
    noSecrets();
    pages.add(JSON.stringify(lib.screen.toJSON()));
    await doubleTap(/^Your notes/);
    const page = words().join(' ').replace(/ +/g, ' ');
    expect(page).toMatch(/1 of 2\. You spied on \w+ and \w+ on day 2\./);
    if (days.length === 2) expect(page).toMatch(line);
    else expect(page).not.toMatch(line);
  }
  // Shut, nothing tells them apart.
  expect(pages.size).toBe(1);
});

test('a finished errand: its page, then Done on the buttons, and the reward on Choose a pace until it is used', async () => {
  put(withErrand(gameAt('headline', 2), 1, { errandDone: 2 }));
  await launch();
  // The Headline gives nothing away outside its cover.
  lib.screen.getByText('2 days left');
  expect(words()).not.toContain('Done');
  await press('Continue');
  expect(path()).toBe('/game/finished');
  lib.screen.getByText('You have private news');
  noSecrets();
  await doubleTap(/^Only for you/);
  for (const line of ['Errand done', 'Slip away and say you stayed.', 'Your reward', 'Your next Fast day costs 1 energy instead of 2.']) lib.screen.getByText(line);
  await press('Continue');
  expect(path()).toBe('/game/suspect');
  lib.screen.getByText('Done');
  await press('Skip');
  expect(path()).toBe('/game/morning');
  await press('Continue');
  expect(path()).toBe('/game/map');
  noSecrets();
  await press('Continue');
  expect(path()).toBe('/game/energy');
  const reward = 'Fast, adds 160 kilometres, 1 energy, errand reward. Spy on up to 2 players.';
  expect(button(reward, 'radio').props.accessibilityState).toEqual({ checked: true });
  lib.screen.getByText('Errand reward');
  const { energy } = saved()!.trip.seats[0]!;
  lib.screen.getByLabelText(`${energy} of 7 energy left. This uses 1.`);
  await press('Continue');
  // No switch, on any page.
  await doubleTap(/^Your role\. Hold/);
  expect(lib.screen.queryAllByRole('switch')).toHaveLength(0);
  await press('Hide');
  await press(/^Stay/, 'radio');
  await press('I stayed', 'radio');
  await press('Done');
  await skipClip();
  expect(saved()!.trip.seats[0]).toMatchObject({ energy: energy! - 1, freeUsed: true });
  while (saved()!.at !== 'energy') await playScreen();
  expect(lib.screen.queryByText('Errand reward')).toBeNull();
  button(/^Fast, adds 160 kilometres, 2 energy/, 'radio');
});

test('with 1 energy left, the reward still buys a Fast day', async () => {
  put(withErrand(gameAt('energy', 5), 1, { errandDone: 4, energy: 1 }, { cheered: true, pace: 20 }));
  await launch();
  await press(/^Steady/, 'radio');
  await press(/^Fast, adds 160 kilometres, 1 energy, errand reward/, 'radio');
  expect(saved()!.pace).toBe(20);
  expect(words().join(' ')).not.toMatch(/You have 1 energy left/);
});

test('an errand settled in the morning gets its page after Who the group suspects', async () => {
  put(withErrand(gameAt('morning', 3), 6, { errandDone: 2 }));
  await launch();
  lib.screen.getByText('2 days left');
  await press('Continue');
  expect(path()).toBe('/game/finished');
  lib.screen.getByText('Day 3 of 5');
  await press('Continue');
  expect(path()).toBe('/game/map');
  await press('Continue');
  expect(path()).toBe('/game/energy');
  lib.screen.getByText('Done');
});

/** Plays from this step up to the start of the next clip. */
const CLIPS = [
  { name: 'the lacing', from: () => stayed(gameAt('turn', 2)), start: 'Done', path: '/game/turn', then: '/game/headline' },
  { name: 'the Last Headline', from: () => stayed(gameAt('turn', 5)), start: 'Done', path: '/game/turn', then: '/game/last' },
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

/** A finished day 2 whose distances are given. */
function headline({ covered = 480, lost = 0, first = 400, at = 'headline' as Step }): Game {
  const game = structuredClone(gameAt(at, at === 'last' ? 5 : 2));
  Object.assign(game.trip.history[0]!, { covered: first, lost: 0 });
  Object.assign(game.trip.history.at(-1)!, { covered, lost, strike: lost ? { strength: lost === covered ? 'all' : 'half', row: 'sabotage', trail: null } : null });
  return game;
}

test('the Headline says how far you moved, and never on the last day', async () => {
  for (const [options, said] of [
    [{ lost: 360 }, ['120 kilometres closer today.', '1,280 kilometres left to Rome. 360 of 480 kilometres lost.', '120 km', '1,280 km left to Rome', '360 of 480 km lost']],
    [{ lost: 480 }, ['0 km', '1,400 km left to Rome', '480 of 480 km lost']],
    [{}, ['480 kilometres closer today.', '920 kilometres left to Rome.', '480 km', '920 km left to Rome', 'No sabotage today']],
    [{ lost: 360, first: 1800 }, ['120 km', "You're in Rome", '360 of 480 km lost']],
    [{ first: 1800 }, ["You're in Rome"]],
  ] as const) {
    put(headline(options));
    await launch();
    const page = words();
    for (const line of said) expect(page).toContain(line);
    // Each distance once, and the days wait for the next page.
    expect(page.join('\n')).not.toMatch(/travelled|moved|to go/);
  }
  // The last day says where everyone knows they were, whether or not the mole struck.
  const bars: string[] = [];
  for (const lost of [360, 480, 0]) {
    put(headline({ lost, at: 'last' }));
    await launch();
    const page = words().join('\n');
    expect(page).toMatch(/km left this morning\nToday: after the vote/);
    expect(page).not.toMatch(/closer|left to Rome|\bkm lost|kilometres lost|hidden/);
    bars.push(words().filter((one) => /km|kilometres/.test(one)).join('\n'));
  }
  expect(new Set(bars).size).toBe(1);
  // In Rome already: the title says so, and the bar doesn't repeat it.
  put(headline({ first: 1800, at: 'last' }));
  await launch();
  expect(lib.screen.getAllByText("You're in Rome")).toHaveLength(1);
});

test('after a sabotage the Headline says how many it could be, with the true number', async () => {
  for (const at of ['headline', 'last'] as const) {
    const game = headline({ lost: 360, at });
    const { deeds } = game.trip.history.at(-1)!;
    for (const slipped of [3, 1]) {
      deeds.forEach((deed, seat) => (deed.move = seat && seat <= slipped ? 'slip' : 'stay'));
      put(game);
      await launch();
      lib.screen.getByText(slipped === 1 ? 'The only player who slipped away did it' : 'One of the 3 who slipped away did it');
    }
  }
  put(headline({}));
  await launch();
  expect(words().join('\n')).not.toMatch(/slipped away did it/);
});

test('shut, Your notes looks the same whatever you saw, on every page that has it', async () => {
  for (const [step, day] of [['energy', 3], ['turn', 3], ['headline', 2], ['suspect', 2], ['morning', 3], ['last', 5], ['verdict', 5]] as const) {
    const shut: string[] = [];
    for (const who of [2, 3]) {
      const game = structuredClone(gameAt(step, day));
      const { deeds } = game.trip.history[0]!;
      Object.assign(deeds[0]!, { move: 'slip', alibi: 'slip', follows: [{ who, saw: deeds[who]!.move }] });
      put(game);
      await launch();
      noSecrets();
      const page = JSON.stringify(lib.screen.toJSON());
      shut.push(page);
      await doubleTap(/^Your notes/);
      await lib.fireEvent.press(tab(1));
      expect(words().join('\n')).toMatch(new RegExp(`${game.trip.players[who]!.name} (stayed|slipped away)`));
      await doubleTap(/^Your notes/);
      noSecrets();
      expect(JSON.stringify(lib.screen.toJSON())).toBe(page);
    }
    expect(shut[1]).toBe(shut[0]);
  }
});

/** Nobody lied on day 2 and the bridge blew up, so whoever said they stayed that day did. */
function ruledOut(at: Step = 'suspect', day = 2): Game {
  const game = structuredClone(gameAt(at, day));
  const { deeds } = game.trip.history[1]!;
  const { mole } = game.trip;
  const away = [mole, mole === 1 ? 2 : 1, mole === 3 ? 4 : 3];
  deeds.forEach((deed, seat) => Object.assign(deed, { move: away.includes(seat) ? 'slip' : 'stay', alibi: away.includes(seat) ? 'slip' : 'stay', follows: [] }));
  // You saw one of them do something else than they said: a trick, and you aren't told.
  Object.assign(deeds[0]!, { move: 'stay', alibi: 'stay' });
  Object.assign(game.trip.history[1]!, { strike: { strength: 'half', row: 'sabotage', trail: null }, lost: 100 });
  game.trip.history.forEach((one, i) => i > 1 && Object.assign(one, { strike: null, lost: 0 }));
  Object.assign(game.trip.history[0]!, { strike: null, lost: 0 });
  return game;
}

test('the hint says who it can\'t be, on Sole Suspect, on the Verdict and in Your notes, where they are set apart', async () => {
  for (const [step, day] of [['suspect', 2], ['verdict', 5]] as const) {
    const game = ruledOut(step, day);
    const { players, history } = game.trip;
    const out = players.filter((_, seat) => seat && history[1]!.deeds[seat]!.alibi === 'stay').map(({ name }) => name);
    expect(out).toHaveLength(2);
    put(game);
    await launch('/', undefined, 1);
    noSecrets();
    expect(words().join(' ')).toContain(`It isn't ${out.join(' or ')}. Nobody lied on day 2, so they really stayed, while the mole slipped away. Your notes add what only you know.`.replace('. Nobody', '.  Nobody'));
    await doubleTap(/^Your notes/);
    // What only you know can add to it, and it comes first, as one item.
    lib.screen.getByLabelText(/^(It isn't .* or .*|Only (one|two) players? could be the mole)\. /);
    if (lib.screen.queryByLabelText(/^Only one/)) continue;
    lib.screen.getByRole('header', { name: "Can't be the mole" });
    // What they said waits for a tap.
    const theirs = new RegExp(`^${out[0]}, day 2, said they stayed\\.$`);
    expect(lib.screen.queryByLabelText(theirs)).toBeNull();
    await press('What they said');
    lib.screen.getByLabelText(theirs);
    await press('What they said');
    expect(lib.screen.queryByLabelText(theirs)).toBeNull();
  }
});

/** Each day once: the lines of what you saw name it too. */
const dayHeads = () => [...new Set(daysShown())];
const style = (one: { props: object }) => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { StyleSheet } = require('react-native') as typeof import('react-native');
  return StyleSheet.flatten((one.props as { style?: object }).style) as { minHeight?: number };
};

test('Choose a pace and Your turn have Your notes from day 1, and only that button has the clock', async () => {
  for (const step of ['energy', 'turn'] as const) {
    put(gameAt(step));
    await launch();
    expect(button(/^Your notes/).props.accessibilityLabel).toBe('Your notes. Hold, or tap twice');
    await doubleTap(/^Your notes/);
    lib.screen.getByText('Your days will show here after each Headline.');
    expect(lib.screen.queryAllByRole('tab')).toHaveLength(0);
    for (const fontScale of [1, 1.6]) {
      put(withErrand(spied(gameAt(step, 4)), 7));
      await launch('/', undefined, fontScale);
      noSecrets();
      expect(button(/^Your role/).props.accessibilityLabel).toBe('Your role. Hold, or tap twice');
      expect(button(/^Your notes/).props.accessibilityLabel).toBe('Your notes. Hold, or tap twice. Errands, 1 day left.');
      await doubleTap(/^Your notes/);
      await lib.fireEvent.press(tab(1));
      expect(dayHeads()).toEqual(['Day 1', 'Day 2', 'Day 3']);
      await doubleTap(/^Your notes/);
      noSecrets();
    }
  }
});

test('looking at your days on Your turn keeps your choices, and opening one green view shuts the other', async () => {
  put({ ...gameAt('turn', 4), pace: 20 });
  await launch('/', undefined, 1);
  const { players } = saved()!.trip;
  await press(/^Slip away\. /, 'radio');
  await press(new RegExp(`^${players[2]!.name}, bot`));
  await press(new RegExp(`^${players[3]!.name}, bot`));
  await press('I stayed', 'radio');
  const before = words();
  const disk = mockDisk.get(KEY);
  await doubleTap(/^Your notes/);
  // The page behind it stays as it was.
  expect(words()).toEqual(expect.arrayContaining(before));
  expect(dayHeads()).toHaveLength(3);

  await doubleTap(/^Your role/);
  lib.screen.getByText('You are innocent');
  expect(daysShown()).toEqual([]);
  await doubleTap(/^Your notes/);
  expect(dayHeads()).toHaveLength(3);
  expect(lib.screen.queryByText('You are innocent')).toBeNull();
  await doubleTap(/^Your notes/);
  expect(words()).toEqual(before);
  expect(mockDisk.get(KEY)).toBe(disk);

  // Leaving the page or the app shuts it too.
  await doubleTap(/^Your notes/);
  await phone('inactive');
  expect(words()).toEqual(before);
});

test('Done shuts both green views before the laces start', async () => {
  for (const cover of [/^Your role/, /^Your notes/]) {
    put(stayed(gameAt('turn', 3)));
    await launch();
    await doubleTap(cover);
    expect(words().join('\n')).toMatch(/You are innocent|What everyone said/);
    await press('Done');
    expect(playing()).toBeDefined();
    noSecrets();
  }
});

test('what is missing on Your turn is said between the green button and Done', async () => {
  put(gameAt('turn', 2));
  await launch('/', undefined, 1);
  await press(/^Slip away\. /, 'radio');
  await press('Done');
  const page = words();
  const at = (line: RegExp) => page.findLastIndex((one) => line.test(one));
  expect(at(/^Your notes/)).toBeGreaterThan(-1);
  expect(at(/^Your notes/)).toBeLessThan(at(/^Pick one player to spy on\.$/));
  expect(at(/^Pick one player to spy on\.$/)).toBeLessThan(at(/^Done$/));
});

const checked = () => lib.screen.getAllByRole('radio').map((one) => (one.props.accessibilityState as { checked: boolean }).checked);
const MISSING = /^(Choose what you'll (do|tell everyone)\.|Pick one player to spy on\.)$/;
const asked = () => words().filter((one) => MISSING.test(one));
/** What the app tells an iPhone's screen reader, from here on. */
const listen = () => {
  const said: string[] = [];
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  jest.spyOn((require('react-native') as typeof import('react-native')).AccessibilityInfo, 'announceForAccessibilityWithOptions').mockImplementation((text) => void said.push(text));
  return said;
};

test('Your turn opens with nothing chosen, the same for the mole, and Done says one thing at a time', async () => {
  for (const fontScale of [1, 1.6]) {
    const pages: string[][] = [];
    for (const role of ['innocent', 'mole'] as const) {
      const game = structuredClone(gameAt('turn', 3));
      if (role === 'mole') game.trip.mole = 0;
      put(game);
      await launch('/', undefined, fontScale);
      const said = listen();
      const page: string[] = [];
      const done = async (message?: string) => {
        await press(/^Done$/);
        expect(asked()).toEqual(message ? [message] : []);
        page.push(JSON.stringify(lib.screen.toJSON()));
      };
      expect(checked()).toEqual([false, false, false, false]);
      expect(asked()).toEqual([]);
      await done("Choose what you'll do.");
      // A second Done says it again.
      await done("Choose what you'll do.");
      await press(/^Slip away\. /, 'radio');
      expect(asked()).toEqual([]);
      expect(checked()).toEqual([false, true, false, false]);
      await done('Pick one player to spy on.');
      await press(new RegExp(`^${game.trip.players[2]!.name}, bot`));
      await done("Choose what you'll tell everyone.");
      expect(saved()!.at).toBe('turn');
      expect(said).toEqual(["Choose what you'll do.", "Choose what you'll do.", 'Pick one player to spy on.', "Choose what you'll tell everyone."]);
      await press('I stayed', 'radio');
      expect(checked()).toEqual([false, true, true, false]);
      await press('Done');
      expect(playing()).toBeDefined();
      expect(saved()!.trip.history.at(-1)!.deeds[0]).toMatchObject({ move: 'slip', alibi: 'stay' });
      pages.push(page);
    }
    expect(pages[1]).toEqual(pages[0]);
  }
});

test('what is missing is said above Done, and in large text inside its own group', async () => {
  for (const fontScale of [1, 1.6])
    for (const [game, message, before] of [
      [gameAt('turn', 2), "Choose what you'll do.", "What you'll do"],
      [chooseTurn(gameAt('turn', 2), { move: 'stay' }), "Choose what you'll tell everyone.", "What you'll tell everyone"],
      [chooseTurn(gameAt('turn', 2), { move: 'slip' }), 'Pick one player to spy on.', "You'll find out if they slipped away too. The mole must slip away to blow up the bridge."],
    ] as const) {
      put(game);
      await launch('/', undefined, fontScale);
      await press('Done');
      const page = words().filter((one) => one !== 'Alert');
      const at = page.indexOf(message);
      if (fontScale === 1) expect(page.slice(at + 1)).toEqual(['Done']);
      else expect(page[at - 1]).toBe(before);
    }
});

test('Done with something missing shuts Your role and Your notes first', async () => {
  for (const cover of [/^Your role/, /^Your notes/]) {
    put(gameAt('turn', 3));
    await launch();
    await doubleTap(cover);
    await press('Done');
    noSecrets();
    expect(asked()).toEqual(["Choose what you'll do."]);
    expect(checked()).toHaveLength(4);
    expect(playing()).toBeUndefined();
  }
});

test('changing between Stay and Slip away asks again what you will say, and a tap on what is already on changes nothing', async () => {
  put(gameAt('turn', 2));
  await launch();
  await press('I stayed', 'radio');
  await press(/^Stay/, 'radio');
  expect(checked()).toEqual([true, false, true, false]);
  await press(/^Slip away\. /, 'radio');
  expect(checked()).toEqual([false, true, false, false]);
  await press('I stayed', 'radio');
  await press(new RegExp(`^${saved()!.trip.players[2]!.name}, bot`));
  const disk = mockDisk.get(KEY);
  await press(/^Slip away\. /, 'radio');
  await press('I stayed', 'radio');
  expect(mockDisk.get(KEY)).toBe(disk);
  // Going back, looking at every pace and coming again keeps them too.
  await press('Back');
  for (const pace of [/^Slow/, /^Fast/, /^Steady/]) await press(pace, 'radio');
  await press('Continue');
  expect(checked()).toEqual([false, true, true, false]);
  await launch();
  expect(checked()).toEqual([false, true, true, false]);
});

test('Slow and then another pace fills nothing in', async () => {
  put(gameAt('energy', 2));
  await launch();
  await press(/^Slow/, 'radio');
  await press(/^Steady/, 'radio');
  await press('Continue');
  expect(checked()).toEqual([false, false, false, false]);
});

test('a game saved when Your turn filled itself in opens every page, and asks once', async () => {
  const saves = require('./game/before-choosing.json') as Record<string, { game: Game }>;
  for (const [name, save] of Object.entries(saves)) {
    mockDisk.set(KEY, JSON.stringify(save));
    await launch();
    expect(path()).toBe(`/game/${save.game.at}`);
    if (save.game.at !== 'turn') continue;
    expect(checked()).toEqual([false, name.includes('slip away'), false, false]);
    await press(/^Stay/, 'radio');
    await press('I slipped away', 'radio');
    await launch();
    expect(checked()).toEqual([true, false, false, true]);
  }
});

test('Your turn is tighter on a phone under 700 points high, and nowhere else', async () => {
  for (const [size, green, done] of [[[375, 667], 46, 48], [[390, 844], 54, 54], [[428, 926], 54, 54]] as const) {
    put(gameAt('turn', 4));
    await launch('/', undefined, 1, [...size]);
    expect([/^Your role/, /^Your notes/, 'Done'].map((name) => style(button(name)).minHeight)).toEqual([green, green, done]);
  }
});

test('Your notes has every day in order on both tabs, also in large text, and shuts back to the same page', async () => {
  for (const [step, day] of [['headline', 1], ['headline', 3], ['last', 5]] as const) {
    for (const fontScale of [1, 1.12, 1.6]) {
      const game = withErrand(spied(gameAt(step, day)), 7);
      put(game);
      await launch('/', undefined, fontScale);
      noSecrets();
      const shut = JSON.stringify(lib.screen.toJSON());
      await doubleTap(/^Your notes/);
      // The table reads as sentences, one for each square. In large text it's lines.
      expect(words().join('\n')).toMatch(fontScale < 1.2 ? new RegExp(`^\\w+, day ${day}, said they`, 'm') : /^Said they \w.*: day/m);
      await lib.fireEvent.press(tab(1));
      expect(dayHeads()).toEqual(Array.from({ length: day }, (_, i) => `Day ${i + 1}`));
      expect(lib.screen.getAllByText('What you saw')).toHaveLength(1);
      expect(words().join('\n')).not.toMatch(/Your days will show|undefined|NaN/);
      await doubleTap(/^Your notes/);
      expect(JSON.stringify(lib.screen.toJSON())).toBe(shut);
    }
  }
});

test('"a trick" in Your notes opens the explanation there, and Back returns', async () => {
  const game = structuredClone(gameAt('headline', 2));
  const { mole, history } = game.trip;
  const [who, away] = [1, 2, 3].filter((seat) => seat !== mole) as [number, number];
  // You saw somebody stay. The mole hid that they slipped away, so it could be this one.
  history[1]!.deeds.forEach((deed, seat) => Object.assign(deed, { move: [0, away, mole].includes(seat) ? 'slip' : 'stay', alibi: [0, away].includes(seat) ? 'slip' : 'stay', follows: seat ? [] : [{ who, saw: 'stay' }] }));
  Object.assign(history[0]!, { strike: null, lost: 0 });
  Object.assign(history[1]!, { strike: { strength: 'half', row: 'sabotage', trail: null }, lost: 100 });
  put(game);
  await launch('/', undefined, 1);
  await doubleTap(/^Your notes/);
  for (const one of [0, 1] as const) {
    await lib.fireEvent.press(tab(one));
    const before = words();
    const links = lib.screen.getAllByRole('link', { name: /a trick/ });
    // The box and the line under the table, and one line on Your days.
    expect(links).toHaveLength(2 - one);
    await lib.fireEvent.press(links[0]!);
    lib.screen.getByText(TRICKS.intro);
    expect(lib.screen.queryAllByRole('tab')).toHaveLength(0);
    await press('Back to your notes');
    expect(words()).toEqual(before);
  }
  await lib.fireEvent.press(lib.screen.getByRole('link', { name: /a trick/ }));
  await phone('inactive');
  noSecrets();
});

test('the mole is never told that what they saw could be a trick', async () => {
  for (const role of ['innocent', 'mole'] as const) {
    const game = structuredClone(gameAt('suspect', 2, { ...newGame(PLAYER, 11, 5), trip: quickGame({ seed: 11, light: 5, ...PLAYER, role }) }));
    Object.assign(game.trip.history[1]!, { strike: { strength: 'half', row: 'falseTrail', trail: 2 }, lost: 100 });
    Object.assign(game.trip.history[1]!.deeds[0]!, { move: 'slip', alibi: 'stay', follows: [{ who: 2, saw: 'slip' }] });
    put(game);
    await launch('/', undefined, 1);
    await doubleTap(/^Your notes/);
    await lib.fireEvent.press(tab(1));
    expect(lib.screen.queryAllByRole('link')).toHaveLength(role === 'mole' ? 0 : 1);
  }
});

test("the page about the mole's tricks comes once on each phone, straight after the first Headline with a sabotage", async () => {
  for (const fontScale of [1, 1.6]) {
    put(headline({}), false);
    await launch('/', undefined, fontScale);
    await press('Continue');
    expect(path()).not.toBe('/game/tricks');

    put(headline({ lost: 360 }), false);
    await launch('/', undefined, fontScale);
    await press('Continue');
    expect(path()).toBe('/game/tricks');
    noSecrets();
    for (const line of [TRICKS.intro, 'False Trail', 'Cover Story', TRICKS.trust]) lib.screen.getByText(line);
    expect(lib.screen.queryByRole('button', { name: 'How to play' })).toBeNull();
    // Closing the app on it loses nothing, and it's still there.
    const disk = mockDisk.get(KEY);
    await launch('/', undefined, fontScale);
    if (path() === '/') await press(/^Continue/);
    expect(path()).toBe('/game/tricks');
    expect(mockDisk.get(KEY)).toBe(disk);
    // The arrow goes back to the Headline, and that comes here again.
    await press('Back');
    expect(path()).toBe('/game/headline');
    await press('Continue');
    expect(path()).toBe('/game/tricks');
    await press('Continue');
    expect(path()).toBe('/game/suspect');
    // Going back over the Headline doesn't show it twice.
    await press('Back');
    await press('Continue');
    expect(path()).toBe('/game/suspect');

    // Nor does another game, or closing the app.
    const { tricks } = JSON.parse(mockDisk.get(KEY)!) as { tricks: boolean };
    expect(tricks).toBe(true);
    put(headline({ lost: 360 }), tricks);
    await launch('/', undefined, fontScale);
    await press('Continue');
    expect(path()).toBe('/game/suspect');
  }
});

test("when the last day has the first sabotage, the page comes before the vote", async () => {
  put(headline({ lost: 360, at: 'last' }), false);
  await launch();
  await press('Vote now');
  expect(path()).toBe('/game/tricks');
  await press('Back');
  expect(path()).toBe('/game/last');
  await press('Vote now');
  await press('Continue');
  expect(path()).toBe('/game/verdict');
  await press('Back');
  expect(path()).toBe('/game/last');
});

test('a phone with a save from before this page sees it once too', async () => {
  const game = headline({ lost: 360 });
  mockDisk.set(KEY, JSON.stringify({ version: 1, player: PLAYER, game }));
  await launch();
  await press('Continue');
  expect(path()).toBe('/game/tricks');
});

test('on day 1 only, someone who stayed is told what slipping away is for', async () => {
  for (const [step, day] of [['headline', 1], ['suspect', 1], ['turn', 2], ['headline', 2], ['last', 5]] as const) {
    put(gameAt(step, day));
    await launch();
    await doubleTap(/^Your notes/);
    await lib.fireEvent.press(tab(1));
    expect(lib.screen.queryAllByText(SPY_ONE_DAY)).toHaveLength(day === 1 || step === 'turn' ? 1 : 0);
  }
});

test("the page that gives out the errand opens only the errand", async () => {
  put(withErrand(gameAt('errand'), 2));
  await launch();
  lib.screen.getByText('Everyone has a secret errand');
  expect(lib.screen.getAllByText('Your errand')).toHaveLength(1);
  const before = words();
  await doubleTap(/^Only for you\. Hold/);
  const inside = words().filter((one) => !before.includes(one));
  expect(inside.filter((one, i) => inside.indexOf(one) === i).join(' ').replace(/ +/g, ' ')).toMatch(/^Stay and say you slipped away\. Not done yet\. 3 days left\. Hide$/);
  expect(lib.screen.getAllByText('Your errand')).toHaveLength(2);
  expect(words().join('\n')).not.toMatch(/You are (innocent|the mole)|What the mole can do|Finish by day 4/);
  await press('Hide');
  expect(words()).toEqual(before);
});

/** A finished game with everything the replay can say: you lied and stayed, six spied on one day, both tricks, and the group named you. */
function finishedGame(name = PLAYER.name): Game {
  const game = structuredClone(gameAt('replay', 5, newGame({ ...PLAYER, name }, 11, 5)));
  const { trip } = game;
  const mole = trip.mole;
  const [a, b, c, d] = trip.players.map((_, seat) => seat).filter((seat) => seat && seat !== mole) as [number, number, number, number];
  type Deed = (typeof trip.history)[0]['deeds'][0];
  const stay = (alibi: Deed['alibi'] = 'stay') => ({ move: 'stay', alibi, follows: [] }) as Partial<Deed>;
  const spy = (alibi: Deed['alibi'], ...follows: [number, Deed['move']][]) => ({ move: 'slip', alibi, follows: follows.map(([who, saw]) => ({ who, saw })) }) as Partial<Deed>;
  const day = (i: number, covered: number, lost: number, strike: (typeof trip.history)[0]['strike'], deeds: Record<number, Partial<Deed>>) => {
    Object.assign(trip.history[i]!, { covered, lost, strike });
    trip.history[i]!.deeds.forEach((deed, seat) => Object.assign(deed, stay(), deeds[seat]));
  };
  day(0, 480, 0, null, {});
  day(1, 640, 640, { strength: 'all', row: 'sabotage', trail: null }, { 0: spy('stay', [a, 'slip'], [mole, 'slip']), [a]: spy('slip', [0, 'slip']), [b]: spy('stay', [a, 'slip'], [c, 'slip']), [c]: spy('slip', [0, 'slip'], [d, 'slip']), [d]: spy('slip', [mole, 'slip']), [mole]: spy('stay', [0, 'slip'], [b, 'slip']) });
  day(2, 320, 160, { strength: 'half', row: 'falseTrail', trail: 0 }, { [a]: stay('slip'), [mole]: spy('slip', [0, 'stay']) });
  day(3, 480, 0, null, { 0: stay('slip') });
  day(4, 1200, 600, { strength: 'half', row: 'coverStory', trail: null }, { 0: spy('slip', [mole, 'stay']), [mole]: spy('stay', [b, 'stay']) });
  trip.seats.forEach((seat, i) => (seat.vote = i === 0 ? mole : i === mole ? a : 0));
  return game;
}

test('What really happened: a card for each day, with everything said in full and read out in order', async () => {
  for (const fontScale of [1, 3.1]) {
    const game = finishedGame();
    const { players, mole } = game.trip;
    const [a, b, c, d] = players.map((_, seat) => seat).filter((seat) => seat && seat !== mole).map((seat) => players[seat]!.name);
    const M = players[mole]!.name;
    put(game);
    await launch('/', undefined, fontScale);
    if (path() === '/') await press(/^Continue/);
    expect(path()).toBe('/game/replay');
    expect(daysShown()).toEqual(['Day 1', 'Day 2', 'Day 3', 'Day 4', 'Day 5']);
    for (const line of ['All 640 km lost', '160 of 320 km lost', '600 of 1,200 km lost', 'Everyone stayed. Nobody lied.', 'Who voted for whom']) lib.screen.getByText(line);
    expect(lib.screen.getAllByText('No sabotage')).toHaveLength(2);
    expect(lib.screen.getAllByText(`${M} blew up the bridge`)).toHaveLength(3);
    lib.screen.getByText('False Trail: made it look as if you slipped away. It fooled nobody.');
    lib.screen.getByText(`Cover Story: made it look as if ${M} stayed. It fooled you.`);
    // A screen reader hears each person's line in one go, the lie included.
    const by = (seat: string) => players.findIndex(({ name }) => name === seat);
    const spies = [[0, `You spied on ${a} and ${M}. Lie. Said you stayed`], [by(a!), `${a} spied on you`], [by(b!), `${b} spied on ${a} and ${c}. Lie. Said they stayed`], [by(c!), `${c} spied on you and ${d}`], [by(d!), `${d} spied on ${M}`], [mole, `${M} spied on you and ${b}. Lie. Said they stayed`]] as [number, string][];
    const heard = words();
    const at = spies.sort(([x], [y]) => x - y).map(([, line]) => heard.indexOf(line));
    expect(at.every((place, i) => place > (at[i - 1] ?? 0))).toBe(true);
    lib.screen.getByLabelText(`${a} stayed. Lie. Said they slipped away`);
    lib.screen.getByLabelText('You stayed. Lie. Said you slipped away');
    lib.screen.getByLabelText(`You voted for ${M}, the mole`);
    lib.screen.getByLabelText(`${M} voted for ${a}`);
    lib.screen.getByLabelText(new RegExp(`^(\\w+, ){2}\\w+ and \\w+ voted for you$`));
    // Home is still under this page, with your name on it.
    expect(heard.slice(heard.indexOf('What really happened')).join('\n')).not.toMatch(/Lena|destroyed|believed|Fooled|undefined/);
  }
});

test('the last Headline keeps every distance hidden, also inside its cover', async () => {
  const game = headline({ lost: 360, at: 'last' });
  // A bridge blown up on an earlier day, which everyone was told about.
  Object.assign(game.trip.history[1]!, { covered: 480, lost: 480, strike: { strength: 'all', row: 'sabotage', trail: null } });
  for (const fontScale of [1, 1.6]) {
    put(withErrand(spied(game), 7));
    await launch('/', undefined, fontScale);
    await doubleTap(/^Your notes/);
    for (const one of [0, 1] as const) {
      await lib.fireEvent.press(tab(one));
      expect(words().join('\n')).toMatch(/Sabotage/);
      // This morning's place is the only one. What you added is only yours, and the last day's stands alone.
      const mine = (line: string) => /^(\d+|\d+ of \d+) km$|^You added /.test(line);
      const distances = words().filter((line) => /\d (km|kilometres)|closer|\blost\b/.test(line) && !mine(line));
      expect(distances).toHaveLength(2);
      for (const line of distances) expect(line).toMatch(/left this morning/);
    }
    // A shared number for four days, and none for the fifth.
    const said = words().filter((line) => /^You added \d/.test(line));
    expect(said).toHaveLength(5);
    for (const line of said.slice(0, 4)) expect(line).toMatch(/^You added \d+ of the group's \d+ kilometres\.$/);
    expect(said[4]).toMatch(/^You added \d+ kilometres\. The group's kilometres for day 5 come after the vote\.$/);
    expect(words().filter((line) => (fontScale === 1 ? /^of (\d+|\?)$/ : /^\d+ of \d+ km$/).test(line))).toHaveLength(fontScale === 1 ? 5 : 4);
    lib.screen.getByText("The group's km for day 5 come after the vote.", { includeHiddenElements: true });
  }
});

test('a game saved by an earlier version opens Your notes on Your turn and on the Headline', async () => {
  const { turn } = require('./game/old-guesses.json') as { turn: { game: Game } };
  mockDisk.set(KEY, JSON.stringify(turn));
  await launch();
  if (path() === '/') await press(/^Continue/);
  expect(path()).toBe('/game/turn');
  const { day } = saved()!.trip;
  expect(day).toBeGreaterThan(1);
  await doubleTap(/^Your notes/);
  await lib.fireEvent.press(tab(1));
  expect(dayHeads()).toHaveLength(day - 1);
  // What you added comes from what was saved.
  expect(words().filter((one) => /^You added \d+ of the group's \d+ kilometres\.$/.test(one))).toHaveLength(day - 1);
  await doubleTap(/^Your notes/);
  // Its choices were filled in, so they're asked for again.
  await press(/^Stay/, 'radio');
  await press('I stayed', 'radio');
  await press('Done');
  // The laces, then the Headline's own clip.
  await skipClip();
  await skipClip();
  expect(path()).toBe('/game/headline');
  await doubleTap(/^Your notes/);
  await lib.fireEvent.press(tab(1));
  expect(dayHeads()).toHaveLength(day);
});

test('the energy box comes and goes with the pace, is read out, and never moves the page', async () => {
  let said: string[] = [];
  const open = async (energy: number, pace: number) => {
    const game = structuredClone(gameAt('energy', 4));
    Object.assign(game.trip.seats[0]!, { energy, errandDone: null, freeUsed: false });
    put({ ...game, pace });
    await launch();
    said = [];
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    jest.spyOn((require('react-native') as typeof import('react-native')).AccessibilityInfo, 'announceForAccessibilityWithOptions').mockImplementation((text) => void said.push(text));
  };
  /** The box's words, or null. Its space is there either way, and it lies on top of that. */
  const box = () => {
    lib.screen.getByTestId('energy-room', { includeHiddenElements: true });
    const shown = lib.screen.queryByTestId('energy-box');
    if (shown) expect(shown.props.style).toMatchObject({ position: 'absolute' });
    return shown && words(shown as unknown as Tree).join('');
  };
  const spare = 'You have energy to spare, so you can go Fast.';
  await open(3, 20);
  expect(box()).toBeNull();
  await press(/^Slow/, 'radio');
  expect(box()).toBe(spare);
  await press(/^Steady/, 'radio');
  expect(box()).toBeNull();
  expect(said).toEqual([spare]);

  // Too expensive: the same message as before, and the chosen pace stays.
  await open(1, 10);
  expect(box()).toBe("You won't have energy to spy tomorrow.");
  await press(/^Fast/, 'radio');
  expect(saved()!.pace).toBe(10);
  expect(box()).toBe('You have 1 energy left.');
  await press(/^Slow/, 'radio');
  expect(box()).toBeNull();
  expect(said).toEqual(['You have 1 energy left.']);

  // With no energy at all there's nothing to do about it, until you try.
  await open(0, 5);
  expect(box()).toBeNull();
  await press(/^Steady/, 'radio');
  expect(box()).toBe('You have no energy left.');
});

test('a pace card has one distance, the one for staying on Your turn', async () => {
  put(gameAt('energy', 2));
  await launch();
  button('Steady, adds 80 kilometres, 1 energy. Spy on 1 player.', 'radio');
  expect(words().filter((text) => /^\+?\d+ km$/.test(text))).toEqual(['+40 km', '+80 km', '+160 km']);
  await press('Fast, adds 160 kilometres, 2 energy. Spy on up to 2 players.', 'radio');
  await press('Continue');
  button('Stay with the group, adds 160 kilometres.', 'radio');
  // The buttons say the distances and how many you can spy on, so the text doesn't.
  lib.screen.getByText('Spy on up to 2 players');
  expect(words().join('\n')).not.toMatch(/Travel with the group|You move|must slip away|find out/);
  await press('Slip away. Spy on up to 2 players, adds 120 kilometres.', 'radio');
  lib.screen.getByText("You'll find out if they slipped away too. The mole must slip away to blow up the bridge.");
  expect(words().join('\n')).not.toMatch(/Pick 1|You move/);
});

test('Name and shoe changes the next game and never the one you are in, from Home and from a link', async () => {
  for (const url of ['/', '/shoe']) {
    const game = gameAt('energy', 3);
    put(game);
    await launch(url);
    const openPage = async () => {
      if (path() === '/shoe') return;
      if (path() !== '/') await press('Back');
      await press(/^Name and shoe/);
    };
    const field = () => lib.screen.getByLabelText('Your name');
    await openPage();
    expect(path()).toBe('/shoe');
    expect(field().props.value).toBe('Lena');
    expect(lib.screen.queryByText('Continue')).toBeNull();

    // The arrow changes nothing.
    await press(/^Otto/);
    await lib.fireEvent.changeText(field(), 'Pip');
    const before = mockDisk.get(KEY);
    await press('Back');
    expect(mockDisk.get(KEY)).toBe(before);

    await openPage();
    expect(field().props.value).toBe('Lena');
    await lib.fireEvent.changeText(field(), ' ');
    await press('Save');
    lib.screen.getByText('Enter your name.');
    await press(/^Otto/);
    await lib.fireEvent.changeText(field(), 'Pip');
    await press('Save');
    expect(path()).toBe('/');
    lib.screen.getByText('Pip, sandal');
    expect(saved()).toEqual(JSON.parse(JSON.stringify(game)));
    await press(/^Continue/);
    expect(path()).toBe('/game/energy');

    // The next game has the new ones, and no bot has your name.
    mockDisk.set(KEY, JSON.stringify({ ...(JSON.parse(mockDisk.get(KEY)!) as object), game: null }));
    await launch();
    await press(/^Quick game/);
    const [you, ...bots] = saved()!.trip.players;
    expect(you).toEqual({ name: 'Pip', shoe: 'otto', bot: false });
    expect(bots.map(({ name }) => name)).not.toContain('Pip');
  }
});

test('Your shoe says that a game in progress keeps the old name and shoe, and only then', async () => {
  const line = 'Your current game keeps your old name and shoe.';
  put(gameAt('energy', 3));
  await launch('/shoe');
  lib.screen.getByText('Save');
  // A screen reader reaches it too.
  expect(lib.screen.getByText(line, { includeHiddenElements: false })).toBeTruthy();

  // Played before, but no game now.
  mockDisk.set(KEY, JSON.stringify({ ...(JSON.parse(mockDisk.get(KEY)!) as object), game: null }));
  await launch('/shoe');
  lib.screen.getByText('Save');
  expect(lib.screen.queryByText(line)).toBeNull();

  // The first time, from Welcome.
  mockDisk.clear();
  await launch('/shoe');
  lib.screen.getByText('Continue');
  expect(lib.screen.queryByText(line)).toBeNull();
});

test('what the mole can do is only something to read, and an old guess shows nowhere', async () => {
  const saves = require('./game/old-guesses.json') as Record<'turn' | 'replay', object>;
  mockDisk.set(KEY, JSON.stringify(saves.turn));
  await launch();
  if (path() === '/') await press(/^Continue/);
  for (const at of ['turn', 'energy']) {
    if (at === 'energy') await press('Back');
    expect(path()).toBe(`/game/${at}`);
    noSecrets();
    await doubleTap(/^Your role\. Hold/);
    lib.screen.getByText('What the mole can do');
    // A screen reader hears each row in one go, as text.
    for (const row of ['No sabotage. The mole does nothing today', 'Sabotage, 3 uses. Blows up the bridge. The group loses most of the day\'s distance, or all of it if the mole went Fast', 'Sabotage + False Trail, 1 use. Someone else looks as if they slipped away', 'Sabotage + Cover Story, 1 use. The mole looks as if they stayed']) {
      const { props } = lib.screen.getByLabelText(row);
      expect([props.accessibilityRole, props.accessibilityState, props.onClick, props.onResponderGrant]).toEqual([undefined, undefined, undefined, undefined]);
    }
    expect(lib.screen.queryAllByRole('radio')).toHaveLength(0);
    expect(words().join('\n')).not.toMatch(/guess/i);
  }
  mockDisk.set(KEY, JSON.stringify(saves.replay));
  await launch();
  if (path() === '/') await press(/^Continue/);
  expect(path()).toBe('/game/replay');
  expect(daysShown()).toHaveLength(5);
  expect(words().join('\n')).not.toMatch(/guess/i);
});

test('the mole is not on show under the unmasking, until the clip gets there', async () => {
  put(gameAt('verdict'));
  await launch();
  await press(new RegExp(`^${saved()!.trip.players[2]!.name}, bot`));
  await press('Cast my vote');
  expect(playing()).toBeDefined();
  expect(words()).toContain('left to Rome');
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
  put(stayed(gameAt('turn', 2)));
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

test('the laces lie over Your notes, which would show through their words', async () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { StyleSheet } = require('react-native') as typeof import('react-native');
  put(stayed(gameAt('turn', 2)));
  await launch();
  await press('Done');
  type Node = { props?: { style?: object; accessibilityViewIsModal?: boolean }; children?: (Node | string)[] | null };
  const all = (one: Node | string): Node[] => (typeof one === 'string' ? [] : [one, ...(one.children ?? []).flatMap(all)]);
  const layer = ({ props }: Node) => (StyleSheet.flatten(props?.style) as { zIndex?: number } | undefined)?.zIndex ?? 0;
  const page = all({ children: [lib.screen.toJSON()].flat() as unknown as Node[] });
  const laces = page.find(({ props }) => props?.accessibilityViewIsModal)!;
  const inLaces = new Set(all(laces));
  expect(layer(laces)).toBeGreaterThan(Math.max(...page.filter((one) => !inLaces.has(one)).map(layer)));
});

test('the choices are off the page before the laces move', async () => {
  put(gameAt('turn', 2));
  await launch();
  await press(/^Slip away\. /, 'radio');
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
    mockDisk.clear();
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

/** The morning of a day, with what each day so far moved the group. */
function morningAfter(...moved: number[]): Game {
  const game = structuredClone(gameAt('morning', moved.length + 1));
  moved.forEach((covered, i) => Object.assign(game.trip.history[i]!, { covered, lost: 0, strike: null }));
  return { ...game, cheered: true };
}
const onPage = (line: string | RegExp) => lib.screen.queryAllByText(line).length > 0;

test('day 1 opens at the start, with everyone, the same for the mole, and nothing moves', async () => {
  const pages: string[] = [];
  for (const role of ['innocent', 'mole'] as const)
    for (const fontScale of [1, 1.6]) {
      put({ ...newGame(PLAYER, 11, 5), trip: quickGame({ seed: 11, light: 5, ...PLAYER, role }), turned: true });
      await launch('/', undefined, fontScale);
      await skipClip();
      expect(path()).toBe('/game/role');
      await press('Continue');
      expect(path()).toBe('/game/map');
      expect(playing()).toBeUndefined();
      expect([onPage('1,800 km'), onPage('in 5 days'), onPage('The mole wants the trip to fail')]).toEqual([true, true, true]);
      lib.screen.getByRole('header', { name: 'Reach Rome together' });
      lib.screen.getByLabelText('1,800 km in 5 days');
      expect(onPage('left to Rome')).toBe(false);
      noSecrets();
      pages.push(JSON.stringify(lib.screen.toJSON()));
      await press('Continue');
      expect(path()).toBe('/game/energy');
    }
  expect(pages.slice(2)).toEqual(pages.slice(0, 2));
});

test('a game saved on day 1 before that page existed opens where it was, and goes on', async () => {
  for (const [step, then] of [['role', 'map'], ['energy', 'turn']] as const) {
    put(gameAt(step));
    await launch();
    await skipClip();
    expect(path()).toBe(`/game/${step}`);
    await press('Continue');
    expect(path()).toBe(`/game/${then}`);
  }
  put(stayed(gameAt('turn')));
  await launch();
  expect(path()).toBe('/game/turn');
  await press('Done');
  await skipClip();
  await skipClip();
  expect(path()).toBe('/game/headline');
});

test('the map starts where the group was, and Continue works while it moves', async () => {
  put(morningAfter(560));
  await launch();
  await press('Continue');
  expect(path()).toBe('/game/map');
  expect([onPage('Day 2 of 5'), onPage('1,800 km'), onPage('Next town: Lyon')]).toEqual([true, true, true]);
  // A screen reader hears where it ends, and never the numbers on the way.
  lib.screen.getByLabelText('1,240 km left to Rome');
  expect(lib.screen.queryByLabelText(/1,800/)).toBeNull();
  noSecrets();
  await press('Continue');
  expect(path()).toBe('/game/energy');
});

test('opening the app again on the map shows where the group is now', async () => {
  put(next(morningAfter(560), 0));
  await launch();
  expect(path()).toBe('/game/map');
  expect([onPage('1,240 km'), onPage('1,800 km')]).toEqual([true, false]);
});

test('with Reduce Motion or a screen reader on, the map shows the end at once', async () => {
  for (const calm of ['isReduceMotionEnabled', 'isScreenReaderEnabled'] as const) {
    put(morningAfter(560));
    await launch('/', calm);
    await press('Continue');
    expect(path()).toBe('/game/map');
    expect([onPage('1,240 km'), onPage('1,800 km')]).toEqual([true, false]);
  }
});

test('the map on a day nothing moved, on the last day, and in Rome', async () => {
  for (const [moved, said, not] of [
    [[560, 0], ['Day 3 of 5', '1,240 km', 'left to Rome', 'No closer than yesterday'], /Next town|Fog/],
    [[560, 560, 400, 0], ['Last day', '280 km', 'left to Rome', 'Fog hides the road ahead'], /Next town|No closer/],
    [[900, 900, 0], ['Day 4 of 5', "You're in Rome", "Name the mole too, and it's a perfect win"], /left to Rome|No closer|Fog/],
    [[900, 900, 0, 0], ['Last day', "You're in Rome", "Name the mole too, and it's a perfect win"], /left to Rome|No closer|Fog/],
  ] as const) {
    put(morningAfter(...moved));
    await launch();
    await press('Continue');
    expect(path()).toBe('/game/map');
    for (const line of said) lib.screen.getByText(line);
    expect(words().join('\n')).not.toMatch(not);
  }
});

/** The road to Rome bar, which opens the map. */
const bar = () => lib.screen.getByRole('button', { name: /left to Rome|left this morning|You're in Rome|short of Rome/ });
const mapOpen = () => lib.screen.queryAllByRole('button', { name: 'Close' }).length > 0;
const wait = (ms: number) => lib.act(async () => jest.advanceTimersByTime(ms));
/** Shuts the map, and waits until it has faded away. */
const shutMap = async () => {
  await press('Close');
  await wait(400);
  expect(mapOpen()).toBe(false);
};
/** What a screen reader finds on the open map. */
const mapSays = () => ['Close'].concat(lib.screen.getAllByRole('header').map((one) => one.props.accessibilityLabel as string));

test('a tap on the bar opens the map over the page, and the cross brings the same page back, with its choices', async () => {
  for (const fontScale of [1, 1.6]) {
    put(gameAt('turn', 3));
    await launch('/', undefined, fontScale);
    await press(/^Slip away/, 'radio');
    await press('I slipped away', 'radio');
    const before = JSON.stringify(lib.screen.toJSON());
    expect(bar().props.accessibilityHint).toBe('Opens the map');
    await lib.fireEvent.press(bar());
    expect(path()).toBe('/game/turn');
    expect(mapSays()).toEqual(['Close', 'Day 3 of 5']);
    lib.screen.getByLabelText(/^[\d,]+ kilometres left to Rome$/);
    expect(onPage(/^Next town: /)).toBe(true);
    expect(onPage('Continue')).toBe(false);
    // Nothing under it can be reached.
    expect(lib.screen.queryByRole('button', { name: 'Done' })).toBeNull();
    noSecrets();
    // The page takes no taps until the map has gone.
    await press('Close');
    expect(lib.screen.queryByRole('button', { name: 'Done' })).toBeNull();
    await wait(400);
    expect(JSON.stringify(lib.screen.toJSON())).toBe(before);
    expect(saved()!.turn).toMatchObject({ move: 'slip', alibi: 'slip' });
  }
});

test("with an open green panel, one tap on the bar shuts it and opens the map, and it's still shut afterwards", async () => {
  for (const [step, name, inside] of [['energy', /^Your notes/, TABS[0]], ['energy', /^Your role/, 'You are innocent'], ['suspect', /^Your notes/, TABS[0]]] as const) {
    put(gameAt(step, 3));
    await launch('/', undefined, 1);
    await doubleTap(name);
    lib.screen.getByText(inside);
    await lib.fireEvent.press(bar());
    expect(mapOpen()).toBe(true);
    noSecrets();
    await shutMap();
    noSecrets();
    expect(button(name).props.accessibilityState).toEqual({ expanded: false });
  }
});

test('the page stays scrolled while the map is over it: an iPhone counts a tap near the top as "scroll up"', async () => {
  put(gameAt('energy', 2));
  await launch();
  const scrollsUp = () => JSON.stringify(lib.screen.toJSON()).match(/"scrollsToTop":(true|false)/g);
  expect(scrollsUp()).toEqual(['"scrollsToTop":true']);
  await lib.fireEvent.press(bar());
  expect(scrollsUp()).toEqual(['"scrollsToTop":false']);
  await shutMap();
  expect(scrollsUp()).toEqual(['"scrollsToTop":true']);
});

test("Android's back closes only the map, the swipe back waits, and leaving the app keeps it open", async () => {
  put(gameAt('energy', 2));
  await launch();
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { BackHandler } = require('react-native') as typeof import('react-native');
  const listening = jest.spyOn(BackHandler, 'addEventListener');
  const noSwipe = () => JSON.stringify(lib.screen.toJSON()).includes('"gestureEnabled":false');
  expect(noSwipe()).toBe(false);
  await lib.fireEvent.press(bar());
  expect(noSwipe()).toBe(true);
  await phone('inactive');
  await phone('active');
  expect(mapOpen()).toBe(true);
  // True keeps it from going on to Home.
  await lib.act(async () => expect(listening.mock.calls.at(-1)![1]({} as never)).toBe(true));
  await wait(400);
  expect(mapOpen()).toBe(false);
  expect(noSwipe()).toBe(false);
  expect(path()).toBe('/game/energy');
});

test('with Reduce Motion or a screen reader on, the map comes and goes at once', async () => {
  for (const calm of ['isReduceMotionEnabled', 'isScreenReaderEnabled'] as const) {
    put(gameAt('energy', 2));
    await launch('/', calm);
    await lib.fireEvent.press(bar());
    expect(mapOpen()).toBe(true);
    await press('Close');
    expect(mapOpen()).toBe(false);
  }
});

test("the Headline's map waits for its clip, and then shows where the group is tonight, without what was lost", async () => {
  put(headline({ lost: 360 }));
  await launch();
  await lib.fireEvent.press(bar());
  expect([onPage('Day 2 of 5'), onPage('1,280 km'), onPage('Next town: Lyon')]).toEqual([true, true, true]);
  await shutMap();
  // While the clip plays there's only its Skip.
  put(stayed(gameAt('turn', 2)));
  await launch();
  await press('Done');
  await skipClip();
  expect(path()).toBe('/game/headline');
  expect(playing()).toBeDefined();
  expect(lib.screen.queryByRole('button', { name: /left to Rome/ })).toBeNull();
  await skipClip();
  await lib.fireEvent.press(bar());
  expect(mapOpen()).toBe(true);
});

test("until the vote is over the map stays at this morning's place in fog, whether or not the mole struck, and for the mole too", async () => {
  for (const at of ['last', 'verdict'] as const) {
    const seen: string[] = [];
    for (const lost of [360, 480, 0])
      for (const role of ['innocent', 'mole'] as const) {
        const game = { ...headline({ lost, at: 'last' }), at };
        if (role === 'mole') game.trip.mole = 0;
        put(game);
        await launch('/', undefined, 1);
        await lib.fireEvent.press(bar());
        expect([onPage('Last day'), onPage('left this morning'), onPage('Today: after the vote')]).toEqual([true, true, true]);
        noSecrets();
        await shutMap();
        await lib.fireEvent.press(bar());
        const cross = lib.screen.getByRole('button', { name: 'Close' });
        let map = cross.parent!;
        while (!map.props.accessibilityViewIsModal) map = map.parent!;
        seen.push(JSON.stringify(map.toJSON()));
      }
    expect(new Set(seen).size).toBe(1);
  }
});

/** The same game on every page, by its step. */
const everyPage = () => new Map(Object.values(require('./game/before-choosing.json') as Record<string, { game: Game }>).map(({ game }) => [game.at, game]));
const HOUSE: Step[] = ['role', 'map', 'headline', 'early', 'errand', 'finished', 'morning', 'last', 'unmask', 'replay'];
const house = () => lib.screen.queryAllByRole('button', { name: 'Home' });

test('a page that waits for you has a way Home, which changes nothing, and Continue comes back to it without its clip', async () => {
  for (const [at, game] of everyPage())
    for (const fontScale of [1, 1.6]) {
      put({ ...game, turned: true });
      await launch('/', undefined, fontScale);
      if (path() === '/') await press(/^Continue/);
      // The rest have an arrow, or Done.
      expect([at, house().length]).toEqual([at, HOUSE.includes(at) ? 1 : 0]);
      if (!house().length) continue;
      const disk = mockDisk.get(KEY);
      const before = words();
      await press('Home');
      expect(path()).toBe('/');
      expect(mockDisk.get(KEY)).toBe(disk);
      await press(/^Continue\. Quick game/);
      expect(path()).toBe(`/game/${at}`);
      expect(playing()).toBeUndefined();
      expect(words()).toEqual(expect.arrayContaining(before));
      expect(mockDisk.get(KEY)).toBe(disk);
    }
});

test('there is no way Home while a clip plays, nor before the shoe has been turned over', async () => {
  await launch('/shoe');
  await lib.fireEvent.changeText(lib.screen.getByLabelText('Your name'), 'Lena');
  await press('Continue');
  expect(playing()).toBeDefined();
  expect(house()).toHaveLength(0);
  await skipClip();
  expect(house()).toHaveLength(0);
  await doubleTap(/^Your role/);
  await doubleTap(/^Your role/);
  // Together with Continue.
  button('Continue');
  expect(house()).toHaveLength(1);

  for (const [from, start] of [[stayed(gameAt('turn', 2)), 'Done'], [{ ...gameAt('verdict'), pick: 2 }, 'Cast my vote']] as const) {
    put(from);
    await launch();
    await press(start);
    // The laces come before the Headline.
    if (start === 'Done') await skipClip();
    expect(playing()).toBeDefined();
    expect(house()).toHaveLength(0);
    await skipClip();
    expect(house()).toHaveLength(1);
    // Its clip has played, so it doesn't again.
    const at = path();
    await press('Home');
    await press(/^Continue\. Quick game/);
    expect([path(), playing()]).toEqual([at, undefined]);
  }
});

test('Home asks before a new game ends the one you are in, and Cancel changes nothing', async () => {
  for (const [at, day] of [['energy', 'on day 3'], ['turn', 'on day 1'], ['last', 'on the last day'], ['replay', 'on the last day']] as const) {
    put(at === 'energy' ? gameAt('energy', 3) : gameAt(at));
    await launch('/shoe');
    await press('Back');
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const ask = jest.spyOn((require('react-native') as typeof import('react-native')).Alert, 'alert').mockImplementation(() => {});
    const disk = mockDisk.get(KEY);
    await press('New game. 10 to 15 minutes, no walking');
    expect(ask).toHaveBeenCalledTimes(1);
    const [title, message, buttons, options] = ask.mock.calls[0]!;
    expect([title, message]).toEqual(['Start a new game?', `Your game ${day} will end. You can't get it back.`]);
    expect(buttons!.map(({ text, style }) => [text, style])).toEqual([['Cancel', 'cancel'], ['New game', 'destructive']]);
    // Android's Back is Cancel.
    expect(options).toEqual({ cancelable: true });
    await lib.act(async () => buttons![0]!.onPress?.());
    expect([path(), mockDisk.get(KEY)]).toEqual(['/', disk]);

    mockLuck.push(1234, 99);
    await lib.act(async () => buttons![1]!.onPress!());
    expect(path()).toBe('/game/role');
    expect(playing()).toBeDefined();
    expect(saved()).toEqual(JSON.parse(JSON.stringify(newGame(PLAYER, 1234, 99))));
    // Nothing of the old game is on the way.
    expect(words().join('\n')).not.toMatch(/It was|really happened|voted/);
  }
});

test('Home without a game has no New game, and once a game is over it asks nothing', async () => {
  put(null);
  await launch();
  expect(lib.screen.queryByText('New game')).toBeNull();
  put(gameAt('again'));
  await launch('/shoe');
  await press('Back');
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const ask = jest.spyOn((require('react-native') as typeof import('react-native')).Alert, 'alert').mockImplementation(() => {});
  await press(/^New game/);
  expect(ask).not.toHaveBeenCalled();
  expect(path()).toBe('/game/role');
});
