import assert from 'node:assert/strict';
import { test } from 'node:test';

import { apply, openTalk, play, quickGame, viewFor } from './index.ts';
import type { Action, Line, Said, Seat, Trip, View } from './index.ts';
import { botOffers } from './quick.ts';
import { suspicions } from './suspicion.ts';
import { GAMES, playThrough } from './random-games.ts';

const DONE: Action = { type: 'done', seat: 0 };
const upTo = (n: number) => Array.from({ length: n }, (_, i) => i);
const start = (seed: number) => quickGame({ seed, light: 1, name: 'Alex', shoe: 'otto', role: 'innocent' });
/** Goes on with Steady days until this evening's talk is about to start. */
function evening(seed: number, day: number): Trip {
  let trip = start(seed);
  while (trip.phase !== 'talk' || trip.day < day) {
    if (trip.phase === 'talk') trip = openTalk(trip, 0);
    if (trip.phase === 'day') trip = play(trip, { type: 'pace', seat: 0, tenths: 10 }, 0);
    trip = play(trip, DONE, 0);
  }
  return trip;
}
/** Many evenings, on every day. */
const evenings = (n: number) => upTo(n).map((seed) => evening(seed, 1 + (seed % 5)));
const tonight = (trip: Trip) => viewFor(trip, 0).said.filter(({ night }) => night === trip.day);
const toYou = ({ line }: Said) => 'who' in line && line.who === 0;
const say = (trip: Trip, line: Line, to: number | null = null) => play(trip, { type: 'say', seat: 0, line, to }, 0);
const suspects = (trip: Trip, bot: Seat) => suspicions(viewFor(trip, bot), trip.luck[bot]!);

test('nobody speaks until the talk is opened, so it can be skipped', () => {
  for (const trip of evenings(50)) {
    assert.deepEqual(tonight(trip), []);
    const after = play(trip, DONE, 0);
    assert.deepEqual([after.phase, tonight(after).length], [trip.day === 5 ? 'vote' : 'night', 0]);
  }
});

test('at most three lines before you speak, at most one of them to you, and it comes last', () => {
  const seen = { none: 0, one: 0, two: 0, three: 0, you: 0 };
  for (const before of evenings(1000).filter(({ day }) => day < 5)) {
    const trip = openTalk(before, 0);
    const lines = tonight(trip);
    assert.ok(lines.length <= 3);
    const mine = lines.flatMap((one, i) => (toYou(one) ? [i] : []));
    assert.ok(mine.length <= 1 && (!mine.length || mine[0] === lines.length - 1), JSON.stringify(lines));
    assert.ok(lines.every(({ seat }) => seat !== 0));
    seen[(['none', 'one', 'two', 'three'] as const)[lines.length]!]++;
    if (viewFor(trip, 0).you.answer) seen.you++;
  }
  for (const [what, n] of Object.entries(seen)) assert.ok(n > 5, `${what}: ${n}`);
});

test('on the last night all five name a suspect, and any who name you come last', () => {
  let several = 0;
  for (const seed of upTo(200)) {
    const trip = openTalk(evening(seed, 5), 0);
    const lines = tonight(trip);
    assert.deepEqual(lines.map(({ seat }) => seat).sort(), [1, 2, 3, 4, 5]);
    assert.ok(lines.every(({ line, to }) => line.type === 'accuse' && to === null));
    const mine = lines.map(toYou);
    assert.deepEqual(mine, [...mine].sort((a, b) => Number(a) - Number(b)));
    if (mine.filter(Boolean).length > 1) several++;
    assert.equal(viewFor(trip, 0).you.answer?.to ?? null, mine.at(-1) ? trip.said!.length - 1 : null);
  }
  assert.ok(several > 0);
});

