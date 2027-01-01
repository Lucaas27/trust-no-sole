import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

import { botActions } from './quick.ts';
import { decide } from './bots.ts';
import { offers, toldSuspicions } from './chat.ts';
import { costOf, play, quickGame, RuleError, viewFor } from './index.ts';
import type { ShoeId, Trip } from './index.ts';
import { GAMES, playThrough } from './random-games.ts';
import { couldBeMole, suspicions } from './suspicion.ts';

test('a quick game has you first, five bots in their own shoes, and a role you can choose', () => {
  const moles = new Set<number>();
  for (let seed = 0; seed < 300; seed++) {
    const trip = quickGame({ seed, light: seed, name: 'Alex', shoe: 'otto', role: 'innocent' });
    assert.deepEqual(trip.players[0], { name: 'Alex', shoe: 'otto', bot: false });
    assert.deepEqual([trip.players.length, new Set(trip.players.map(({ shoe }) => shoe)).size, new Set(trip.errands).size], [6, 6, 6]);
    assert.ok(trip.players.slice(1).every(({ bot }) => bot));
    moles.add(trip.mole);
    assert.equal(quickGame({ seed, light: 1, name: 'Alex', shoe: 'otto', role: 'mole' }).mole, 0);
  }
  assert.deepEqual([...moles].sort(), [1, 2, 3, 4, 5]);
  const surprise = Array.from({ length: 6000 }, (_, seed) => quickGame({ seed, light: 1, name: 'Alex', shoe: 'otto', role: 'surprise' }).mole);
  for (let seat = 0; seat < 6; seat++) assert.ok(Math.abs(surprise.filter((mole) => mole === seat).length - 1000) < 150);
});

test('no bot has your name, whatever the capitals and spaces', () => {
  for (const name of ['Bramble', ' piP ', 'OTTO', 'magda', 'Rufus', 'Juno', 'Stan', 'duchess'])
    for (const shoe of ['otto', 'rufus'] as const)
      for (let seed = 0; seed < 40; seed++) {
        const { players } = quickGame({ seed, light: 1, name, shoe, role: 'innocent' });
        assert.equal(players.length, 6);
        assert.equal(new Set(players.map((one) => one.name.trim().toLowerCase())).size, 6, name);
      }
});

test('a game needs whole numbers to start from, or every game would be the same one', () => {
  for (const wrong of [{ seed: 0.5 }, { light: 0.5 }, { seed: NaN }]) {
    assert.throws(() => quickGame({ seed: 1, light: 1, name: 'Alex', shoe: 'otto', role: 'innocent', ...wrong }), RuleError);
  }
});

test('a whole game is played by tapping only your own choices', () => {
  let trip = quickGame({ seed: 3, light: 1, name: 'Alex', shoe: 'otto', role: 'innocent' });
  const tap = (action: Parameters<typeof play>[1]) => (trip = play(trip, action, 0));
  for (let day = 1; day <= 5; day++) {
    assert.deepEqual([viewFor(trip, 0).day, viewFor(trip, 0).phase], [day, 'day']);
    tap({ type: 'pace', seat: 0, tenths: 10 });
    tap({ type: 'done', seat: 0 });
    tap({ type: 'done', seat: 0 });
    if (day < 5) tap({ type: 'done', seat: 0 });
  }
  tap({ type: 'vote', seat: 0, who: 1 });
  tap({ type: 'done', seat: 0 });
  const { ending } = viewFor(trip, 0);
  // The bots voted too. You're innocent and alone, so only yours counts.
  assert.ok(trip.seats.every(({ vote }) => vote !== null));
  assert.deepEqual(ending!.votes, [1, null, null, null, null, null]);
  assert.equal(ending!.replay.length, 5);
});

test('every bot spends all its energy, wastes only what the reward saved it too late to use, and always votes', () => {
  let saved = 0;
  for (let seed = 0; seed < GAMES; seed++) {
    const { seats, history } = playThrough(seed, 'bot').trip;
    seats.forEach(({ energy, vote, errandDone }, seat) => {
      const before = 7 - history.slice(0, errandDone ?? 5).reduce((sum, { deeds }) => sum + costOf(deeds[seat]!.tenths), 0);
      // It already had an extra mile's energy for every day left when its errand made one of them cheaper.
      const tooLate = errandDone !== null && before === 2 * (5 - errandDone);
      assert.equal(energy, tooLate ? 1 : 0, `game ${seed}, seat ${seat}`);
      if (tooLate) saved++;
      assert.notEqual(vote, null);
    });
  }
  assert.ok(saved > 0);
});

test('bots use their reward by going the extra mile, and never with the walking switch', () => {
  let ready = 0;
  let used = 0;
  for (let seed = 0; seed < GAMES; seed++) {
    const { trip } = playThrough(seed, 'bot');
    assert.ok(trip.log.every(({ action }) => action.type !== 'turn' || !action.turn.free));
    for (const { errandDone, freeUsed } of trip.seats) {
      if (errandDone !== null) ready++;
      if (freeUsed) used++;
    }
  }
  assert.ok(used > ready / 2, `${used} of ${ready}`);
});

