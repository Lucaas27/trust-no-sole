import assert from 'node:assert/strict';
import { test } from 'node:test';

import { balances, certain, costOf, EASY, EXTRA, firstGame, GOAL, play, quickGame, viewFor } from './index.ts';
import type { Action, Line, Move, Seat, Trip, View } from './index.ts';
import { botOffers, openTalk } from './quick.ts';

const YOU: Seat = 0;
/** The five parts, in the order they're dealt. */
const [MOLE, A, B, C, D] = [0, 1, 2, 3, 4] as const;
/** What you do on one day. You spy on parts, because anyone can have them. */
type Mine = { pace: number; move: Move; spies: number[]; says: Move };
const stay = (pace: number, says: Move = 'stay'): Mine => ({ pace, move: 'stay', spies: [], says });
const slip = (pace: number, ...spies: number[]): Mine => ({ pace, move: 'slip', spies, says: 'slip' });
/** The days in the approved drawings. */
const DRAWN = [stay(EXTRA), slip(GOAL, A), slip(GOAL, D), slip(GOAL, C), slip(EXTRA, MOLE, C)];

const start = (seed: number) => firstGame({ seed, light: seed + 1, name: 'Lena', shoe: 'rufus' });
const act = (trip: Trip, ...actions: Action[]) => actions.reduce((now, one) => play(now, one, 0), trip);
/** Your day, up to the Headline. */
function playDay(trip: Trip, { pace, move, spies, says }: Mine): Trip {
  const turn: Action[] = pace === EASY ? [] : [{ type: 'turn', seat: YOU, turn: { move, follow: spies.map((part) => trip.parts![part]!), alibi: says, row: 'nothing', trail: null, free: false } }];
  return act(trip, { type: 'pace', seat: YOU, tenths: pace }, ...turn, { type: 'done', seat: YOU });
}
/** Past Table Talk, which only the tutorial has, without a word. */
const pastTalk = (trip: Trip) => (trip.phase === 'talk' ? act(trip, { type: 'done', seat: YOU }) : trip);
/** Your day and the night after it. The last night waits for the vote. */
const wholeDay = (trip: Trip, mine: Mine) => {
  const after = pastTalk(playDay(trip, mine));
  return after.phase === 'night' ? act(after, { type: 'done', seat: YOU }) : after;
};
const upToVote = (trip: Trip, days: Mine[]) => days.reduce(wholeDay, trip);
const vote = (trip: Trip, who: Seat) => act(trip, { type: 'vote', seat: YOU, who }, { type: 'done', seat: YOU });

/** One game for each bot who can be the mole. */
const dealt = [1, 2, 3, 4, 5].map((mole) => {
  for (let seed = 1; ; seed++) if (start(seed).mole === mole) return start(seed);
});

