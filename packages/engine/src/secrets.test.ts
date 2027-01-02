import assert from 'node:assert/strict';
import { test } from 'node:test';

import { apply, balances, newTrip, viewFor } from './index.ts';
import type { ErrandId, Seat, Trip, View } from './index.ts';
import { botActions, botOffers, openTalk } from './quick.ts';
import { type Random, randomFrom } from './random.ts';
import { GAMES, mixedGame, playThrough } from './random-games.ts';

const upTo = (n: number) => Array.from({ length: n }, (_, i) => i);

/** The same trip with everything this seat can't know changed. Anything it can know, or work out from what it was told, stays. */
function twin(trip: Trip, seat: Seat, random: Random): Trip {
  const { log: _, said, balance, players, ...rest } = trip;
  // Everybody knows these, so they stay as they are.
  const next = { ...(JSON.parse(JSON.stringify(rest)) as Trip), log: [], said, balance, players };
  const over = trip.phase === 'over';
  const others = upTo(trip.players.length).filter((i) => i !== seat);
  for (const i of others) {
    next.luck[i] = random.below(1e9);
    Object.assign(next.seats[i]!, {
      energy: random.below(8),
      tenths: random.pick([null, 5, 10, 20]),
      turn: random.pick([null, { move: 'slip', follow: [seat], alibi: 'stay', row: 'sabotage', trail: seat, free: true }]),
      done: random.chance(50),
      freeUsed: random.chance(50),
      ...(over ? {} : { suspect: random.pick([null, seat]), picked: random.chance(50), vote: random.pick([null, seat]), errandDone: random.pick([null, 1, 2, 3, 4]) }),
    });
  }
  if (!over) {
    const spare = random.shuffle(([1, 2, 3, 4, 5, 6, 7, 8] as ErrandId[]).filter((errand) => errand !== trip.errands[seat]));
    for (const i of others) next.errands[i] = spare.pop()!;
    if (trip.mole !== seat) {
      next.mole = random.pick(others.filter((i) => i !== trip.mole));
      next.bag = { sabotage: random.below(4), falseTrail: random.below(2), coverStory: random.below(2) };
    }
  }
  next.history.forEach((record, day) => {
    const { deeds } = record;
    if (!over) {
      // Two others told the group the same thing, and this seat followed neither. Swap what they really did.
      const known = deeds[seat]!.follows.map(({ who }) => who);
      const [a, b] = random.shuffle(others.filter((i) => !known.includes(i)));
      if (a !== undefined && b !== undefined && deeds[a]!.alibi === deeds[b]!.alibi) [deeds[a], deeds[b]] = [deeds[b]!, deeds[a]!];
      if (record.strike && trip.mole !== seat) Object.assign(record.strike, { row: random.pick(['sabotage', 'falseTrail', 'coverStory']), trail: random.pick([null, ...others]) });
      if (day === trip.balance.days - 1) {
        Object.assign(record, { covered: random.below(90) * 10, lost: random.below(90) * 10 });
        if (record.strike) record.strike.strength = random.pick(['half', 'all']);
      }
    }
    // Never told to anyone, even in the replay: how far somebody got, or a guess in an older save.
    for (const i of others) Object.assign(deeds[i]!, { tenths: random.below(21), free: random.chance(50), row: random.pick(['nothing', 'sabotage', 'falseTrail', 'coverStory']), trail: random.pick([null, ...others]) });
  });
  return next;
}

test('changing what a seat may not know changes nothing it sees, and nothing a bot there does', () => {
  let views = 0;
  let moles = 0;
  let offered = 0;
  /** Every errand, at every stage it can be at, so its tracker is proven too. */
  const tracked = new Set<string>();
  for (let seed = 0; seed < GAMES; seed++) {
    const random = randomFrom(seed);
    for (const trip of mixedGame(seed).moments) {
      // Every seat whenever a new part begins, and one seat after every single action.
      const fresh = !(trip.phase === 'talk' && trip.said!.at(-1)?.night === trip.day) && trip.seats.every(({ done, tenths }) => !done && tenths === null);
      // A talk is dozens of moments with one line more each time, so one in eight is plenty.
      if (!fresh && trip.phase === 'talk' && !random.chance(12)) continue;
      for (const seat of fresh ? upTo(6) : [random.below(6)]) {
        const other = twin(trip, seat, random);
        views++;
        if (other.mole !== trip.mole) moles++;
        const [now, then] = [viewFor(trip, seat), viewFor(other, seat)];
        if (now.you.errand && !now.ending) tracked.add(`${now.you.errand.errand} ${now.you.errand.status}`);
        assert.equal(JSON.stringify(then), JSON.stringify(now), `game ${seed}, day ${trip.day}, ${trip.phase}, seat ${seat}`);
        assert.deepEqual(botActions(other, seat), botActions(trip, seat));
        if (trip.phase !== 'talk') continue;
        const would = botOffers(trip, seat);
        offered += would.length;
        assert.deepEqual(botOffers(other, seat), would);
      }
    }
  }
  // Errands 1, 2 and 7 can't be ruled out early in a quick game: three days can't use up 7 energy.
  assert.equal(tracked.size, 8 * 5 - 3, [...tracked].sort().join(', '));
  assert.ok(views > 100_000 && moles > views / 2 && offered > 20_000, `${views} views, ${moles} with another mole, ${offered} lines`);
});