/** What each bot did over a whole game, as facts the others could one day find out. */
const habits =
  Array.from({ length: 2 * GAMES }, (_, seed) => playThrough(seed, 'bot', { role: 'innocent' }).trip).flatMap(({ players, history, mole }) =>
    players.slice(1).map(({ shoe }, i) => {
      const deeds = history.map((day) => day.deeds[i + 1]!);
      const lies = deeds.map(({ move, alibi }) => move === 'slip' && alibi === 'stay');
      return {
        shoe,
        mole: mole === i + 1,
        slips: deeds.filter(({ move }) => move === 'slip').length,
        extras: deeds.filter(({ tenths }) => tenths === 20).length,
        lies: lies.filter(Boolean).length,
        did: lies.flatMap((lie, day) => (lie ? [`slipped away and lied on day ${day + 1}`] : [])),
      };
    }),
  );

test('no habit gives the mole away: innocent bots do all of it too', () => {
  const found = new Map<string, { mole: number; all: number }>();
  for (const { mole, slips, extras, lies, did } of habits) {
    for (const habit of [...did, `slipped away ${slips} times`, `${extras} extra miles`, `slipped away and lied ${lies} times`]) {
      const count = found.get(habit) ?? found.set(habit, { mole: 0, all: 0 }).get(habit)!;
      count.all++;
      if (mole) count.mole++;
    }
  }
  assert.ok(found.size > 15);
  for (const [habit, { mole, all }] of found) {
    // One bot in five is the mole. Slipping away and lying every single day is too rare to judge.
    if (all >= 200) assert.ok(mole / all < 0.8, `${habit}: the mole ${Math.round((100 * mole) / all)}% of the time (${all})`);
  }
});

test('shoes play differently from each other', () => {
  const seen = habits.filter(({ mole }) => !mole);
  const average = (shoe: ShoeId, what: 'slips' | 'extras' | 'lies') => {
    const mine = seen.filter((bot) => bot.shoe === shoe);
    return mine.reduce((sum, bot) => sum + bot[what], 0) / mine.length;
  };
  assert.ok(average('juno', 'slips') > 1.3 * average('otto', 'slips'));
  assert.ok(average('stan', 'extras') > 1.03 * average('pip', 'extras'));
  assert.ok(average('pip', 'lies') > 2 * average('rufus', 'lies'));
});

test('a bot gets its own view and luck, never the trip', () => {
  // Nothing here can reach the rules, or anything that has seen the whole truth.
  const files = ['bots', 'chat', 'suspicion', 'habits'];
  const allowed = [...files, 'balance', 'random', 'types'];
  for (const file of files) for (const [, from] of readFileSync(new URL(`${file}.ts`, import.meta.url), 'utf8').matchAll(/from '\.\/(.*)\.ts'/g)) assert.ok(allowed.includes(from!), `${file} uses ${from}`);
  for (const file of files) assert.doesNotMatch(readFileSync(new URL(`${file}.ts`, import.meta.url), 'utf8'), /\bTrip\b/, file);
  assert.deepEqual([decide.length, offers.length, suspicions.length], [2, 2, 2]);
  const trip: Trip = quickGame({ seed: 5, light: 1, name: 'Alex', shoe: 'otto', role: 'innocent' });
  assert.deepEqual(botActions(trip, 2), decide(viewFor(trip, 2), trip.luck[2]!));
});

test('no clock, no chance, no network and no other libraries in the engine', () => {
  const folder = new URL('.', import.meta.url);
  const files = readdirSync(folder).filter((name) => name.endsWith('.ts') && !name.endsWith('.test.ts'));
  assert.ok(files.length > 8);
  for (const name of files) {
    const code = readFileSync(new URL(name, folder), 'utf8');
    assert.doesNotMatch(code, /\bDate\b|Math\.random|\bcrypto\b|\bfetch\b|\bXMLHttpRequest\b|\bWebSocket\b|\bsetTimeout\b|\bIntl\b/, name);
    for (const [, from] of code.matchAll(/(?:from|import\() ?'([^']+)'/g)) assert.match(from!, /^\.{1,2}\//, name);
  }
});

test('no bot names somebody that what it has told everyone would not point to', () => {
  let named = 0;
  for (let seed = 0; seed < 400; seed++) {
    for (const trip of playThrough(seed, 'bot', { keep: true }).moments) {
      if (trip.phase !== 'night') continue;
      for (let seat = 0; seat < trip.players.length; seat++) {
        const view = viewFor(trip, seat);
        const pick = decide(view, trip.luck[seat]!).find((action) => action.type === 'suspect');
        if (!pick) continue;
        const possible = couldBeMole(view);
        assert.ok(possible.includes(pick.who), `${seed}: ruled out by what everyone was told`);
        // Two errands choose the name themselves, and from what everyone knows.
        const { errand } = view.you;
        if (errand && errand.doneOn === null && !errand.ended && (errand.errand === 4 || errand.errand === 6)) continue;
        const told = toldSuspicions(view, trip.luck[seat]!);
        assert.equal(told[pick.who], Math.max(...possible.map((who) => told[who]!)), `${seed}: day ${trip.day}, seat ${seat} named ${pick.who} for a reason it never told`);
        named++;
      }
    }
  }
  assert.ok(named > 2000);
});