test('the script comes out exactly, whoever gets which part', () => {
  for (const game of dealt) {
    const trip = vote(upToVote(game, DRAWN), game.mole);
    const parts = game.parts!;
    const view = viewFor(trip, YOU);
    assert.deepEqual(
      view.days.map(({ covered, lost, left, slippedAway, lied, sabotage }) => [covered, lost, left, slippedAway, lied, sabotage]),
      [
        [640, 0, 1160, 0, 0, 'none'],
        [440, 0, 720, 2, 0, 'none'],
        [420, 0, 300, 3, 1, 'none'],
        [780, 780, 300, 3, 0, 'all'],
        [820, 610, 90, 2, 1, 'half'],
      ],
    );
    assert.deepEqual(view.you.days.map(({ km }) => km), [160, 60, 60, 60, 120]);
    assert.deepEqual(
      view.you.days.map(({ saw }) => saw.map((one) => [parts.indexOf(one.who), one.saw])),
      [[], [[A, 'slip']], [[D, 'stay']], [[C, 'slip']], [[MOLE, 'slip'], [C, 'stay']]],
    );
    // What each bot adds to the group, a row for each part.
    assert.deepEqual(parts.map((seat) => viewFor(trip, seat).you.days.map(({ km }) => km)), [
      [160, 80, 60, 120, 60],
      [80, 60, 80, 160, 160],
      [80, 80, 60, 160, 160],
      [80, 80, 80, 120, 160],
      [80, 80, 80, 160, 160],
    ]);
    // Day by day: who slipped away, whom they spied on, and what they said.
    assert.deepEqual(
      trip.history.map(({ deeds }) => parts.flatMap((seat, part) => (deeds[seat]!.move === 'slip' ? [[part, deeds[seat]!.follows.map(({ who }) => parts.indexOf(who)), deeds[seat]!.alibi]] : []))),
      [
        [],
        [[A, [D], 'slip']],
        [[MOLE, [C], 'stay'], [B, [A], 'slip']],
        [[MOLE, [B], 'slip'], [C, [A], 'slip']],
        [[MOLE, [A], 'stay']],
      ],
    );
    assert.ok(trip.history.every(({ deeds }) => parts.every((seat) => deeds[seat]!.move === 'slip' || deeds[seat]!.alibi === 'stay')));
    assert.deepEqual([view.ending!.spare, view.ending!.named, view.ending!.result], [-90, game.mole, 'named']);
  }
});

test('each bot uses exactly 7 soles', () => {
  for (const game of dealt) assert.deepEqual(upToVote(game, DRAWN).seats.map(({ energy }) => energy), [0, 0, 0, 0, 0, 0]);
});

test('the parts are dealt to the bots by chance, and the cast is the same as in any quick game', () => {
  const held = new Map<string, number>();
  const moles = [0, 0, 0, 0, 0, 0];
  for (let seed = 1; seed <= 3000; seed++) {
    const { parts, mole, players } = firstGame({ seed, light: 1, name: ' otto', shoe: 'juno' });
    assert.deepEqual([...parts!].sort(), [1, 2, 3, 4, 5]);
    assert.equal(parts![MOLE], mole);
    assert.ok(players.slice(1).every(({ bot, name, shoe }) => bot && name !== 'Otto' && shoe !== 'juno'));
    assert.deepEqual(players[0], { name: ' otto', shoe: 'juno', bot: false });
    moles[mole]!++;
    parts!.forEach((seat, part) => held.set(`${part} ${seat}`, (held.get(`${part} ${seat}`) ?? 0) + 1));
  }
  assert.equal(moles[0], 0);
  // 600 each, give or take.
  assert.ok(held.size === 25 && [...held.values()].every((count) => count > 480 && count < 720), JSON.stringify([...held]));
});

test('the bots never react to you and never spy on you', () => {
  const plays = [DRAWN, Array<Mine>(5).fill(stay(EASY)), [stay(GOAL), slip(GOAL, MOLE), { ...slip(EXTRA, MOLE, A), says: 'stay' as const }, stay(GOAL, 'slip'), slip(EXTRA, B, C)]];
  for (const game of dealt) {
    const bots = plays.map((days) => upToVote(game, days)).map((trip) => {
      assert.ok(viewFor(trip, YOU).you.days.every(({ followed }) => !followed));
      return trip.history.map(({ deeds }) => deeds.slice(1).map(({ follows, ...deed }) => ({ ...deed, follows: follows.map(({ who }) => who) })));
    });
    assert.deepEqual(bots[1], bots[0]);
    assert.deepEqual(bots[2], bots[0]);
  }
});

/** Everything you could do on a day: each pace you can afford, stay or slip away, everyone you can spy on. A lie only when asked for, because the first game's days 1 and 2 have no such choice. `reward` is an errand's, ready to use. */
function choices(soles: number, { spy = true, lie = true, reward = false } = {}): Mine[] {
  const list = [stay(EASY)];
  for (const pace of [GOAL, EXTRA]) {
    if (costOf(pace, reward) > soles) continue;
    const add = (mine: Mine) => list.push(mine, ...(lie ? [{ ...mine, says: mine.says === 'stay' ? ('slip' as const) : ('stay' as const) }] : []));
    add(stay(pace));
    if (!spy) continue;
    for (let one = 0; one < 5; one++) {
      add(slip(pace, one));
      if (pace === EXTRA) for (let two = one + 1; two < 5; two++) add(slip(pace, one, two));
    }
  }
  return list;
}

