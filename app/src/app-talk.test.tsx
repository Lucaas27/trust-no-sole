/// <reference types="jest" />
// Table Talk: what the table says, what you can say, and where it's kept.
import { button, gameAt, launch, lib, noSecrets, path, press, put, saved, words } from './app-for-tests';

import type { Line, Said } from '@trust-no-sole/engine';
import type { Game } from './game/flow';

const page = () => words().join('\n');
const shows = (text: string | RegExp) => lib.screen.queryAllByText(text).length > 0;
const offers = (name: string | RegExp) => lib.screen.queryAllByRole('button', { name }).length > 0;

/** Table Talk on `day`, with exactly these lines said tonight. */
function talkAt(day: number, lines: Omit<Said, 'night'>[] = []): Game {
  const game = gameAt('talk', day);
  const said = [...(game.trip.said ?? []).filter((one) => one.night < day), ...lines.map((one) => ({ night: day, ...one }))];
  return { ...game, trip: { ...game.trip, said } };
}
const from = (seat: number, line: Line): Omit<Said, 'night'> => ({ seat, to: null, line });

async function open(game: Game) {
  put(game);
  await launch('/game/talk');
  return game.trip.players.map((one) => one.name);
}
const mine = () => saved()!.trip.said!.filter((one) => one.seat === 0);

test('each line has its speaker and its words, and an empty night says so', async () => {
  const names = await open(talkAt(2, [from(1, { type: 'trust', who: 2 })]));
  expect(shows('Table Talk')).toBe(true);
  expect(page()).toContain(names[1]);
  expect(page()).toMatch(new RegExp(`I trust ${names[2]}\\.`));
  expect(shows('Nobody has anything to say tonight.')).toBe(false);
  await open(talkAt(2));
  expect(shows('Nobody has anything to say tonight.')).toBe(true);
  expect(offers(/^Say something/)).toBe(true);
  expect(offers('Continue')).toBe(true);
});

test('Say something: a face, a whole sentence, then Say it, and it is saved at once', async () => {
  const names = await open(talkAt(3));
  await press(/^Say something/);
  expect(shows('Who is it about?')).toBe(true);
  expect(shows('Everyone will hear it. It can be a lie.')).toBe(true);
  await press(new RegExp(`^${names[2]}, bot`));
  expect(shows(`About ${names[2]}`)).toBe(true);
  expect(lib.screen.queryAllByRole('radio', { checked: true })).toHaveLength(0);
  await press('Say it');
  expect(shows('Pick what to say.')).toBe(true);
  expect(mine()).toHaveLength(0);
  await press('Day 1');
  await press(`I spied on ${names[2]} on day 1. ${names[2]} slipped away.`, 'radio');
  await press('Say it');
  expect(mine()[0]!.line).toEqual({ type: 'claim', who: 2, day: 1, saw: 'slip' });
  expect(shows('Table Talk')).toBe(true);
  expect(shows('You')).toBe(true);
  expect(offers(/^Say something/)).toBe(false);
});

test('the arrow goes from the sentences to the faces to the talk, and says nothing', async () => {
  const names = await open(talkAt(2));
  await press(/^Say something/);
  await press(new RegExp(`^${names[1]}, bot`));
  await press('Back');
  expect(shows('Who is it about?')).toBe(true);
  await press('Back');
  expect(shows('Table Talk')).toBe(true);
  expect(path()).toBe('/game/talk');
  expect(mine()).toHaveLength(0);
});