test('before any sabotage is chosen, a whole game looks the same whoever the mole is', () => {
  let compared = 0;
  for (let seed = 0; seed < GAMES / 3; seed++) {
    const { trip, moments } = playThrough(seed, 'bot', { keep: true });
    const { light, players, errands } = trip;
    const mole = (trip.mole + 1 + (seed % 5)) % 6;
    let other = { ...newTrip({ seed, light, players, errands, mole, balance: balances.quick, schedule: null }), luck: trip.luck };
    let real = moments[0]!;
    for (const { action } of trip.log) {
      if (action.type === 'turn' && action.turn.row !== 'nothing') break;
      [real, other] = [apply(real, action, 0), apply(other, action, 0)];
      for (const seat of upTo(6)) {
        if (seat === mole || seat === trip.mole) continue;
        compared++;
        assert.equal(JSON.stringify(viewFor(other, seat)), JSON.stringify(viewFor(real, seat)));
      }
    }
  }
  assert.ok(compared > 30_000, `${compared}`);
});

test('a whole talk is the same when only the mole, and what nobody could know, is different', () => {
  let same = 0;
  for (let seed = 0; seed < GAMES; seed++) {
    const random = randomFrom(seed);
    const { moments } = playThrough(seed, 'bot', { role: 'innocent', keep: true });
    // Everyone stayed and said so: nobody but the mole could know anything about the mole.
    const trip = moments.find(({ phase, history }) => phase === 'talk' && history.at(-1)!.deeds.every(({ move, alibi }) => move === 'stay' && alibi === 'stay') && history.length === 1);
    if (!trip) continue;
    same++;
    const quiet = { ...trip, said: [] };
    const mole = 1 + ((trip.mole + random.below(4)) % 5);
    assert.deepEqual(openTalk({ ...quiet, mole }, 0).said, openTalk(quiet, 0).said);
  }
  assert.ok(same > 100, `${same}`);
});

test('a view holds only these things, so nothing new slips in unnoticed', () => {
  const keys = (value: object | null | undefined) => (value ? Object.keys(value).sort().join(' ') : null);
  const expected = {
    view: 'balance day days ending firstGame left light nights phase players said seat you',
    named: 'tonight whom',
    you: 'answer bag days done energy errand free mole sayLeft suspect tenths turn vote',
    answer: 'lines spied to',
    said: 'line night seat to',
    errand: 'chances daysLeft doneOn ended errand soFar status',
    soFar: 'day who',
    day: 'alibis covered day left lied lost sabotage slippedAway suspected',
    mine: 'covered day errandDone followed km move noSabotage own saw suspect',
    own: 'row sabotaged trail',
    saw: 'saw who',
    player: 'bot name shoe',
    ending: 'counts errands mole named oneVote replay result spare votes',
    replay: 'day players strike',
    replayed: 'alibi follows lied move suspect',
    followed: 'fooled saw who',
    strike: 'row strength trail',
  };
  const shape = (view: View): Record<string, (string | null)[]> => ({
    view: [keys(view)],
    you: [keys(view.you)],
    answer: [keys(view.you.answer)],
    said: view.said.map(keys),
    errand: [keys(view.you.errand)],
    soFar: view.you.errand?.soFar.map(keys) ?? [],
    day: view.days.map(keys),
    named: view.nights.flatMap((night) => night.map(keys)),
    mine: view.you.days.map(keys),
    saw: view.you.days.flatMap(({ saw }) => saw.map(keys)),
    own: view.you.days.map(({ own }) => keys(own)),
    player: view.players.map(keys),
    ending: [keys(view.ending)],
    replay: view.ending?.replay.map(keys) ?? [],
    replayed: view.ending?.replay.flatMap(({ players }) => players.map(keys)) ?? [],
    followed: view.ending?.replay.flatMap(({ players }) => players.flatMap(({ follows }) => follows.map(keys))) ?? [],
    strike: view.ending?.replay.map(({ strike }) => keys(strike)) ?? [],
  });
  for (let seed = 0; seed < 100; seed++) {
    for (const trip of mixedGame(seed).moments) {
      const view = viewFor(trip, seed % 6);
      for (const [part, found] of Object.entries(shape(view))) for (const one of found) if (one !== null) assert.equal(one, expected[part as keyof typeof expected]);
      assert.equal(view.ending !== null, trip.phase === 'over');
      assert.equal(view.you.bag !== null, trip.mole === seed % 6);
    }
  }
});

test("only the mole's view says what they did each day: the row, whether it happened, and whom a False Trail named", () => {
  const nothing = { row: 'nothing', sabotaged: false, trail: null };
  let happened = 0;
  let named = 0;
  for (let seed = 0; seed < 300; seed++) {
    const { trip } = playThrough(seed, 'bot');
    for (const seat of upTo(6)) {
      viewFor(trip, seat).you.days.forEach(({ own }, i) => {
        const { deeds, strike } = trip.history[i]!;
        const { row, trail } = deeds[trip.mole]!;
        assert.deepEqual(own, seat === trip.mole ? { row, sabotaged: strike !== null, trail } : nothing);
        if (own.sabotaged) happened++;
        if (own.trail !== null) named++;
      });
    }
  }
  assert.ok(happened > 100 && named > 20, `${happened} sabotages, ${named} trails`);
});

test("a row chosen by a mole who stayed is still theirs, and didn't happen", () => {
  const { trip } = playThrough(1, 'bot');
  const { mole } = trip;
  const other = (mole + 1) % 6;
  const first = trip.history[0]!;
  const deeds = first.deeds.map((deed, seat) => (seat === mole ? { ...deed, move: 'stay' as const, row: 'falseTrail' as const, trail: other } : deed));
  const stayed = { ...trip, history: [{ ...first, deeds, strike: null }, ...trip.history.slice(1)] };
  assert.deepEqual(viewFor(stayed, mole).you.days[0]!.own, { row: 'falseTrail', sabotaged: false, trail: other });
  assert.deepEqual(viewFor(stayed, other).you.days[0]!.own, { row: 'nothing', sabotaged: false, trail: null });
});