test('opening it twice, or closing the app in between, changes nothing', () => {
  for (const before of evenings(200)) {
    const trip = openTalk(before, 0);
    assert.deepEqual(openTalk(trip, 5), trip);
    const again = JSON.parse(JSON.stringify(trip)) as Trip;
    assert.deepEqual(openTalk(again, 0), trip);
    assert.deepEqual(say(again, { type: 'accuse', who: 2 }), say(trip, { type: 'accuse', who: 2 }));
  }
  // Nobody opens it on another part of the day.
  assert.deepEqual(openTalk(start(1), 0), start(1));
});

test('at most two answer what you say, and the one you name answers for themselves', () => {
  const seen = new Set<string>();
  for (const before of evenings(1000)) {
    const who = 1 + (before.luck[0]! % 5);
    const line = ([{ type: 'accuse', who }, { type: 'trust', who }, { type: 'claim', who, day: before.day, saw: before.luck[1]! % 2 ? 'slip' : 'stay' }, { type: 'ask', who, day: before.day }] as Line[])[before.luck[2]! % 4]!;
    const opened = openTalk(before, 0);
    const trip = say(opened, line);
    assert.equal(trip.phase, 'talk');
    const at = opened.said!.length;
    const replies = trip.said!.slice(at + 1);
    assert.ok(replies.length <= 2);
    assert.ok(replies.every(({ seat, to }) => seat !== 0 && to === at));
    // Nobody turns it back on you: at most one line a night is to you.
    assert.deepEqual(viewFor(trip, 0).you.answer, viewFor(opened, 0).you.answer);
    if (line.type === 'accuse' || line.type === 'ask') assert.equal(replies[0]!.seat, who);
    for (const { line: { type } } of replies) seen.add(`${line.type}: ${type}`);
    if (trip.day === 5) assert.equal(viewFor(say(trip, line), 0).you.sayLeft, 1);
  }
  for (const reply of ['accuse: notMe', 'accuse: agree', 'accuse: doubt', 'claim: believe', 'claim: doubt', 'claim: notTrue', 'claim: errand', 'claim: trick', 'ask: stayed', 'ask: errand', 'ask: whyAsk', 'ask: claim', 'ask: ratherNot']) assert.ok(seen.has(reply), `${reply} in ${[...seen].sort().join(', ')}`);
});

test('"I believe you" means they suspect you less, and "I don\'t believe you" that nothing changed', () => {
  const seen: Record<string, number> = {};
  for (const before of evenings(3000)) {
    const trip = openTalk(before, 0);
    const { answer } = viewFor(trip, 0).you;
    if (!answer) continue;
    for (const line of answer.lines) {
      const bot = trip.said![answer.to]!.seat;
      const after = say(trip, line, answer.to);
      const replies = after.said!.slice(trip.said!.length + 1);
      assert.ok(replies.length <= 1);
      assert.equal(viewFor(after, 0).you.answer, null);
      const reply = replies[0]?.line.type ?? 'nothing';
      const [was, is] = [suspects(trip, bot), suspects(after, bot)];
      if (reply === 'believe') assert.ok(is[0]! < was[0]!, `${was[0]} to ${is[0]}`);
      if (reply === 'doubt') assert.equal(is[0], was[0]);
      if (line.type === 'whyAsk' || line.type === 'ratherNot') assert.deepEqual([reply, is], ['nothing', was]);
      seen[`${line.type}: ${reply}`] = (seen[`${line.type}: ${reply}`] ?? 0) + 1;
    }
  }
  for (const type of ['notTrue', 'errand', 'trick', 'notMe', 'stayed']) for (const reply of ['believe', 'doubt']) assert.ok(seen[`${type}: ${reply}`]! > 0, `${type}: ${reply} in ${JSON.stringify(seen)}`);
});

