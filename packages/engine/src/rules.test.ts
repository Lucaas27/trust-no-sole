import assert from 'node:assert/strict';
import { test } from 'node:test';

import { apply, balances, costOf, energyAfter, kmAdded, newTrip, RuleError, settle, viewFor } from './index.ts';
import type { Action, ErrandId, Row, Seat, Trip, Turn } from './index.ts';

const STAY: Turn = { move: 'stay', follow: [], alibi: 'stay', row: 'nothing', trail: null, free: false };
const slip = (follow: Seat[], more: Partial<Turn> = {}): Turn => ({ ...STAY, move: 'slip', alibi: 'slip', follow, ...more });

const SHOES = ['bramble', 'pip', 'otto', 'magda', 'rufus', 'juno', 'stan', 'duchess'] as const;
/** Seat 0 is the mole unless told otherwise. Errands go by seat: 1, 2, 3 and so on. */
const start = ({ mole = 0, errands = [1, 2, 3, 4, 5, 6] as ErrandId[], players = 6, walking = false, balance = walking ? balances.walking : balances.quick } = {}) =>
  newTrip({
    seed: 7,
    light: 1,
    balance,
    schedule: walking ? Array.from({ length: 10 }, (_, i) => (i + 1) * 10) : null,
    players: SHOES.slice(0, players).map((shoe) => ({ name: shoe, shoe, bot: false })),
    mole,
    errands: errands.slice(0, players),
  });
const act = (trip: Trip, ...actions: Action[]) => actions.reduce((now, action) => apply(now, action, 0), trip);
const everyone = (trip: Trip) => trip.players.map((_, seat) => seat);
type Choice = { tenths?: number; turn?: Turn };
/** Nobody says anything at Table Talk. talk.test.ts has the rest. */
const inSilence = (trip: Trip) => (trip.phase === 'talk' ? settle(act(trip, ...everyone(trip).map((seat): Action => ({ type: 'done', seat }))), 0) : trip);
/** Plays a day. Anyone not mentioned goes for the goal and stays. */
const playDay = (trip: Trip, choices: Record<Seat, Choice> = {}) =>
  inSilence(settle(everyone(trip).reduce((now, seat) => {
    const { tenths = 10, turn } = choices[seat] ?? {};
    return act(now, { type: 'pace', seat, tenths }, ...(turn ? [{ type: 'turn', seat, turn } as const] : []), { type: 'done', seat });
  }, trip), 0));
const playNight = (trip: Trip, picks: Record<Seat, Seat> = {}) =>
  settle(everyone(trip).reduce((now, seat) => act(now, ...(seat in picks ? [{ type: 'suspect', seat, who: picks[seat]! } as const] : []), { type: 'done', seat }), trip), 0);
const playVote = (trip: Trip, votes: Record<Seat, Seat> = {}) =>
  settle(everyone(trip).reduce((now, seat) => act(now, ...(seat in votes ? [{ type: 'vote', seat, who: votes[seat]! } as const] : []), { type: 'done', seat }), trip), 0);
const dayAndNight = (trip: Trip, choices: Record<Seat, Choice> = {}, picks: Record<Seat, Seat> = {}) => playNight(playDay(trip, choices), picks);
const refuses = (code: string, run: () => unknown) => assert.throws(run, (error) => error instanceof RuleError && error.code === code);

test('the worked day in GAMEPLAY.md: 500 km covered, three quarters destroyed', () => {
  const trip = playDay(start(), {
    0: { turn: slip([1], { row: 'sabotage' }) },
    1: { tenths: 20 },
    5: { tenths: 5 },
  });
  const [day] = viewFor(trip, 3).days;
  assert.deepEqual([day!.covered, day!.lost, day!.left, day!.sabotage], [500, 370, 1670, 'half']);
});

