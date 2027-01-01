/// <reference types="jest" />
// A whole game, the green covers and the errands.
import { KEY, OLD_NAMES, PLAYER, type Tree, button, doubleTap, gameAt, headline, launch, lib, mockDisk, noSecrets, path, phone, playScreen, playing, press, put, saved, skipClip, stayed, tab, withErrand, words } from './app-for-tests';

import { newGame, type Game, type Step } from './game/flow';
import { TABS } from './words/your-notes';

test('someone new plays a whole game, from the first opening to the replay and Home', async () => {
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
  while (saved()!.at !== 'again') {
    const { at } = saved()!;
    steps.push(at);
    expect(path()).toBe(`/game/${at}`);
    // Nothing is secret any more on the last page.
    if (at !== 'replay') noSecrets();
    expect(words().join('\n')).not.toMatch(OLD_NAMES);
    await playScreen();
  }
  expect(steps.filter((at) => at === 'headline')).toHaveLength(4);
  expect(steps.slice(-4)).toEqual(['last', 'verdict', 'unmask', 'replay']);
  expect(steps.filter((at) => at === 'errand')).toHaveLength(1);

  await press('Done');
  expect(path()).toBe('/');
  expect(saved()).toBeNull();
  lib.screen.getByText('Quick game');
});

test('closing the app anywhere comes back to the same page, with every cover shut', async () => {
  put(newGame(PLAYER, 21, 5));
  await launch();
  let pages = 0;
  while (saved()!.at !== 'again') {
    const { at } = saved()!;
    await skipClip();
    // The map moves only the first time, so here it's opened again already.
    if (at === 'map') await launch();
    const before = words();
    if (at !== 'unmask' && at !== 'replay') noSecrets();
    await launch();
    expect(path()).toBe(`/game/${at}`);
    expect(words()).toEqual(before);
    await playScreen();
    pages++;
  }
  expect(pages).toBeGreaterThan(25);
});

test('choices that are not finished survive closing the app', async () => {
  put(gameAt('energy', 2));
  await launch();
  await press(/^Fast/, 'radio');
  await press('Continue');
  await press(/^Slip away\. /, 'radio');
  const [, , first, second] = saved()!.trip.players;
  await press(new RegExp(`^${first!.name}, bot`));
  await press(new RegExp(`^${second!.name}, bot`));
  await press('I stayed', 'radio');
  await launch();
  expect(path()).toBe('/game/turn');
  button(`${first!.name}, bot, pick 1`);
  button(`${second!.name}, bot, pick 2`);
  expect(button('I stayed', 'radio').props.accessibilityState).toEqual({ checked: true });

  // The arrow goes back to the pace, and a smaller one drops the second pick.
  await press('Back');
  expect(path()).toBe('/game/energy');
  expect(saved()!.at).toBe('energy');
  await press(/^Steady/, 'radio');
  await press('Continue');
  expect(saved()!.turn.follow).toEqual([2]);
});

test('Home says Continue during a game, and goes back to it', async () => {
  put(gameAt('energy', 3));
  await launch();
  await press('Back');
  expect(path()).toBe('/');
  lib.screen.getByText('Quick game, day 3 of 5');
  await press(/^Continue/);
  expect(path()).toBe('/game/energy');
});

test('How to play goes back to the same page, with its choices', async () => {
  put(gameAt('energy', 2));
  await launch();
  await press(/^Fast/, 'radio');
  const before = words();
  for (const out of ['Back to the game', 'Back']) {
    await press('How to play');
    expect(path()).toBe('/howto');
    noSecrets();
    await press(out);
    expect(path()).toBe('/game/energy');
    expect(words()).toEqual(before);
  }
});

