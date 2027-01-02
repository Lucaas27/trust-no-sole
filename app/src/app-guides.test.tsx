/// <reference types="jest" />
// The tutorial's guides: a dark layer with one part lit.
import { StyleSheet, View } from 'react-native';

import { PLAYER, button, doubleTap, launch, lib, mockDisk, path, press, put, saved, skipClip, words } from './app-for-tests';

import { firstGame as engineFirstGame } from '@trust-no-sole/engine';

import { choosePace, chooseTurn, firstGame, GUIDES, newGame, next, seen, type Game, type GuideId, type Step } from './game/flow';
import { COVER_LAYER } from './ui/cover';
import { GUIDE_WORDS } from './words/guides';

const STEADY = 10;
function playedTo(start: Game, step: Step, day: number): Game {
  let game = start;
  for (let i = 0; game.at !== step || game.trip.day < day; i++) {
    if (game.at === 'again' || i > 80) throw new Error(`No ${step} on day ${day}`);
    if (game.at === 'energy') game = chooseTurn(chooseTurn(choosePace(game, STEADY), { move: 'slip' }), { follow: [2], alibi: 'slip' });
    if (game.at === 'verdict') game = { ...game, pick: 1 };
    game = next(game, 0, { skip: game.pick === null });
  }
  return game;
}
const tutorial = (step: Step, day = 1, done: readonly GuideId[] = []): Game => playedTo({ ...firstGame(PLAYER, 11, 5), turned: true, guides: [...done] }, step, day);
const before = (id: GuideId) => GUIDES.slice(0, GUIDES.indexOf(id));

/** Half a second after a page is there, its guide comes. */
const moment = () => lib.act(() => jest.advanceTimersByTime(700));
const open = async (game: Game) => {
  mockDisk.clear();
  put(game, false);
  await launch('/');
  if (path() === '/') await press(/^Continue/);
  await skipClip();
  await moment();
};
const shows = (id: GuideId) => {
  const { bold, text } = GUIDE_WORDS[id];
  return lib.screen.queryByLabelText(`${bold} ${text}`) !== null;
};
const showing = () => GUIDES.filter(shows);
const done = () => saved()!.guides ?? [];
const gone = (name: RegExp, role: 'button' | 'radio' = 'button') => expect(lib.screen.queryAllByRole(role, { name })).toHaveLength(0);
const seat = () => new RegExp(`^${tutorial('energy').trip.players[2]!.name}\\b`);

test('on day 1 the guides go through the soles, stopping and what you say, one question at a time', async () => {
  await open(tutorial('energy'));
  expect(showing()).toEqual(['pace']);
  // Only the lit part and Home can be reached.
  gone(/^Your notes/);
  gone(/^Done/);
  gone(/^Your role/);
  button('Back');
  button(/^Steady/, 'radio');
  await press('Next');
  expect(done()).toEqual(['pace']);

  await press(/^Steady/, 'radio');
  await moment();
  expect(showing()).toEqual(['stop']);
  expect(lib.screen.queryByRole('button', { name: 'Next' })).toBeNull();
  gone(/^Steady/, 'radio');

  await press(/^Stop to spy/, 'radio');
  await moment();
  expect(done()).toEqual(['pace', 'stop']);
  expect(showing()).toEqual([]);
  await lib.fireEvent.press(lib.screen.getByLabelText(seat()));
  await moment();
  expect(showing()).toEqual(['say']);

  await press('I kept going', 'radio');
  await moment();
  expect(done()).toEqual(['pace', 'stop', 'say']);
  expect(showing()).toEqual([]);
  button(/^Done/);
  button(/^Your notes/);
});

test('a guide comes back after leaving, until it is finished', async () => {
  await open(tutorial('energy'));
  await press('Back');
  if (path() === '/') await press(/^Continue/);
  await moment();
  expect(showing()).toEqual(['pace']);
  expect(done()).toEqual([]);
});

