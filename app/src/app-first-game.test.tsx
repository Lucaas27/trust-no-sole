/// <reference types="jest" />
// The tutorial on its pages: the pages of a real game. Its guides are in app-guides.test.tsx.
import { KEY, PLAYER, button, doubleTap, gameAt, launch, lib, mockDisk, mockLuck, path, playing, press, put, saved, skipClip, words, startInnocent } from './app-for-tests';

import { firstGame as engineFirstGame } from '@trust-no-sole/engine';

import { choosePace, chooseTurn, firstGame, GUIDES, newGame, next, type Game, type Step } from './game/flow';

const SLOW = 5;
const STEADY = 10;
const all = () => words().join('\n');
/** The tutorial at a step, every guide finished unless said. You spy on someone every day, unless that day is Slow. */
function firstAt(step: Step, day = 1, slow: readonly number[] = []): Game {
  return playedTo({ ...firstGame(PLAYER, 11, 5), turned: true, guides: [...GUIDES] }, step, day, slow);
}
/** A first game saved before it became the tutorial: no errands and no suspects. */
function oldFirstAt(step: Step, day = 1): Game {
  const game: Game = { ...firstGame(PLAYER, 11, 5), turned: true };
  return playedTo({ ...game, trip: engineFirstGame({ seed: 11, light: 5, ...PLAYER }) }, step, day);
}
function playedTo(start: Game, step: Step, day: number, slow: readonly number[] = []): Game {
  let game = start;
  for (let i = 0; game.at !== step || game.trip.day < day; i++) {
    if (game.at === 'again' || i > 80) throw new Error(`No ${step} on day ${day}`);
    if (game.at === 'energy' && slow.includes(game.trip.day)) game = choosePace(game, SLOW);
    else if (game.at === 'energy') game = chooseTurn(chooseTurn(choosePace(game, STEADY), { move: 'slip' }), { follow: [2], alibi: 'slip' });
    if (game.at === 'verdict') game = { ...game, pick: 1 };
    game = next(game, 0, { skip: game.pick === null });
  }
  return game;
}
/** A first game whose replay is over. */
function firstOver(): Game {
  let game = firstAt('unmask', 5);
  while (game.at !== 'again') game = next(game, 0);
  return game;
}
const open = async (game: Game, fontScale?: number) => {
  put(game, false);
  await launch('/', undefined, fontScale);
  if (path() === '/') await press(/^Continue/);
  await skipClip();
};

test('someone new plays the tutorial: every choice, Your role and Your notes with its tabs are there from day 1', async () => {
  for (const at of [firstAt, oldFirstAt]) {
    await open(at('energy', 1));
    lib.screen.getByRole('button', { name: /^Your role/ });
    await lib.fireEvent.press(lib.screen.getByRole('radio', { name: /^Steady/ }));
    await lib.fireEvent.press(lib.screen.getByRole('radio', { name: /^Stop to spy/ }));
    await lib.fireEvent.press(lib.screen.getByLabelText(new RegExp(`^${at('energy', 1).trip.players[2]!.name}\\b`)));
    await lib.fireEvent.press(lib.screen.getByRole('radio', { name: 'I kept going' }));
    expect(all()).not.toMatch(/Spying helps|Anyone who kept going/);

    await open(at('headline', 1));
    await doubleTap(/^Your notes/);
    expect(lib.screen.queryAllByRole('tab').length).toBeGreaterThan(1);
  }
});

test('the tutorial has the errand, Sole Suspect and the round table, and a first game saved without errands has none', async () => {
  await open(firstAt('errand', 1));
  expect(path()).toBe('/game/errand');
  await open(firstAt('suspect', 1));
  expect(path()).toBe('/game/suspect');
  await open(firstAt('morning', 1));
  expect(path()).toBe('/game/morning');
  const old = oldFirstAt('headline', 1);
  expect(next(old, 0).at).toBe('map');
});

test('with everything shut, the pages of the tutorial are the same whoever the mole is', async () => {
  for (const [step, day] of [['role', 1], ['energy', 1], ['energy', 2], ['energy', 5]] as const) {
    const pages = new Set<string>();
    for (const mole of [1, 2, 3]) {
      const game = structuredClone(firstAt(step, day));
      game.trip.mole = mole;
      await open(game);
      expect(playing()).toBeUndefined();
      pages.add(JSON.stringify(lib.screen.toJSON()));
    }
    expect(pages.size).toBe(1);
  }
});

/** The phone's own box, which only the tests can press. */
function asking() {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return jest.spyOn((require('react-native') as typeof import('react-native')).Alert, 'alert').mockImplementation(() => {});
}
const NEXT_TIME = "Next time the mole also has tricks. What you see when you spy won't always be true.";

/** Someone new, from Welcome to the page after Your shoe. */
const meet = async () => {
  mockDisk.clear();
  await launch();
  await press('Play');
  await lib.fireEvent.changeText(lib.screen.getByLabelText('Your name'), 'Lena');
  await press('Continue');
};
const CHOICE = ['Is this your first game?', 'Learn by playing, with a guide to help you.', 'Play the tutorial', 'Skip the tutorial', 'You can play it later from How to play.'];
const stored = () => JSON.parse(mockDisk.get(KEY)!) as { newcomer?: boolean; game: Game | null };