test('Your role opens at the top of Choose a pace, without the errand, and shuts when you hide it, leave the page or leave the app', async () => {
  for (const fontScale of [1, 1.6]) {
    put(gameAt('energy', 3));
    await launch('/', undefined, fontScale);
    const shut = words();
    noSecrets();
    expect(button(/^Your role/).props.accessibilityLabel).toBe('Your role. Hold, or tap twice');
    expect(button(/^Your role/).props.accessibilityState).toEqual({ expanded: false });
    const open = async () => {
      await doubleTap(/^Your role/);
      expect(path()).toBe('/game/energy');
      for (const line of ['You are innocent', 'What the mole can do']) lib.screen.getByText(line);
      expect(words().join('\n')).not.toMatch(/Your errand/);
    };
    const isShut = () => {
      expect(path()).toBe('/game/energy');
      noSecrets();
      expect(words()).toEqual(shut);
    };
    await open();
    await press('Hide');
    isShut();
    await open();
    await press('How to play');
    expect(words().join('\n')).not.toMatch(/You are innocent|The mole does nothing today/);
    await press('Back');
    isShut();
    await open();
    await phone('inactive');
    isShut();
  }
});

test('holding Your notes shows them only for as long as the finger stays, and two taps keep them open for 30 seconds', async () => {
  put(gameAt('energy', 3));
  await launch('/', undefined, 1);
  const touch = (name: string, timestamp: number) => lib.fireEvent(button(/^Your notes/), name, { nativeEvent: { timestamp } });
  await touch('responderGrant', 1000);
  noSecrets();
  await lib.act(async () => jest.advanceTimersByTime(350));
  lib.screen.getByText(TABS[0]);
  await touch('responderRelease', 1400);
  noSecrets();
  // One tap isn't enough. Two are.
  await touch('responderGrant', 3000);
  await touch('responderRelease', 3050);
  noSecrets();
  await touch('responderGrant', 3300);
  await touch('responderRelease', 3350);
  lib.screen.getByText(TABS[0]);
  // A tap inside starts the 30 seconds again, also when a screen reader makes it.
  await lib.act(async () => jest.advanceTimersByTime(20_000));
  await lib.fireEvent.press(tab(1));
  await lib.act(async () => jest.advanceTimersByTime(20_000));
  expect(tab(1).props.accessibilityState).toEqual({ selected: true });
  await lib.act(async () => jest.advanceTimersByTime(11_000));
  noSecrets();
});

test('Your role still shuts after 15 seconds', async () => {
  put(gameAt('energy', 3));
  await launch('/', undefined, 1);
  await doubleTap(/^Your role/);
  await lib.act(async () => jest.advanceTimersByTime(14_000));
  lib.screen.getByText('You are innocent');
  await lib.act(async () => jest.advanceTimersByTime(1_500));
  noSecrets();
});

test('a game saved before the paces were renamed keeps its choice and goes on to the end', async () => {
  const { turn } = require('./game/old-guesses.json') as { turn: { game: Game } };
  // As the phone wrote it: 0.5, 1 and 2 goals.
  for (const [pace, name] of [[20, 'Fast'], [10, 'Steady'], [5, 'Slow']] as const) {
    mockDisk.set(KEY, JSON.stringify({ ...turn, game: { ...turn.game, at: 'energy', pace } }));
    await launch();
    if (path() === '/') await press(/^Continue/);
    expect(button(new RegExp(`^${name}, `), 'radio').props.accessibilityState).toEqual({ checked: true });
  }
  while (saved()!.at !== 'again') {
    expect(words().join('\n')).not.toMatch(OLD_NAMES);
    await playScreen();
  }
});

