/// <reference types="jest" />
// A day's page, the Headline, Your notes, the tricks and the replay.
import { KEY, PLAYER, type Tree, button, checked, daysShown, doubleTap, gameAt, headline, launch, lib, mockDisk, noSecrets, path, phone, playing, press, put, saved, skipClip, stayed, style, tab, withErrand, words, paced } from './app-for-tests';

import { quickGame } from '@trust-no-sole/engine';
import { newGame, type Game, type Step } from './game/flow';
import { TRICKS } from './words/tricks';
import { SPY_ONE_DAY } from './words/your-notes';

/** A game in which you spied on two players every day so far, so there is a lot to read. */
function spied(game: Game): Game {
  const other = structuredClone(game);
  other.trip.history.forEach(({ deeds }, i) =>
    Object.assign(deeds[0]!, { move: 'slip', alibi: 'slip', follows: [1 + (i % 5), 1 + ((i + 1) % 5)].map((who) => ({ who, saw: deeds[who]!.move })) }),
  );
  return other;
}

test('shut, Your notes looks the same whatever you saw, on every page that has it', async () => {
  for (const [step, day] of [['energy', 3], ['headline', 2], ['suspect', 2], ['morning', 3], ['last', 5], ['verdict', 5]] as const) {
    const shut: string[] = [];
    for (const who of [2, 3]) {
      const game = structuredClone(gameAt(step, day));
      const { deeds } = game.trip.history[0]!;
      Object.assign(deeds[0]!, { move: 'slip', alibi: 'slip', follows: [{ who, saw: deeds[who]!.move }] });
      put(game);
      await launch();
      noSecrets();
      const page = JSON.stringify(lib.screen.toJSON());
      shut.push(page);
      await doubleTap(/^Your notes/);
      await lib.fireEvent.press(tab(1));
      expect(words().join('\n')).toMatch(new RegExp(`${game.trip.players[who]!.name} (kept going|stopped)`));
      await doubleTap(/^Your notes/);
      noSecrets();
      expect(JSON.stringify(lib.screen.toJSON())).toBe(page);
    }
    expect(shut[1]).toBe(shut[0]);
  }
});

/** Nobody lied on day 2 and the bridge blew up, so whoever said they kept going that day did. */
function ruledOut(at: Step = 'suspect', day = 2): Game {
  const game = structuredClone(gameAt(at, day));
  const { deeds } = game.trip.history[1]!;
  const { mole } = game.trip;
  const away = [mole, mole === 1 ? 2 : 1, mole === 3 ? 4 : 3];
  deeds.forEach((deed, seat) => Object.assign(deed, { move: away.includes(seat) ? 'slip' : 'stay', alibi: away.includes(seat) ? 'slip' : 'stay', follows: [] }));
  // You saw one of them do something else than they said: a trick, and you aren't told.
  Object.assign(deeds[0]!, { move: 'stay', alibi: 'stay' });
  Object.assign(game.trip.history[1]!, { strike: { strength: 'half', row: 'sabotage', trail: null }, lost: 100 });
  game.trip.history.forEach((one, i) => i > 1 && Object.assign(one, { strike: null, lost: 0 }));
  Object.assign(game.trip.history[0]!, { strike: null, lost: 0 });
  return game;
}

