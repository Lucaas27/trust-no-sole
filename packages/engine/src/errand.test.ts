import assert from 'node:assert/strict';
import { test } from 'node:test';

import { apply, balances, newTrip, settle, viewFor } from './index.ts';
import type { Action, ErrandId, Seat, Trip, Turn } from './index.ts';
import { GAMES, mixedGame } from './random-games.ts';

const STAY: Turn = { move: 'stay', follow: [], alibi: 'stay', row: 'nothing', trail: null, free: false };
const slip = (...follow: Seat[]): Turn => ({ ...STAY, move: 'slip', alibi: 'slip', follow });
const SEATS = [0, 1, 2, 3, 4, 5];
const EASY = Object.fromEntries([0, 2, 3, 4, 5].map((seat) => [seat, { tenths: 5 }]));
type Choice = { tenths?: number; turn?: Turn };

/** A game where seat 1 has this errand. */
const start = (id: ErrandId, walking = false) => {
  const [first, ...others] = ([1, 2, 3, 4, 5, 6, 7, 8] as ErrandId[]).filter((one) => one !== id);
  return newTrip({
    seed: 7,
    light: 1,
    balance: walking ? balances.walking : balances.quick,
    schedule: walking ? Array.from({ length: 10 }, (_, i) => (i + 1) * 10) : null,
    players: (['bramble', 'pip', 'otto', 'magda', 'rufus', 'juno'] as const).map((shoe) => ({ name: shoe, shoe, bot: false })),
    mole: 0,
    errands: [first!, id, ...others.slice(0, 4)],
  });
};
const act = (trip: Trip, ...actions: Action[]) => settle(actions.reduce((now, action) => apply(now, action, 0), trip), 0);
/** Nobody says anything at Table Talk. */
const inSilence = (trip: Trip) => (trip.phase === 'talk' ? act(trip, ...SEATS.map((seat): Action => ({ type: 'done', seat }))) : trip);
/** Anyone not mentioned goes for the goal and stays. */
const day = (trip: Trip, choices: Record<Seat, Choice> = {}) =>
  inSilence(act(trip, ...SEATS.flatMap((seat): Action[] => {
    const { tenths = 10, turn } = choices[seat] ?? {};
    return [{ type: 'pace', seat, tenths }, ...(turn ? [{ type: 'turn', seat, turn } as const] : []), { type: 'done', seat }];
  })));
const night = (trip: Trip, picks: Record<Seat, Seat> = {}) =>
  act(trip, ...SEATS.flatMap((seat): Action[] => [...(seat in picks ? [{ type: 'suspect', seat, who: picks[seat]! } as const] : []), { type: 'done', seat }]));
const both = (trip: Trip, choices: Record<Seat, Choice> = {}, picks: Record<Seat, Seat> = {}) => night(day(trip, choices), picks);
const mine = (trip: Trip) => viewFor(trip, 1).you.errand!;
const short = (trip: Trip) => {
  const { status, daysLeft, chances, soFar } = mine(trip);
  return [status, daysLeft, chances, soFar.map((one) => `${one.day}:${one.who}`).join(' ')];
};

test('the days left are the same for every errand, so a button that shows them says nothing about yours', () => {
  for (const id of [1, 2, 3, 4, 5, 6, 7, 8] as ErrandId[]) {
    let trip = start(id);
    assert.equal(viewFor(trip, 1).you.errand, null);
    const seen: number[] = [];
    for (let i = 1; i <= 4; i++) {
      trip = day(trip);
      seen.push(mine(trip).daysLeft);
      trip = night(trip);
      seen.push(mine(trip).daysLeft);
    }
    assert.deepEqual(seen, [3, 3, 2, 2, 1, 1, 0, 0], `errand ${id}`);
  }
});

test('errands 1, 2, 7 and 8: not done yet, and the days they can still happen on', () => {
  for (const id of [1, 2, 7, 8] as ErrandId[]) {
    const trip = both(both(start(id)));
    assert.deepEqual(short(trip), ['open', 2, 2, ''], `errand ${id}`);
  }
});

