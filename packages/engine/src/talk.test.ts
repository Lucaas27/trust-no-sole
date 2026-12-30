import assert from 'node:assert/strict';
import { test } from 'node:test';

import { apply, balances, newTrip, RuleError, settle, viewFor } from './index.ts';
import type { Line, Move, Seat, ShoeId, Trip } from './index.ts';

const SHOES: ShoeId[] = ['otto', 'pip', 'magda', 'rufus', 'juno', 'stan'];
type Plan = { move?: Move; alibi?: Move; follow?: Seat[]; row?: 'sabotage' };

const all = (trip: Trip) => settle(SHOES.reduce((now, _, seat) => apply(now, { type: 'done', seat }, 0), trip), 0);
/** Six players on a Fast day each. Seat 5 is the mole. It stops where this day's talk begins. */
function evening(day: number, plans: Record<number, Plan> = {}): Trip {
  let trip = newTrip({ seed: 1, light: 1, balance: { ...balances.quick, energy: 99 }, schedule: null, mole: 5, players: SHOES.map((shoe, i) => ({ name: shoe, shoe, bot: i > 0 })) });
  for (;;) {
    for (const seat of SHOES.keys()) {
      const { move = 'stay', alibi = move, follow = move === 'slip' ? [(seat + 1) % 6] : [], row = 'nothing' } = (trip.day === day && plans[seat]) || {};
      trip = apply(trip, { type: 'pace', seat, tenths: 20 }, 0);
      trip = apply(trip, { type: 'turn', seat, turn: { move, alibi, follow, row, trail: null, free: false } }, 0);
    }
    trip = all(trip);
    if (trip.day === day) return trip;
    while (trip.phase !== 'day') trip = all(trip);
  }
}
const say = (trip: Trip, seat: Seat, line: Line, to: number | null = null) => apply(trip, { type: 'say', seat, line, to }, 0);
const refused = (code: string, run: () => unknown) => assert.throws(run, (error) => error instanceof RuleError && error.code === code);
const you = (trip: Trip, seat = 0) => viewFor(trip, seat).you;

test('talk comes between the Headline and the suspects, and before the votes on the last night', () => {
  const trip = evening(1);
  assert.deepEqual([trip.phase, trip.day, viewFor(trip, 0).days.length], ['talk', 1, 1]);
  refused('not-now', () => apply(trip, { type: 'suspect', seat: 0, who: 1 }, 0));
  assert.deepEqual([all(trip).phase, all(all(trip)).phase], ['night', 'day']);
  const last = evening(5);
  assert.equal(last.phase, 'talk');
  refused('not-now', () => apply(last, { type: 'vote', seat: 0, who: 1 }, 0));
  assert.deepEqual([all(last).phase, all(all(last)).phase], ['vote', 'over']);
  // The last day's distance stays secret while they talk.
  assert.deepEqual([viewFor(last, 0).days[4]!.covered, viewFor(last, 0).days[4]!.left], [null, null]);
});

test('a walking trip has no talk yet', () => {
  let trip = newTrip({ seed: 1, light: 1, balance: balances.walking, schedule: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], mole: 5, players: SHOES.map((shoe) => ({ name: shoe, shoe, bot: true })) });
  trip = settle(trip, 1);
  assert.equal(trip.phase, 'night');
  refused('not-now', () => say(trip, 0, { type: 'accuse', who: 1 }));
});

test('one statement a night, three on the last, and nothing carries over', () => {
  let trip = evening(2);
  assert.equal(you(trip).sayLeft, 1);
  trip = say(trip, 0, { type: 'accuse', who: 1 });
  assert.equal(you(trip).sayLeft, 0);
  assert.equal(you(trip, 1).sayLeft, 1);
  refused('none-left', () => say(trip, 0, { type: 'trust', who: 2 }));
  assert.equal(you(all(trip)).sayLeft, 0);
  refused('not-now', () => say(all(trip), 0, { type: 'trust', who: 2 }));

  let last = evening(5);
  assert.equal(you(last).sayLeft, 3);
  for (const who of [1, 2, 3]) last = say(last, 0, { type: 'accuse', who });
  assert.equal(you(last).sayLeft, 0);
  refused('none-left', () => say(last, 0, { type: 'accuse', who: 4 }));
});

