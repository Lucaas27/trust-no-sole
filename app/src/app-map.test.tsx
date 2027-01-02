/// <reference types="jest" />
// The paces, the clips, the maps and the way Home.
import { pictures } from '@trust-no-sole/art';
import { castVote, KEY, PLAYER, button, daysShown, doubleTap, everyoneIs, gameAt, headline, launch, lib, mockDisk, mockFelt, mockLuck, noSecrets, path, phone, playing, press, put, saved, skipClip, stayed, words, paced } from './app-for-tests';

import { quickGame } from '@trust-no-sole/engine';
import { newGame, next, type Game, type Step } from './game/flow';
import { TABS } from './words/your-notes';

test('Name and shoe changes the next game and never the one you are in, from Home and from a link', async () => {
  for (const url of ['/', '/shoe']) {
    const game = paced(gameAt('energy', 3));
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
  put(paced(gameAt('energy', 3)));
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
  {
    expect(path()).toBe('/game/energy');
    noSecrets();
    await doubleTap(/^Your role\. Hold/);
    lib.screen.getByText('What the mole can do');
    // A screen reader hears each row in one go, as text.
    for (const row of ['No sabotage. The mole does nothing today', 'Sabotage, 3 uses. Blows up the bridge. The group loses most of the day\'s distance, or all of it if the mole went Fast', 'Sabotage + False Trail, 1 use. Someone else looks as if they stopped', 'Sabotage + Cover Story, 1 use. The mole looks as if they kept going']) {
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
  await castVote();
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
  put(stayed(paced(gameAt('energy', 2))));
  await launch();
  await press('Done');
  expect(playing()).toBeDefined();
  mockFelt.length = 0;
  await phone('inactive');
  expect(path()).toBe('/game/energy');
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
  put(stayed(paced(gameAt('energy', 2))));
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
  put(paced(gameAt('energy', 2)));
  await launch();
  await press(/^Stop to spy/, 'radio');
  await press(new RegExp(`^${saved()!.trip.players[2]!.name}, bot`));
  await press('I kept going', 'radio');
  await press('Done');
  expect(words().join('\n')).not.toMatch(/I kept going|Stop to spy|, bot/);
});

test('the role reveal looks and feels the same for the mole, until the shoe is turned over', async () => {
  const seen: string[][] = [];
  for (const role of ['innocent', 'mole'] as const) {
    everyoneIs(role);
    mockFelt.length = 0;
    mockDisk.clear();
    put(null);
    await launch();
    await press(/^Quick game/);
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

test("turned over, the shoe shows your own role: its words and its sole, and nothing of the other one's", async () => {
  const ON_SOLE = { innocent: ['You are innocent', 'Reach Rome or name the mole.'], mole: ['You are the mole', "Stop them reaching Rome. Don't get named."] } as const;
  const sole = (role: 'innocent' | 'mole') => (role === 'mole' ? pictures.roleMole : pictures.roleInnocent).shapes;
  for (const role of ['innocent', 'mole'] as const)
    for (const fontScale of [1, 1.6]) {
      everyoneIs(role);
      put(null);
      await launch('/', undefined, fontScale);
      await press(/^Quick game/);
      await skipClip();
      await doubleTap(/^Your role/);
      const page = words().join('\n');
      for (const line of ON_SOLE[role]) expect(page).toContain(line);
      for (const line of ON_SOLE[role === 'mole' ? 'innocent' : 'mole']) expect(page).not.toContain(line);
      const drawn = JSON.stringify(lib.screen.toJSON());
      // The last shapes differ: the mole's face is only on the mole's sole.
      expect(drawn).toContain(sole(role).at(-1)!.d);
      expect(drawn.includes(sole('mole').find(({ fill }) => fill === '#FF9DB5')!.d)).toBe(role === 'mole');
      await doubleTap(/^Your role/);
      // The sole is only on the page while it can be seen.
      await lib.act(async () => jest.advanceTimersByTime(1000));
      noSecrets();
    }
});

/**
 * How much of something on the page shows: its opacity and that of everything around it.
 * A phone lets an animated style win over a plain one on the same view, so the highest of a view's opacities is the one that counts.
 */
function shows(node: ReturnType<typeof button> | null): number {
  const opacities = (style: unknown): number[] => (Array.isArray(style) ? style.flatMap(opacities) : typeof (style as { opacity?: number } | null)?.opacity === 'number' ? [(style as { opacity: number }).opacity] : []);
  let all = 1;
  for (; node; node = node.parent) {
    const own = opacities((node.props as { style?: unknown }).style);
    if (own.length) all *= Math.max(...own);
  }
  return all;
}

test('with large text, the words show on both turns, and Continue is out of sight while the shoe is held', async () => {
  const cont = () => shows(lib.screen.getAllByRole('button', { name: 'Continue', includeHiddenElements: true }).at(-1)!);
  for (const role of ['innocent', 'mole'] as const) {
    everyoneIs(role);
    put(null);
    await launch('/', undefined, 1.6);
    await press(/^Quick game/);
    await skipClip();
    for (const turn of [1, 2]) {
      await doubleTap(/^Your role/);
      // From above the clip's own fading, which the pretend phone doesn't play.
      const around = lib.screen.getByText(role === 'mole' ? 'You are the mole' : 'You are innocent').parent!.parent!;
      expect([turn, shows(around)]).toEqual([turn, 1]);
      expect([turn, cont()]).toEqual([turn, 0]);
      await doubleTap(/^Your role/);
      await lib.act(async () => jest.advanceTimersByTime(1000));
      expect([turn, cont()]).toEqual([turn, 1]);
    }
  }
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
  for (const [step, then] of [['role', 'map'], ['map', 'energy']] as const) {
    put(gameAt(step));
    await launch();
    await skipClip();
    expect(path()).toBe(`/game/${step}`);
    await press('Continue');
    expect(path()).toBe(`/game/${then}`);
  }
  put(stayed(paced(gameAt('energy'))));
  await launch();
  expect(path()).toBe('/game/energy');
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
    put(paced(gameAt('energy', 3)));
    await launch('/', undefined, fontScale);
    await press(/^Stop to spy/, 'radio');
    await press(new RegExp(`^${saved()!.trip.players[2]!.name}, bot`));
    await press('I stopped', 'radio');
    const before = JSON.stringify(lib.screen.toJSON());
    expect(bar().props.accessibilityHint).toBe('Opens the map');
    await lib.fireEvent.press(bar());
    expect(path()).toBe('/game/energy');
    expect(mapSays()).toEqual(['Close', 'Day 3 of 5']);
    lib.screen.getByLabelText(/^[\d,]+ kilometres left to Rome$/);
    expect(onPage(/^Next town: /)).toBe(true);
    expect(onPage('Done')).toBe(false);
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
  put(paced(gameAt('energy', 2)));
  await launch();
  const scrollsUp = () => JSON.stringify(lib.screen.toJSON()).match(/"scrollsToTop":(true|false)/g);
  expect(scrollsUp()).toEqual(['"scrollsToTop":true']);
  await lib.fireEvent.press(bar());
  expect(scrollsUp()).toEqual(['"scrollsToTop":false']);
  await shutMap();
  expect(scrollsUp()).toEqual(['"scrollsToTop":true']);
});

test("Android's back closes only the map, the swipe back waits, and leaving the app keeps it open", async () => {
  put(paced(gameAt('energy', 2)));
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
    put(paced(gameAt('energy', 2)));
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
  put(stayed(paced(gameAt('energy', 2))));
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
  await press('Play the tutorial');
  expect(playing()).toBeDefined();
  expect(house()).toHaveLength(0);
  await skipClip();
  expect(house()).toHaveLength(0);
  await doubleTap(/^Your role/);
  await doubleTap(/^Your role/);
  // Together with Continue.
  button('Continue');
  expect(house()).toHaveLength(1);

  for (const [from, start] of [[stayed(paced(gameAt('energy', 2))), 'Done'], [gameAt('loss'), 'Continue']] as const) {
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
  for (const [at, day] of [['energy', 'on day 3'], ['role', 'on day 1'], ['last', 'on the last day'], ['replay', 'on the last day']] as const) {
    put(at === 'energy' ? paced(gameAt('energy', 3)) : gameAt(at));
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
