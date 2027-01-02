/// <reference types="jest" />
// Plays the real app through its screens: the real rules, saves and navigation, with a pretend phone underneath.
// The app's tests share this, and are in several files: each restart loads React Native again and the last copy stays in memory, until the file ends.
// Import it first: it puts the pretend phone in place.
import type * as Library from 'expo-router/testing-library';
import { EASY, EXTRA, GOAL, viewFor } from '@trust-no-sole/engine';
import { choosePace, chooseTurn, newGame, next, UNCHOSEN, type Game, type Step } from './game/flow';
import { pack } from './game/save';
import { TRICKS, trickSpoken } from './words/tricks';
import { TABS } from './words/your-notes';

export const mockDisk = new Map<string, string>();
export const mockLuck: number[] = [];
jest.mock('expo-sqlite/kv-store', () => ({
  __esModule: true,
  default: { getItemSync: (key: string) => mockDisk.get(key) ?? null, setItemSync: (key: string, value: string) => void mockDisk.set(key, value) },
}));
jest.mock('expo-crypto', () => ({ getRandomValues: (into: Uint32Array) => into.fill(mockLuck.shift() ?? 7) }));
/** Every new game gives you this role. Null leaves it to the game. */
export let mockRole: 'innocent' | 'mole' | null = null;
export const everyoneIs = (role: typeof mockRole) => void (mockRole = role);
jest.mock('@trust-no-sole/engine', () => {
  const real = jest.requireActual<typeof import('@trust-no-sole/engine')>('@trust-no-sole/engine');
  return { ...real, quickGame: (options: Parameters<typeof real.quickGame>[0]) => real.quickGame({ ...options, role: mockRole ?? options.role }) };
});
export const mockFelt: string[] = [];
jest.mock('expo-haptics', () => ({
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy', Soft: 'soft', Rigid: 'rigid' },
  impactAsync: (style: string) => Promise.resolve(void mockFelt.push(style)),
}));

export const KEY = 'trust-no-sole';
export const PLAYER = { name: 'Lena', shoe: 'rufus' } as const;