/** Who could still be the mole without any tricks, worked out as plainly as possible: everyone who fits into every day with a sabotage. */
function couldBe({ days, you, players }: View): Seat[] {
  const others = players.map((_, seat) => seat).slice(1);
  return others.filter((mole) =>
    days.every(({ sabotage, slippedAway, lied, alibis }, i) => {
      if (sabotage === 'none') return true;
      const { move, saw } = you.days[i]!;
      for (let mask = 0; mask < 32; mask++) {
        const really = (seat: Seat): Move => (seat === YOU ? move : (mask >> (seat - 1)) & 1 ? 'slip' : 'stay');
        const everyone = players.map((_, seat) => really(seat));
        if (really(mole) === 'slip' && everyone.filter((one) => one === 'slip').length === slippedAway && everyone.filter((one, seat) => one !== alibis[seat]).length === lied && saw.every((one) => really(one.who) === one.saw)) return true;
      }
      return false;
    }),
  );
}

/** What your notes may say at the Verdict, after any way of playing. */
function checkClues(trip: Trip, last: Mine): number {
  const view = viewFor(trip, YOU);
  const { could, sightings, ruledOut } = certain(view);
  assert.ok(could.includes(trip.mole), 'the mole was ruled out');
  assert.ok(could.length <= 2, 'more than two are left');
  assert.deepEqual(could, couldBe(view));
  if (last.spies.includes(MOLE) || last.spies.includes(C)) assert.deepEqual(could, [trip.mole]);
  // No trick can have happened, so nothing may say that one could have.
  assert.ok(sightings.every(({ trick, means }) => !trick && ['plain', 'bare', 'cant', 'sure'].includes(means)));
  assert.ok(ruledOut.every(({ reason }) => reason.kind !== 'oneOfTwo' && reason.kind !== 'bothFake' && reason.kind !== 'twice'));
  return could.length;
}

test('whatever you do on the days with a sabotage, the mole is never ruled out and at most two are left', () => {
  // The first three days have no sabotage, so they can't change who it could be. They take turns.
  const before = [[stay(GOAL), stay(EASY), slip(GOAL, MOLE)], [stay(EASY), slip(GOAL, A), { ...slip(EXTRA, B, C), says: 'stay' as const }], [stay(EXTRA), stay(EASY), stay(GOAL, 'slip')]];
  const mornings = dealt.map((game) => before.map((days) => upToVote(game, days)));
  const count: Record<number, number> = {};
  choices(4).forEach((fourth, i) => {
    dealt.forEach((_, game) => {
      const evening = wholeDay(mornings[game]![i % 3]!, fourth);
      for (const fifth of choices(evening.seats[YOU]!.energy!)) {
        const left = checkClues(playDay(evening, fifth), fifth);
        count[left] = (count[left] ?? 0) + 1;
      }
    });
  });
  assert.ok(count[1]! > 1000 && count[2]! > 1000, JSON.stringify(count));
});

test('every mix of paces and turns ends from 270 km short to 100 km past Rome', () => {
  const spares: number[] = [];
  const go = (trip: Trip) => {
    if (trip.phase === 'vote') return void spares.push(viewFor(vote(trip, 1), YOU).ending!.spare);
    for (const mine of choices(trip.seats[YOU]!.energy!, { lie: false }).filter(({ spies }) => spies.every((part) => part === MOLE))) {
      if (trip.day > 1 || mine.move === 'stay') go(wholeDay(trip, mine));
    }
  };
  go(dealt[0]!);
  assert.deepEqual([spares.length, Math.min(...spares), Math.max(...spares), spares.filter((spare) => spare >= 0).length], [1571, -270, 100, 82]);
});