test('errands 3 and 6: mornings and nights left, and none after the morning of day 4', () => {
  for (const id of [3, 6] as ErrandId[]) {
    let trip = start(id);
    const seen: unknown[] = [];
    for (let i = 1; i <= 4; i++) {
      trip = day(trip);
      seen.push([mine(trip).status, mine(trip).chances]);
      trip = night(trip);
      if (i < 4) seen.push([mine(trip).status, mine(trip).chances]);
    }
    assert.deepEqual(seen, [['open', 3], ['open', 2], ['open', 2], ['open', 1], ['open', 1], ['blocked', 0], ['missed', 0]], `errand ${id}`);
  }
});

test('errand 4: the nights done and whom not to pick again', () => {
  let trip = day(start(4));
  assert.deepEqual(short(trip), ['open', 3, 3, '']);
  trip = night(trip, { 1: 2 });
  assert.deepEqual(short(trip), ['open', 3, 2, '1:2']);
  trip = both(trip, {}, { 1: 3 });
  assert.deepEqual(short(trip), ['open', 2, 1, '1:2 2:3']);
  trip = both(trip, {}, { 1: 4 });
  assert.deepEqual(short(trip), ['done', 1, 0, '1:2 2:3 3:4']);
});

test('errand 4: a missed or repeated pick makes it impossible the next morning', () => {
  assert.equal(mine(night(day(start(4)))).status, 'blocked');
  const one = night(day(start(4)), { 1: 2 });
  assert.equal(mine(both(one, {}, { 1: 2 })).status, 'blocked');
  // A skipped night keeps the last pick, which repeats it.
  assert.equal(mine(both(one)).status, 'blocked');
  // Tonight's pick can still be changed, so nothing is certain yet.
  assert.equal(mine(apply(day(one), { type: 'suspect', seat: 1, who: 2 }, 0)).status, 'open');
});

test('errand 5: whom you have followed, but nobody from day 1', () => {
  let trip = both(start(5), { 1: { turn: slip(2) } });
  assert.deepEqual(short(trip), ['open', 3, 3, '']);
  trip = both(trip, { 1: { tenths: 20, turn: slip(3, 4) } });
  assert.deepEqual(short(trip), ['open', 2, 2, '2:3 2:4']);
  trip = both(trip, { 1: { turn: slip(2) } });
  assert.deepEqual(short(trip), ['open', 1, 1, '2:3 2:4 3:2']);
  assert.deepEqual(short(day(trip, { 1: { turn: slip(4) } })), ['done', 0, 0, '2:3 2:4 3:2 4:4']);
});

test('errand 5: impossible on day 4 with nobody followed since day 2', () => {
  const trip = both(both(both(start(5), { 1: { turn: slip(2) } })));
  assert.deepEqual(short(trip), ['blocked', 1, 1, '']);
});

test('quick games: impossible once there is too little energy for it', () => {
  /** The morning of day 4, after going this far on days 1 to 3. */
  const after = (id: ErrandId, ...days: number[]) => mine(days.reduce((now, tenths) => both(now, { 1: { tenths } }), start(id))).status;
  const all = (...days: number[]) => ([1, 2, 7, 8] as ErrandId[]).map((id) => after(id, ...days));
  assert.deepEqual(all(20, 20, 10), ['open', 'open', 'open', 'open']);
  assert.deepEqual(all(20, 20, 20), ['open', 'open', 'open', 'blocked']);
  // No day can use more than 2, so running out before day 4 takes a smaller balance.
  const none = (id: ErrandId) => mine(both(both({ ...start(id), balance: { ...balances.quick, energy: 2 }, seats: start(id).seats.map((one) => ({ ...one, energy: 2 })) }, { 1: { tenths: 20 } }), { 1: { tenths: 5 }, ...EASY })).status;
  assert.deepEqual(([1, 2, 5, 7, 8] as ErrandId[]).map(none), ['blocked', 'blocked', 'blocked', 'open', 'blocked']);
});

test('done, then used, and never ended', () => {
  const lie = { 1: { turn: { ...slip(2), alibi: 'stay' as const } } };
  let trip = both(both(start(1)), lie);
  assert.deepEqual([mine(trip).status, mine(trip).ended], ['done', false]);
  trip = both(trip, { 1: { tenths: 20 } });
  assert.deepEqual([mine(trip).status, mine(day(trip)).status], ['used', 'used']);
});