test('nobody talks once they are done', () => {
  const trip = apply(evening(1), { type: 'done', seat: 0 }, 0);
  assert.equal(you(trip).sayLeft, 0);
  refused('not-now', () => say(trip, 0, { type: 'accuse', who: 1 }));
});

test('everybody sees who said what, on which night and about which day, for the rest of the game', () => {
  let trip = say(evening(3), 0, { type: 'claim', who: 1, day: 2, saw: 'slip' });
  const heard = [{ night: 3, seat: 0, to: null, line: { type: 'claim', who: 1, day: 2, saw: 'slip' } }];
  for (const seat of SHOES.keys()) assert.deepEqual(viewFor(trip, seat).said, heard);
  // Closing the app changes nothing.
  assert.deepEqual(JSON.parse(JSON.stringify(trip)), trip);
  trip = all(all(trip));
  assert.deepEqual(viewFor(trip, 2).said, heard);
});

test('a statement is about somebody else, and a day that has ended', () => {
  const trip = evening(2);
  for (const line of [
    { type: 'accuse', who: 0 },
    { type: 'accuse', who: 6 },
    { type: 'trust', who: 0 },
    { type: 'claim', who: 0, day: 1, saw: 'slip' },
    { type: 'claim', who: 1, day: 0, saw: 'slip' },
    { type: 'claim', who: 1, day: 3, saw: 'slip' },
    { type: 'claim', who: 1, day: 1.5, saw: 'slip' },
    { type: 'claim', who: 1, day: 1, saw: 'ran' },
    { type: 'ask', who: 0, day: 1 },
    { type: 'ask', who: 1, day: 3 },
    { type: 'notMe' },
    { type: 'believe' },
    { type: 'nonsense' },
  ])
    refused('bad-pick', () => say(trip, 0, line as Line));
});

const SAID_STAYED: Plan = { move: 'slip', alibi: 'stay' };
const SAID_SLIPPED: Plan = { move: 'stay', alibi: 'slip' };
const STRUCK = { 5: { move: 'slip', alibi: 'stay', row: 'sabotage' } } as const;
/** What seat 0 can answer after seat 1 says this. */
const answers = (trip: Trip, line: Line) => {
  const { answer } = you(say(trip, 1, line));
  return answer && { lines: answer.lines, spied: answer.spied };
};

test('the answers are the ones in GAMEPLAY.md, section 8', () => {
  const slipped = (day: number): Line => ({ type: 'claim', who: 0, day, saw: 'slip' });
  const stayed = (day: number): Line => ({ type: 'claim', who: 0, day, saw: 'stay' });
  const NOT_TRUE = { type: 'notTrue' };
  const errand = (move: Move) => ({ type: 'errand', move });
  assert.deepEqual(answers(evening(2), slipped(2)), { lines: [NOT_TRUE, errand('slip')], spied: null });
  assert.deepEqual(answers(evening(4, STRUCK), slipped(4)), { lines: [NOT_TRUE, errand('slip'), { type: 'trick' }], spied: null });
  // Nobody had an errand on day 1, and on day 5 time is up.
  assert.deepEqual(answers(evening(1), slipped(1)), { lines: [NOT_TRUE], spied: null });
  assert.deepEqual(answers(evening(5, STRUCK), slipped(5)), { lines: [NOT_TRUE, { type: 'trick' }], spied: null });
  assert.deepEqual(answers(evening(2, { 0: SAID_SLIPPED }), stayed(2)), { lines: [NOT_TRUE, errand('stay')], spied: null });
  assert.deepEqual(answers(evening(2, { 0: SAID_SLIPPED, ...STRUCK }), stayed(2)), { lines: [NOT_TRUE, errand('stay')], spied: null });
  assert.deepEqual(answers(evening(2), { type: 'accuse', who: 0 }), { lines: [{ type: 'notMe' }, { type: 'accuse', who: 1 }], spied: null });
  assert.deepEqual(answers(evening(2), { type: 'ask', who: 0, day: 2 }), { lines: [{ type: 'stayed' }, errand('slip'), { type: 'whyAsk' }], spied: null });
  assert.deepEqual(answers(evening(3), { type: 'ask', who: 0, day: 1 }), { lines: [{ type: 'stayed' }, { type: 'whyAsk' }], spied: null });
  assert.deepEqual(answers(evening(2, { 0: { move: 'slip' } }), { type: 'ask', who: 0, day: 2 }), { lines: [{ type: 'ratherNot' }], spied: 2 });
  // Nothing to answer: it fits what you told everyone, or it isn't about you.
  for (const line of [stayed(2), { type: 'trust', who: 0 }, { type: 'accuse', who: 2 }] as Line[]) assert.equal(answers(evening(2), line), null);
  assert.equal(answers(evening(2, { 0: SAID_SLIPPED }), slipped(2)), null);
});