/** About a million games for each bot who can be the mole, half a minute each. So only when asked, with the mole's seat: EVERY_WAY=1 node --test packages/engine/src/first-game.test.ts */
const asked = Number(process.env.EVERY_WAY);
test('every way to play the first game', { skip: !asked && 'set EVERY_WAY to a seat from 1 to 5' }, () => {
  const count: Record<number, number> = {};
  const go = (trip: Trip) => {
    for (const mine of choices(trip.seats[YOU]!.energy!, { spy: trip.day > 1, lie: trip.day > 2 })) {
      // Whom you spy on on day 2 proves nothing about the mole. Two of the five stand for all.
      if (trip.day === 2 && mine.spies.some((part) => part > A)) continue;
      const after = playDay(trip, mine);
      if (after.phase === 'vote') {
        const left = checkClues(after, mine);
        count[left] = (count[left] ?? 0) + 1;
      } else go(act(after, { type: 'done', seat: YOU }));
    }
  };
  go(dealt[asked - 1]!);
  // With one player left, and with two.
  assert.deepEqual(count, { 1: 494_608, 2: 596_712 });
});

test('what you saw rules somebody out by that day alone, with no word about a trick', () => {
  const game = dealt[2]!;
  const parts = game.parts!;
  const { could, ruledOut, sightings } = certain(viewFor(upToVote(game, DRAWN), YOU));
  assert.deepEqual(could, [game.mole]);
  assert.deepEqual(ruledOut.find(({ who }) => who.includes(parts[C]!)), { who: [parts[C]], reason: { kind: 'sawDay', day: 5 } });
  assert.deepEqual(sightings.at(-1), { day: 5, who: parts[C], saw: 'stay', said: 'stay', means: 'bare', trick: false });
});

test('no errands, no tricks and no Table Talk, all the way through', () => {
  for (const game of dealt) {
    let trip = game;
    const check = (now: Trip) => {
      assert.notEqual(now.phase, 'talk');
      assert.equal(openTalk(now, 0), now);
      for (const seat of now.players.keys()) {
        const { you, firstGame: first, said } = viewFor(now, seat);
        assert.deepEqual([you.errand, you.free, you.sayLeft, you.answer, said, first], [null, false, 0, null, [], true]);
        assert.deepEqual(botOffers(now, seat), []);
      }
      assert.deepEqual([now.bag.falseTrail, now.bag.coverStory], [0, 0]);
    };
    for (const mine of DRAWN) {
      check(trip);
      const evening = playDay(trip, mine);
      check(evening);
      trip = evening.phase === 'night' ? act(evening, { type: 'done', seat: YOU }) : evening;
    }
    const over = vote(trip, 1);
    check(over);
    assert.deepEqual([over.phase, viewFor(over, YOU).ending!.errands, over.bag.sabotage], ['over', [], 1]);
    assert.ok(over.history.every(({ suspects }) => !suspects || suspects.every((who) => who === null)));
  }
});

test('nothing you can see tells how the parts were dealt', () => {
  const game = dealt[0]!;
  const other: Trip = { ...game, parts: [...game.parts!].reverse(), mole: game.parts![D]! };
  const seenBy = (trip: Trip) => JSON.stringify(viewFor(trip, YOU));
  assert.equal(seenBy(other), seenBy(game));
  // Nobody slips away on day 1, so that Headline is the same too.
  assert.equal(seenBy(playDay(other, DRAWN[0]!)), seenBy(playDay(game, DRAWN[0]!)));
  assert.ok(!('parts' in viewFor(upToVote(game, DRAWN), YOU)));
});

test('a first game saved and opened again after every day goes on the same', () => {
  const reopen = (trip: Trip) => JSON.parse(JSON.stringify(trip)) as Trip;
  const game = dealt[3]!;
  const plain = vote(upToVote(game, DRAWN), 2);
  assert.deepEqual(vote(DRAWN.reduce((trip, mine) => reopen(wholeDay(reopen(trip), mine)), reopen(game)), 2), plain);
});

