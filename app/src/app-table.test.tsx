/// <reference types="jest" />
// The round table: who picked whom, after each night's Sole Suspect.
import { doubleTap, everyoneIs, gameAt, launch, lib, noSecrets, path, press, put, tab, words, playing } from './app-for-tests';
import { revealOrder, type Named } from '@trust-no-sole/engine';
import { StyleSheet } from 'react-native';

import type { Game } from './game/flow';

type Pick = number | null | [number, 'still'];
/** The morning after `nights` nights, with these picks by seat. */
const morning = (...nights: Pick[][]) => {
  const game = structuredClone(gameAt('morning', nights.length + 1));
  nights.forEach((night, i) =>
    Object.assign(game.trip.history[i]!, {
      suspects: night.map((one) => (Array.isArray(one) ? one[0] : one)),
      picked: night.map((one) => one !== null && !Array.isArray(one)),
    }),
  );
  return game;
};
const names = (game: Game) => game.trip.players.map(({ name }) => name);
const wait = (ms: number) => lib.act(async () => void jest.advanceTimersByTime(ms));
const said = () => words().join('\n');
/** Gets to the morning as a player does, by a Continue on the page before: a morning you come back to is already settled. */
const show = async (game: Game, calm?: Parameters<typeof launch>[1], scale = 1) => {
  put({ ...game, at: 'errand' });
  await launch('/', calm, scale);
  await press('Continue');
};
// Seat 0 is you. Seats 2, 3 and 5 pick seat 1, so seat 1 is clearly top.
const CLEAR: Pick[] = [2, 2, 1, 1, 0, 1];