test('once the table talks, bots count: nobody lied on a sabotage day, so the mole is one of those who said they slipped away', () => {
  let found = 0;
  for (const seed of upTo(400)) {
    const before = evening(seed, 3);
    const { days } = viewFor(before, 0);
    const [day, more] = days.filter(({ sabotage }) => sabotage !== 'none');
    if (!day || more || day.lied) continue;
    const trip = openTalk(before, 0);
    if (!trip.said!.length) continue;
    for (const bot of [1, 2, 3, 4, 5]) {
      const quiet = suspects({ ...before, said: [] }, bot);
      const talking = suspects({ ...before, said: trip.said!.slice(0, 1) }, bot);
      const moved = (told: string) => day.alibis.flatMap((alibi, who) => (who !== bot && alibi === told && !viewFor(trip, bot).you.days[day.day - 1]!.saw.some((one) => one.who === who) ? [talking[who]! - quiet[who]!] : []));
      const mean = (list: number[]) => list.reduce((sum, n) => sum + n, 0) / list.length;
      const [slipped, stayed] = [moved('slip'), moved('stay')];
      if (!slipped.length || !stayed.length) continue;
      found++;
      assert.ok(mean(slipped) > mean(stayed) + 20, `${mean(slipped)}, ${mean(stayed)}`);
    }
  }
  assert.ok(found > 40, `${found}`);
});

test('not answering costs nothing', () => {
  for (const before of evenings(500)) {
    const trip = openTalk(before, 0);
    if (!viewFor(trip, 0).you.answer) continue;
    const after = play(trip, DONE, 0);
    for (const bot of [1, 2, 3, 4, 5]) assert.deepEqual(suspects(after, bot), suspects(trip, bot));
  }
});

/** Everyone's picks, or votes, after you say this and nothing else. */
function outcome(trip: Trip, lines: Line[]) {
  let now = trip;
  for (const line of lines) now = say(now, line);
  now = play(play(now, DONE, 0), DONE, 0);
  return now.phase === 'over' ? now.seats.map(({ vote }) => vote) : now.history.at(-1)!.suspects!;
}

test('what you say can change a pick and a vote, towards what you said', () => {
  const change = { picks: 0, votes: 0, towards: 0, away: 0 };
  const opened = evenings(1500).map((trip) => openTalk(trip, 0));
  for (const trip of opened) {
    const who = 1 + (trip.luck[0]! % 5);
    const count = (of: (Seat | null)[]) => of.slice(1).filter((one) => one === who).length;
    const quiet = outcome(trip, []);
    const accused = outcome(trip, [{ type: 'accuse', who }]);
    if (JSON.stringify(accused) !== JSON.stringify(quiet)) change[trip.day === 5 ? 'votes' : 'picks']++;
    change.towards += count(accused) - count(quiet);
    change.away += count(quiet) - count(outcome(trip, [{ type: 'trust', who }]));
  }
  // Enough to notice, but one voice never decides for everyone.
  assert.ok(change.picks > 60 && change.votes > 15, JSON.stringify(change));
  assert.ok(change.towards > 60 && change.away > 30, JSON.stringify(change));
});

/** Whole games where everybody talks, with who said what and what was true. */
const talks = Array.from({ length: GAMES }, (_, seed) => playThrough(seed, 'bot', { role: 'innocent', talk: true }).trip);
const bots = [1, 2, 3, 4, 5];
const linesOf = ({ said }: Trip, seat: Seat) => said!.filter((one) => one.seat === seat);
const claimsOf = (trip: Trip, seat: Seat) => linesOf(trip, seat).flatMap(({ line }) => (line.type === 'claim' ? [line] : []));
const isTrue = ({ history }: Trip, seat: Seat, claim: { who: Seat; day: number; saw: string }) => history[claim.day - 1]!.deeds[seat]!.follows.some(({ who, saw }) => who === claim.who && saw === claim.saw);

test('a bot tells one story about each day, and says it by itself only once', () => {
  for (const trip of talks)
    for (const seat of bots) {
      const story = new Map<string, string>();
      for (const { who, day, saw } of claimsOf(trip, seat)) {
        const key = `${day} ${who}`;
        assert.equal(story.get(key) ?? saw, saw, key);
        story.set(key, saw);
      }
      const free = linesOf(trip, seat).filter(({ to, line }) => to === null && line.type === 'claim').map(({ line }) => JSON.stringify(line));
      assert.equal(new Set(free).size, free.length);
    }
});