test('an ordinary game knows nothing about a first game', () => {
  const trip = quickGame({ seed: 7, light: 1, name: 'Lena', shoe: 'rufus', role: 'innocent' });
  assert.ok(!('parts' in trip));
  assert.deepEqual([viewFor(trip, YOU).firstGame, trip.balance, trip.errands.length], [false, balances.quick, 6]);
});

/* ---------- the tutorial: the same script, with the errand, Sole Suspects and every choice from day 1 ---------- */

/** Whom each bot suspects, a row for each night: the picks of the mole, A, B, C and D. Nobody ever suspects you. */
const SUSPECTS = [
  [A, B, C, D, MOLE],
  [A, C, A, A, B],
  [B, B, A, MOLE, B],
  [C, MOLE, C, MOLE, C],
];
const guided = (seed: number) => firstGame({ seed, light: seed + 1, name: 'Lena', shoe: 'rufus', tutorial: true });
/** One tutorial for each bot who can be the mole, from the same seeds as the first games. */
const tutorials = [1, 2, 3, 4, 5].map((mole) => {
  for (let seed = 1; ; seed++) if (guided(seed).mole === mole) return guided(seed);
});
/** Seat by seat, the part each bot suspects on a night. */
const picked = (trip: Trip, night: number) => trip.parts!.map((seat) => trip.parts!.indexOf(trip.history[night - 1]!.suspects![seat]!));

test('the tutorial is the same deal and the same script, with an errand and no tricks', () => {
  for (const [i, game] of tutorials.entries()) {
    const { players, mole, parts, luck, light } = dealt[i]!;
    assert.deepEqual([game.players, game.mole, game.parts, game.luck, game.light], [players, mole, parts, luck, light]);
    assert.deepEqual(game.balance, { ...balances.quick, bag: { sabotage: 3, falseTrail: 0, coverStory: 0 } });
    const trip = vote(upToVote(game, DRAWN), game.mole);
    const plain = viewFor(vote(upToVote(dealt[i]!, DRAWN), mole), YOU);
    const view = viewFor(trip, YOU);
    assert.deepEqual(view.days.map(({ suspected, ...day }) => day), plain.days.map(({ suspected, ...day }) => day));
    assert.deepEqual(view.you.days, plain.you.days);
    assert.deepEqual([view.ending!.spare, view.ending!.result], [-90, 'named']);
    // A bot that finishes its errand pays 1 sole less for a Fast day and has it left over. Its script is the same.
    assert.equal(trip.seats[YOU]!.energy, 0);
    assert.ok(trip.seats.every(({ energy, freeUsed }) => energy === (freeUsed ? 1 : 0)), JSON.stringify(trip.seats.map(({ energy }) => energy)));
    assert.deepEqual([view.firstGame, view.said, trip.bag.sabotage], [true, [], 1]);
  }
});

test('your errand is to spy on the same person twice, and no two players get the same one', () => {
  for (const game of tutorials) {
    assert.equal(game.errands[YOU], 5);
    assert.equal(new Set(game.errands).size, 6);
    assert.equal(viewFor(game, YOU).you.errand, null);
    assert.equal(viewFor(playDay(game, stay(GOAL)), YOU).you.errand!.errand, 5);
  }
});

test('the errand makes your next Fast day use 1 sole', () => {
  const trip = upToVote(tutorials[0]!, [stay(EASY), slip(GOAL, A), slip(GOAL, A)]);
  assert.deepEqual([viewFor(trip, YOU).you.errand!.doneOn, viewFor(trip, YOU).you.free, trip.seats[YOU]!.energy], [3, true, 5]);
  const after = wholeDay(trip, stay(EXTRA));
  assert.deepEqual([viewFor(after, YOU).you.free, after.seats[YOU]!.energy], [false, 4]);
});