test('the answers never depend on your role or on what you really did', () => {
  for (const line of [{ type: 'claim', who: 0, day: 2, saw: 'slip' }, { type: 'ask', who: 0, day: 2 }] as Line[]) {
    const trip = evening(2, STRUCK);
    assert.deepEqual(answers(evening(2, { ...STRUCK, 0: SAID_STAYED }), line), answers(trip, line));
    assert.deepEqual(answers({ ...trip, mole: 0 }, line), answers(trip, line));
  }
});

test('an answer is free, given once, and only the ones offered are allowed', () => {
  let trip = say(evening(2, { 0: { move: 'slip' } }), 1, { type: 'ask', who: 0, day: 2 });
  assert.equal(you(trip).answer!.to, 0);
  refused('bad-pick', () => say(trip, 0, { type: 'notMe' }, 0));
  refused('bad-pick', () => say(trip, 2, { type: 'ratherNot' }, 0));
  refused('bad-pick', () => say(trip, 0, { type: 'claim', who: 1, day: 1, saw: 'stay' }, 0));
  refused('bad-pick', () => say(trip, 0, { type: 'ratherNot' }, 1));
  trip = say(trip, 0, { type: 'claim', who: 3, day: 2, saw: 'stay' }, 0);
  assert.deepEqual(trip.said!.at(-1), { night: 2, seat: 0, to: 0, line: { type: 'claim', who: 3, day: 2, saw: 'stay' } });
  assert.deepEqual([you(trip).answer, you(trip).sayLeft], [null, 1]);
  refused('bad-pick', () => say(trip, 0, { type: 'ratherNot' }, 0));
});

test('when several people name you, you answer the last of them, once', () => {
  let trip = evening(5);
  for (const seat of [1, 2]) trip = say(trip, seat, { type: 'accuse', who: 0 });
  assert.equal(you(trip).answer!.to, 1);
  trip = say(trip, 0, { type: 'notMe' }, 1);
  assert.equal(you(trip).answer, null);
});

test('a line nobody answered is gone the next night', () => {
  let trip = say(evening(1), 1, { type: 'accuse', who: 0 });
  assert.notEqual(you(trip).answer, null);
  while (trip.phase !== 'day') trip = all(trip);
  assert.equal(you(trip).answer, null);
});

test('only bots say what they think of what they just heard, and only once each', () => {
  let trip = say(evening(2), 0, { type: 'accuse', who: 1 });
  trip = say(trip, 2, { type: 'agree' }, 0);
  refused('bad-pick', () => say(trip, 2, { type: 'agree' }, 0));
  refused('bad-pick', () => say(trip, 1, { type: 'agree' }, 0));
  refused('bad-pick', () => say(trip, 3, { type: 'believe' }, null));
  trip = say(trip, 1, { type: 'notMe' }, 0);
  refused('bad-pick', () => say(trip, 0, { type: 'believe' }, 2));
  trip = say(trip, 3, { type: 'doubt' }, 0);
  assert.equal(you(trip, 3).sayLeft, 1);
});

test('a game saved before Table Talk goes on without that night, and talks the next', () => {
  const { said: _, ...old } = all(evening(2));
  assert.equal(old.phase, 'night');
  let trip = old as Trip;
  assert.deepEqual([viewFor(trip, 0).said, you(trip).sayLeft, you(trip).answer], [[], 0, null]);
  trip = all(trip);
  assert.deepEqual([trip.day, trip.phase], [3, 'day']);
  for (const seat of SHOES.keys()) trip = apply(trip, { type: 'pace', seat, tenths: 5 }, 0);
  trip = say(all(trip), 0, { type: 'trust', who: 1 });
  assert.equal(viewFor(trip, 1).said.length, 1);
});
