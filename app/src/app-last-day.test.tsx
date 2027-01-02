// What the mole took on the last day has a page of its own, between the Verdict and the unmasking's clip.
import { button, gameAt, KEY, launch, lib, mockDisk, path, playing, press, put, saved, words } from './app-for-tests';
import { viewFor } from '@trust-no-sole/engine';
import type { Game } from './game/flow';
import { moleEnding } from './words/mole';

/** The Verdict of a game whose last day went like this. */
function verdict(lost: number, covered = 820): Game {
  const game = structuredClone(gameAt('verdict'));
  Object.assign(game.trip.history.at(-1)!, { covered, lost, strike: lost ? { strength: lost === covered ? 'all' : 'half', row: 'sabotage', trail: null } : null });
  return { ...game, pick: 1 };
}
const open = async (game: Game, fontScale?: number) => {
  put(game);
  await launch('/', undefined, fontScale);
  if (path() === '/') await press(/^Continue/);
};
const all = () => words().join('\n');
/** Two taps on the same button, before the next page has taken its place. */
const tapTwice = async (name: RegExp) => {
  const one = button(name);
  await lib.fireEvent.press(one);
  await lib.fireEvent.press(one);
};

test('after your vote the loss has its own page, and Continue starts the clip', async () => {
  for (const fontScale of [1, 3.1]) {
    await open(verdict(610), fontScale);
    expect(all()).not.toMatch(/610|mole took|today's/);
    await tapTwice(/^Cast my vote/);
    expect(path()).toBe('/game/loss');
    expect(playing()).toBeUndefined();
    lib.screen.getByRole('header', { name: 'The last day' });
    lib.screen.getByLabelText('The mole took 610 km');
    lib.screen.getByText("Only 210 of today's 820 km count.");
    lib.screen.getByLabelText('Home');
    expect(lib.screen.queryByLabelText('Back')).toBeNull();
    // It says nothing about who, or how the game ends.
    expect(all()).not.toMatch(/It was|You voted|You win|The mole wins/);
    await tapTwice(/^Continue/);
    expect(path()).toBe('/game/unmask');
    expect(saved()!.at).toBe('unmask');
    expect(playing()).toBeDefined();
    await lib.fireEvent.press(playing()!);
    expect(all()).not.toMatch(/mole took|On the last day/);
  }
});

test('when all of the day was taken, the page says so', async () => {
  await open(verdict(820));
  await press('Cast my vote');
  lib.screen.getByLabelText('The mole took All 820 km');
  lib.screen.getByText("None of today's 820 km counts.");
});

test('without a sabotage that day, the vote leads straight to the clip', async () => {
  await open(verdict(0));
  await press('Cast my vote');
  expect(path()).toBe('/game/unmask');
  expect(playing()).toBeDefined();
});

test('closing the app on the loss page opens it again, and the clip still plays', async () => {
  await open(verdict(610));
  await press('Cast my vote');
  await launch();
  if (path() === '/') await press(/^Continue/);
  expect(path()).toBe('/game/loss');
  await press('Continue');
  expect(playing()).toBeDefined();
});

test('a game saved between the vote and the clip, before this page, stays past it', async () => {
  await open(verdict(610));
  await press('Cast my vote');
  // That is how such a game was saved: already on the unmasking.
  const save = JSON.parse(mockDisk.get(KEY)!) as { game: Game };
  mockDisk.set(KEY, JSON.stringify({ ...save, game: { ...save.game, at: 'unmask' } }));
  await launch();
  if (path() === '/') await press(/^Continue/);
  expect(path()).toBe('/game/unmask');
  lib.screen.getByText(/^It was /);
});

test('a mole who is unmasked reads their own ending, short of Rome and in Rome', async () => {
  for (const covered of [0, 5000]) {
    const game = verdict(0, covered);
    game.trip.mole = 0;
    await open(game);
    await lib.fireEvent.press(button(/^Cast my vote/));
    await lib.fireEvent.press(playing()!);
    const { heading, title, about } = moleEnding(viewFor(saved()!.trip, 0).ending!, saved()!.trip.players, 0);
    for (const line of [heading, title, about]) lib.screen.getByText(line);
    expect(all()).not.toMatch(/It was Lena|you blamed|the mole\./);
    expect(about).toMatch(covered ? /^They reached Rome/ : /they were .* short|They were .* short|They fell short/);
  }
});