test('the question mark opens the topic for its page', async () => {
  for (const [step, text] of [['energy', /Every player gets 7 soles/], ['headline', /These facts are always true/], ['suspect', /You can't vote for yourself/]] as const) {
    put(gameAt(step));
    await launch();
    await press('How to play');
    lib.screen.getByText(text);
  }
  put(null);
  await launch();
  await press(/^How to play/);
  expect(lib.screen.queryByText(/Every player gets 7 soles/)).toBeNull();
  expect(lib.screen.queryByText('Back to the game')).toBeNull();
});

test('a cover holds nothing until it opens, and shuts when you leave the page or the app', async () => {
  put(gameAt('turn', 2));
  await launch();
  noSecrets();
  await doubleTap(/^Your role\. Hold/);
  lib.screen.getByText('You are innocent');
  expect(words().join('\n')).not.toMatch(/Your errand/);
  await press('How to play');
  noSecrets();
  await press('Back');
  noSecrets();

  put(gameAt('headline', 2));
  await launch();
  noSecrets();
  await doubleTap(/^Your notes/);
  await lib.fireEvent.press(tab(1));
  expect(lib.screen.getAllByText('You did')).toHaveLength(2);
  await phone('inactive');
  noSecrets();
});

test('with every cover shut, the mole sees the same pages as everyone else', async () => {
  for (const [step, day] of [['role', 1], ['energy', 1], ['turn', 1], ['turn', 3], ['headline', 2], ['tricks', 2], ['suspect', 2], ['morning', 3], ['errand', 1]] as const) {
    const pages: string[] = [];
    for (const role of ['innocent', 'mole'] as const) {
      // The same days for both, so that only the secret differs.
      const game = structuredClone(step === 'tricks' ? { ...gameAt('headline', day), at: step } : gameAt(step, day));
      expect(game.trip.mole).not.toBe(0);
      if (role === 'mole') game.trip.mole = 0;
      put(game);
      await launch();
      pages.push(JSON.stringify(lib.screen.toJSON()));
    }
    expect(pages[1]).toBe(pages[0]);
  }
});
/** The part that scrolls around these words: what is in it, and how many things sit beside it. */
function scroller(text: RegExp) {
  let up = lib.screen.getAllByText(text)[0]!.parent;
  while (up && !/ScrollView/.test(String(up.type))) up = up.parent;
  return { inside: words(up!.toJSON() as Tree), beside: up!.parent!.children.length - 1 };
}
test('the clock on the green buttons is the same whatever your errand is, and whether or not it can still be done', async () => {
  for (const [step, day, left] of [['energy', 2, '3 days left'], ['turn', 3, '2 days left'], ['headline', 3, '1 day left'], ['suspect', 1, '3 days left'], ['morning', 4, '1 day left'], ['headline', 4, 'Time is up'], ['last', 5, 'Time is up'], ['verdict', 5, 'Time is up']] as const) {
    const pages = new Set<string>();
    for (const errand of [1, 3, 4, 5, 6, 7, 8]) {
      put(withErrand(gameAt(step, day), errand));
      await launch();
      noSecrets();
      lib.screen.getByText(left);
      pages.add(JSON.stringify(lib.screen.toJSON()));
    }
    expect(pages.size).toBe(1);
  }
});

test('before the page that gives out the errands, no button mentions them', async () => {
  for (const step of ['energy', 'turn', 'headline', 'errand'] as const) {
    put(gameAt(step));
    await launch();
    expect(words().join('\n')).not.toMatch(/Errands?\b.*(left|Done|up)|days? left/);
  }
  for (const step of ['energy', 'turn', 'headline'] as const) {
    put(gameAt(step));
    await launch();
    await doubleTap(/^Your notes/);
    expect(words().join('\n')).not.toMatch(/Your errand/);
  }
});

test('your errand and how far along it is are inside Your notes, on every page that has it and in every tab', async () => {
  for (const [step, day] of [['energy', 2], ['turn', 2], ['headline', 2], ['suspect', 2], ['morning', 3], ['last', 5], ['verdict', 5]] as const) {
    for (const fontScale of [1, 1.6]) {
      put(withErrand(gameAt(step, day), 7));
      await launch('/', undefined, fontScale);
      noSecrets();
      await doubleTap(/^Your notes/);
      for (const one of [2, 0, 1] as const) {
        await lib.fireEvent.press(tab(one));
        const page = words().join(' ').replace(/ +/g, ' ');
        expect(page).toMatch(/Your errand: Have someone spy on you on a day you stayed\./);
        expect(page).toMatch(day === 5 ? /Not finished\. Time is up\. It costs you nothing\./ : /Not done yet\. \d days? left\./);
      }
      // At ordinary sizes it stays in place while the rest scrolls.
      if (fontScale === 1) {
        const { inside, beside } = scroller(/^Day 1$/);
        expect(inside.join()).not.toContain('Your errand');
        expect(beside).toBe(1);
      }
    }
  }
  // Certain, though the clock outside still runs.
  put(withErrand(gameAt('energy', 4), 3));
  await launch();
  lib.screen.getByText('1 day left');
  await doubleTap(/^Your notes/);
  expect(words().join(' ')).toMatch(/This can't be finished now\./);
});

test('spying on the same person twice: day 1 was before the errand, and Your notes says so to whoever spied then', async () => {
  const line = /Day 1 was before you got this errand\./;
  const pages = new Set<string>();
  for (const days of [[1, 2], [2]]) {
    const game = withErrand(gameAt('energy', 3), 5, { energy: 3 });
    game.trip.history.forEach(({ deeds }, i) => Object.assign(deeds[0]!, days.includes(i + 1) ? { move: 'slip', alibi: 'slip', follows: [1, 2].map((who) => ({ who, saw: deeds[who]!.move })) } : { move: 'stay', alibi: 'stay', follows: [] }));
    put(game);
    await launch();
    noSecrets();
    pages.add(JSON.stringify(lib.screen.toJSON()));
    await doubleTap(/^Your notes/);
    const page = words().join(' ').replace(/ +/g, ' ');
    expect(page).toMatch(/1 of 2\. You spied on \w+ and \w+ on day 2\./);
    if (days.length === 2) expect(page).toMatch(line);
    else expect(page).not.toMatch(line);
  }
  // Shut, nothing tells them apart.
  expect(pages.size).toBe(1);
});

test('a finished errand: its page, then Done on the buttons, and the reward on Choose a pace until it is used', async () => {
  put(withErrand(gameAt('headline', 2), 1, { errandDone: 2 }));
  await launch();
  // The Headline gives nothing away outside its cover.
  lib.screen.getByText('2 days left');
  expect(words()).not.toContain('Done');
  await press('Continue');
  expect(path()).toBe('/game/finished');
  lib.screen.getByText('You have private news');
  noSecrets();
  await doubleTap(/^Only for you/);
  for (const line of ['Errand done', 'Slip away and say you stayed.', 'Your reward', 'Your next Fast day uses 1 sole instead of 2.']) lib.screen.getByText(line);
  await press('Continue');
  expect(path()).toBe('/game/suspect');
  lib.screen.getByText('Done');
  await press('Skip');
  expect(path()).toBe('/game/morning');
  await press('Continue');
  expect(path()).toBe('/game/map');
  noSecrets();
  await press('Continue');
  expect(path()).toBe('/game/energy');
  const reward = 'Fast, adds 160 kilometres, uses 1 sole, errand reward. Spy on up to 2 players.';
  expect(button(reward, 'radio').props.accessibilityState).toEqual({ checked: true });
  lib.screen.getByText('Errand reward');
  const { energy } = saved()!.trip.seats[0]!;
  lib.screen.getByLabelText(`${energy} of 7 soles left. This pace uses 1.`);
  expect(lib.screen.getAllByText('Uses 1 sole')).toHaveLength(2);
  await press('Continue');
  // No switch, on any page.
  await doubleTap(/^Your role\. Hold/);
  expect(lib.screen.queryAllByRole('switch')).toHaveLength(0);
  await press('Hide');
  await press(/^Stay/, 'radio');
  await press('I stayed', 'radio');
  await press('Done');
  await skipClip();
  expect(saved()!.trip.seats[0]).toMatchObject({ energy: energy! - 1, freeUsed: true });
  while (saved()!.at !== 'energy') await playScreen();
  expect(lib.screen.queryByText('Errand reward')).toBeNull();
  button(/^Fast, adds 160 kilometres, uses 2 soles/, 'radio');
});

test('with 1 sole left, the reward still buys a Fast day', async () => {
  put(withErrand(gameAt('energy', 5), 1, { errandDone: 4, energy: 1 }, { cheered: true, pace: 20 }));
  await launch();
  expect(words().join(' ').replace(/ +/g, ' ')).toContain('1 sole left. Going faster wears out soles.');
  await press(/^Steady/, 'radio');
  await press(/^Fast, adds 160 kilometres, uses 1 sole, errand reward/, 'radio');
  expect(saved()!.pace).toBe(20);
  expect(words().join(' ')).not.toMatch(/You only have 1 sole left/);
});

test('an errand settled in the morning gets its page after Who the group suspects', async () => {
  put(withErrand(gameAt('morning', 3), 6, { errandDone: 2 }));
  await launch();
  lib.screen.getByText('2 days left');
  await press('Continue');
  expect(path()).toBe('/game/finished');
  lib.screen.getByText('Day 3 of 5');
  await press('Continue');
  expect(path()).toBe('/game/map');
  await press('Continue');
  expect(path()).toBe('/game/energy');
  lib.screen.getByText('Done');
});

/** Plays from this step up to the start of the next clip. */
const CLIPS = [
  { name: 'the lacing', from: () => stayed(gameAt('turn', 2)), start: 'Done', path: '/game/turn', then: '/game/headline' },
  { name: 'the Last Headline', from: () => stayed(gameAt('turn', 5)), start: 'Done', path: '/game/turn', then: '/game/last' },
  { name: 'the unmasking', from: () => gameAt('verdict'), start: 'Cast my vote', path: '/game/unmask', then: '/game/unmask' },
] as const;

test('a clip plays once, over a game that is already saved, and closing the app during it loses nothing', async () => {
  for (const clip of CLIPS) {
    put(clip.from());
    await launch();
    if (clip.start === 'Cast my vote') await press(new RegExp(`^${saved()!.trip.players[2]!.name}, bot`));
    await press(clip.start);
    expect(playing()).toBeDefined();
    expect(path()).toBe(clip.path);
    expect(`/game/${saved()!.at}`).toBe(clip.then);
    const before = mockDisk.get(KEY);
    await launch();
    expect(path()).toBe(clip.then);
    expect(playing()).toBeUndefined();
    expect(mockDisk.get(KEY)).toBe(before);
  }
});

test('the Headline says how far you moved, and never on the last day', async () => {
  for (const [options, said] of [
    [{ lost: 360 }, ['120 kilometres closer today.', '1,280 kilometres left to Rome. 360 of 480 kilometres lost.', '120 km', '1,280 km left to Rome', '360 of 480 km lost']],
    [{ lost: 480 }, ['0 km', '1,400 km left to Rome', '480 of 480 km lost']],
    [{}, ['480 kilometres closer today.', '920 kilometres left to Rome.', '480 km', '920 km left to Rome', 'No sabotage today']],
    [{ lost: 360, first: 1800 }, ['120 km', "You're in Rome", '360 of 480 km lost']],
    [{ first: 1800 }, ["You're in Rome"]],
  ] as const) {
    put(headline(options));
    await launch();
    const page = words();
    for (const line of said) expect(page).toContain(line);
    // Each distance once, and the days wait for the next page.
    expect(page.join('\n')).not.toMatch(/travelled|moved|to go/);
  }
  // The last day says where everyone knows they were, whether or not the mole struck.
  const bars: string[] = [];
  for (const lost of [360, 480, 0]) {
    put(headline({ lost, at: 'last' }));
    await launch();
    const page = words().join('\n');
    expect(page).toMatch(/km left this morning\nToday: after the vote/);
    expect(page).not.toMatch(/closer|left to Rome|\bkm lost|kilometres lost|hidden/);
    bars.push(words().filter((one) => /km|kilometres/.test(one)).join('\n'));
  }
  expect(new Set(bars).size).toBe(1);
  // In Rome already: the title says so, and the bar doesn't repeat it.
  put(headline({ first: 1800, at: 'last' }));
  await launch();
  expect(lib.screen.getAllByText("You're in Rome")).toHaveLength(1);
});

test('after a sabotage the Headline says how many it could be, with the true number', async () => {
  for (const at of ['headline', 'last'] as const) {
    const game = headline({ lost: 360, at });
    const { deeds } = game.trip.history.at(-1)!;
    for (const slipped of [3, 1]) {
      deeds.forEach((deed, seat) => (deed.move = seat && seat <= slipped ? 'slip' : 'stay'));
      put(game);
      await launch();
      lib.screen.getByText(slipped === 1 ? 'The only player who slipped away did it' : 'One of the 3 who slipped away did it');
    }
  }
  put(headline({}));
  await launch();
  expect(words().join('\n')).not.toMatch(/slipped away did it/);
});

/** From the Verdict to the end, by voting for this seat. */
async function voteFor(seat: number) {
  await press(new RegExp(`^${saved()!.trip.players[seat]!.name}, bot`));
  await press('Cast my vote');
  await skipClip();
  expect(path()).toBe('/game/unmask');
}

test('your vote decides: the Verdict says so, the unmasking shows only your vote, and so does the replay', async () => {
  for (const fontScale of [1, 3.1]) {
    for (const right of [true, false]) {
      const game = { ...gameAt('verdict'), pick: null };
      const { players, mole } = game.trip;
      const seat = right ? mole : 1 + (mole % 5);
      const { name } = players[seat]!;
      put(game);
      await launch('/', undefined, fontScale);
      if (path() === '/') await press(/^Continue/);
      lib.screen.getByText("Your vote decides. Name the mole and you win, even if you don't reach Rome.");
      noSecrets();
      await voteFor(seat);
      lib.screen.getByText(`It was ${players[mole]!.name}`);
      lib.screen.getByLabelText(`You voted for ${name}`);
      lib.screen.getByText(right ? /^(You win|A perfect win)$/ : /^(You win|The mole wins)$/);
      // No bars, and nobody else's vote.
      for (const { name: other } of players) expect(words()).not.toContain(`${other}, bot, 1`);
      await press('See what really happened');
      lib.screen.getByText('Your vote');
      lib.screen.getByLabelText(`You voted for ${name}${right ? ', the mole' : ''}`);
      expect(words().filter((one) => / voted for /.test(one) && !one.startsWith('You voted for '))).toEqual([]);
      expect(lib.screen.queryByText('Who voted for whom')).toBeNull();
    }
  }
});

test('a game saved before your vote decided keeps its Verdict, its bars, its replay and its How to play', async () => {
  const { saves, named } = require('./game/before-one-vote.json') as { named: number; saves: Record<'verdict' | 'unmask' | 'replay', { game: Game }> };
  const open = async (at: keyof typeof saves) => {
    mockDisk.set(KEY, JSON.stringify(saves[at]));
    await launch();
    if (path() === '/') await press(/^Continue/);
    expect(path()).toBe(`/game/${at}`);
  };
  const { players } = saves.verdict.game.trip;
  const unmasked = () => {
    lib.screen.getByText('The mole wins');
    lib.screen.getByText(new RegExp(`short, and you blamed ${players[named]!.name}\\.$`));
    lib.screen.getByLabelText(`${players[named]!.name}, bot, 3`);
    expect(words().join('\n')).not.toMatch(/You voted for/);
  };
  await open('verdict');
  lib.screen.getByText('Whoever gets the most votes is named. A tie names nobody.');
  await press('How to play');
  lib.screen.getByText("If there's a tie, nobody is named.");
  lib.screen.getByText(/^On day 5 everyone votes, the mole too\./);
  await press('Back to the game');
  await press('Cast my vote');
  await skipClip();
  unmasked();
  await open('unmask');
  unmasked();
  await open('replay');
  lib.screen.getByText('Who voted for whom');
  expect(words().filter((one) => / voted for (?!whom)\w+(, the mole)?$/.test(one))).toHaveLength(3);
});

test('How to play says the new rule from Home and from a new game', async () => {
  put(gameAt('verdict'));
  await launch();
  await press('How to play');
  lib.screen.getByText(/^On day 5 there's a vote on who the mole is\. If you're innocent, only your vote counts\./);
  lib.screen.getByText('When everyone votes, a tie names nobody.');
});