test('the hint says who it can\'t be, on Sole Suspect, on the Verdict and in Your notes, where they are set apart', async () => {
  for (const [step, day] of [['suspect', 2], ['verdict', 5]] as const) {
    const game = ruledOut(step, day);
    const { players, history } = game.trip;
    const out = players.filter((_, seat) => seat && history[1]!.deeds[seat]!.alibi === 'stay').map(({ name }) => name);
    expect(out).toHaveLength(2);
    put(game);
    await launch('/', undefined, 1);
    noSecrets();
    expect(words().join(' ')).toContain(`It isn't ${out.join(' or ')}. Nobody lied on day 2, so they really kept going, while the mole stopped. Your notes add what only you know.`.replace('. Nobody', '.  Nobody'));
    await doubleTap(/^Your notes/);
    // What only you know can add to it, and it comes first, as one item.
    lib.screen.getByLabelText(/^(It isn't .* or .*|Only (one|two) players? could be the mole)\. /);
    if (lib.screen.queryByLabelText(/^Only one/)) continue;
    lib.screen.getByRole('header', { name: "Can't be the mole" });
    // What they said waits for a tap.
    const theirs = new RegExp(`^${out[0]}, day 2, said they kept going\\.$`);
    expect(lib.screen.queryByLabelText(theirs)).toBeNull();
    await press('What they said');
    lib.screen.getByLabelText(theirs);
    await press('What they said');
    expect(lib.screen.queryByLabelText(theirs)).toBeNull();
  }
});

/** Each day once: the lines of what you saw name it too. */
const dayHeads = () => [...new Set(daysShown())];

test('a day has Your notes from day 1, and only that button has the clock', async () => {
  for (const step of ['energy'] as const) {
    put(gameAt(step));
    await launch();
    expect(button(/^Your notes/).props.accessibilityLabel).toBe('Your notes. Hold, or tap twice');
    await doubleTap(/^Your notes/);
    lib.screen.getByText('Your days will show here after each Headline.');
    expect(lib.screen.queryAllByRole('tab')).toHaveLength(0);
    for (const fontScale of [1, 1.6]) {
      put(withErrand(spied(gameAt(step, 4)), 7));
      await launch('/', undefined, fontScale);
      noSecrets();
      expect(button(/^Your role/).props.accessibilityLabel).toBe('Your role. Hold, or tap twice');
      expect(button(/^Your notes/).props.accessibilityLabel).toBe('Your notes. Hold, or tap twice. Errands, 1 day left.');
      await doubleTap(/^Your notes/);
      await lib.fireEvent.press(tab(1));
      expect(dayHeads()).toEqual(['Day 1', 'Day 2', 'Day 3']);
      await doubleTap(/^Your notes/);
      noSecrets();
    }
  }
});

test('looking at your days keeps your choices, and opening one green view shuts the other', async () => {
  put({ ...paced(gameAt('energy', 4)), pace: 20 });
  await launch('/', undefined, 1);
  const { players } = saved()!.trip;
  await press(/^Stop to spy/, 'radio');
  await press(new RegExp(`^${players[2]!.name}, bot`));
  await press(new RegExp(`^${players[3]!.name}, bot`));
  await press('I kept going', 'radio');
  const before = words();
  const disk = mockDisk.get(KEY);
  await doubleTap(/^Your notes/);
  // The page behind it stays as it was.
  expect(words()).toEqual(expect.arrayContaining(before));
  expect(dayHeads()).toHaveLength(3);

  await doubleTap(/^Your role/);
  lib.screen.getByText('You are innocent');
  expect(daysShown()).toEqual([]);
  await doubleTap(/^Your notes/);
  expect(dayHeads()).toHaveLength(3);
  expect(lib.screen.queryByText('You are innocent')).toBeNull();
  await doubleTap(/^Your notes/);
  expect(words()).toEqual(before);
  expect(mockDisk.get(KEY)).toBe(disk);

  // Leaving the page or the app shuts it too.
  await doubleTap(/^Your notes/);
  await phone('inactive');
  expect(words()).toEqual(before);
});

test('Done shuts both green views before the laces start', async () => {
  for (const cover of [/^Your role/, /^Your notes/]) {
    put(stayed(paced(gameAt('energy', 3))));
    await launch();
    await doubleTap(cover);
    expect(words().join('\n')).toMatch(/You are innocent|What everyone said/);
    await press('Done');
    expect(playing()).toBeDefined();
    noSecrets();
  }
});

const MISSING = /^(Choose how far you go\.|Choose what you'll (do|tell everyone)\.|Pick a player to spy on\.)$/;
const asked = () => words().filter((one) => MISSING.test(one));
/** What the app tells an iPhone's screen reader, from here on. */
const listen = () => {
  const said: string[] = [];
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  jest.spyOn((require('react-native') as typeof import('react-native')).AccessibilityInfo, 'announceForAccessibilityWithOptions').mockImplementation((text) => void said.push(text));
  return said;
};

test('a day opens with nothing chosen but the pace, the same for the mole, and Done says one thing at a time', async () => {
  for (const fontScale of [1, 1.6]) {
    const pages: string[][] = [];
    for (const role of ['innocent', 'mole'] as const) {
      const game = structuredClone(paced(gameAt('energy', 3)));
      if (role === 'mole') game.trip.mole = 0;
      put(game);
      await launch('/', undefined, fontScale);
      const said = listen();
      const page: string[] = [];
      const done = async (message?: string) => {
        await press(/^Done$/);
        expect(asked()).toEqual(message ? [message] : []);
        page.push(JSON.stringify(lib.screen.toJSON()));
      };
      expect(checked()).toEqual([false, false]);
      expect(asked()).toEqual([]);
      await done("Choose what you'll do.");
      // A second Done says it again.
      await done("Choose what you'll do.");
      await press(/^Stop to spy/, 'radio');
      expect(asked()).toEqual([]);
      expect(checked()).toEqual([false, true]);
      await done('Pick a player to spy on.');
      await press(new RegExp(`^${game.trip.players[2]!.name}, bot`));
      await done("Choose what you'll tell everyone.");
      expect(saved()!.at).toBe('energy');
      expect(said.filter((one) => MISSING.test(one))).toEqual(["Choose what you'll do.", "Choose what you'll do.", 'Pick a player to spy on.', "Choose what you'll tell everyone."]);
      await press('I kept going', 'radio');
      expect(checked()).toEqual([false, true, true, false]);
      await press('Done');
      expect(playing()).toBeDefined();
      expect(saved()!.trip.history.at(-1)!.deeds[0]).toMatchObject({ move: 'slip', alibi: 'stay' });
      pages.push(page);
    }
    expect(pages[1]).toEqual(pages[0]);
  }
});

test('Done with something missing shuts Your role and Your notes first', async () => {
  for (const cover of [/^Your role/, /^Your notes/]) {
    put(paced(gameAt('energy', 3)));
    await launch();
    await doubleTap(cover);
    await press('Done');
    noSecrets();
    expect(asked()).toEqual(["Choose what you'll do."]);
    expect(checked()).toHaveLength(2);
    expect(playing()).toBeUndefined();
  }
});

test('changing between Keep going and Stop to spy asks again what you will say, and a tap on what is already on changes nothing', async () => {
  put(paced(gameAt('energy', 2)));
  await launch();
  await press(/^Keep going/, 'radio');
  await press('I kept going', 'radio');
  expect(checked()).toEqual([true, false, true, false]);
  await press(/^Stop to spy/, 'radio');
  expect(checked()).toEqual([false, true]);
  await press(new RegExp(`^${saved()!.trip.players[2]!.name}, bot`));
  await press('I kept going', 'radio');
  const disk = mockDisk.get(KEY);
  await press(/^Stop to spy/, 'radio');
  await press('I kept going', 'radio');
  expect(mockDisk.get(KEY)).toBe(disk);
  // Looking at every pace keeps them too.
  for (const pace of [/^Slow/, /^Fast/, /^Steady/]) await press(pace, 'radio');
  expect(checked()).toEqual([false, true, true, false]);
  await launch();
  expect(checked()).toEqual([false, true, true, false]);
});

test('Slow and then another pace fills nothing in', async () => {
  put(paced(gameAt('energy', 2)));
  await launch();
  await press(/^Slow/, 'radio');
  await press(/^Steady/, 'radio');
  expect(checked()).toEqual([false, false]);
});

test('a game saved when a day filled itself in opens every page, and asks once', async () => {
  const saves = require('./game/before-choosing.json') as Record<string, { game: Game }>;
  for (const [name, save] of Object.entries(saves)) {
    mockDisk.set(KEY, JSON.stringify(save));
    await launch();
    const at = (save.game.at as string) === 'turn' ? 'energy' : save.game.at;
    expect(path()).toBe(`/game/${at}`);
    // The save calls them energy. No page does, and nor does a screen reader.
    expect(words().join(' ')).not.toMatch(/energy/i);
    if (at !== 'energy') continue;
    expect(words().join(' ').replace(/ +/g, ' ')).toMatch(/Make \d soles? last \d days\.|\d soles? for today\./);
    expect(checked().slice(0, 2)).toEqual([false, name.includes('slip')]);
    await press(/^Keep going/, 'radio');
    await press('I stopped', 'radio');
    await launch();
    expect(checked()).toEqual([true, false, false, true]);
  }
});

test('a day is closer together on a phone under 880 points high, and its main button lower under 700', async () => {
  for (const [size, green, done] of [[[375, 667], 46, 48], [[390, 844], 46, 54], [[428, 926], 54, 54]] as const) {
    put(paced(gameAt('energy', 4)));
    await launch('/', undefined, 1, [...size]);
    expect([/^Your role/, /^Your notes/, 'Done'].map((name) => style(button(name)).minHeight)).toEqual([green, green, done]);
  }
});

test('Your notes has every day in order on both tabs, also in large text, and shuts back to the same page', async () => {
  for (const [step, day] of [['headline', 1], ['headline', 3], ['last', 5]] as const) {
    for (const fontScale of [1, 1.12, 1.6]) {
      const game = withErrand(spied(gameAt(step, day)), 7);
      put(game);
      await launch('/', undefined, fontScale);
      noSecrets();
      const shut = JSON.stringify(lib.screen.toJSON());
      await doubleTap(/^Your notes/);
      // The table reads as sentences, one for each square. In large text it's lines.
      expect(words().join('\n')).toMatch(fontScale < 1.2 ? new RegExp(`^\\w+, day ${day}, said they`, 'm') : /^Said they \w.*: day/m);
      await lib.fireEvent.press(tab(1));
      expect(dayHeads()).toEqual(Array.from({ length: day }, (_, i) => `Day ${i + 1}`));
      expect(lib.screen.getAllByText('What you saw')).toHaveLength(1);
      expect(words().join('\n')).not.toMatch(/Your days will show|undefined|NaN/);
      await doubleTap(/^Your notes/);
      expect(JSON.stringify(lib.screen.toJSON())).toBe(shut);
    }
  }
});

/** The totals of each night, as they're saved: whom each player picked. */
const picked = (game: Game, ...nights: (number | null)[][]) => {
  const now = structuredClone(game);
  nights.forEach((suspects, i) => Object.assign(now.trip.history[i]!, { suspects }));
  return now;
};

test('Suspects has a row for each player and each night\'s top suspect, and is behind the cover', async () => {
  // Night 1 has a clear most, night 2 a tie, and on night 3 nobody picked anyone.
  const nights = [[1, null, 1, 1, null, 2], [1, 0, 1, 0, null, null], [null, null, null, null, null, null]];
  for (const [step, day, seen] of [['suspect', 1, 0], ['morning', 2, 1], ['energy', 3, 2], ['energy', 4, 3], ['headline', 3, 2], ['last', 5, 3], ['verdict', 5, 3]] as const) {
    for (const fontScale of [1, 1.6]) {
      const game = picked(gameAt(step, day), ...nights.slice(0, seen));
      // The fourth night was saved without picks, so it's left out.
      if (day === 5) Object.assign(game.trip.history[3]!, { suspects: null });
      const who = game.trip.players.map(({ name }) => name);
      put(game);
      await launch('/', undefined, fontScale);
      noSecrets();
      await doubleTap(/^Your notes/);
      await lib.fireEvent.press(tab(2));
      expect(tab(2).props.accessibilityState).toEqual({ selected: true });
      const said = words();
      expect(said.join('\n')).not.toMatch(/undefined|NaN/);
      if (!seen) expect(said).toContain('Who the group suspects will show here each morning.');
      else {
        expect(said).toContain('Who suspects whom');
        expect(said).toContain(`${who[2]} suspected ${who[1]} on ${['night 1', 'nights 1 and 2', 'nights 1 and 2'][seen - 1]}.`);
        expect(said).toContain(`${who[4]} hasn't picked anyone.`);
        expect(said).toContain(`Night 1. Top suspect: ${who[1]}, 3 picks.`);
        expect(said.includes(`Night 2. Top suspects: you and ${who[1]}, 2 picks each.`)).toBe(seen > 1);
        expect(said.includes('Night 3. Nobody agreed.')).toBe(seen > 2);
        expect(said).not.toContain('Nobody picked a suspect.');
        expect(said.filter((one) => /^Night \d$/.test(one))).toEqual(expect.arrayContaining(['Night 1', 'Night 2', 'Night 3'].slice(0, seen)));
      }
      await doubleTap(/^Your notes/);
      noSecrets();
    }
  }
});

test('Suspects says so when nobody picked on any night so far', async () => {
  put(picked(gameAt('energy', 3), [null, null, null, null, null, null], [null, null, null, null, null, null]));
  await launch('/', undefined, 1);
  await doubleTap(/^Your notes/);
  await lib.fireEvent.press(tab(2));
  lib.screen.getByText('Who suspects whom');
  lib.screen.getByText('Nobody picked a suspect.');
  expect(words()).not.toContain('Top suspect');
});

test('the reported game: Otto was caught twice, so a day they seemed to stay never clears them', async () => {
  const game = structuredClone(gameAt('verdict', 5));
  const { history, mole } = game.trip;
  // Someone else who could be seen to stay, and two more who stopped.
  const [other, a, b] = [1, 2, 3, 4, 5].filter((seat) => seat !== mole) as [number, number, number];
  const day = (i: number, slips: number[], lies: number[], follows: [number, 'stay' | 'slip'][], struck = true) => {
    history[i]!.deeds.forEach((deed, seat) => Object.assign(deed, { move: slips.includes(seat) ? 'slip' : 'stay', alibi: slips.includes(seat) === lies.includes(seat) ? 'stay' : 'slip', follows: seat ? [] : follows.map(([who, saw]) => ({ who, saw })) }));
    Object.assign(history[i]!, struck ? { strike: { strength: 'half', row: i === 3 ? 'coverStory' : 'sabotage', trail: null }, lost: 100 } : { strike: null, lost: 0 });
  };
  day(0, [a], [], [], false);
  day(1, [0], [0], [[b, 'stay']], false);
  day(2, [0, a, b, mole], [a, mole], [[b, 'slip'], [mole, 'slip']]);
  day(3, [0, b, mole], [mole], [[mole, 'stay'], [other, 'stay']]);
  day(4, [0, mole, other], [0, mole], [[mole, 'slip']]);
  const name = game.trip.players[mole]!.name;
  put(game);
  await launch('/', undefined, 1);
  noSecrets();
  await doubleTap(/^Your notes/);
  const box = lib.screen.getByRole('link', { name: /^It could still be anyone\./ });
  expect(box.props.accessibilityLabel).toBe(`It could still be anyone. You saw ${name} stop on days 3 and 5, both with a sabotage, but they said they kept going. On day 4 you saw them keep going, or a trick. The others may not know this.`);
  await lib.fireEvent.press(box);
  lib.screen.getByText(TRICKS.intro);
  await press('Back to your notes');
  await lib.fireEvent.press(tab(1));
  lib.screen.getByText(`${name} kept going, unless it was a trick`);
});

test('a game saved before Suspects shows its earlier nights at once', async () => {
  const { saves } = require('./game/before-one-vote.json') as { saves: { last: { game: Game } } };
  mockDisk.set(KEY, JSON.stringify(saves.last));
  await launch('/', undefined, 1);
  if (path() === '/') await press(/^Continue/);
  await doubleTap(/^Your notes/);
  await lib.fireEvent.press(tab(2));
  for (const night of [1, 2, 3, 4]) expect(lib.screen.getAllByText(`Night ${night}`, { includeHiddenElements: true }).length).toBeGreaterThan(0);
});

test('"a trick" in Your notes opens the explanation there, and Back returns', async () => {
  const game = structuredClone(gameAt('headline', 2));
  const { mole, history } = game.trip;
  const [who, away] = [1, 2, 3].filter((seat) => seat !== mole) as [number, number];
  // You saw somebody stay. The mole hid that they stopped, so it could be this one.
  history[1]!.deeds.forEach((deed, seat) => Object.assign(deed, { move: [0, away, mole].includes(seat) ? 'slip' : 'stay', alibi: [0, away].includes(seat) ? 'slip' : 'stay', follows: seat ? [] : [{ who, saw: 'stay' }] }));
  Object.assign(history[0]!, { strike: null, lost: 0 });
  Object.assign(history[1]!, { strike: { strength: 'half', row: 'sabotage', trail: null }, lost: 100 });
  put(game);
  await launch('/', undefined, 1);
  await doubleTap(/^Your notes/);
  for (const one of [0, 1] as const) {
    await lib.fireEvent.press(tab(one));
    const before = words();
    const links = lib.screen.getAllByRole('link', { name: /a trick/ });
    // The box and the line under the table, and one line on Your days.
    expect(links).toHaveLength(2 - one);
    await lib.fireEvent.press(links[0]!);
    lib.screen.getByText(TRICKS.intro);
    expect(lib.screen.queryAllByRole('tab')).toHaveLength(0);
    await press('Back to your notes');
    expect(words()).toEqual(before);
  }
  await lib.fireEvent.press(lib.screen.getByRole('link', { name: /a trick/ }));
  await phone('inactive');
  noSecrets();
});

test('the mole is never told that what they saw could be a trick', async () => {
  for (const role of ['innocent', 'mole'] as const) {
    const game = structuredClone(gameAt('suspect', 2, { ...newGame(PLAYER, 11, 5), trip: quickGame({ seed: 11, light: 5, ...PLAYER, role }) }));
    Object.assign(game.trip.history[1]!, { strike: { strength: 'half', row: 'falseTrail', trail: 2 }, lost: 100 });
    Object.assign(game.trip.history[1]!.deeds[0]!, { move: 'slip', alibi: 'stay', follows: [{ who: 2, saw: 'slip' }] });
    put(game);
    await launch('/', undefined, 1);
    await doubleTap(/^Your notes/);
    await lib.fireEvent.press(tab(1));
    expect(lib.screen.queryAllByRole('link')).toHaveLength(role === 'mole' ? 0 : 1);
  }
});

test("the page about the mole's tricks comes once on each phone, straight after the first Headline with a sabotage", async () => {
  for (const fontScale of [1, 1.6]) {
    put(headline({}), false);
    await launch('/', undefined, fontScale);
    await press('Continue');
    expect(path()).not.toBe('/game/tricks');

    put(headline({ lost: 360 }), false);
    await launch('/', undefined, fontScale);
    await press('Continue');
    expect(path()).toBe('/game/tricks');
    noSecrets();
    for (const line of [TRICKS.intro, 'False Trail', 'Cover Story', TRICKS.trust]) lib.screen.getByText(line);
    expect(lib.screen.queryByRole('button', { name: 'How to play' })).toBeNull();
    // Closing the app on it loses nothing, and it's still there.
    const disk = mockDisk.get(KEY);
    await launch('/', undefined, fontScale);
    if (path() === '/') await press(/^Continue/);
    expect(path()).toBe('/game/tricks');
    expect(mockDisk.get(KEY)).toBe(disk);
    // The arrow goes back to the Headline, and that comes here again.
    await press('Back');
    expect(path()).toBe('/game/headline');
    await press('Continue');
    expect(path()).toBe('/game/tricks');
    await press('Continue');
    expect(path()).toBe('/game/talk');
    await press('Continue');
    expect(path()).toBe('/game/suspect');
    // Going back over the Headline doesn't show it twice.
    await press('Back');
    expect(path()).toBe('/game/talk');
    await press('Continue');
    expect(path()).toBe('/game/suspect');

    // Nor does another game, or closing the app.
    const { tricks } = JSON.parse(mockDisk.get(KEY)!) as { tricks: boolean };
    expect(tricks).toBe(true);
    put(headline({ lost: 360 }), tricks);
    await launch('/', undefined, fontScale);
    await press('Continue');
    expect(path()).toBe('/game/talk');
  }
});

test("when the last day has the first sabotage, the page comes before the vote", async () => {
  put(headline({ lost: 360, at: 'last' }), false);
  await launch();
  await press('Talk before you vote');
  expect(path()).toBe('/game/tricks');
  await press('Back');
  expect(path()).toBe('/game/last');
  await press('Talk before you vote');
  await press('Continue');
  expect(path()).toBe('/game/talk');
  await press('Vote now');
  expect(path()).toBe('/game/verdict');
  await press('Back');
  expect(path()).toBe('/game/talk');
});

test('a phone with a save from before this page sees it once too', async () => {
  const game = headline({ lost: 360 });
  mockDisk.set(KEY, JSON.stringify({ version: 1, player: PLAYER, game }));
  await launch();
  await press('Continue');
  expect(path()).toBe('/game/tricks');
});

test('on day 1 only, someone who kept going is told what stopping is for', async () => {
  for (const [step, day] of [['headline', 1], ['suspect', 1], ['energy', 2], ['headline', 2], ['last', 5]] as const) {
    put(gameAt(step, day));
    await launch();
    await doubleTap(/^Your notes/);
    await lib.fireEvent.press(tab(1));
    expect(lib.screen.queryAllByText(SPY_ONE_DAY)).toHaveLength(day === 1 || step === 'energy' ? 1 : 0);
  }
});

test("the page that gives out the errand opens only the errand", async () => {
  put(withErrand(gameAt('errand'), 2));
  await launch();
  lib.screen.getByText('Everyone has a secret errand');
  expect(lib.screen.getAllByText('Your errand')).toHaveLength(1);
  const before = words();
  await doubleTap(/^Only for you\. Hold/);
  const inside = words().filter((one) => !before.includes(one));
  expect(inside.filter((one, i) => inside.indexOf(one) === i).join(' ').replace(/ +/g, ' ')).toMatch(/^Keep going, and say you stopped\. Not done yet\. 3 days left\. Hide$/);
  expect(lib.screen.getAllByText('Your errand')).toHaveLength(2);
  expect(words().join('\n')).not.toMatch(/You are (innocent|the mole)|What the mole can do|Finish by day 4/);
  await press('Hide');
  expect(words()).toEqual(before);
});

/** A finished game with everything the replay can say: you lied and kept going, six spied on one day, both tricks, and the group named you. */
function finishedGame(name = PLAYER.name): Game {
  const game = structuredClone(gameAt('replay', 5, newGame({ ...PLAYER, name }, 11, 5)));
  const { trip } = game;
  // From before your vote decided, so that everyone's votes are in it.
  delete trip.balance.oneVote;
  const mole = trip.mole;
  const [a, b, c, d] = trip.players.map((_, seat) => seat).filter((seat) => seat && seat !== mole) as [number, number, number, number];
  type Deed = (typeof trip.history)[0]['deeds'][0];
  const stay = (alibi: Deed['alibi'] = 'stay') => ({ move: 'stay', alibi, follows: [] }) as Partial<Deed>;
  const spy = (alibi: Deed['alibi'], ...follows: [number, Deed['move']][]) => ({ move: 'slip', alibi, follows: follows.map(([who, saw]) => ({ who, saw })) }) as Partial<Deed>;
  const day = (i: number, covered: number, lost: number, strike: (typeof trip.history)[0]['strike'], deeds: Record<number, Partial<Deed>>) => {
    Object.assign(trip.history[i]!, { covered, lost, strike });
    trip.history[i]!.deeds.forEach((deed, seat) => Object.assign(deed, stay(), deeds[seat]));
  };
  day(0, 480, 0, null, {});
  day(1, 640, 640, { strength: 'all', row: 'sabotage', trail: null }, { 0: spy('stay', [a, 'slip'], [mole, 'slip']), [a]: spy('slip', [0, 'slip']), [b]: spy('stay', [a, 'slip'], [c, 'slip']), [c]: spy('slip', [0, 'slip'], [d, 'slip']), [d]: spy('slip', [mole, 'slip']), [mole]: spy('stay', [0, 'slip'], [b, 'slip']) });
  day(2, 320, 160, { strength: 'half', row: 'falseTrail', trail: 0 }, { [a]: stay('slip'), [mole]: spy('slip', [0, 'stay']) });
  day(3, 480, 0, null, { 0: stay('slip') });
  day(4, 1200, 600, { strength: 'half', row: 'coverStory', trail: null }, { 0: spy('slip', [mole, 'stay']), [mole]: spy('stay', [b, 'stay']) });
  trip.seats.forEach((seat, i) => (seat.vote = i === 0 ? mole : i === mole ? a : 0));
  return game;
}

test('What really happened: a card for each day, with everything said in full and read out in order', async () => {
  for (const fontScale of [1, 3.1]) {
    const game = finishedGame();
    const { players, mole } = game.trip;
    const [a, b, c, d] = players.map((_, seat) => seat).filter((seat) => seat && seat !== mole).map((seat) => players[seat]!.name);
    const M = players[mole]!.name;
    // What was said at Table Talk adds its own lies, which app-talk.test.tsx checks.
    game.trip.said = [];
    put(game);
    await launch('/', undefined, fontScale);
    if (path() === '/') await press(/^Continue/);
    expect(path()).toBe('/game/replay');
    expect(daysShown()).toEqual(['Day 1', 'Day 2', 'Day 3', 'Day 4', 'Day 5']);
    for (const line of ['All 640 km lost', '160 of 320 km lost', '600 of 1,200 km lost', 'Everyone kept going. Nobody lied.', 'Who voted for whom']) lib.screen.getByText(line);
    expect(lib.screen.getAllByText('No sabotage')).toHaveLength(2);
    expect(lib.screen.getAllByText(`${M} blew up the bridge`)).toHaveLength(3);
    lib.screen.getByText('False Trail: made it look as if you stopped. It fooled nobody.');
    lib.screen.getByText(`Cover Story: made it look as if ${M} kept going. It fooled you.`);
    // A screen reader hears each person's line in one go, the lie included.
    const by = (seat: string) => players.findIndex(({ name }) => name === seat);
    const spies = [[0, `You spied on ${a} and ${M}. Lie. Said you kept going`], [by(a!), `${a} spied on you`], [by(b!), `${b} spied on ${a} and ${c}. Lie. Said they kept going`], [by(c!), `${c} spied on you and ${d}`], [by(d!), `${d} spied on ${M}`], [mole, `${M} spied on you and ${b}. Lie. Said they kept going`]] as [number, string][];
    const heard = words();
    const at = spies.sort(([x], [y]) => x - y).map(([, line]) => heard.indexOf(line));
    expect(at.every((place, i) => place > (at[i - 1] ?? 0))).toBe(true);
    lib.screen.getByLabelText(`${a} kept going. Lie. Said they stopped`);
    lib.screen.getByLabelText('You kept going. Lie. Said you stopped');
    lib.screen.getByLabelText(`You voted for ${M}, the mole`);
    lib.screen.getByLabelText(`${M} voted for ${a}`);
    lib.screen.getByLabelText(new RegExp(`^(\\w+, ){2}\\w+ and \\w+ voted for you$`));
    // Home is still under this page, with your name on it.
    expect(heard.slice(heard.indexOf('What really happened')).join('\n')).not.toMatch(/Lena|destroyed|believed|Fooled|undefined/);
  }
});

test('the last Headline keeps every distance hidden, also inside its cover', async () => {
  const game = headline({ lost: 360, at: 'last' });
  // A bridge blown up on an earlier day, which everyone was told about.
  Object.assign(game.trip.history[1]!, { covered: 480, lost: 480, strike: { strength: 'all', row: 'sabotage', trail: null } });
  for (const fontScale of [1, 1.6]) {
    put(withErrand(spied(game), 7));
    await launch('/', undefined, fontScale);
    await doubleTap(/^Your notes/);
    for (const one of [0, 1] as const) {
      await lib.fireEvent.press(tab(one));
      expect(words().join('\n')).toMatch(/Sabotage/);
      // This morning's place is the only one. What you added is only yours, and the last day's stands alone.
      const mine = (line: string) => /^(\d+|\d+ of \d+) km$|^You added /.test(line);
      const distances = words().filter((line) => /\d (km|kilometres)|closer|\blost\b/.test(line) && !mine(line));
      expect(distances).toHaveLength(2);
      for (const line of distances) expect(line).toMatch(/left this morning/);
    }
    // A shared number for four days, and none for the fifth.
    const said = words().filter((line) => /^You added \d/.test(line));
    expect(said).toHaveLength(5);
    for (const line of said.slice(0, 4)) expect(line).toMatch(/^You added \d+ of the group's \d+ kilometres\.$/);
    expect(said[4]).toMatch(/^You added \d+ kilometres\. The group's kilometres for day 5 come after the vote\.$/);
    expect(words().filter((line) => (fontScale === 1 ? /^of (\d+|\?)$/ : /^\d+ of \d+ km$/).test(line))).toHaveLength(fontScale === 1 ? 5 : 4);
    lib.screen.getByText("The group's km for day 5 come after the vote.", { includeHiddenElements: true });
  }
});

test('a game saved by an earlier version opens Your notes on its day and on the Headline', async () => {
  const { turn } = require('./game/old-guesses.json') as { turn: { game: Game } };
  mockDisk.set(KEY, JSON.stringify(turn));
  await launch();
  if (path() === '/') await press(/^Continue/);
  expect(path()).toBe('/game/energy');
  const { day } = saved()!.trip;
  expect(day).toBeGreaterThan(1);
  await doubleTap(/^Your notes/);
  await lib.fireEvent.press(tab(1));
  expect(dayHeads()).toHaveLength(day - 1);
  // What you added comes from what was saved.
  expect(words().filter((one) => /^You added \d+ of the group's \d+ kilometres\.$/.test(one))).toHaveLength(day - 1);
  await doubleTap(/^Your notes/);
  // Its choices were filled in, so they're asked for again.
  await press(/^Keep going/, 'radio');
  await press('I kept going', 'radio');
  await press('Done');
  // The laces, then the Headline's own clip.
  await skipClip();
  await skipClip();
  expect(path()).toBe('/game/headline');
  await doubleTap(/^Your notes/);
  await lib.fireEvent.press(tab(1));
  expect(dayHeads()).toHaveLength(day);
});

test('the sentence about soles takes the place of their words, comes and goes with the pace, is read out, and never moves the page', async () => {
  let said: string[] = [];
  const open = async (energy: number, pace: number) => {
    const game = structuredClone(paced(gameAt('energy', 4)));
    Object.assign(game.trip.seats[0]!, { energy, errandDone: null, freeUsed: false });
    put({ ...game, pace });
    await launch();
    said = [];
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    jest.spyOn((require('react-native') as typeof import('react-native')).AccessibilityInfo, 'announceForAccessibilityWithOptions').mockImplementation((text) => void said.push(text));
  };
  /** What's beside the soles, if it isn't their usual words. Room for the longest is there either way, and it lies on top of that. */
  const box = () => {
    const room = words(lib.screen.getByTestId('soles-room', { includeHiddenElements: true }).toJSON() as Tree);
    const shown = lib.screen.getByTestId('soles-words');
    expect(shown.props.style).toMatchObject({ position: 'absolute' });
    const now = words(shown.toJSON() as Tree).join('');
    expect(room.join('')).toContain(now);
    return /^Make \d|^\d soles? for today|^You have no soles/.test(now) ? null : now;
  };
  const spare = 'Soles to spare. You can go Fast.';
  await open(3, 20);
  expect(box()).toBeNull();
  await press(/^Slow/, 'radio');
  expect(box()).toBe(spare);
  await press(/^Steady/, 'radio');
  expect(box()).toBeNull();
  // Leaving Slow opens the second question again, and that's read out too.
  expect(said).toEqual(["On a Slow day there's no time to stop. Everyone is told that you kept going.", spare, 'Will you stop to spy?']);

  // Too expensive: the same message as before, and the chosen pace stays.
  await open(1, 10);
  expect(box()).toBe('After this, no spying tomorrow.');
  await press(/^Fast/, 'radio');
  expect(saved()!.pace).toBe(10);
  expect(box()).toBe('You only have 1 sole left.');
  await press(/^Slow/, 'radio');
  expect(box()).toBeNull();
  expect(said).toEqual(['You only have 1 sole left.', "On a Slow day there's no time to stop. Everyone is told that you kept going."]);

  // With no soles at all there is nothing to choose.
  await open(0, 5);
  lib.screen.getByText('You have no soles left.');
  lib.screen.getByLabelText('0 of 7 soles left.');
  expect(words().join(' ')).not.toMatch(/Going faster/);
  expect(box()).toBeNull();
  expect(lib.screen.queryAllByRole('radio')).toEqual([]);
});
