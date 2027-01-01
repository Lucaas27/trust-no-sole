/// <reference types="jest" />
// A day on one page: the pace, what you'll do and what you'll tell everyone, sent together with Done.
import { KEY, type Tree, button, checked, doubleTap, gameAt, launch, lib, mockDisk, noSecrets, path, playing, press, put, saved, skipClip, stayed, style, withErrand, words } from './app-for-tests';

import { chooseTurn, type Game } from './game/flow';

const all = () => words().join('\n');
const name = (seat: number) => saved()!.trip.players[seat]!.name;
const face = (seat: number) => new RegExp(`^${name(seat)}, bot`);
/** The bar at the top, as a screen reader says it. */
const bar = () => lib.screen.getByRole('button', { name: /left to Rome|in Rome/ }).props.accessibilityLabel as string;
/** Every drawn part that has the colour of your piece. */
function pieces(tree = lib.screen.toJSON() as Tree | Tree[] | string | null): number {
  if (tree === null || typeof tree === 'string') return 0;
  if (Array.isArray(tree)) return tree.reduce((sum, one) => sum + pieces(one), 0);
  const { children, ...own } = (tree.props ?? {}) as Record<string, unknown>;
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

test('the cards, the buttons and the bar all follow what you choose', async () => {
  put(gameAt('energy', 2));
  await launch('/', undefined, 1);
  const cards = () => words().filter((text) => /^\d+ km$/.test(text.replace(/\u00a0/g, ' '))).slice(0, 3).map((text) => text.replace(/\u00a0/g, ' '));
  lib.screen.getByRole('header', { name: 'Day 2 of 5' });
  expect(cards()).toEqual(['40 km', '80 km', '160 km']);
  expect(words().filter((text) => /^Uses/.test(text))).toEqual(['Uses 0 soles', 'Uses 1 sole', 'Uses 2 soles']);
  for (const text of ['No spying', 'Spy on 1', 'Spy on up to 2']) lib.screen.getByText(text);
  expect(bar()).toMatch(/left to Rome\. 4 days to go\. You plan to add 80 kilometres today\.$/);
  button('Stay with the group, adds 80 kilometres.', 'radio');
  await press('Slip away. Spy on 1 player, adds 60 kilometres.', 'radio');
  expect(cards()).toEqual(['40 km', '60 km', '120 km']);
  button('Steady, adds 60 kilometres, uses 1 sole. Spy on 1 player.', 'radio');
  expect(bar()).toMatch(/You plan to add 60 kilometres today\.$/);
  lib.screen.getByText("You'll find out if they slipped away too.");
  expect(all()).not.toMatch(/must slip away|next page|added together/);
  await press(/^Fast/, 'radio');
  expect(bar()).toMatch(/You plan to add 120 kilometres today\.$/);
  button('Slip away. Spy on up to 2 players, adds 120 kilometres.', 'radio');
  await press(/^Slow/, 'radio');
  expect(bar()).toMatch(/You plan to add 40 kilometres today\.$/);
  expect(lib.screen.getAllByText('You')).toHaveLength(1);
});

test('Slow takes the choices away and says what everyone is told, and they come back as they were', async () => {
  put(gameAt('energy', 2));
  await launch('/', undefined, 1);
  await press(/^Slip away\. /, 'radio');
  await press(face(2));
  await press('I stayed', 'radio');
  const before = words();
  const said = listen();
  await press(/^Slow/, 'radio');
  expect(checked()).toEqual([]);
  expect(all()).not.toMatch(/What you'll|, bot|I stayed|find out/);
  expect(all()).toMatch(/You stay with the group\. Everyone is told that you stayed\./);
  expect(said).toContain('You stay with the group. Everyone is told that you stayed.');
  await press(/^Steady/, 'radio');
  expect(words()).toEqual(before);
  // It asks for nothing on a Slow day, and everyone is told that you stayed.
  await press(/^Slow/, 'radio');
  await press('Done');
  expect(path()).toBe('/game/headline');
  expect(saved()!.trip.history.at(-1)!.deeds[0]).toMatchObject({ tenths: 5, move: 'stay', alibi: 'stay', follows: [] });
});

test('going down from Fast keeps the first player, drops the second, and says so', async () => {
  for (const [from, by] of [[[2, 3], []], [[2], []], [[3, 1], [/^Slow/]]] as const) {
    put({ ...gameAt('energy', 2), pace: 20 });
    await launch('/', undefined, 1);
    await press(/^Slip away\. /, 'radio');
    for (const seat of from) await press(face(seat));
    await press('I stayed', 'radio');
    for (const pace of by) await press(pace, 'radio');
    const said = listen();
    await press(/^Steady/, 'radio');
    expect(said.filter((one) => /spying/.test(one))).toEqual(from.length > 1 ? [`Now spying on ${name(from[0])} only.`] : []);
    expect(saved()!.turn).toMatchObject({ move: 'slip', follow: [from[0]], alibi: 'stay' });
    // Going up again doesn't bring the second one back.
    await press(/^Fast/, 'radio');
    expect(saved()!.turn.follow).toEqual([from[0]]);
  }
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
    put(chooseTurn(gameAt('energy', 3), { move: 'slip', follow: [2], alibi: 'stay' }));
    await launch('/', undefined, fontScale);
    const before = words();
    expect(pieces()).toBe(1);
    const gone = () => {
      expect(lib.screen.queryAllByRole('radio')).toEqual([]);
      expect(all()).not.toMatch(/I stayed|Slip away|, bot|soles? (for|left)|You plan|You add/);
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
  expect(all().replace(/\n/g, ' ')).toMatch(/\d soles? for today\. Going faster uses more\./);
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
    if (pace === 5 || (first && trip.day === 1)) expect(checked()).toEqual([]);
    else {
      expect(checked()).toEqual([turn.move === 'stay', turn.move === 'slip', ...(first && trip.day === 2 ? [] : [turn.alibi === 'stay', turn.alibi === 'slip'])]);
      if (turn.move === 'slip') for (const [i, who] of turn.follow.entries()) button(pace === 20 ? `${trip.players[who]!.name}, bot, pick ${i + 1}` : `${trip.players[who]!.name}, bot`);
    }
    if (!/all chosen|last day|Slow|pace 1|pace, back|turn [23]$/.test(what)) continue;
    await press('Done');
    await skipClip();
    expect([what, saved()!.trip.history.length]).toEqual([what, trip.history.length + 1]);
  }
});

test('a name may be a little wider than its face, so Bramble in bold stays on one line on a narrow phone', async () => {
  put(chooseTurn(gameAt('energy', 2), { move: 'slip', follow: [1], alibi: 'stay' }));
  await launch('/', undefined, 1);
  for (const player of saved()!.trip.players.slice(1)) {
    const wider = -(style(lib.screen.getByText(player.name)) as { marginHorizontal: number }).marginHorizontal;
    expect(wider).toBeGreaterThanOrEqual(5);
    // Names beside each other still never touch: the gap is 13.
    expect(wider).toBeLessThan(6.5);
  }
});