test('on the first night: the counts, then Your notes, then its tabs, which stay open', async () => {
  await open(tutorial('headline', 1, before('numbers')));
  expect(showing()).toEqual(['numbers']);
  gone(/^Continue/);
  // Dark by night too: the bubble is lilac then, and so is a plain button.
  expect(StyleSheet.flatten(button('Next').props.style)).toMatchObject({ backgroundColor: '#2A1238' });
  await press('Next');
  await moment();
  expect(showing()).toEqual(['notes']);

  await doubleTap(/^Your notes/);
  await moment();
  expect(showing()).toEqual(['tabs']);
  expect(done()).toContain('notes');
  await lib.act(() => jest.advanceTimersByTime(60_000));
  expect(lib.screen.getAllByRole('tab').length).toBeGreaterThan(1);
  // Another tab can be taller, which moves the tabs, so the light looks for them again.
  const looks = (View as unknown as { prototype: { measureInWindow: jest.Mock } }).prototype.measureInWindow;
  looks.mockClear();
  await lib.fireEvent.press(lib.screen.getByRole('tab', { name: 'Your days' }));
  await moment();
  expect(looks).toHaveBeenCalled();
  await press('Next');
  expect(done()).toContain('tabs');
  expect(showing()).toEqual([]);
});

test('the first sabotage has its own guide', async () => {
  let night: Game | undefined;
  for (let day = 1; day <= 5 && !night; day++) {
    const game = tutorial('headline', day, before('sabotage'));
    if (seen(game).view.days.at(-1)!.sabotage !== 'none') night = game;
  }
  await open(night!);
  expect(showing()).toEqual(['sabotage']);
  await press('Next');
  expect(done()).toContain('sabotage');
});

test('no guides for a first game saved without errands, or for an ordinary game', async () => {
  const old = playedTo({ ...firstGame(PLAYER, 11, 5), turned: true, trip: engineFirstGame({ seed: 11, light: 5, ...PLAYER }) }, 'energy', 1);
  for (const game of [old, playedTo({ ...newGame(PLAYER, 11, 5), turned: true }, 'energy', 1)]) {
    await open(game);
    expect(path()).toBe('/game/energy');
    expect(showing()).toEqual([]);
    button(/^Done/);
  }
});

test('a guide says the same whoever the mole is, and names nobody', async () => {
  const all = Object.values(GUIDE_WORDS).map(({ bold, text }) => `${bold} ${text}`).join('\n');
  for (const { name } of tutorial('energy').trip.players) expect(all).not.toContain(name);
  expect(all).not.toMatch(/follow|walk|\bspies\b|%/i);
  const pages = new Set<string>();
  for (const mole of [1, 2, 3]) {
    const game = tutorial('energy');
    game.trip.mole = mole;
    await open(game);
    pages.add(words().join('\n'));
  }
  expect(pages.size).toBe(1);
});

test('the dark lies over the green buttons, which have a layer of their own', async () => {
  await open(tutorial('energy'));
  let node: ReturnType<typeof button> | null = button('Next');
  let layer: number | undefined;
  while (node && layer === undefined) {
    layer = (StyleSheet.flatten(node.props.style) as { zIndex?: number } | undefined)?.zIndex;
    node = node.parent;
  }
  expect(layer).toBeGreaterThan(COVER_LAYER);
});

test('a guide can scroll to a button that scrolls with the page, as with large text', async () => {
  // Loaded together, so they share one React.
  const { renderRouter } = jest.requireActual<typeof lib>('expo-router/testing-library');
  const { use } = jest.requireActual<typeof import('react')>('react');
  const { ScrollerContext } = jest.requireActual<typeof import('./ui/guide-part')>('./ui/guide-part');
  const { Page } = jest.requireActual<typeof import('./ui/page')>('./ui/page');
  const scrollers: unknown[] = [];
  const Probe = () => (scrollers.push(use(ScrollerContext)), null);
  await renderRouter({ index: () => <Page scrollButtons buttons={<Probe />}>{null}</Page> });
  expect(scrollers.at(-1)).toBeTruthy();
});