test('a goal is worth less in a bigger group, and distances round to tens', () => {
  for (const [players, all] of [[4, 480], [5, 480], [6, 480], [7, 480], [8, 480]] as const) {
    assert.equal(viewFor(playDay(start({ players })), 0).days[0]!.covered, all);
  }
  // Seven players, one easy day: 6.5 x 68.57 = 445.7. Eight: 7.5 x 60 = 450. Five: 4.5 x 96 = 432.
  assert.equal(viewFor(playDay(start({ players: 7 }), { 1: { tenths: 5 } }), 0).days[0]!.covered, 450);
  assert.equal(viewFor(playDay(start({ players: 5 }), { 1: { tenths: 5 } }), 0).days[0]!.covered, 430);
});

test('a loss rounds down to tens', () => {
  const struck = (players: number, slow: Seat[]) => {
    const [day] = viewFor(playDay(start({ players }), { 0: { turn: slip([1], { row: 'sabotage' }) }, ...Object.fromEntries(slow.map((seat) => [seat, { tenths: 5 }])) }), 1).days;
    return [day!.covered, day!.lost];
  };
  // 6.75 goals of 60 km is 405, so 410 covered. Three quarters is 307.5, so 300 is lost.
  assert.deepEqual(struck(8, [1, 2]), [410, 300]);
  // 5.75 goals of 80 km is 460. Three quarters is 345, so 340 is lost.
  assert.deepEqual(struck(6, []), [460, 340]);
});

test('a game from before the rules changed keeps half and half, and its Rome', () => {
  const { slipKeeps, strikeTakes, ...rest } = balances.quick;
  assert.deepEqual([slipKeeps, strikeTakes, rest.rome], [75, 75, 1800]);
  const old = { ...rest, rome: 1680 };
  assert.deepEqual([[10, 'slip'], [20, 'slip'], [20, 'stay']].map(([tenths, move]) => kmAdded(old, 6, tenths as number, move as 'stay' | 'slip')), [40, 80, 160]);
  const [day] = viewFor(playDay(start({ balance: old }), { 0: { turn: slip([1], { row: 'sabotage' }) }, 1: { tenths: 20 }, 5: { tenths: 5 } }), 3).days;
  assert.deepEqual([day!.covered, day!.lost, day!.left], [480, 240, 1440]);
});

test('an extra-mile sabotage destroys the whole day, and earlier days are safe', () => {
  const trip = playDay(dayAndNight(start()), { 0: { tenths: 20, turn: slip([1, 2], { row: 'sabotage' }) } });
  const view = viewFor(trip, 1);
  assert.equal(view.days[1]!.sabotage, 'all');
  assert.equal(view.days[1]!.lost, view.days[1]!.covered);
  assert.equal(view.left, 1800 - 480);
});

test('a False Trail fools everyone but the mole', () => {
  const trip = playDay(start(), { 0: { tenths: 20, turn: slip([2, 3], { row: 'falseTrail', trail: 2 }) }, 1: { turn: slip([2]) } });
  assert.deepEqual(viewFor(trip, 1).you.days[0]!.saw, [{ who: 2, saw: 'slip' }]);
  assert.deepEqual(viewFor(trip, 0).you.days[0]!.saw, [{ who: 2, saw: 'stay' }, { who: 3, saw: 'stay' }]);
  assert.equal(viewFor(trip, 0).you.bag!.falseTrail, 0);
});

test('a Cover Story hides the mole, and the mole is told it worked', () => {
  const trip = playDay(start(), { 0: { turn: slip([2], { row: 'coverStory', alibi: 'stay' }) }, 1: { turn: slip([0]) } });
  assert.deepEqual(viewFor(trip, 1).you.days[0]!.saw, [{ who: 0, saw: 'stay' }]);
  const mine = viewFor(trip, 0).you;
  assert.deepEqual([mine.days[0]!.followed, mine.days[0]!.covered, mine.bag], [true, true, { sabotage: 2, falseTrail: 1, coverStory: 0 }]);
});

test('a False Trail with nobody chosen keeps the trail and still sabotages', () => {
  const trip = playDay(start(), { 0: { turn: slip([2], { row: 'falseTrail' }) } });
  assert.deepEqual(viewFor(trip, 0).you.bag, { sabotage: 2, falseTrail: 1, coverStory: 1 });
  assert.equal(viewFor(trip, 1).days[0]!.sabotage, 'half');
});

