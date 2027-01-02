/// <reference types="jest" />
// A day on one page: the pace, what you'll do and what you'll tell everyone, sent together with Done.
import { KEY, type Tree, button, checked, doubleTap, gameAt, launch, lib, mockDisk, noSecrets, paced, path, playing, press, put, saved, skipClip, stayed, style, withErrand, words } from './app-for-tests';

import { chooseTurn, type Game } from './game/flow';

const all = () => words().join('\n');
const name = (seat: number) => saved()!.trip.players[seat]!.name;
const spokenPaces = () => lib.screen.queryAllByRole('radio').map((one) => String(one.props.accessibilityLabel)).filter((label) => /^(Slow|Steady|Fast),/.test(label));
const paceChosen = () => lib.screen.queryAllByRole('radio').filter((one) => /^(Slow|Steady|Fast),/.test(String(one.props.accessibilityLabel)) && (one.props.accessibilityState as { checked: boolean }).checked).map((one) => String(one.props.accessibilityLabel).split(',')[0]);
/** How long each card's distance bar is. */
const bars = () => lib.screen.queryAllByTestId('distance', { includeHiddenElements: true }).map((one) => (style(one) as { width?: string }).width);
const heading = (name: string | RegExp) => lib.screen.queryByRole('header', { name });
const doneColour = () => (style(button('Done')) as { backgroundColor?: string }).backgroundColor;
const face = (seat: number) => new RegExp(`^${name(seat)}, bot`);
/** The bar at the top, as a screen reader says it. */
const bar = () => lib.screen.getByRole('button', { name: /left to Rome|in Rome/ }).props.accessibilityLabel as string;
/** Every drawn part that has the colour of your piece. */
function pieces(tree = lib.screen.toJSON() as Tree | Tree[] | string | null): number {
  if (tree === null || typeof tree === 'string') return 0;
  if (Array.isArray(tree)) return tree.reduce((sum, one) => sum + pieces(one), 0);
  const { children, ...own } = (tree.props ?? {}) as Record<string, unknown>;
  if (own.testID === 'distance') return 0;
  const mine = /8A68B5|4287260853/i.test(JSON.stringify(own)) ? 1 : 0;
  return mine + (tree.children ?? []).reduce((sum, one) => sum + pieces(one as Tree), 0);
}
/** What the app tells an iPhone's screen reader, from here on. */
const listen = () => {
  const said: string[] = [];
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  jest.spyOn((require('react-native') as typeof import('react-native')).AccessibilityInfo, 'announceForAccessibilityWithOptions').mockImplementation((text) => void said.push(text));
  return said;
};