test('asked again another night, a bot sticks to its story about whether it stayed', () => {
  const seen = { admitted: 0, denied: 0 };
  for (const seed of upTo(600)) {
    const who = 1 + (seed % 5);
    let trip = evening(seed, 2);
    if (viewFor(trip, 0).days[1]!.alibis[who] !== 'stay') continue;
    const given = new Set<string>();
    for (let night = 2; night <= 4; night++) {
      trip = say(openTalk(trip, 0), { type: 'ask', who, day: 2 });
      trip = play(play(trip, DONE, 0), DONE, 0);
      trip = play(play(trip, { type: 'pace', seat: 0, tenths: 5 }, 0), DONE, 0);
    }
    for (const { seat, to, line } of trip.said!) {
      const about = to === null ? null : trip.said![to]!.line;
      if (seat !== who) continue;
      if (line.type === 'claim' && line.day === 2) given.add('admitted');
      if (!about || !('day' in about) || about.day !== 2 || about.who !== who) continue;
      if (line.type === 'errand') given.add('admitted');
      if (line.type === 'stayed' || line.type === 'notTrue' || line.type === 'trick') given.add('denied');
    }
    assert.ok(given.size <= 1, `game ${seed}`);
    for (const one of given) seen[one as 'admitted' | 'denied']++;
  }
  assert.ok(seen.admitted > 5 && seen.denied > 100, JSON.stringify(seen));
});

test('Magda only accuses somebody who was just accused, and never gets her own sighting wrong', () => {
  let accused = 0;
  let saw = 0;
  for (const trip of talks) {
    const magda = trip.players.findIndex(({ shoe, bot }) => bot && shoe === 'magda');
    if (magda < 0) continue;
    for (const claim of claimsOf(trip, magda)) {
      saw++;
      assert.ok(isTrue(trip, magda, claim));
    }
    trip.said!.forEach(({ seat, to, line, night }, at) => {
      if (seat !== magda || to !== null || line.type !== 'accuse') return;
      accused++;
      // Unless it's the last night and they all named her.
      if (night === 5 && trip.said!.filter((one) => one.night === 5 && one.seat !== magda).every((one) => one.line.type === 'accuse' && one.line.who === magda)) return;
      assert.ok(trip.said!.slice(0, at).some((one) => one.night === night && one.seat !== magda && one.line.type === 'accuse' && one.line.who === line.who));
    });
  }
  assert.ok(accused > 500 && saw > 300, `${accused}, ${saw}`);
});

test('innocent bots sometimes say something untrue about what they saw, so a caught lie does not name the mole', () => {
  const lies = { mole: 0, innocent: 0 };
  const byShoe = new Map<string, { mole: number; all: number }>();
  for (const trip of talks)
    for (const seat of bots) {
      if (claimsOf(trip, seat).every((claim) => isTrue(trip, seat, claim))) continue;
      const mole = seat === trip.mole;
      lies[mole ? 'mole' : 'innocent']++;
      const { shoe } = trip.players[seat]!;
      const count = byShoe.get(shoe) ?? byShoe.set(shoe, { mole: 0, all: 0 }).get(shoe)!;
      count.all++;
      if (mole) count.mole++;
    }
  const share = lies.mole / (lies.mole + lies.innocent);
  assert.ok(share > 0.2 && share < 0.5, `the mole told ${Math.round(100 * share)}% of them: ${JSON.stringify(lies)}`);
  for (const [shoe, { mole, all }] of byShoe) if (all >= 60) assert.ok(mole / all < 0.6, `${shoe}: ${mole} of ${all}`);
});