test('a mole who stays makes no sabotage, uses nothing up and is told so privately', () => {
  const trip = playDay(start(), { 0: { turn: { ...STAY, row: 'coverStory' } } });
  const mine = viewFor(trip, 0).you;
  assert.equal(mine.days[0]!.noSabotage, 'coverStory');
  assert.deepEqual(mine.bag, balances.quick.bag);
  assert.equal(viewFor(trip, 1).days[0]!.sabotage, 'none');
  assert.equal(viewFor(trip, 1).you.days[0]!.noSabotage, null);
});

test('you are told what you added each day, and nobody else is', () => {
  const trip = playDay(start(), { 1: { tenths: 20, turn: slip([2, 3]) }, 2: { tenths: 20 }, 3: { tenths: 5 } });
  assert.deepEqual([0, 1, 2, 3].map((seat) => viewFor(trip, seat).you.days[0]!.km), [80, 120, 160, 40]);
});

test("an innocent's row does nothing: older saves hold guesses", () => {
  const trip = playDay(start(), { 1: { tenths: 20, turn: slip([2], { row: 'sabotage' }) } });
  assert.equal(viewFor(trip, 0).days[0]!.sabotage, 'none');
  assert.equal(viewFor(trip, 1).you.days[0]!.noSabotage, null);
  assert.equal(viewFor(trip, 1).you.bag, null);
});

test('the mole cannot choose what is no longer in the bag', () => {
  let trip = start();
  const mole = (row: Row) => ({ 0: { turn: slip([1], { row, trail: row === 'falseTrail' ? 2 : null }) } });
  trip = dayAndNight(trip, mole('falseTrail'));
  trip = act(trip, { type: 'pace', seat: 0, tenths: 10 });
  refuses('none-left', () => act(trip, { type: 'turn', seat: 0, turn: slip([1], { row: 'falseTrail', trail: 2 }) }));
  trip = dayAndNight(trip, mole('sabotage'));
  trip = dayAndNight(trip, mole('sabotage'));
  trip = act(trip, { type: 'pace', seat: 0, tenths: 10 });
  refuses('none-left', () => act(trip, { type: 'turn', seat: 0, turn: slip([1], { row: 'sabotage' }) }));
  refuses('none-left', () => act(trip, { type: 'turn', seat: 0, turn: slip([1], { row: 'coverStory' }) }));
  act(trip, { type: 'pace', seat: 1, tenths: 10 }, { type: 'turn', seat: 1, turn: slip([2], { row: 'coverStory' }) });
});

test('energy: seven for five days, and never more than you have', () => {
  let trip = start();
  for (const left of [7, 5, 3]) {
    assert.equal(viewFor(trip, 1).you.energy, left);
    trip = dayAndNight(trip, { 1: { tenths: 20 } });
  }
  refuses('no-energy', () => act(trip, { type: 'pace', seat: 1, tenths: 20 }));
  trip = dayAndNight(trip, { 1: { tenths: 10 } });
  refuses('no-energy', () => act(trip, { type: 'pace', seat: 1, tenths: 10 }));
  assert.equal(viewFor(playDay(trip, { 1: { tenths: 5 } }), 1).you.energy, 0);
});

test('what a pace leaves, as in the table in GAMEPLAY.md', () => {
  const quick = balances.quick;
  assert.deepEqual(energyAfter(quick, 5, 3, 10), { left: 4, daysAfter: 2, easyDays: 0, most: 4, wasted: 0 });
  assert.deepEqual(energyAfter(quick, 3, 3, 20), { left: 1, daysAfter: 2, easyDays: 1, most: 4, wasted: 0 });
  assert.deepEqual(energyAfter(quick, 7, 2, 5), { left: 7, daysAfter: 3, easyDays: 0, most: 6, wasted: 1 });
  assert.deepEqual(energyAfter(quick, 2, 5, 10), { left: 1, daysAfter: 0, easyDays: 0, most: 0, wasted: 1 });
  assert.equal(energyAfter(quick, 1, 2, 20), null);
});