test('every choice is open from day 1', () => {
  const trip = playDay(tutorials[0]!, { ...slip(EXTRA, MOLE, A), says: 'stay' });
  assert.deepEqual([viewFor(trip, YOU).you.days[0]!.saw.length, viewFor(trip, YOU).days[0]!.lied], [2, 1]);
});

test('each night the bots pick their Sole Suspects from the script, whatever you do', () => {
  const plays = [DRAWN, Array<Mine>(5).fill(stay(EASY)), [slip(EXTRA, MOLE, A), slip(EXTRA, MOLE, A), stay(GOAL, 'slip'), slip(EXTRA, B, C), stay(EASY)]];
  for (const game of tutorials) {
    for (const days of plays) {
      const trip = upToVote(game, days);
      for (const night of [1, 2, 3, 4]) assert.deepEqual(picked(trip, night), SUSPECTS[night - 1]);
      assert.ok(trip.history.every(({ suspects }) => !suspects || suspects[YOU] === null));
      assert.equal(trip.history[4]!.suspects, null);
      assert.ok(viewFor(trip, YOU).you.days.every(({ followed }) => !followed));
      // Who named whom, as the round table shows it: each bot picks that same night, and you never have.
      assert.deepEqual(
        viewFor(trip, YOU).nights,
        SUSPECTS.map((night) => trip.seats.map((_, seat) => (seat === YOU ? null : { whom: trip.parts![night[trip.parts!.indexOf(seat)]!]!, tonight: true }))),
      );
    }
  }
});

test('your own Sole Suspect is counted with theirs', () => {
  const game = tutorials[1]!;
  const night = pastTalk(playDay(game, stay(GOAL)));
  assert.equal(night.phase, 'night');
  const who = game.parts![A]!;
  const morning = act(night, { type: 'suspect', seat: YOU, who }, { type: 'done', seat: YOU });
  assert.equal(morning.history[0]!.suspects![YOU], who);
  assert.equal(viewFor(morning, YOU).days[0]!.suspected![who], 2);
});

test('nothing you can see tells how the tutorial was dealt, and a saved one goes on the same', () => {
  const game = tutorials[0]!;
  const other: Trip = { ...game, parts: [...game.parts!].reverse(), mole: game.parts![D]! };
  assert.equal(JSON.stringify(viewFor(other, YOU)), JSON.stringify(viewFor(game, YOU)));
  const reopen = (trip: Trip) => JSON.parse(JSON.stringify(trip)) as Trip;
  assert.deepEqual(vote(DRAWN.reduce((trip, mine) => reopen(wholeDay(reopen(trip), mine)), reopen(game)), 2), vote(upToVote(game, DRAWN), 2));
});

/** What your errand has made open to you. */
const open = (trip: Trip) => choices(trip.seats[YOU]!.energy!, { reward: viewFor(trip, YOU).you.free });

test('in the tutorial too, the mole is never ruled out and at most two are left', () => {
  // Days 1 to 3 have no sabotage. They take turns, and the first of them earns the errand's reward.
  const before = [[stay(GOAL), slip(GOAL, MOLE), slip(GOAL, MOLE)], [slip(EASY), slip(GOAL, A), { ...slip(EXTRA, B, C), says: 'stay' as const }], [slip(EXTRA, MOLE, A), stay(EASY), stay(GOAL, 'slip')]];
  const mornings = tutorials.map((game) => before.map((days) => upToVote(game, days)));
  assert.deepEqual(mornings[0]!.map((trip) => viewFor(trip, YOU).you.free), [true, false, false]);
  const count: Record<number, number> = {};
  const most = Math.max(...mornings[0]!.map((trip) => open(trip).length));
  for (let i = 0; i < most; i++) {
    mornings.forEach((three, game) => {
      const from = three[i % 3]!;
      const list = open(from);
      const evening = wholeDay(from, list[i % list.length]!);
      for (const fifth of open(evening)) {
        const left = checkClues(playDay(evening, fifth), fifth);
        count[left] = (count[left] ?? 0) + 1;
      }
    });
  }
  assert.ok(count[1]! > 1000 && count[2]! > 1000, JSON.stringify(count));
});