test('nothing a bot says gives the mole away: innocent bots say all of it too', () => {
  const found = new Map<string, { mole: number; all: number }>();
  for (const trip of talks)
    for (const seat of bots) {
      const lines = linesOf(trip, seat);
      const kinds = lines.map(({ line, to }) => `${to === null ? 'says' : 'answers'} ${line.type}${line.type === 'claim' ? ` ${line.saw}, ${isTrue(trip, seat, line) ? 'true' : 'false'}` : ''}`);
      for (const habit of new Set([...kinds, `${lines.length} lines`, `silent until night ${lines[0]?.night}`, ...kinds.map((kind) => `${kind}, ${trip.players[seat]!.shoe}`)])) {
        const count = found.get(habit) ?? found.set(habit, { mole: 0, all: 0 }).get(habit)!;
        count.all++;
        if (seat === trip.mole) count.mole++;
      }
    }
  assert.ok(found.size > 80, `${found.size}`);
  // One bot in five is the mole.
  for (const [habit, { mole, all }] of found) if (all >= 150) assert.ok(mole / all < 0.5, `${habit}: the mole ${Math.round((100 * mole) / all)}% of the time (${all})`);
});

test('every line a bot offers is allowed', () => {
  for (const before of evenings(300)) {
    const trip = openTalk(before, 0);
    for (const seat of bots) for (const { line, to } of botOffers(trip, seat)) assert.doesNotThrow(() => apply(trip, { type: 'say', seat, line, to }, 0));
  }
});

/** Who could still be the mole, from what everyone was told. It tries every way the players could have moved, so it shares nothing with the bots' own sum. */
function couldBeMole({ days, players }: View): Set<Seat> {
  let left = players.map((_, seat) => seat);
  for (const { sabotage, alibis, slippedAway, lied } of days.filter((day) => day.sabotage !== 'none')) {
    const possible = new Set<Seat>();
    for (let ways = 0; ways < 2 ** players.length; ways++) {
      const away = players.map((_, seat) => ((ways >> seat) & 1 ? 'slip' : 'stay'));
      if (away.filter((move) => move === 'slip').length !== slippedAway || away.filter((move, seat) => move !== alibis[seat]).length !== lied) continue;
      away.forEach((move, seat) => move === 'slip' && possible.add(seat));
    }
    assert.ok(possible.size, sabotage);
    left = left.filter((seat) => possible.has(seat));
  }
  return new Set(left);
}

test('no bot, innocent or mole, ever blames a player the Headlines prove innocent', () => {
  const seen = { choices: 0, proven: 0, exposed: 0 };
  for (let seed = 0; seed < GAMES; seed++) {
    // Half the games have a person who says anything at all, and a third have no talk.
    const { trip, moments } = playThrough(seed, seed % 2 ? 'chance' : 'bot', { talk: seed % 3 > 0, keep: true });
    const firsts = [1, 2, 3, 4, 5].map((day) => viewFor(moments.find((now) => now.history.length === day)!, 0));
    const possible = firsts.map(couldBeMole);
    const blames: { night: number; seat: Seat; who: Seat; how: string }[] = trip.said!.flatMap(({ night, seat, line, to }) => {
      if (line.type === 'accuse') return [{ night, seat, who: line.who, how: 'accuses' }];
      const about = line.type === 'agree' ? trip.said![to!]!.line : null;
      return about?.type === 'accuse' ? [{ night, seat, who: about.who, how: 'agrees about' }] : [];
    });
    trip.history.forEach(({ suspects }, i) => suspects?.forEach((who, seat) => who !== null && blames.push({ night: i + 1, seat, who, how: 'suspects' })));
    trip.seats.forEach(({ vote }, seat) => vote !== null && blames.push({ night: 5, seat, who: vote, how: 'votes for' }));
    for (const { night, seat, who, how } of blames) {
      if (!trip.players[seat]!.bot) continue;
      const left = possible[night - 1]!;
      seen.choices++;
      if (left.size < 6) seen.proven++;
      // Everyone else is proven innocent, so everybody knows already.
      if (left.size === 1 && left.has(seat)) {
        assert.equal(seat, trip.mole);
        seen.exposed++;
      } else assert.ok(left.has(who), `game ${seed}, night ${night}: seat ${seat}, ${seat === trip.mole ? 'the mole' : 'innocent'}, ${how} ${who}`);
    }
  }
  assert.ok(seen.proven > 10_000 && seen.exposed > 0, JSON.stringify(seen));
});