test('after Your shoe, someone new is asked whether this is their first game, and both buttons start one', async () => {
  for (const [label, make] of [['Play the tutorial', firstGame], ['Skip the tutorial', newGame]] as const) {
    await meet();
    expect([path(), playing(), stored().game, stored().newcomer]).toEqual(['/tutorial', undefined, null, true]);
    CHOICE.forEach((one) => lib.screen.getByText(one));
    mockLuck.push(1234, 99);
    await press(label);
    expect(path()).toBe('/game/role');
    expect(saved()).toEqual(JSON.parse(JSON.stringify(make({ name: 'Lena', shoe: 'rufus' }, 1234, 99))));
    expect(stored().newcomer).toBeUndefined();
  }
});

test('Back goes to Your shoe, which still has Continue, and no button there skips anything', async () => {
  await meet();
  await press('Back');
  expect(path()).toBe('/shoe');
  expect(all()).not.toMatch(/Skip|first game/);
  await press('Continue');
  expect(path()).toBe('/tutorial');
});

test('closing the app on that page opens it again, with Your shoe behind it', async () => {
  await meet();
  await launch();
  expect(path()).toBe('/tutorial');
  await press('Back');
  expect(path()).toBe('/shoe');
  await press('Back');
  lib.screen.getByText(/One of you is the mole/);
});

test('someone who has played is never asked: a saved file without the mark counts', async () => {
  put(null);
  await launch();
  expect(path()).toBe('/');
  lib.screen.getByText('Quick game');
  await launch('/shoe');
  button('Save');
});

test('only a phone that never started a game asks: Name and shoe has just Save', async () => {
  for (const game of [null, firstAt('energy', 2), gameAt('energy')]) {
    put(game);
    await launch('/shoe');
    button('Save');
    expect(all()).not.toMatch(/Skip|first game/);
  }
});

test('Home says which game you go back to', async () => {
  for (const [game, about] of [[firstAt('energy', 2), 'Tutorial, day 2 of 5'], [firstAt('verdict', 5), 'Tutorial, last day'], [gameAt('energy', 2), 'Quick game, day 2 of 5']] as const) {
    put(game);
    await launch('/shoe');
    await press('Back');
    await press(`Continue. ${about}`);
    expect(path()).toBe(`/game/${game.at}`);
  }
});

test('leaving the first game for a new one asks first, and that one is ordinary', async () => {
  put(firstAt('energy', 2));
  await launch('/shoe');
  await press('Back');
  const ask = asking();
  await press(/^New game/);
  expect(ask.mock.calls[0]!.slice(0, 2)).toEqual(['Start a new game?', "Your game on day 2 will end. You can't get it back."]);
  await lib.act(async () => ask.mock.calls[0]![2]![1]!.onPress!());
  await startInnocent();
  expect(saved()!.trip.parts).toBeUndefined();
});

test('How to play starts the first game, at once without a game and after a question with one', async () => {
  const row = 'Play the tutorial. Learn by playing, with a guide';
  for (const over of [null, gameAt('again'), firstOver()]) {
    put(over);
    await launch('/shoe');
    await press('Back');
    await press(/^How to play/);
    const ask = asking();
    await press(row);
    expect(ask).not.toHaveBeenCalled();
    expect(path()).toBe('/game/role');
    expect([saved()!.trip.parts?.length, saved()!.trip.day]).toEqual([5, 1]);
    ask.mockRestore();
  }
  // From Home and from the question mark, in an ordinary game and in a first one.
  for (const [game, day] of [[gameAt('energy', 3), 'on day 3'], [firstAt('headline', 2), 'on day 2'], [gameAt('verdict'), 'on the last day']] as const) for (const from of ['/shoe', '/']) {
    put(game);
    await launch(from);
    if (from === '/shoe') await press('Back');
    else if (path() === '/') await press(/^Continue/);
    await skipClip();
    await press(/^How to play/);
    const ask = asking();
    const disk = mockDisk.get(KEY);
    await press(row);
    const [title, message, buttons, options] = ask.mock.calls[0]!;
    expect([title, message]).toEqual(['Start the tutorial?', `Your game ${day} will end. You can't get it back.`]);
    expect(buttons!.map(({ text, style }) => [text, style])).toEqual([['Keep playing', 'cancel'], ['Start', 'destructive']]);
    // Android's Back is Keep playing.
    expect(options).toEqual({ cancelable: true });
    await lib.act(async () => buttons![0]!.onPress?.());
    expect([path(), mockDisk.get(KEY)]).toEqual(['/howto', disk]);
    mockLuck.push(1234, 99);
    await lib.act(async () => buttons![1]!.onPress!());
    expect(path()).toBe('/game/role');
    expect(saved()).toEqual(JSON.parse(JSON.stringify(firstGame(PLAYER, 1234, 99))));
    ask.mockRestore();
  }
});

test('How to play has no first game for someone without a name yet: theirs starts by itself', async () => {
  mockDisk.clear();
  await launch('/howto');
  expect(all()).not.toMatch(/first game/);
});

test('the last page says what comes next after a first game only, and Play again is an ordinary game', async () => {
  for (const [first, game] of [[false, gameAt('again')], [true, firstOver()]] as const) {
    await open(game);
    expect(lib.screen.queryAllByText(NEXT_TIME)).toHaveLength(first ? 1 : 0);
    await press('Play again');
    await startInnocent();
    expect(path()).toBe('/game/role');
    expect(saved()!.trip.parts).toBeUndefined();
  }
});