test('the tutorial ends from 270 km short to 100 km past Rome, errand and all', () => {
  const spares: number[] = [];
  const go = (trip: Trip) => {
    if (trip.phase === 'vote') return void spares.push(viewFor(vote(trip, 1), YOU).ending!.spare);
    // Only your pace and whether you slip away change the distance. Spying on the same one finishes the errand as early as it can be.
    for (const mine of open(trip).filter(({ spies, move, says }) => says === move && spies.every((part) => part === MOLE))) go(wholeDay(trip, mine));
  };
  go(tutorials[0]!);
  assert.deepEqual([Math.min(...spares), Math.max(...spares)], [-270, 100]);
});

/** Every choice on all five days: 60 million for each bot who can be the mole, about 70 minutes for all five side by side on a laptop. So only when asked, with the mole's seat: EVERY_TUTORIAL=1 node --test packages/engine/src/first-game.test.ts */
const askedTutorial = Number(process.env.EVERY_TUTORIAL);
test('every way to play the tutorial', { skip: !askedTutorial && 'set EVERY_TUTORIAL to a seat from 1 to 5' }, () => {
  const count: Record<number, number> = {};
  const go = (trip: Trip) => {
    for (const mine of open(trip)) {
      const after = pastTalk(playDay(trip, mine));
      if (after.phase === 'vote') {
        const left = checkClues(after, mine);
        count[left] = (count[left] ?? 0) + 1;
      } else go(act(after, { type: 'done', seat: YOU }));
    }
  };
  go(tutorials[askedTutorial - 1]!);
  // With one player left, and with two. The same for every seat.
  assert.deepEqual(count, { 1: 26_950_486, 2: 33_580_967 });
});

/* ---------- the tutorial's Table Talk ---------- */

/** What the bots open with, a row for each night: who speaks, what, and about whom. Every number is a part. */
const OPENING = [
  [[A, 'accuse', B], [C, 'accuse', D], [MOLE, 'trust', C]],
  [[A, 'claim', D]],
  [[B, 'claim', A]],
  [[C, 'claim', A], [MOLE, 'claim', B]],
  [[MOLE, 'accuse', C], [C, 'accuse', MOLE]],
];
const PLAYS = [DRAWN, Array<Mine>(5).fill(stay(EASY)), [slip(EXTRA, MOLE, A), slip(EXTRA, MOLE, A), stay(GOAL, 'slip'), slip(EXTRA, B, C), stay(EASY)]];
/** Every evening of a tutorial as Table Talk opens. `say` is what you do before it closes. */
function evenings(game: Trip, days: Mine[], say: (open: Trip) => Trip = (open) => open): { talks: Trip[]; end: Trip } {
  const talks: Trip[] = [];
  let trip = game;
  for (const mine of days) {
    const day = playDay(trip, mine);
    assert.equal(day.phase, 'talk');
    const open = openTalk(day, 0);
    talks.push(open);
    const closed = pastTalk(say(open));
    assert.equal(closed.phase, closed.day === 5 ? 'vote' : 'night');
    trip = closed.phase === 'night' ? act(closed, { type: 'done', seat: YOU }) : closed;
  }
  return { talks, end: vote(trip, 1) };
}
const tonight = (trip: Trip) => (trip.said ?? []).filter(({ night }) => night === trip.day);

test('the tutorial has Table Talk each evening, and the bots open it from the script, whatever you did', () => {
  for (const game of tutorials) {
    for (const days of PLAYS) {
      const { talks } = evenings(game, days);
      talks.forEach((trip, night) => {
        const part = (seat: Seat) => trip.parts!.indexOf(seat);
        assert.deepEqual(tonight(trip).map(({ seat, line, to }) => [part(seat), line.type, 'who' in line && part(line.who), to]), OPENING[night]!.map((one) => [...one, null]));
        assert.equal(openTalk(trip, 0), trip);
      });
    }
  }
});