test('a day opens with no pace chosen and only how far to go', async () => {
  put(gameAt('energy', 2));
  await launch('/', undefined, 1);
  lib.screen.getByRole('header', { name: 'Day 2 of 5' });
  lib.screen.getByRole('header', { name: 'How far will you go today?' });
  expect(paceChosen()).toEqual([]);
  expect(spokenPaces()).toEqual([
    'Slow, adds 40 kilometres, uses 0 soles. No spying.',
    'Steady, adds 80 kilometres, uses 1 sole. Spy on 1 player.',
    'Fast, adds 160 kilometres, uses 2 soles. Spy on up to 2 players.',
  ]);
  // The cards show the distance as a bar, never in km.
  expect(bars()).toEqual(['25%', '50%', '100%']);
  expect(words().filter((text) => /\d\s?km$/.test(text))).not.toContain('80\u00a0km');
  expect(all()).not.toMatch(/You add|Will you stop|Who will you|tell everyone|I kept going|, bot|Going faster|What you'll do/);
  expect(bar()).not.toMatch(/You plan/);
  expect(all()).toMatch(/Make 6 soles last 4 days\./);
  expect(all()).toMatch(/6 of 7 soles left\.(?! This pace)/);
});

test('until a pace is chosen all three cards have the edge of a group nobody has answered', async () => {
  put(gameAt('energy', 2));
  await launch('/', undefined, 1);
  const edges = () => lib.screen.queryAllByRole('radio').filter((one) => /^(Slow|Steady|Fast),/.test(String(one.props.accessibilityLabel))).map((one) => {
    const { borderWidth, borderColor, paddingTop } = style(one) as { borderWidth: number; borderColor: string; paddingTop: number };
    return { borderWidth, borderColor, inset: borderWidth + paddingTop };
  });
  const open = edges();
  expect(open.map((one) => one.borderWidth)).toEqual([2.5, 2.5, 2.5]);
  expect(new Set(open.map((one) => one.borderColor)).size).toBe(1);
  await press(/^Steady/, 'radio');
  const chosen = edges();
  expect(chosen[1]!.borderColor).toBe(open[0]!.borderColor);
  expect([chosen[0]!.borderColor, chosen[2]!.borderColor]).not.toContain(open[0]!.borderColor);
  // What is on a card doesn't move when the edge changes.
  expect(chosen.map((one) => one.inset)).toEqual(open.map((one) => one.inset));
});

test('the questions come one at a time, and the cards stay as they are', async () => {
  put(gameAt('energy', 2));
  await launch('/', undefined, 1);
  const said = listen();
  const cards = spokenPaces();
  await press(/^Steady/, 'radio');
  lib.screen.getByRole('header', { name: 'Will you stop to spy?' });
  lib.screen.getByText('Stop, and see if someone stopped too.');
  expect(said).toContain('Will you stop to spy?');
  button('Keep going, adds 80 kilometres.', 'radio');
  button('Stop to spy, adds 60 kilometres.', 'radio');
  expect([heading(/Who will you/), heading("What you'll tell everyone")]).toEqual([null, null]);
  expect(bar()).toMatch(/You plan to add 80 kilometres today\.$/);

  await press(/^Stop to spy/, 'radio');
  lib.screen.getByRole('header', { name: 'Who will you spy on?' });
  expect(said).toContain('Who will you spy on?');
  expect(heading("What you'll tell everyone")).toBeNull();
  expect(bar()).toMatch(/You plan to add 60 kilometres today\.$/);
  expect(all()).not.toMatch(/find out if they/);

  await press(face(2));
  lib.screen.getByRole('header', { name: "What you'll tell everyone" });
  expect(said).toContain("What you'll tell everyone");
  expect(spokenPaces()).toEqual(cards);
  expect(bars()).toEqual(['25%', '50%', '100%']);

  await press(/^Fast/, 'radio');
  lib.screen.getByRole('header', { name: 'Spy on one or two players' });
  button(/^Stop to spy on .*, adds 120 kilometres\.$/, 'radio');
});

test('Done is pale until the day is whole, and asks for what is missing', async () => {
  put(gameAt('energy', 2));
  await launch('/', undefined, 1);
  const pale = doneColour();
  for (const [message, answer] of [
    ['Choose how far you go.', () => press(/^Steady/, 'radio')],
    ["Choose what you'll do.", () => press(/^Stop to spy/, 'radio')],
    ['Pick a player to spy on.', () => press(face(2))],
    ["Choose what you'll tell everyone.", () => press('I kept going', 'radio')],
  ] as const) {
    expect(doneColour()).toBe(pale);
    await press('Done');
    lib.screen.getByRole('alert', { name: message });
    await answer();
    expect(lib.screen.queryByRole('alert')).toBeNull();
  }
  expect(doneColour()).not.toBe(pale);
  await press('Done');
  await skipClip();
  expect(saved()!.trip.history.at(-1)!.deeds[0]).toMatchObject({ tenths: 10, move: 'slip', alibi: 'stay', follows: [{ who: 2 }] });
});

test('changing an earlier answer leaves nothing impossible behind', async () => {
  put(gameAt('energy', 2));
  await launch('/', undefined, 1);
  await press(/^Fast/, 'radio');
  await press(/^Stop to spy/, 'radio');
  await press(face(2));
  await press(face(3));
  await press('I kept going', 'radio');
  const said = listen();
  await press(/^Steady/, 'radio');
  expect(said).toContain(`Now spying on ${name(2)} only.`);
  expect(saved()!.turn).toMatchObject({ move: 'slip', follow: [2], alibi: 'stay' });
  await press(/^Fast/, 'radio');
  expect(saved()!.turn.follow).toEqual([2]);
  // Changing your mind about stopping takes the faces away, and what you'd say.
  await press(/^Keep going/, 'radio');
  expect(heading(/Who will you|Spy on one or/)).toBeNull();
  expect(saved()!.turn).toMatchObject({ move: 'stay', follow: [], alibi: null });
  const pale = doneColour();
  await press('I stopped', 'radio');
  expect(doneColour()).not.toBe(pale);
});

test('Slow says what you add and what everyone is told, and the choices come back as they were', async () => {
  put(gameAt('energy', 2));
  await launch('/', undefined, 1);
  await press(/^Steady/, 'radio');
  await press(/^Stop to spy/, 'radio');
  await press(face(2));
  await press('I kept going', 'radio');
  const before = words();
  const said = listen();
  await press(/^Slow/, 'radio');
  expect(checked()).toEqual([]);
  expect(all()).not.toMatch(/Will you stop|Who will you|tell everyone|, bot|I kept going/);
  expect(all()).toMatch(/You add\n40 km/);
  expect(all()).toMatch(/On a Slow day there's no time to stop\. Everyone is told that you kept going\./);
  expect(said).toContain("On a Slow day there's no time to stop. Everyone is told that you kept going.");
  await press(/^Steady/, 'radio');
  expect(words()).toEqual(before);
  await press(/^Slow/, 'radio');
  await press('Done');
  expect(path()).toBe('/game/headline');
  expect(saved()!.trip.history.at(-1)!.deeds[0]).toMatchObject({ tenths: 5, move: 'stay', alibi: 'stay', follows: [] });
});

test('going down from Fast keeps the first player, drops the second, and says so', async () => {
  for (const [from, by] of [[[2, 3], []], [[2], []], [[3, 1], [/^Slow/]]] as const) {
    put({ ...gameAt('energy', 2), pace: 20 });
    await launch('/', undefined, 1);
    await press(/^Stop to spy/, 'radio');
    for (const seat of from) await press(face(seat));
    await press('I kept going', 'radio');
    for (const pace of by) await press(pace, 'radio');
    const said = listen();
    await press(/^Steady/, 'radio');
    expect(said.filter((one) => /Now spying/.test(one))).toEqual(from.length > 1 ? [`Now spying on ${name(from[0])} only.`] : []);
    expect(saved()!.turn).toMatchObject({ move: 'slip', follow: [from[0]], alibi: 'stay' });
  }
});

test('with no soles there is nothing to choose, and Done is ready', async () => {
  const game = structuredClone(gameAt('energy', 3));
  game.trip.seats[0]!.energy = 0;
  put({ ...game, pace: 5 });
  await launch('/', undefined, 1);
  expect(all()).toMatch(/You have no soles left\./);
  expect(all()).toMatch(/Today you go Slow and add 40 km\. Everyone is told that you kept going\./);
  expect(lib.screen.queryAllByRole('radio')).toEqual([]);
  expect(heading(/How far|Will you stop/)).toBeNull();
  expect(bar()).toMatch(/You plan to add 40 kilometres today\.$/);
  await press('Done');
  expect(saved()!.trip.history.at(-1)!.deeds[0]).toMatchObject({ tenths: 5 });
});

test('a pace you cannot afford says so and leaves what was chosen', async () => {
  for (const chosen of [0, 10]) {
    const game = structuredClone(gameAt('energy', 3));
    game.trip.seats[0]!.energy = 1;
    put({ ...game, pace: chosen });
    await launch('/', undefined, 1);
    await press(/^Fast/, 'radio');
    expect(all()).toMatch(/You only have 1 sole left\./);
    expect(paceChosen()).toEqual(chosen ? ['Steady'] : []);
  }
});

test('a new question below the edge is scrolled to, without motion where motion is reduced', async () => {
  const box = (top: number, bottom: number) => ({ getBoundingClientRect: () => ({ top, bottom, height: bottom - top }) });
  for (const calm of [undefined, 'isReduceMotionEnabled'] as const) {
    put(gameAt('energy', 2));
    await launch('/', calm, 1);
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { ScrollView, View } = require('react-native') as typeof import('react-native');
    const page = ScrollView.prototype as unknown as Record<'getInnerViewRef' | 'getNativeScrollRef' | 'scrollTo', jest.Mock>;
    Object.assign(View.prototype as object, box(700, 900));
    page.getInnerViewRef.mockReturnValue(box(0, 1000));
    page.getNativeScrollRef.mockReturnValue(box(0, 600));
    page.scrollTo.mockClear();
    await press(/^Steady/, 'radio');
    expect(page.scrollTo.mock.calls).toEqual([[{ y: 322, animated: !calm }]]);
    // The same answer again opens nothing new.
    await press(/^Steady/, 'radio');
    expect(page.scrollTo).toHaveBeenCalledTimes(1);
  }
});

test('tapping a card or an answer twice changes nothing the second time', async () => {
  put(gameAt('energy', 2));
  await launch('/', undefined, 1);
  for (const label of [/^Steady/, /^Keep going/, 'I stopped'] as const) {
    await press(label, 'radio');
    const once = [saved(), words()];
    await press(label, 'radio');
    expect([saved(), words()]).toEqual(once);
  }
});

test('a game saved halfway through a day with Steady chosen goes on from there', async () => {
  const half = { ...gameAt('energy', 2), pace: 10, turn: { move: 'slip', follow: [], alibi: null, row: 'nothing', trail: null, free: false } } as Game;
  put(half);
  await launch('/', undefined, 1);
  expect(paceChosen()).toEqual(['Steady']);
  expect(checked()).toEqual([false, true]);
  lib.screen.getByRole('header', { name: 'Who will you spy on?' });
  await press(face(2));
  await press('I stopped', 'radio');
  await press('Done');
  await skipClip();
  expect(saved()!.trip.history.at(-1)!.deeds[0]).toMatchObject({ tenths: 10, move: 'slip', follows: [{ who: 2 }] });
});

test('Done sends everything once, also on a second tap', async () => {
  for (const slow of [false, true]) {
    put(chooseTurn({ ...gameAt('energy', 2), pace: slow ? 5 : 20 }, { move: 'slip', follow: [1, 2], alibi: 'stay' }));
    await launch();
    const done = button('Done');
    const tap = () => (done.props.onClick as (event: object) => void)({ nativeEvent: {}, stopPropagation: () => {}, preventDefault: () => {} });
    await lib.act(async () => {
      tap();
      tap();
    });
    expect(playing() !== undefined).toBe(true);
    const { at, trip } = saved()!;
    expect([at, trip.history.length, trip.day]).toEqual(['headline', 2, 2]);
    expect(trip.history[1]!.deeds[0]).toMatchObject(slow ? { tenths: 5, move: 'stay' } : { tenths: 20, move: 'slip', alibi: 'stay', follows: [{ who: 1 }, { who: 2 }] });
  }
});

test('the choices and your part of the bar are off the page while Your role is open, and while the laces close', async () => {
  for (const fontScale of [1, 1.6]) {
    put(chooseTurn(paced(gameAt('energy', 3)), { move: 'slip', follow: [2], alibi: 'stay' }));
    await launch('/', undefined, fontScale);
    const before = words();
    expect(pieces()).toBe(1);
    const gone = () => {
      expect(lib.screen.queryAllByRole('radio')).toEqual([]);
      expect(all()).not.toMatch(/I kept going|Stop to spy|, bot|soles? (for|left)|You plan|You add/);
      expect(lib.screen.queryByText('You')).toBeNull();
      expect(pieces()).toBe(0);
    };
    await doubleTap(/^Your role/);
    lib.screen.getByText('You are innocent');
    gone();
    await press('Hide');
    expect(words()).toEqual(before);
    await press('Done');
    expect(playing()).toBeDefined();
    gone();
    noSecrets();
  }
});

test('your part of the bar is on no other page, and not once the group is in Rome', async () => {
  for (const [step, day] of [['map', 2], ['headline', 2], ['suspect', 2], ['morning', 3], ['last', 5], ['verdict', 5], ['replay', 5]] as const) {
    put(stayed(gameAt(step, day)));
    await launch('/', undefined, 1);
    await skipClip();
    expect([step, pieces(), /You plan to add/.test(all())]).toEqual([step, 0, false]);
  }
  const there = structuredClone(gameAt('energy', 4));
  Object.assign(there.trip.history[0]!, { covered: 1800, lost: 0 });
  put(there);
  await launch('/', undefined, 1);
  expect([pieces(), /You plan to add/.test(all()), lib.screen.queryByText('You')]).toEqual([0, false, null]);
});

test('the last day, in the approved words, and a reward on its card', async () => {
  put(gameAt('energy', 5));
  await launch('/', undefined, 1);
  lib.screen.getByRole('header', { name: 'Last day' });
  expect(all()).toMatch(/\d soles? for today\./);
  expect(all()).not.toMatch(/Going faster/);
  button('Done');
  put(withErrand(gameAt('energy', 3), 1, { errandDone: 2, energy: 3 }, { cheered: true }));
  await launch('/', undefined, 1);
  const tag = lib.screen.getByText('Errand reward');
  // It lies over the card's edge, so the three cards stay level.
  expect(style(tag.parent!)).toMatchObject({ position: 'absolute' });
});

test('a game saved on either of the two old pages opens on this one with its choices, and Done ends the day', async () => {
  const saves = require('./game/before-one-page.json') as Record<string, { game: Game }>;
  for (const [what, save] of Object.entries(saves)) {
    mockDisk.set(KEY, JSON.stringify(save));
    await launch('/', undefined, 1);
    if (path() === '/') await press(/^Continue/);
    expect([what, path()]).toEqual([what, '/game/energy']);
    const { pace, turn, trip } = save.game;
    const first = /^first/.test(what);
    expect(button([/^Slow, /, /^Steady, /, /^Fast, /][[5, 10, 20].indexOf(pace)]!, 'radio').props.accessibilityState).toEqual({ checked: true });
    if (pace === 5) expect(checked()).toEqual([]);
    else {
      // What you'll say waits for what you'll do, and for who you'll spy on. It's kept all the same.
      const says = turn.move === 'stay' || (turn.move === 'slip' && turn.follow.length > 0);
      expect(checked()).toEqual([turn.move === 'stay', turn.move === 'slip', ...(says ? [turn.alibi === 'stay', turn.alibi === 'slip'] : [])]);
      if (turn.move === 'slip') for (const [i, who] of turn.follow.entries()) button(pace === 20 ? `${trip.players[who]!.name}, bot, pick ${i + 1}` : `${trip.players[who]!.name}, bot`);
    }
    if (!/all chosen|last day|Slow|pace 1|pace, back|turn [23]$/.test(what)) continue;
    // Day 1 of a saved first game had nothing to choose. Its full page now asks.
    if (first && trip.day === 1) {
      await press(/^Keep going/, 'radio');
      await press('I kept going', 'radio');
    }
    await press('Done');
    await skipClip();
    expect([what, saved()!.trip.history.length]).toEqual([what, trip.history.length + 1]);
  }
});

test('a name may be a little wider than its face, so Bramble in bold stays on one line on a narrow phone', async () => {
  put(chooseTurn(paced(gameAt('energy', 2)), { move: 'slip', follow: [1], alibi: 'stay' }));
  await launch('/', undefined, 1);
  for (const player of saved()!.trip.players.slice(1)) {
    const wider = -(style(lib.screen.getByText(player.name)) as { marginHorizontal: number }).marginHorizontal;
    expect(wider).toBeGreaterThanOrEqual(5);
    // Names beside each other still never touch: the gap is 13.
    expect(wider).toBeLessThan(6.5);
  }
});

// The top bar scrolls away with the page, and what follows it must not show behind the clock.
test('a scrolled page has its own colour behind the clock, and a page at rest has nothing there', async () => {
  put(gameAt('energy', 2));
  await launch('/', undefined, 1);
  const strip = () => lib.screen.queryByTestId('under-clock', { includeHiddenElements: true });
  expect(strip()).toBeNull();
  let page = lib.screen.getAllByRole('header')[0]!.parent;
  while (page && !/ScrollView/.test(String(page.type))) page = page.parent;
  await lib.fireEvent.scroll(page!, { nativeEvent: { contentOffset: { x: 0, y: 40 } } });
  expect(strip()).not.toBeNull();
  await lib.fireEvent.scroll(page!, { nativeEvent: { contentOffset: { x: 0, y: 0 } } });
  expect(strip()).toBeNull();
});