test('what a choice adds, in whole kilometres', () => {
  const added = (players: number) => ([[10, 'stay'], [10, 'slip'], [20, 'stay'], [20, 'slip'], [5, 'stay']] as const).map(([tenths, move]) => kmAdded(balances.quick, players, tenths, move));
  assert.deepEqual(added(6), [80, 60, 160, 120, 40]);
  assert.deepEqual(added(7), [69, 51, 137, 103, 34]);
  assert.deepEqual(added(5), [96, 72, 192, 144, 48]);
});

test('a slower pace takes away the second pick, and an easy one the whole turn', () => {
  let trip = act(start(), { type: 'pace', seat: 1, tenths: 20 }, { type: 'turn', seat: 1, turn: slip([2, 3], { alibi: 'stay' }) });
  trip = act(trip, { type: 'pace', seat: 1, tenths: 10 });
  assert.deepEqual(viewFor(trip, 1).you.turn, slip([2], { alibi: 'stay' }));
  trip = act(trip, { type: 'pace', seat: 1, tenths: 5 });
  assert.equal(viewFor(trip, 1).you.turn, null);
  assert.equal(viewFor(act(trip, { type: 'pace', seat: 1, tenths: 10 }), 1).you.turn, null);
  trip = act(trip, { type: 'pace', seat: 1, tenths: 20 }, { type: 'turn', seat: 1, turn: slip([2, 3], { row: 'falseTrail', trail: 4 }) }, { type: 'pace', seat: 1, tenths: 5 });
  assert.equal(viewFor(trip, 1).you.turn, null);
});

test('an easy day has no turn, whoever you are', () => {
  for (const seat of [0, 1]) {
    for (const turn of [slip([2]), STAY, { ...STAY, alibi: 'slip' }, { ...STAY, free: true }, { ...STAY, row: 'sabotage' }] as Turn[]) refuses('no-turn', () => act(start(), { type: 'pace', seat, tenths: 5 }, { type: 'turn', seat, turn }));
  }
});

test('turns that make no sense are refused', () => {
  const trip = act(start(), { type: 'pace', seat: 1, tenths: 10 });
  const turn = (value: Turn) => () => act(trip, { type: 'turn', seat: 1, turn: value });
  refuses('bad-pick', turn(slip([])));
  refuses('bad-pick', turn(slip([1])));
  refuses('bad-pick', turn(slip([9])));
  refuses('bad-pick', turn(slip([2, 3])));
  refuses('bad-pick', turn({ ...STAY, follow: [2] }));
  refuses('bad-pick', turn(slip([2], { row: 'falseTrail', trail: 1 })));
  for (const odd of [{ move: 'x' }, { alibi: 'x' }, { row: 'x' }]) refuses('bad-pick', turn({ ...STAY, ...odd } as Turn));
  refuses('no-free-mile', turn({ ...STAY, free: true }));
  refuses('no-turn', () => act(start(), { type: 'turn', seat: 1, turn: STAY }));
  refuses('no-pace', () => act(start(), { type: 'done', seat: 1 }));
  refuses('no-pace', () => act(start(), { type: 'pace', seat: 1, tenths: 15 }));
  refuses('not-now', () => act(trip, { type: 'vote', seat: 1, who: 2 }));
  refuses('not-now', () => act(trip, { type: 'suspect', seat: 1, who: 2 }));
  refuses('not-now', () => act(trip, { type: 'done', seat: 1 }, { type: 'pace', seat: 1, tenths: 20 }));
  refuses('no-seat', () => act(trip, { type: 'pace', seat: 6, tenths: 10 }));
  refuses('bad-pick', () => act(playDay(trip), { type: 'suspect', seat: 1, who: 1 }));
});

test('the errand appears after the first Headline', () => {
  const trip = start();
  assert.equal(viewFor(trip, 1).you.errand, null);
  const { errand: id, doneOn, ended } = viewFor(playDay(trip), 1).you.errand!;
  assert.deepEqual([id, doneOn, ended], [2, null, false]);
});

test("an unfinished errand ends at the day 4 Headline", () => {
  const trip = [1, 2, 3].reduce((now) => dayAndNight(now), start());
  assert.equal(viewFor(trip, 1).you.errand!.ended, false);
  assert.equal(viewFor(playDay(trip), 1).you.errand!.ended, true);
  assert.equal(viewFor(playDay(trip, { 1: { turn: { ...STAY, alibi: 'slip' } } }), 1).you.errand!.ended, false);
});