test('time is up at the day 4 Headline', () => {
  const trip = both(both(both(start(1))));
  assert.deepEqual([mine(trip).status, mine(trip).ended], ['open', false]);
  assert.deepEqual([mine(day(trip)).status, mine(day(trip)).ended], ['missed', true]);
});

test('walking trips have no energy to run out of', () => {
  assert.equal(mine(settle(start(8, true), 60)).status, 'open');
  assert.equal(mine(settle(start(8, true), 70)).status, 'missed');
});

/** Seat `me` does all it can from here for its errand, and everyone else helps. */
function tryHard(trip: Trip, me: Seat): Trip {
  let now = trip;
  while (now.phase !== 'over' && viewFor(now, me).you.errand!.status === 'open') {
    const { you } = viewFor(now, me);
    const { errand, soFar, chances } = you.errand!;
    const others = SEATS.filter((seat) => seat !== me);
    const actions = SEATS.flatMap((seat): Action[] => {
      const done: Action = { type: 'done', seat };
      const energy = now.seats[seat]!.energy!;
      if (now.phase === 'talk') return [done];
      if (now.phase === 'night') {
        const fresh = others.find((who) => !soFar.some((one) => one.who === who))!;
        const target = errand === 3 ? me : others[0]!;
        const who = seat === me ? (errand === 4 ? fresh : others[0]!) : target === seat ? others[1]! : target;
        return [{ type: 'suspect', seat, who }, done];
      }
      if (seat !== me) return energy && errand === 7 ? [{ type: 'pace', seat, tenths: 10 }, { type: 'turn', seat, turn: slip(me) }, done] : [{ type: 'pace', seat, tenths: 5 }, done];
      const tenths = errand === 8 ? 20 : errand === 7 || !energy ? 5 : 10;
      const turn: Turn | null = errand === 1 ? { ...slip(others[0]!), alibi: 'stay' } : errand === 2 ? { ...STAY, alibi: 'slip' } : errand === 5 ? slip(soFar[0]?.who ?? others[0]!) : errand === 8 ? slip(others[0]!) : null;
      return [{ type: 'pace', seat, tenths }, ...(turn && tenths > 5 ? [{ type: 'turn', seat, turn } as const] : []), done];
    });
    assert.ok(chances > 0);
    now = act(now, ...actions);
  }
  return now;
}

test('"can\'t be finished" is never wrong, and never late', () => {
  const seen = new Map<string, number>();
  for (let seed = 0; seed < GAMES; seed++) {
    const { trip, moments } = mixedGame(seed);
    // Whenever a new part begins.
    for (const now of moments.filter(({ seats, history, phase, day, said }) => history.length && phase !== 'over' && !(phase === 'talk' && said!.some(({ night }) => night === day)) && seats.every(({ done, tenths }) => !done && tenths === null))) {
      for (const seat of SEATS) {
        const { errand, status } = viewFor(now, seat).you.errand!;
        const key = `${status} ${errand}`;
        seen.set(key, (seen.get(key) ?? 0) + 1);
        if (status === 'blocked' || status === 'missed') assert.equal(trip.seats[seat]!.errandDone, null, `game ${seed}, seat ${seat}, ${key}`);
        // It could need others with energy to follow you, which you can't know.
        if (status === 'open' && !(errand === 7 && SEATS.some((i) => i !== seat && !now.seats[i]!.energy))) {
          assert.match(viewFor(tryHard(now, seat), seat).you.errand!.status, /done|used/, `game ${seed}, day ${now.day}, ${now.phase}, seat ${seat}, ${key}`);
        }
      }
    }
  }
  // Three days can't use up 7 energy, so errands 1, 2 and 7 always stay possible until time is up.
  for (const errand of [1, 2, 3, 4, 5, 6, 7, 8]) for (const status of ['open', 'done', 'used', 'missed', ...([1, 2, 7].includes(errand) ? [] : ['blocked'])]) assert.ok(seen.get(`${status} ${errand}`), `never saw ${status} ${errand}`);
});
