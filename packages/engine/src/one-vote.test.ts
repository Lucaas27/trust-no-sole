import assert from 'node:assert/strict';
import { test } from 'node:test';

import { balances, oneVoteDecides, viewFor } from './index.ts';
import type { Ending, Trip, View } from './index.ts';
import { playThrough } from './random-games.ts';

const ending = (trip: Trip, seat = 0) => viewFor(trip, seat).ending!;
/** The same finished game, saved before your vote decided. */
const before = (trip: Trip): Trip => {
  const { oneVote: _, ...balance } = trip.balance;
  return { ...trip, balance };
};
/** The rule for everyone's votes, written again here: the most votes, and a tie names nobody. */
function mostVotes(trip: Trip) {
  const votes = trip.seats.map(({ vote }) => vote);
  const counts = trip.players.map((_, seat) => votes.filter((vote) => vote === seat).length);
  const top = Math.max(...counts);
  return { votes, counts, oneVote: false, named: counts.filter((count) => count === top).length === 1 ? counts.indexOf(top) : null };
}
const resultOf = ({ named, mole, spare }: Ending) => (spare >= 0 ? (named === mole ? 'perfect' : 'rome') : named === mole ? 'named' : 'mole');
const voting = (who: (view: View) => number, role: 'innocent' | 'mole') => (seed: number) => playThrough(seed, 'bot', { role, picks: who, talk: seed % 2 === 0 }).trip;

test('alone and innocent: only your vote names the mole, whatever the others voted, and Rome still wins', () => {
  const seen = { perfect: 0, rome: 0, named: 0, mole: 0 };
  let changed = 0;
  for (let seed = 1; seed <= 400; seed++) {
    const trip = voting(() => 1 + (seed % 5), 'innocent')(seed);
    const mine = trip.seats[0]!.vote!;
    const now = ending(trip);
    assert.equal(mine, 1 + (seed % 5));
    assert.deepEqual([now.votes, now.counts, now.named, now.oneVote], [[mine, null, null, null, null, null], trip.players.map((_, seat) => Number(seat === mine)), mine, true]);
    assert.equal(now.result, now.spare >= 0 ? (mine === trip.mole ? 'perfect' : 'rome') : mine === trip.mole ? 'named' : 'mole');
    seen[now.result]++;
    if (now.named !== ending(before(trip)).named) changed++;
    // The end is the same for everyone who looks at it.
    for (let seat = 1; seat < 6; seat++) assert.deepEqual(ending(trip, seat), now);
  }
  assert.ok(Object.values(seen).every((count) => count > 5) && changed > 100, JSON.stringify({ seen, changed }));
});

test('a game saved before this, and the mole playing alone, still go by the most votes', () => {
  for (let seed = 1; seed <= 300; seed++) {
    for (const trip of [before(voting(() => 1 + (seed % 5), 'innocent')(seed)), voting(() => 1 + (seed % 5), 'mole')(seed)]) {
      const { votes, counts, named, oneVote, ...rest } = ending(trip);
      assert.deepEqual({ votes, counts, named, oneVote }, mostVotes(trip));
      assert.equal(rest.result, resultOf({ named, ...rest } as Ending));
    }
  }
});

test('with a friend in the game the most votes still decide, in both kinds of game', () => {
  for (let seed = 1; seed <= 100; seed++) {
    const trip = voting(() => 1, 'innocent')(seed);
    for (const balance of [balances.quick, { ...balances.walking, energy: 7 }]) {
      const friends: Trip = { ...trip, balance, players: trip.players.map((one, seat) => (seat === 3 ? { ...one, bot: false } : one)) };
      assert.equal(oneVoteDecides(friends), false);
      const { votes, counts, named, oneVote } = ending(friends);
      assert.deepEqual({ votes, counts, named, oneVote }, mostVotes(friends));
    }
  }
});

test('before the unmasking nothing about the rule depends on your role', () => {
  for (let seed = 1; seed <= 50; seed++) {
    const [innocent, mole] = (['innocent', 'mole'] as const).map((role) => playThrough(seed, 'bot', { role, keep: true }).moments[0]!);
    assert.deepEqual(innocent!.balance, mole!.balance);
    assert.deepEqual([oneVoteDecides(viewFor(innocent!, 0)), oneVoteDecides(viewFor(mole!, 0))], [true, true]);
    assert.equal(oneVoteDecides(before(innocent!)), false);
  }
});

test('without a vote or a suspect of yours, nobody is named', () => {
  const trip = voting(() => 1, 'innocent')(3);
  const none = { ...trip, seats: trip.seats.map((one, seat) => (seat === 0 ? { ...one, vote: null } : one)) };
  assert.deepEqual([ending(none).named, ending(none).counts], [null, [0, 0, 0, 0, 0, 0]]);
});