/** Plays days 1 to 4 and says when seat 1 finished an errand. */
const errand = (id: ErrandId, days: { choices?: Record<Seat, Choice>; picks?: Record<Seat, Seat> }[]) => {
  const others = ([1, 2, 3, 4, 5, 6, 7, 8] as ErrandId[]).filter((other) => other !== id);
  let trip = start({ errands: [others[0]!, id, ...others.slice(1, 5)] });
  for (let day = 0; day < 4; day++) trip = dayAndNight(trip, days[day]?.choices, days[day]?.picks);
  return viewFor(trip, 1).you.errand!.doneOn;
};
const LIE = { choices: { 1: { turn: slip([2], { alibi: 'stay' as const }) } } };

test('errand 1: slip away and say you stayed, but not before it was given', () => {
  assert.equal(errand(1, [LIE]), null);
  assert.equal(errand(1, [{}, LIE]), 2);
  assert.equal(errand(1, [{}, {}, {}, LIE]), 4);
});
test('errand 2: stay and say you slipped away', () => assert.equal(errand(2, [{}, {}, { choices: { 1: { turn: { ...STAY, alibi: 'slip' } } } }]), 3));
test('errand 3: top suspect one morning, ties included, by the day 4 Headline', () => {
  assert.equal(errand(3, [{ picks: { 0: 1, 2: 3 } }]), 1);
  assert.equal(errand(3, [{ picks: { 0: 1, 2: 3, 4: 3 } }]), null);
  assert.equal(errand(3, [{}, {}, {}, { picks: { 0: 1 } }]), null);
  assert.equal(errand(3, [{}]), null);
});
test('an errand settled by the morning is not announced as if the Headline had finished it', () => {
  const trip = dayAndNight(start({ errands: [1, 3, 2, 4, 5, 6] }), {}, { 0: 1 });
  const { errand: mine, free, days } = viewFor(trip, 1).you;
  assert.deepEqual([mine!.doneOn, free, days[0]!.errandDone], [1, true, false]);
});
test('errand 4: a different suspect on each of the first three nights', () => {
  assert.equal(errand(4, [{ picks: { 1: 2 } }, { picks: { 1: 3 } }, { picks: { 1: 4 } }]), 3);
  assert.equal(errand(4, [{ picks: { 1: 2 } }, { picks: { 1: 3 } }, { picks: { 1: 2 } }]), null);
  assert.equal(errand(4, [{ picks: { 1: 2 } }, { picks: { 1: 3 } }, {}, { picks: { 1: 4 } }]), null);
});
test('errand 5: follow the same person twice', () => {
  const follow = { choices: { 1: { turn: slip([2]) } } };
  assert.equal(errand(5, [{}, follow, {}, follow]), 4);
  assert.equal(errand(5, [follow, follow]), null);
});
test('errand 6: suspect the same person as two others', () => {
  assert.equal(errand(6, [{ picks: { 1: 2, 3: 2 } }, { picks: { 4: 2 } }]), 2);
  assert.equal(errand(6, [{ picks: { 1: 2, 3: 2 } }]), null);
});
test('errand 7: be followed on a day you stayed', () => {
  assert.equal(errand(7, [{}, { choices: { 3: { turn: slip([1]) } } }]), 2);
  assert.equal(errand(7, [{}, { choices: { 3: { turn: slip([1]) }, 1: { turn: slip([3]) } } }]), null);
});
test('errand 8: the extra mile on a day you slip away', () => assert.equal(errand(8, [{}, { choices: { 1: { tenths: 20, turn: slip([2]) } } }]), 2));

/** Seat 1 finishes errand 1 on day 2, after going this far on days 1 and 2. It's the morning of day 3. */
const rewarded = (first = 10, second = 10) => dayAndNight(dayAndNight(start({ errands: [2, 1, 3, 4, 5, 6] }), { 1: { tenths: first } }), { 1: { ...LIE.choices[1], tenths: second } });
const you = (trip: Trip) => viewFor(trip, 1).you;