/** What only you may see, and only inside an open cover. */
export const SECRETS = [/You are (innocent|the mole)/, /Either wins/, /Reach Rome or name the mole/, /Stop them reaching Rome/, /Day \d: (?!Said|Nobody|\d)/, /^(Could|Can't) be the mole/m, /What everyone said|What you saw|[Yy]ou saw\b|a trick\b|unless it was|a lie\b/, /Stop to spy one day/, /\bYou (did|stopped|kept going|didn't spy|haven't spied)\b/, /You said$/m, /[Ss]pied on you/, /Your days will show/, /will show here each morning|The most that night|^Nobody picked a suspect/m, /You added|group's/, /Your errand/, /The mole does nothing today/, /Finish by day 4/, /False Trail/, /Not done yet|nights? done|\d of 2\./, /The others may not know this/, /before you got this errand/, /can't be finished/, /^(Done|Not finished)\.$/m, /Errand done|Your reward|used your reward|Fast day that uses only 1 sole|no soles left, so/, /next Fast day uses 1 sole instead of 2\.$/m, /What you can do today|Nothing happens today|Who should look guilty|can't sabotage/];

/** What the paces were called before they became Slow, Steady and Fast. */
export const OLD_NAMES = /extra mile|\b(Goal|Easy)\b/i;

export let lib: typeof Library;
/** Starts the app with nothing but what is saved, as after closing it. */
export async function launch(url = '/', calm?: 'isReduceMotionEnabled' | 'isScreenReaderEnabled', fontScale?: number, [width, height] = [390, 844]) {
  await lib?.cleanup();
  // Jest's clock and its records of calls would keep every page of the last run in memory. A phone has neither.
  if (lib) jest.clearAllTimers();
  jest.clearAllMocks();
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
export const path = () => (lib.screen as unknown as { getPathname: () => string }).getPathname();
export type Tree = { props?: object; children?: (Tree | string)[] | null };
/** Every word on the page, also what a screen reader says. */
export function words(tree = lib.screen.toJSON() as Tree | Tree[] | string | null): string[] {
  if (tree === null) return [];
  if (typeof tree === 'string') return [tree];
  if (Array.isArray(tree)) return tree.flatMap((one) => words(one));
  const { accessibilityLabel, accessibilityHint } = (tree.props ?? {}) as Record<string, string | undefined>;
  return [accessibilityLabel, accessibilityHint].filter((one) => one !== undefined).concat((tree.children ?? []).flatMap((one) => words(one)));
}
/** What's said aloud at Table Talk, and what you may tap there: the same for every role. */
const SPOKEN = /(^|: )(I spied on |It was a False Trail\.)|^What's a False Trail\?$/;
export const noSecrets = () => {
  // The talk stays under the pages that follow it.
  const page = words().filter((one) => !SPOKEN.test(one));
  // The page that gives out the errand has it as its title, for everyone.
  if (path() === '/game/errand') page.splice(page.indexOf('Your errand'), 1);
  // The page about the tricks says only the rules, to everyone.
  const rules = path() === '/game/tricks' ? [...TRICKS.list.map((one) => trickSpoken(one)), ...TRICKS.list.map(({ name }) => name), ...words().filter((one) => /it could be a trick|Can you trust what you saw/.test(one))] : [];
  rules.forEach((one) => page.includes(one) && page.splice(page.indexOf(one), 1));
  SECRETS.forEach((secret) => expect(page.join('\n')).not.toMatch(secret));
};

export const button = (name: string | RegExp, role: 'button' | 'checkbox' | 'radio' | 'switch' = 'button') => lib.screen.getAllByRole(role, { name }).at(-1)!;
export const press = (name: string | RegExp, role?: 'checkbox' | 'radio' | 'switch') => lib.fireEvent.press(button(name, role));
/** Start on "Which role?", as an innocent unless a test says who you are. */
export async function startInnocent() {
  await press(/^Innocent/, 'radio');
  await press('Start');
}
/** A screen reader's double tap, which opens or shuts a cover. */
export const doubleTap = (name: RegExp) => lib.fireEvent(button(name), 'accessibilityAction', { nativeEvent: { actionName: 'activate' } });
export const saved = () => (JSON.parse(mockDisk.get(KEY)!) as { game: Game | null }).game;
/** `tricks`: this phone has already shown the page about the mole's tricks. */
export const put = (game: Game | null, tricks = true) => mockDisk.set(KEY, pack({ version: 1, player: PLAYER, game, tricks }));

/** A day with everything chosen, so that Done ends it. */
export const stayed = (game: Game) => chooseTurn(paced(game), { move: 'stay', alibi: 'stay' });
/** The same day with a pace chosen: Fast where a reward makes it cheap, or else Steady. A pace already chosen stays. */
export const paced = (game: Game) => (game.pace === UNCHOSEN ? choosePace(game, viewFor(game.trip, 0).you.free ? EXTRA : GOAL) : game);
/** A game that has reached a step, played by its main button. */
export function gameAt(step: Step, day = 1, start = newGame(PLAYER, 11, 5)): Game {
  let game: Game = { ...start, turned: true };
  while (game.at !== step || game.trip.day < day) {
    if (game.at === 'again') throw new Error(`No ${step} on day ${day}`);
    game = next(game.at === 'energy' ? stayed(game) : game, 0, { skip: game.pick === null });
  }
  return game;
}

/** One of the three tabs in Your notes. */
export const tab = (i: 0 | 1 | 2) => lib.screen.getByRole('tab', { name: TABS[i] });
/** Is a clip playing? Then a tap anywhere ends it. */
export const playing = () => lib.screen.queryAllByRole('button', { name: 'Skip' }).at(-1);
export const skipClip = async () => {
  const over = playing();
  // The Sole Suspect screen has a Skip of its own.
  if (over && saved()!.at !== 'suspect') await lib.fireEvent.press(over);
};
/** Casts your vote and, after a sabotage that day, goes past the page for what the mole took. */
export async function castVote() {
  await press('Cast my vote');
  if (path() === '/game/loss') await press('Continue');
}
/** What the phone tells the app when you leave it and come back. */
export async function phone(state: 'inactive' | 'active') {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { AppState } = require('react-native') as typeof import('react-native');
  const listeners = (AppState.addEventListener as jest.Mock).mock.calls.filter(([name]) => name === 'change').map(([, tell]) => tell as (state: string) => void);
  await lib.act(async () => listeners.forEach((tell) => tell(state)));
}

/** Does what a player does on each screen, until its main button. */
export async function playScreen() {
  await skipClip();
  const { at, trip, pick } = saved()!;
  switch (at) {
    case 'role':
      await doubleTap(/^Your role/);
      await doubleTap(/^Your role/);
      return press('Continue');
    case 'energy':
      if (trip.day === 2) await press(/^Slow/, 'radio');
      else if (saved()!.pace === UNCHOSEN) {
        await press(/^Done$/);
        lib.screen.getByText('Choose how far you go.');
        await press(viewFor(trip, 0).you.free ? /^Fast/ : /^Steady/, 'radio');
      }
      // Nothing to choose then. Without soles it opens on Slow by itself.
      if (saved()!.pace === EASY) return press('Done');
      await press(/^Done$/);
      lib.screen.getByText("Choose what you'll do.");
      await press(/^Stop to spy/, 'radio');
      await press(/^Done$/);
      lib.screen.getByText('Pick a player to spy on.');
      await press(new RegExp(`^${trip.players[2]!.name}, bot`));
      await press(/^Done$/);
      lib.screen.getByText("Choose what you'll tell everyone.");
      await press('I stopped', 'radio');
      await press('Done');
      // The laces close, and then the Headline comes.
      return skipClip();
    case 'suspect':
      if (trip.day === 3) return press('Skip');
      // It starts on the last pick, and a second tap would take that away.
      if (pick !== 3) await press(new RegExp(`^${trip.players[3]!.name}, bot`));
      return press('Save');
    case 'last':
      // A game saved before Table Talk goes straight to the vote.
      return press(trip.phase === 'talk' ? 'Talk before you vote' : 'Vote now');
    case 'talk':
      return press(trip.day === trip.balance.days ? 'Vote now' : 'Continue');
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

/** The same game with your errand going some other way. Everything but that stays. */
export function withErrand(game: Game, errand: number, seat: Partial<Game['trip']['seats'][0]> = {}, rest: Partial<Game> = {}): Game {
  const other = structuredClone(game);
  other.trip.errands[0] = errand as (typeof other.trip.errands)[0];
  Object.assign(other.trip.seats[0]!, { errandDone: null, freeUsed: false, ...seat });
  return { ...other, cheered: false, ...rest };
}

/** The days inside an open cover, in the order they are read. */
export const daysShown = () => lib.screen.queryAllByText(/^Day \d$/).map((one) => words(one.toJSON() as Tree).join(''));

/** A finished day 2 whose distances are given. */
export function headline({ covered = 480, lost = 0, first = 400, at = 'headline' as Step }): Game {
  const game = structuredClone(gameAt(at, at === 'last' ? 5 : 2));
  Object.assign(game.trip.history[0]!, { covered: first, lost: 0 });
  Object.assign(game.trip.history.at(-1)!, { covered, lost, strike: lost ? { strength: lost === covered ? 'all' : 'half', row: 'sabotage', trail: null } : null });
  return game;
}
export const style = (one: { props: object }) => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { StyleSheet } = require('react-native') as typeof import('react-native');
  return StyleSheet.flatten((one.props as { style?: object }).style) as { minHeight?: number };
};

/** What you'll do and what you'll say: Keep going, Stop to spy, I kept going, I stopped. The paces are left out, because one is always on. */
export const checked = () => lib.screen.queryAllByRole('radio').filter((one) => !/^(Slow|Steady|Fast),/.test(String(one.props.accessibilityLabel))).map((one) => (one.props.accessibilityState as { checked: boolean }).checked);