test('every opening line about a day is what the speaker really saw that day', () => {
  for (const game of tutorials) {
    const { end } = evenings(game, DRAWN);
    const claims = (end.said ?? []).flatMap((one) => (one.line.type === 'claim' ? [{ ...one, line: one.line }] : []));
    assert.equal(claims.length, 4);
    for (const { night, seat, line } of claims) {
      const { deeds } = end.history[line.day - 1]!;
      assert.equal(line.day, night);
      assert.equal(line.saw, deeds[line.who]!.move);
      assert.ok(deeds[seat]!.follows.some(({ who }) => who === line.who));
      assert.equal(deeds[seat]!.alibi, 'slip');
    }
  }
});

/** Everything you could say on an evening. */
const sayable = (trip: Trip): Line[] =>
  trip.players.flatMap((_, who): Line[] =>
    who === YOU ? [] : [{ type: 'accuse', who }, { type: 'trust', who }, ...trip.history.flatMap((_, i): Line[] => [{ type: 'ask', who, day: i + 1 }, { type: 'claim', who, day: i + 1, saw: 'stay' }, { type: 'claim', who, day: i + 1, saw: 'slip' }])],
  );

test("the bots' answers to you never tell of anything that didn't happen", () => {
  const heard = new Set<string>();
  for (const game of tutorials) {
    for (const days of PLAYS) {
      evenings(game, days, (open) => {
        for (const line of sayable(open)) {
          const after = play(open, { type: 'say', seat: YOU, line, to: null }, 0);
          for (const { seat, line: back } of after.said!.slice(open.said!.length + 1)) {
            heard.add(back.type);
            const moved = (day: number, who: Seat) => after.history[day - 1]!.deeds[who]!.move;
            const innocent = seat !== after.mole;
            // No tutorial has a trick.
            assert.notEqual(back.type, 'trick');
            if (back.type === 'claim') assert.equal(back.saw, moved(back.day, back.who));
            if (back.type === 'errand') assert.ok('day' in line && back.move === moved(line.day, seat));
            if (back.type === 'stayed' && innocent) assert.ok('day' in line && moved(line.day, seat) === 'stay');
            if (back.type === 'notTrue' && innocent) assert.ok(line.type === 'claim' && line.saw !== moved(line.day, seat));
          }
        }
        return open;
      });
    }
  }
  for (const type of ['claim', 'notMe', 'stayed', 'notTrue', 'believe', 'doubt']) assert.ok(heard.has(type), type);
});

/** Says all you can, and answers nothing back. */
function chatter(open: Trip): Trip {
  let trip = open;
  for (const line of sayable(open)) {
    if (!viewFor(trip, YOU).you.sayLeft) break;
    trip = play(trip, { type: 'say', seat: YOU, line, to: null }, 0);
  }
  assert.ok(trip.said!.length > open.said!.length);
  return trip;
}

test('Table Talk changes nothing in how the tutorial goes, so the check of every way to play stands', () => {
  for (const game of tutorials) {
    const quiet = vote(upToVote(game, DRAWN), 1);
    const loud = evenings(game, DRAWN, chatter).end;
    const rest = ({ said, log, ...trip }: Trip) => trip;
    assert.deepEqual(rest(loud), rest(quiet));
    assert.deepEqual(viewFor(loud, YOU).ending, viewFor(quiet, YOU).ending);
  }
});

test('a tutorial saved at night before Table Talk goes straight on to the suspects, and finishes', () => {
  const saved: Trip = { ...playDay(tutorials[0]!, DRAWN[0]!), phase: 'night' };
  assert.equal(openTalk(saved, 0), saved);
  const morning = act(saved, { type: 'done', seat: YOU });
  assert.deepEqual([morning.phase, morning.day], ['day', 2]);
  assert.equal(vote(upToVote(morning, DRAWN.slice(1)), 1).phase, 'over');
});