test('quick games: after your errand, the next Extra mile costs 1 energy, once and by itself', () => {
  let trip = playDay(dayAndNight(start({ errands: [2, 1, 3, 4, 5, 6] })), LIE.choices);
  assert.deepEqual([you(trip).free, you(trip).days[1]!.errandDone], [true, true]);
  trip = playNight(trip);
  assert.deepEqual([you(trip).energy, you(trip).free], [5, true]);
  trip = dayAndNight(trip, { 1: { tenths: 20, turn: slip([2, 3]) } });
  assert.deepEqual([you(trip).energy, you(trip).free], [4, false]);
  assert.equal(you(dayAndNight(trip, { 1: { tenths: 20, turn: slip([2, 3]) } })).energy, 2);
});

test('quick games: the reward waits through Easy and Goal days', () => {
  const trip = dayAndNight(dayAndNight(rewarded()), { 1: { tenths: 5 } });
  assert.deepEqual([you(trip).energy, you(trip).free], [4, true]);
  assert.deepEqual([you(playDay(trip, { 1: { tenths: 20 } })).energy, you(playDay(trip, { 1: { tenths: 20 } })).free], [3, false]);
});

test('quick games: the reward allows an Extra mile with exactly 1 energy left, and never with none', () => {
  const last = dayAndNight(dayAndNight(rewarded(20, 20)));
  assert.deepEqual([you(last).energy, you(last).free], [1, true]);
  assert.equal(you(playDay(last, { 1: { tenths: 20 } })).energy, 0);
  // Without the reward it takes 2.
  const plain = [20, 20, 10, 10].reduce((now, tenths) => dayAndNight(now, { 2: { tenths } }), start());
  refuses('no-energy', () => act(plain, { type: 'pace', seat: 2, tenths: 20 }));
  const spent = [20, 20, 20, 10].reduce((now, tenths, i) => dayAndNight(now, { 1: { tenths, turn: i === 3 ? slip([2], { alibi: 'stay' }) : undefined } }), start({ errands: [2, 1, 3, 4, 5, 6] }));
  assert.deepEqual([you(spent).energy, you(spent).errand!.doneOn, you(spent).free], [0, 4, false]);
  refuses('no-energy', () => act(spent, { type: 'pace', seat: 1, tenths: 20 }));
});

test('quick games: a rewarded Extra mile is worth as much as a full one', () => {
  const trip = rewarded();
  const day = (now: Trip) => viewFor(now, 1).days[2]!;
  assert.equal(day(playDay(trip, { 1: { tenths: 20 } })).covered, 560);
  const away = playDay(trip, { 1: { tenths: 20, turn: slip([2, 3]) } });
  assert.deepEqual([day(away).covered, you(away).days[2]!.saw.length], [520, 2]);
  const mole = start({ mole: 1, errands: [2, 1, 3, 4, 5, 6] });
  const ready = dayAndNight(dayAndNight(mole), LIE.choices);
  assert.equal(day(playDay(ready, { 1: { tenths: 20, turn: slip([2, 3], { row: 'sabotage' }) } })).sabotage, 'all');
});

test('quick games: changing your mind before the Headline keeps the reward', () => {
  const trip = act(rewarded(), { type: 'pace', seat: 1, tenths: 20 }, { type: 'pace', seat: 1, tenths: 10 });
  assert.deepEqual([you(trip).free, you(playDay(trip)).free, you(playDay(trip)).energy], [true, true, 4]);
});

test('what a pace leaves with the reward: it costs 1, and only 1 is saved for later', () => {
  const quick = balances.quick;
  assert.equal(costOf(20, true), 1);
  assert.deepEqual([costOf(20), costOf(10, true), costOf(5, true)], [2, 1, 0]);
  assert.deepEqual(energyAfter(quick, 3, 3, 20, true), { left: 2, daysAfter: 2, easyDays: 0, most: 4, wasted: 0 });
  assert.deepEqual(energyAfter(quick, 5, 3, 10, true), { left: 4, daysAfter: 2, easyDays: 0, most: 3, wasted: 1 });
  assert.deepEqual(energyAfter(quick, 1, 5, 20, true), { left: 0, daysAfter: 0, easyDays: 0, most: 0, wasted: 0 });
  assert.deepEqual(energyAfter(quick, 1, 5, 5, true), { left: 1, daysAfter: 0, easyDays: 0, most: 0, wasted: 1 });
  assert.equal(energyAfter(quick, 0, 5, 20, true), null);
});