test('the answers sit under the line that is to you, and one tap answers it', async () => {
  const names = await open(talkAt(2, [from(1, { type: 'accuse', who: 0 })]));
  expect(page()).toMatch(/I think it's you\./);
  await press("I think it's you.");
  expect(mine()[0]).toMatchObject({ to: expect.any(Number), line: { type: 'accuse', who: 1 } });
  expect(offers('Not me.')).toBe(false);
  expect(offers(/^Say something/)).toBe(true);
  expect(names[1]).toBeTruthy();
});

test("asked who you spied on, you pick a face and what you saw", async () => {
  const day = 2;
  const game = talkAt(day);
  game.trip.history[day - 1]!.deeds[0]!.alibi = 'slip';
  game.trip.said!.push({ night: day, ...from(1, { type: 'ask', who: 0, day }) });
  const names = await open(game);
  expect(offers("I'd rather not say.")).toBe(true);
  await press('I spied on…');
  await press(new RegExp(`^${names[2]}, bot`));
  expect(lib.screen.getAllByRole('radio')).toHaveLength(2);
  await press(`I spied on ${names[2]} today. ${names[2]} stayed.`, 'radio');
  await press('Say it');
  expect(mine()[0]).toMatchObject({ to: expect.any(Number), line: { type: 'claim', who: 2, day, saw: 'stay' } });
  expect(offers("I'd rather not say.")).toBe(false);
});

test('you need not answer, and Continue goes to Sole Suspect, whose arrow comes back with everything as it was', async () => {
  await open(talkAt(2, [from(1, { type: 'accuse', who: 0 })]));
  await press('Continue');
  expect(path()).toBe('/game/suspect');
  await press('Back');
  expect(path()).toBe('/game/talk');
  expect(offers('Not me.')).toBe(true);
  expect(mine()).toHaveLength(0);
});

test('on the last night you can say three things, then vote', async () => {
  const names = await open(talkAt(5));
  for (const [left, seat] of [[3, 1], [2, 2], [1, 3]] as const) {
    expect(shows(`${left} left`)).toBe(true);
    await press(/^Say something/);
    await press(new RegExp(`^${names[seat]}, bot`));
    await press(`I trust ${names[seat]}.`, 'radio');
    await press('Say it');
  }
  expect(offers(/^Say something/)).toBe(false);
  await press('Vote now');
  expect(path()).toBe('/game/verdict');
});

test("the last Headline has one button, and it isn't Vote now", async () => {
  put(gameAt('last', 5));
  await launch('/game/last');
  expect(offers('Vote now')).toBe(false);
  await press('Talk before you vote');
  expect(path()).toBe('/game/talk');
});

test('Your notes keeps what anyone says they saw', async () => {
  const names = await open(talkAt(2, [from(1, { type: 'claim', who: 2, day: 2, saw: 'stay' }), from(2, { type: 'claim', who: 0, day: 1, saw: 'slip' })]));
  await lib.fireEvent(button(/^Your notes/), 'accessibilityAction', { nativeEvent: { actionName: 'activate' } });
  expect(page()).toContain(`Said they saw ${names[2]} stay`);
  expect(page()).toContain('Said they saw you slip away');
});

test("What really happened marks a false claim with Lie", async () => {
  const game = gameAt('replay', 5);
  const move = game.trip.history[1]!.deeds[2]!.move;
  const saw = move === 'stay' ? 'slip' : 'stay';
  game.trip.said = [{ night: 2, ...from(1, { type: 'claim', who: 2, day: 2, saw }) }];
  put(game);
  await launch('/game/replay');
  expect(page()).toContain(`Said they saw ${game.trip.players[2]!.name} ${saw === 'slip' ? 'slip away' : 'stay'}`);
});

test("your own false claim says \"you\"", async () => {
  const game = gameAt('replay', 5);
  const saw = game.trip.history[1]!.deeds[2]!.move === 'stay' ? 'slip' : 'stay';
  game.trip.said = [{ night: 2, ...from(0, { type: 'claim', who: 2, day: 2, saw }) }];
  put(game);
  await launch('/game/replay');
  expect(page()).toContain(`Said you saw ${game.trip.players[2]!.name} ${saw === 'slip' ? 'slip away' : 'stay'}`);
});

test('nothing on Table Talk gives a role away', async () => {
  await open(talkAt(2, [from(1, { type: 'accuse', who: 2 })]));
  noSecrets();
});
