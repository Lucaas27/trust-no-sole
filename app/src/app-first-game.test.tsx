/// <reference types="jest" />
// The first game on its pages: one new thing a day, and nothing before its day.
import { KEY, PLAYER, button, doubleTap, gameAt, launch, lib, mockDisk, mockLuck, noSecrets, path, phone, playing, press, put, saved, skipClip, words } from './app-for-tests';

import { choosePace, chooseTurn, firstGame, newGame, next, UNCHOSEN, type Game, type Step } from './game/flow';

const SLOW = 5;
const STEADY = 10;
const all = () => words().join('\n');
/** The first game at a step. On every day but the first you spy on someone, unless that day is Slow. */
function firstAt(step: Step, day = 1, slow: readonly number[] = []): Game {
  let game: Game = { ...firstGame(PLAYER, 11, 5), turned: true };
  while (game.at !== step || game.trip.day < day) {
    if (game.at === 'again') throw new Error(`No ${step} on day ${day}`);
    if (game.at === 'energy' && slow.includes(game.trip.day)) game = choosePace(game, SLOW);
    else if (game.at === 'energy' && game.pace === UNCHOSEN) game = choosePace(game, STEADY);
    if (game.at === 'energy' && game.trip.day > 1) game = chooseTurn(chooseTurn(game, { move: 'slip' }), { follow: [2], alibi: 'slip' });
    if (game.at === 'verdict') game = { ...game, pick: 1 };
    game = next(game, 0);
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

/** Never in a first game, until everything is over. */
const SECOND_GAME = /errand|trick|Sole Suspect|group suspects|[Ss]uspect|What everyone said|Your days|framed|False Trail|Cover Story/;
/** What a page may not say yet, by the day it comes in. */
const COMES_IN: [day: number, what: RegExp][] = [
  [2, /\bspy|Spy|slip|Slip|Your notes|No spying|your turn/],
  [3, /\blie|\blied|\bsay\b|\bsaid\b|tell everyone|I kept going/],
  [4, /abotage|blew up|blow up|bridge|could be the mole|Could be|Can't be/],
  [5, /must stop to|[Vv]ote/],
];
const PAGES: readonly Step[] = ['map', 'energy', 'headline', 'last', 'verdict'];
function nothingEarly({ at, trip: { day } }: Game) {
  const page = all();
  expect(page).not.toMatch(/New:/);
  expect(page).not.toMatch(SECOND_GAME);
  expect(lib.screen.queryAllByRole('tab')).toHaveLength(0);
  if (at !== 'role') expect(page).not.toMatch(/Your role/);
  if (PAGES.includes(at)) for (const [first, what] of COMES_IN) if (day < first) expect(page).not.toMatch(what);
}

test('someone new plays the first game: nothing is on a page before its day, shut or open, seen or heard', async () => {
  for (const slow of [[], [2, 3]]) {
    mockDisk.clear();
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
    while (saved()!.at !== 'unmask') {
      const now = saved()!;
      steps.push(now.at);
      // While the clip plays, and after it.
      nothingEarly(now);
      await skipClip();
      nothingEarly(now);
      noSecrets();
      // Closing the app here comes back to the same page.
      const before = mockDisk.get(KEY);
      await launch();
      if (path() === '/') await press(/^Continue/);
      expect(path()).toBe(`/game/${now.at}`);
      expect(mockDisk.get(KEY)).toBe(before);
      nothingEarly(now);
      const notes = lib.screen.queryAllByRole('button', { name: /^Your notes/ });
      const { day } = now.trip;
      expect([now.at, day, notes.length]).toEqual([now.at, day, ['energy', 'headline', 'last', 'verdict'].includes(now.at) && (day > 2 || (day === 2 && now.at === 'headline')) ? 1 : 0]);
      if (notes.length) {
        await doubleTap(/^Your notes/);
        lib.screen.getByText('What you saw');
        nothingEarly(now);
        await doubleTap(/^Your notes/);
      }
      if (now.at === 'role') {
        await doubleTap(/^Your role/);
        await doubleTap(/^Your role/);
      }
      if (now.at === 'energy') await press(slow.includes(day) ? /^Slow/ : /^Steady/, 'radio');
      const spies = now.at === 'energy' && day > 1 && !slow.includes(day);
      if (spies) {
        await press(/^Stop to spy/, 'radio');
        await press(new RegExp(`^${now.trip.players[2]!.name}, bot`));
        if (day > 2) await press('I stopped', 'radio');
        nothingEarly(now);
      }
      if (now.at === 'verdict') await press(new RegExp(`^${now.trip.players[1]!.name}, bot`));
      await press(now.at === 'energy' ? 'Done' : now.at === 'last' ? 'Vote now' : now.at === 'verdict' ? 'Cast my vote' : 'Continue');
      // Only a day with something chosen ends in the laces.
      if (now.at === 'energy') expect(path()).toBe(spies ? '/game/energy' : `/game/${saved()!.at}`);
      if (spies) await skipClip();
    }
    expect(steps.filter((at) => ['tricks', 'errand', 'finished', 'suspect', 'morning'].includes(at))).toEqual([]);
    expect(steps.filter((at) => at === 'energy')).toHaveLength(5);
  }
  // The second game still shows the page about the tricks.
  expect((JSON.parse(mockDisk.get(KEY)!) as { tricks: boolean }).tricks).toBe(false);
  await skipClip();
  for (const go of ['See what really happened', 'Continue', 'Play again']) await press(go);
  expect(saved()!.trip.parts).toBeUndefined();
});

const PACE_LINE = 'Choose how far you go today. Going faster uses soles, and 7 have to last all 5 days.';
const SPYING_LINE = 'Spying helps you find the mole. But stopping takes time, so you travel less. Tap one.';
const SAYING_LINE = "Tonight everyone says if they stopped or kept going. Anyone can lie, even you. Tap what you'll say.";
/** A day's page where no pace is chosen yet. */
const unchosen = (day: number): Game => ({ ...firstAt('energy', day), pace: UNCHOSEN });

test('the paces: day 1 opens with none chosen and only has distances, and day 2 adds spying', async () => {
  await open(firstAt('energy', 1));
  lib.screen.getByLabelText(PACE_LINE);
  expect(words().indexOf(PACE_LINE)).toBeLessThan(words().indexOf('Make 7 soles last 5 days.'));
  expect(button('Fast, adds 160 kilometres, uses 2 soles.', 'radio').props.accessibilityState).toEqual({ checked: false });
  await press('Slow, adds 40 kilometres, uses 0 soles.', 'radio');
  expect(saved()!.pace).toBe(SLOW);
  expect(all()).not.toMatch(/no time to stop|soles to spare/);
  await open(unchosen(2));
  await press('Steady, adds 80 kilometres, uses 1 sole. Spy on 1 player.', 'radio');
  // Saying isn't taught yet, so Slow doesn't mention it.
  await press(/^Slow/, 'radio');
  expect(all()).toMatch(/On a Slow day there's no time to stop\./);
  expect(all()).not.toMatch(/told/);
});

test('day 1 says what the chosen pace adds, as it has no choices to show it on', async () => {
  await open(unchosen(1));
  expect(all()).not.toMatch(/You add/);
  for (const [card, km] of [[/^Steady/, 80], [/^Fast/, 160], [/^Slow/, 40]] as const) {
    await press(card, 'radio');
    expect(words().join(' ')).toMatch(new RegExp(`You add ${km}\\s+km`));
  }
});

test('the choices: day 2 only asks what you do, and day 3 also what you say', async () => {
  const first = (game: Game) => game.trip.players[2]!.name;
  await open(unchosen(2));
  expect(lib.screen.queryByLabelText(SPYING_LINE)).toBeNull();
  await press(/^Steady/, 'radio');
  lib.screen.getByLabelText(SPYING_LINE);
  await press('Done');
  lib.screen.getByText("Choose what you'll do.");
  await press(/^Stop to spy/, 'radio');
  await press('Done');
  lib.screen.getByText('Pick a player to spy on.');
  await press(new RegExp(`^${first(saved()!)}, bot`));
  await press('Done');
  await skipClip();
  expect(saved()!.at).toBe('headline');

  await open(firstAt('energy', 3));
  await press(/^Steady/, 'radio');
  expect(lib.screen.queryByLabelText(SPYING_LINE)).toBeNull();
  await press(/^Keep going/, 'radio');
  lib.screen.getByLabelText(SAYING_LINE);
  await press('Done');
  lib.screen.getByText("Choose what you'll tell everyone.");

  // Going Slow on day 2 leaves its line on day 2.
  await open(firstAt('energy', 3, [2]));
  expect(lib.screen.queryByLabelText(SPYING_LINE)).toBeNull();

  await open(firstAt('energy', 4));
  expect(all()).not.toMatch(/Spying helps|Tonight everyone/);
});

test('the lines of days 2 and 3 each stand by their question, and the saying one stays when you go Slow', async () => {
  const order = (...texts: string[]) => {
    const at = texts.map((one) => words().indexOf(one));
    expect(at[0]).toBeGreaterThan(-1);
    expect(at).toEqual([...at].sort((a, b) => a - b));
  };
  await open(firstAt('energy', 2), 1);
  await press(/^Steady/, 'radio');
  order('Spy on up to 2', SPYING_LINE, 'Will you stop to spy?');
  await press(/^Slow/, 'radio');
  expect(lib.screen.queryByLabelText(SPYING_LINE)).toBeNull();
  await open(firstAt('energy', 3), 1);
  await press(/^Steady/, 'radio');
  await press(/^Keep going/, 'radio');
  order('Will you stop to spy?', SAYING_LINE, "What you'll tell everyone");
  await press(/^Slow/, 'radio');
  order('Spy on up to 2', 'Tonight everyone says if they stopped or kept going. Anyone can lie, even you.', "On a Slow day there's no time to stop. Everyone is told that you kept going.");
});

test('the mole must stop: only on day 5, and alone', async () => {
  for (const day of [2, 3, 4, 5]) {
    await open(chooseTurn(choosePace(firstAt('energy', day), STEADY), { move: 'slip' }));
    expect(all()).not.toMatch(/You'll find out if they stopped too/);
    expect(lib.screen.queryAllByText('The mole must stop to blow up the bridge.')).toHaveLength(day === 5 ? 1 : 0);
  }
});

test('the Headline says a little more each day', async () => {
  const counts = () => words().filter((one) => one === 'stopped' || one === 'lied');
  await open(firstAt('headline', 1));
  expect([counts(), /One of the|No sabotage|say they/.test(all())]).toEqual([[], false]);
  await open(firstAt('headline', 2));
  expect([counts(), /One of the|No sabotage|say they/.test(all())]).toEqual([['stopped'], false]);
  await open(firstAt('headline', 3));
  expect(counts()).toEqual(['stopped', 'lied']);
  expect(all()).toMatch(/say they kept going/);
  expect(all()).not.toMatch(/Anyone who kept going|No sabotage/);
  await open(firstAt('headline', 3, [3]));
  expect(all()).not.toMatch(/Anyone can lie/);
  await open(firstAt('headline', 4));
  lib.screen.getByText('The mole blew up the bridge');
  lib.screen.getByLabelText("One stopped to do it, the other 2 to spy. Anyone who kept going isn't the mole.");
  expect(all()).not.toMatch(/the other \d to spy$/m);
  // The last Headline is the ordinary one.
  await open(firstAt('last', 5));
  lib.screen.getByText(/^One stopped to do it, the other (\d )?to spy$/);
  expect(all()).not.toMatch(/Anyone who kept going isn't the mole/);
});

test('the Verdict teaches the vote once, in place of its usual line', async () => {
  await open(firstAt('verdict', 5));
  lib.screen.getByLabelText("Your vote decides. Name the mole and you win, even if you don't reach Rome.");
  expect(all().match(/even if you don't reach Rome/g)).toHaveLength(2); // once to see and once to hear
  lib.screen.getByText(/Your notes add what only you know\./);
});

test('Your notes: what you saw each day, and what it proves from day 4, also in large text and for a screen reader', async () => {
  for (const fontScale of [1, 1.6]) {
    for (const [step, day] of [['headline', 2], ['energy', 3], ['headline', 3], ['headline', 4], ['energy', 5], ['last', 5], ['verdict', 5]] as const) {
      const game = firstAt(step, day);
      await open(game, fontScale);
      const shut = words();
      await doubleTap(/^Your notes/);
      const name = game.trip.players[2]!.name;
      for (const one of game.trip.history.slice(1).keys()) lib.screen.getByLabelText(new RegExp(`^Day ${one + 2}\\. ${name} (kept going|stopped)`));
      expect(lib.screen.queryAllByText(/^Only (one|two) players? could be the mole\.$/)).toHaveLength(game.trip.history.length > 3 ? 1 : 0);
      expect(all()).not.toMatch(SECOND_GAME);
      await phone('inactive');
      expect(words()).toEqual(shut);
    }
  }
});

test('an ordinary game has none of it', async () => {
  for (const [step, day] of [['energy', 1], ['energy', 3], ['headline', 1], ['headline', 2], ['verdict', 5]] as const) {
    await open(gameAt(step, day));
    expect(all()).not.toMatch(/Choose how far you go today|Spying helps|Tonight everyone|Anyone who kept going/);
    lib.screen.getByRole('button', { name: /^Your notes/ });
  }
});

test('with everything shut, the pages of a first game are the same whoever the mole is', async () => {
  for (const [step, day] of [['role', 1], ['energy', 1], ['energy', 2], ['energy', 3], ['headline', 2], ['headline', 3], ['energy', 5]] as const) {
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
const NEXT_TIME = "Next time there's more: secret errands, and a mole with tricks.";

test('someone new can skip the first game, once they have a name', async () => {
  mockDisk.clear();
  await launch();
  await press('Play');
  await press('Skip the first game');
  lib.screen.getByText('Enter your name.');
  expect([path(), playing()]).toEqual(['/shoe', undefined]);
  await lib.fireEvent.changeText(lib.screen.getByLabelText('Your name'), 'Lena');
  mockLuck.push(1234, 99);
  await press('Skip the first game');
  expect(path()).toBe('/game/role');
  expect(saved()).toEqual(JSON.parse(JSON.stringify(newGame({ name: 'Lena', shoe: 'rufus' }, 1234, 99))));
});

test('only someone new is offered to skip it: Name and shoe has just Save', async () => {
  for (const game of [null, firstAt('energy', 2), gameAt('energy')]) {
    put(game);
    await launch('/shoe');
    button('Save');
    expect(all()).not.toMatch(/Skip|first game/);
  }
});

test('Home says which game you go back to', async () => {
  for (const [game, about] of [[firstAt('energy', 2), 'First game, day 2 of 5'], [firstAt('verdict', 5), 'First game, last day'], [gameAt('energy', 2), 'Quick game, day 2 of 5']] as const) {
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
  expect(saved()!.trip.parts).toBeUndefined();
});

test('How to play starts the first game, at once without a game and after a question with one', async () => {
  const row = 'Play the first game. Learn one new thing a day';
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
    expect([title, message]).toEqual(['Start the first game?', `Your game ${day} will end. You can't get it back.`]);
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
    expect(path()).toBe('/game/role');
    expect(saved()!.trip.parts).toBeUndefined();
  }
});