test('walking: a free extra mile is still chosen, from the day after, once, on a goal day', () => {
  let trip = start({ walking: true, errands: [2, 1, 3, 4, 5, 6] });
  const walk = (tenths: number, turn?: Turn) => (trip = act(trip, { type: 'pace', seat: 1, tenths }, ...(turn ? [{ type: 'turn', seat: 1, turn } as const] : [])));
  const to = (now: number) => (trip = settle(trip, now));
  to(20);
  refuses('no-free-mile', () => apply(trip, { type: 'turn', seat: 1, turn: { ...STAY, free: true } }, 20));
  trip = apply(apply(trip, { type: 'pace', seat: 1, tenths: 10 }, 20), { type: 'turn', seat: 1, turn: slip([2], { alibi: 'stay' }) }, 20);
  to(40);
  assert.equal(you(trip).free, true);
  walk(20, slip([2, 3]));
  assert.equal(you(settle(trip, 50)).free, true, 'going the extra mile by yourself keeps it');
  walk(10, slip([2, 3], { free: true }));
  const used = you(settle(trip, 50));
  assert.deepEqual([used.free, used.days[2]!.saw.length], [false, 2]);
});

test('suspicions show as totals the next morning, and a skipped night keeps the last pick', () => {
  let trip = playDay(start());
  trip = act(trip, { type: 'suspect', seat: 1, who: 2 }, { type: 'suspect', seat: 1, who: 3 });
  assert.equal(viewFor(trip, 1).you.suspect, 3);
  assert.equal(viewFor(trip, 2).days[0]!.suspected, null);
  trip = playNight(trip);
  assert.deepEqual(viewFor(trip, 2).days[0]!.suspected, [0, 0, 0, 1, 0, 0]);
  assert.deepEqual(viewFor(dayAndNight(trip), 2).days[1]!.suspected, [0, 0, 0, 1, 0, 0]);
});

const toLastDay = (trip: Trip, choices: Record<Seat, Choice> = {}) => [1, 2, 3, 4].reduce((now) => dayAndNight(now, choices), trip);

test('the Last Headline hides the distance, and how much was lost', () => {
  const trip = playDay(toLastDay(start()), { 0: { turn: slip([1], { row: 'sabotage' }) } });
  const view = viewFor(trip, 1);
  assert.equal(view.phase, 'vote');
  assert.deepEqual([view.days[4]!.covered, view.days[4]!.lost, view.days[4]!.left, view.days[4]!.sabotage], [null, null, null, 'hidden']);
  assert.equal(view.ending, null);
});

test('the four endings', () => {
  const easy = Object.fromEntries([0, 1, 2, 3, 4, 5].map((seat) => [seat, { tenths: 5 }]));
  const near = playDay(toLastDay(start()));
  const far = playDay(toLastDay(start(), easy));
  const result = (trip: Trip, votes: Record<Seat, Seat>) => {
    const { result: how, named, spare } = viewFor(playVote(trip, votes), 1).ending!;
    return [how, named, spare];
  };
  assert.deepEqual(result(near, { 1: 0, 2: 0, 0: 3 }), ['perfect', 0, 600]);
  assert.deepEqual(result(near, { 1: 0, 0: 3 }), ['rome', null, 600]);
  assert.deepEqual(result(far, { 1: 0 }), ['named', 0, -360]);
  assert.deepEqual(result(far, { 1: 3 }), ['mole', 3, -360]);
  assert.deepEqual(result(far, {}), ['mole', null, -360]);
});

test('a missed vote falls back on the last suspect', () => {
  let trip = playNight(playDay(start()), { 1: 0 });
  for (let day = 2; day <= 4; day++) trip = dayAndNight(trip);
  const { votes } = viewFor(playVote(playDay(trip), { 2: 3 }), 1).ending!;
  assert.deepEqual(votes, [null, 0, 3, null, null, null]);
});