test('the picks turn over one at a time, in the same order for everyone, then the table settles', async () => {
  const game = morning(CLEAR);
  const who = names(game);
  await show(game);
  expect(path()).toBe('/game/morning');
  lib.screen.getByText('The round table');
  lib.screen.getByText('Everyone has picked');
  lib.screen.getByText('Tap to see them all');
  expect(said()).not.toMatch(/suspects? |top suspect|Nobody suspects/);
  await wait(1000);
  const night: (Named | null)[] = CLEAR.map((whom) => ({ whom: whom as number, tonight: true }));
  const line = (seat: number) => (seat === 0 ? `You suspect ${who[night[0]!.whom]}` : `${who[seat]} suspects ${night[seat]!.whom === 0 ? 'you' : who[night[seat]!.whom]}`);
  const order = revealOrder(night);
  for (const [i, seat] of order.entries()) {
    lib.screen.getByText(line(seat));
    expect(said()).not.toMatch(/top suspect/);
    await wait(i === order.length - 1 ? 2500 : 1500);
  }
  lib.screen.getByText(`${who[1]} is the top suspect`);
  lib.screen.getByText('One player suspects you.');
  expect(said()).not.toMatch(/Tap to see them all|vote is tomorrow|haven't picked/);
  noSecrets();
  await press('Continue');
  expect(path()).not.toBe('/game/morning');
});

test('a tap anywhere jumps to the end', async () => {
  const game = morning(CLEAR);
  await show(game);
  await wait(2000);
  await press('Skip');
  lib.screen.getByText(`${names(game)[1]} is the top suspect`);
  expect(lib.screen.queryByRole('button', { name: 'Skip' })).toBeNull();
});

test('a tie, you on top, and nobody agreeing', async () => {
  const cases: [Pick[], (who: string[]) => string, string][] = [
    [[1, 2, 1, 2, 0, 3], (who) => `${who[1]} and ${who[2]} are the top suspects`, 'One player suspects you.'],
    [[1, 0, 1, 0, 2, 3], (who) => `You and ${who[1]} are the top suspects`, 'Two players suspect you.'],
    [[1, 0, 0, 0, 2, 3], () => 'You are the top suspect', 'Three players suspect you.'],
    [[1, 2, 3, 4, 5, 2].map((_, i) => (i + 1) % 6), () => 'Nobody agrees yet', 'One player suspects you.'],
    [[1, 2, 3, 1, 3, 2], () => `are the top suspects`, 'Nobody suspects you. Yet.'],
  ];
  for (const [night, headline, sub] of cases) {
    const game = morning(night);
    await show(game, 'isReduceMotionEnabled', 1);
    const text = headline(names(game));
    if (text === 'are the top suspects') lib.screen.getByText(`${names(game)[1]}, ${names(game)[2]} and ${names(game)[3]} are the top suspects`);
    else lib.screen.getByText(text);
    lib.screen.getByText(sub);
  }
});

test('a skipped night: the earlier pick is read out, and says so', async () => {
  const game = morning(CLEAR, [[2, 'still'], 2, 1, 1, 0, 1]);
  const who = names(game);
  await show(game);
  await wait(1000);
  lib.screen.getByText(`You still suspect ${who[2]}`);
  lib.screen.getByText('From last night.');
});

test('never picked, and the last night before the vote', async () => {
  const night: Pick[] = [null, 2, 1, 1, 0, 1];
  const game = morning(night, night, night, night);
  await show(game);
  // "Everyone has picked" wouldn't be true.
  expect(lib.screen.queryByText('Everyone has picked')).toBeNull();
  for (const ms of [1000, 1500, 1500, 1500, 1500]) await wait(ms);
  lib.screen.getByText('The vote is tomorrow.');
  await wait(2500);
  lib.screen.getByText("One player suspects you. You haven't picked anyone.");
  lib.screen.getByText('The vote is tomorrow.');
});

test('the mole sees the same table', async () => {
  const pages: string[] = [];
  for (const role of ['innocent', 'mole'] as const) {
    everyoneIs(role);
    const game = morning(CLEAR);
    game.trip.mole = role === 'mole' ? 0 : 1;
    await show(game, 'isReduceMotionEnabled', 1);
    pages.push(JSON.stringify(lib.screen.toJSON()));
  }
  expect(pages[1]).toBe(pages[0]);
});

test('large text and a screen reader get a list, with the same words in the same order', async () => {
  const game = morning(CLEAR);
  const who = names(game);
  await show(game, undefined, 2);
  await wait(1000);
  lib.screen.getByLabelText(`You suspect ${who[2]}`);
  await press('Skip');
  expect(lib.screen.getAllByLabelText(/ suspects? /)).toHaveLength(6);
  lib.screen.getByText(`${who[1]} is the top suspect`);

  await show(game, 'isScreenReaderEnabled', 1);
  expect(lib.screen.getAllByLabelText(/ suspects? /)).toHaveLength(6);
  expect(lib.screen.queryByRole('button', { name: 'Skip' })).toBeNull();
});

test('Sole Suspect says everyone will see, and Your notes keep the names night by night', async () => {
  put(gameAt('suspect', 1));
  await launch('/', undefined, 1);
  lib.screen.getByText('Optional. Everyone will see who you picked.');

  const game = morning(CLEAR, [null, 0, 1, 1, 0, 1]);
  const who = names(game);
  await show(game, 'isReduceMotionEnabled', 1);
  await doubleTap(/^Your notes/);
  await lib.fireEvent.press(tab(2));
  // A row for each player, you first, then each night's top suspect, each said as one line.
  lib.screen.getByLabelText(`You suspected ${who[2]} on night 1.`);
  lib.screen.getByLabelText(`${who[1]} suspected ${who[2]} on night 1, and you on night 2.`);
  lib.screen.getByLabelText(`${who[2]} suspected ${who[1]} on nights 1 and 2.`);
  lib.screen.getByLabelText(`Night 1. Top suspect: ${who[1]}, 3 picks.`);
  lib.screen.getByLabelText(`Night 2. Top suspect: ${who[1]}, 3 picks.`);
});

test('coming back to the morning shows the settled table', async () => {
  put(morning([1, 2, 1, 1, null, 2]));
  await launch('/');
  expect(playing()).toBeUndefined();
  lib.screen.getByRole('button', { name: 'Continue' });
});

// A hint laid over the list would print over the names.
test('with a list, the hint has room of its own', async () => {
  const floats = () => {
    // As far up as the part that holds the page too.
    for (let up: ReturnType<typeof lib.screen.getByText> | null = lib.screen.getByText('Tap to see them all'); up && !up.queryAll((one) => /ScrollView/.test(String(one.type))).length; up = up.parent) {
      if (StyleSheet.flatten(up.props.style)?.position === 'absolute') return true;
    }
    return false;
  };
  await show(morning(CLEAR), undefined, 3.5);
  expect(floats()).toBe(false);
  await press('Skip');
  expect(lib.screen.queryByText('Tap to see them all')).toBeNull();

  await show(morning(CLEAR), undefined, 1);
  expect(floats()).toBe(true);
});