test('reaching Rome is permanent', () => {
  let trip = start();
  for (let day = 1; day <= 4; day++) trip = dayAndNight(trip);
  assert.equal(viewFor(trip, 1).left, 0);
  trip = playVote(playDay(trip, { 0: { tenths: 20, turn: slip([1], { row: 'sabotage' }) } }), { 1: 3 });
  assert.deepEqual([viewFor(trip, 1).ending!.result, viewFor(trip, 1).ending!.spare], ['rome', 120]);
});

test('the replay shows lies, tricks and errands', () => {
  let trip = dayAndNight(start(), {
    0: { turn: slip([3], { row: 'falseTrail', trail: 2, alibi: 'stay' }) },
    1: { turn: slip([2], { row: 'coverStory' }) },
  }, { 1: 2 });
  for (let day = 2; day <= 4; day++) trip = dayAndNight(trip);
  const ending = viewFor(playVote(playDay(trip)), 1).ending!;
  assert.deepEqual(ending.replay[0], {
    day: 1,
    strike: { strength: 'half', row: 'falseTrail', trail: 2 },
    players: [
      { move: 'slip', alibi: 'stay', lied: true, follows: [{ who: 3, saw: 'stay', fooled: false }], suspect: null },
      { move: 'slip', alibi: 'slip', lied: false, follows: [{ who: 2, saw: 'slip', fooled: true }], suspect: 2 },
      ...[2, 3, 4, 5].map(() => ({ move: 'stay', alibi: 'stay', lied: false, follows: [], suspect: null })),
    ],
  });
});

test('walking: the plan depends on how far you got', () => {
  const plan = (tenths: number | null, turn: Turn) => {
    let trip = act(start({ walking: true }), { type: 'turn', seat: 0, turn });
    if (tenths !== null) trip = act(trip, { type: 'pace', seat: 0, tenths });
    return viewFor(settle(trip, 10), 0);
  };
  const strike = slip([1, 2], { row: 'coverStory' });
  assert.deepEqual([plan(20, strike).days[0]!.sabotage, plan(20, strike).you.days[0]!.saw.length], ['all', 2]);
  assert.deepEqual([plan(10, strike).days[0]!.sabotage, plan(10, strike).you.days[0]!.saw.length], ['half', 1]);
  for (const missed of [plan(9, strike), plan(null, strike)]) {
    assert.deepEqual([missed.days[0]!.sabotage, missed.days[0]!.slippedAway, missed.days[0]!.lied, missed.days[0]!.alibis[0]], ['none', 0, 0, 'stay']);
    assert.deepEqual([missed.you.bag, missed.you.days[0]!.noSabotage], [balances.walking.bag, null]);
  }
  assert.equal(plan(9, STAY).days[0]!.covered, 70);
});

test('walking: each part ends at its own moment, and settling twice changes nothing', () => {
  const trip = start({ walking: true });
  assert.equal(settle(trip, 9), trip);
  const night = settle(trip, 10);
  assert.deepEqual([night.day, night.phase], [1, 'night']);
  assert.deepEqual(settle(night, 10), night);
  assert.deepEqual([settle(trip, 25).day, settle(trip, 25).phase], [2, 'day']);
  assert.equal(settle(trip, 1000).phase, 'over');
  // An action that arrives after the Headline belongs to the next part, never to the finished day.
  assert.throws(() => apply(trip, { type: 'pace', seat: 0, tenths: 10 }, 10), RuleError);
});

test('nothing is changed in place', () => {
  const freeze = <T>(value: T): T => {
    if (value && typeof value === 'object') Object.values(Object.freeze(value)).forEach(freeze);
    return value;
  };
  let trip = freeze(start());
  for (const seat of everyone(trip)) for (const action of [{ type: 'pace', seat, tenths: 10 }, { type: 'done', seat }] as const) trip = freeze(apply(trip, action, 0));
  assert.equal(settle(trip, 0).phase, 'talk');
});
