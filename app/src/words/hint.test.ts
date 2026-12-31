// Tries every hint against every set of players who could have slipped away, over many simulated games. The hint must never be wrong, and never say who is left.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { viewFor, type PublicDay, type Seat, type Trip } from '@trust-no-sole/engine';

import { playThrough, type Player } from '../../../packages/engine/src/random-games.ts';
import { couldBeMole } from '../../../packages/engine/src/suspicion.ts';
import { hint, hintFor, type Hint, type HintDay } from './hint.ts';

const bits = (n: number) => {
  let count = 0;
  for (; n; n >>= 1) count += n & 1;
  return count;
};
const has = (mask: number, i: number) => ((mask >> i) & 1) === 1;

/** Every set of players who could have slipped away that day, by trying them all. */
function worlds(day: HintDay) {
  const said = day.alibis.reduce((mask, alibi, i) => mask | (Number(alibi === 'slip') << i), 0);
  const fits: number[] = [];
  for (let m = 0; m < 1 << day.alibis.length; m++) if (bits(m) === day.slippedAway && bits(m ^ said) === day.lied) fits.push(m);
  return { ...day, said, fits };
}

/** What is wrong with this hint, and everyone who could be the mole. */
function prove(days: readonly HintDay[], { kind, out, use, bold, text }: Hint, n: number, you: Seat) {
  const struck = days.filter((day) => day.sabotage !== 'none').map(worlds);
  const full = (1 << n) - 1;
  const others = full & ~(1 << you);
  const on = (day: number) => struck.find((one) => one.day === day)!;
  const could = (day: { fits: number[] }) => day.fits.reduce((all, m) => all | m, 0);
  const possible = struck.reduce((left, day) => left & could(day), full);
  const never = (day: number, i: number) => on(day).fits.every((m) => !has(m, i));
  const bad: string[] = [];
  const must = (right: boolean, why: string) => void (right || bad.push(why));
  must(!/undefined|NaN/.test(bold + text), 'words');
  if (kind === 'none') must(!struck.length, 'there was a sabotage');
  if (kind === 'one' || kind === 'two') {
    must(bits(possible) === (kind === 'one' ? 1 : 2), 'how many are left');
    must(bold === `Only ${kind} player${kind === 'one' ? '' : 's'} could be the mole.`, 'how many are left, in words');
    for (let i = 0; i < n; i++) must(has(possible, i) || use.some((day) => never(day, i)), 'nobody else');
  }
  if (kind === 'out') {
    must(bits(possible & others) === n - 1 - out.length && out.every((i) => i !== you && !has(possible, i)), 'who is ruled out');
    must(bits(possible & others) >= 2, 'names the last one or two left');
    must(out.every((i) => use.some((day) => never(day, i))), 'they really stayed on a day the mole slipped away');
    if (use.length === 1) must(out.every((i) => never(use[0]!, i)), 'they really stayed that day');
    const day = on(use[0]!);
    if (text.startsWith('Nobody lied')) must(use.every((one) => on(one).lied === 0), 'nobody lied');
    if (text.includes('Nobody else lied')) must(day.lied > 0 && day.lied === bits(day.said) - day.slippedAway && day.fits.every((m) => (m & ~day.said) === 0), 'nobody else lied');
    if (text.includes('only fit')) must(day.said > 0 && day.fits.every((m) => (m & day.said) === 0), 'everyone who said so lied');
  } else must(!out.length, 'nobody is named');
  if (kind === 'open') must(struck.length > 0 && possible === (bold.includes('others') ? others : full), 'anyone');
  return { bad, possible };
}

const reason = ({ kind, use, text }: Hint) =>
  kind !== 'out' ? kind : use.length > 1 ? (text.startsWith('Nobody') ? 'out: nobody lied, several days' : 'out: numbers, several days') : text.startsWith('Nobody') ? 'out: nobody lied' : text.startsWith('On day') ? 'out: nobody else lied' : 'out: only fit if';
const seen = new Set<string>();
function check(days: readonly HintDay[], names: readonly string[], mole: Seat, you: Seat, last: boolean) {
  const said = hint(days, names, you, last);
  const { bad, possible } = prove(days, said, names.length, you);
  assert.deepEqual(bad, [], `${said.bold} ${said.text} ${JSON.stringify(days)}`);
  assert.ok(has(possible, mole), 'the real mole is always possible');
  seen.add(reason(said));
  return said;
}

test('the hint is never wrong, for every seat after every day of thousands of games', () => {
  const kinds: [role: 'innocent' | 'mole' | 'surprise', you: Player, others: Player][] = [['innocent', 'bot', 'bot'], ['surprise', 'chance', 'chance'], ['mole', 'bot', 'chance'], ['surprise', 'chance', 'bot']];
  for (const [role, you, others] of kinds)
    for (let seed = 0; seed < 500; seed++) {
      const { trip } = playThrough(seed, you, { role, others });
      const view = viewFor(trip, 0);
      const { days, players } = view;
      const names = players.map(({ name }) => name);
      days.forEach((_, i) =>
        names.forEach((_, seat) => {
          const soFar = days.slice(0, i + 1);
          const said = check(soFar, names, trip.mole, seat, i === 4);
          // The bots go by the same rule.
          if (said.kind === 'out') assert.deepEqual(names.flatMap((_, who) => (who === seat || couldBeMole({ ...view, seat, days: soFar }).includes(who) ? [] : [who])), said.out);
        }),
      );
    }
});

test('the hint is never wrong for groups of 4 to 8 on made-up days either', () => {
  let luck = 7;
  const below = (n: number) => ((luck = (Math.imul(luck, 1103515245) + 12345) >>> 0) >>> 8) % n;
  for (let game = 0; game < 20_000; game++) {
    const n = 4 + below(5);
    const mole = below(n);
    const names = [...'ABCDEFGH'].slice(0, n);
    const honest = 2 + below(6);
    const days = Array.from({ length: 1 + below(5) }, (_, i): HintDay => {
      const struck = below(2) === 1;
      const moves = names.map((_, seat) => (struck && seat === mole) || below(3) === 0);
      const alibis = moves.map((slipped) => (below(honest) ? slipped : !slipped));
      return { day: i + 1, sabotage: struck ? 'half' : 'none', slippedAway: moves.filter(Boolean).length, lied: moves.filter((slipped, seat) => slipped !== alibis[seat]).length, alibis: alibis.map((slipped) => (slipped ? 'slip' : 'stay')) };
    });
    check(days, names, mole, below(n), false);
  }
  // Every sentence it can say was tried.
  assert.deepEqual([...seen].sort(), ['none', 'one', 'open', 'out: nobody else lied', 'out: nobody lied', 'out: nobody lied, several days', 'out: numbers, several days', 'out: only fit if', 'two']);
});

const NAMES = ['Lena', 'Otto', 'Duchess', 'Juno', 'Bramble', 'Magda'];
/** `slips` are those who said they slipped away. */
const day = (n: number, slippedAway: number, lied: number, slips: number[], sabotage: PublicDay['sabotage'] = 'half'): HintDay => ({ day: n, sabotage, slippedAway, lied, alibis: NAMES.map((_, seat) => (slips.includes(seat) ? 'slip' : 'stay')) });
const said = (...days: HintDay[]) => {
  const { bold, text } = hint(days, NAMES, 0, days.length === 5);
  return `${bold} ${text}`;
};

test('the approved words', () => {
  assert.equal(said(day(3, 4, 0, [0, 1, 3, 5])), "It isn't Duchess or Bramble. Nobody lied on day 3, so they really stayed, while the mole slipped away.");
  assert.equal(said(day(3, 2, 1, [0, 3, 5])), "It isn't Otto, Duchess or Bramble. On day 3, three said they slipped away but only two did. Nobody else lied, so they really stayed, while the mole slipped away.");
  assert.equal(said(day(3, 2, 3, [3])), "It isn't Juno. The numbers for day 3 only fit if everyone who said they slipped away lied. So Juno really stayed, while the mole slipped away.");
  assert.equal(said(day(3, 5, 0, [0, 1, 3, 4, 5]), day(5, 5, 0, [0, 2, 3, 4, 5])), "It isn't Otto or Duchess. Nobody lied on days 3 and 5, so each of them really stayed on a day the mole slipped away.");
  assert.equal(said(day(3, 2, 0, [0, 1]), day(5, 2, 0, [0, 2])), 'Only one player could be the mole. Nobody else could have slipped away on both day 3 and day 5.');
  assert.equal(said(day(3, 3, 1, [1, 3])), "It could still be anyone. The mole slipped away on day 3, but the numbers don't rule out anyone.");
  assert.equal(said(day(3, 5, 0, [1, 2, 3, 4, 5])), "It could still be any of the others. The mole slipped away on day 3, but the numbers don't rule out anyone else.");
  assert.equal(said(day(1, 1, 1, [], 'none')), "It could be anyone. There's been no sabotage yet.");
  assert.equal(said(...[1, 2, 3, 4, 5].map((n) => day(n, 1, 1, [], 'none'))), 'It could be anyone. There was no sabotage.');
});

test('the hint is the same whatever your role is and whatever is hidden', () => {
  /** Everything only you or nobody may know, turned around. */
  const other = (trip: Trip): Trip => {
    const copy = structuredClone(trip);
    copy.mole = copy.mole === 0 ? 1 : 0;
    copy.errands[0] = copy.errands[0] === 1 ? 2 : 1;
    for (const { deeds, strike } of copy.history) {
      Object.assign(deeds[0]!, { follows: [{ who: 2, saw: 'slip' }], row: 'falseTrail' });
      if (strike) Object.assign(strike, { row: strike.row === 'falseTrail' ? 'coverStory' : 'falseTrail', trail: 3 });
    }
    return copy;
  };
  for (let seed = 0; seed < 40; seed++)
    for (const trip of playThrough(seed, 'chance', { keep: true }).moments.filter(({ phase, history }) => history.length && phase !== 'over')) {
      const [mine, theirs] = [trip, other(trip)].map((one) => viewFor(one, 0)) as [ReturnType<typeof viewFor>, ReturnType<typeof viewFor>];
      assert.notEqual(mine.you.mole, theirs.you.mole);
      assert.deepEqual(hintFor(theirs), hintFor(mine));
    }
});

test('the last ones left are never given to the screen', () => {
  const one = hint([day(3, 2, 0, [0, 1]), day(5, 2, 0, [0, 2])], NAMES, 3, false);
  assert.equal(one.kind, 'one');
  assert.deepEqual(Object.keys(one).sort(), ['bold', 'kind', 'out', 'text', 'use']);
  assert.deepEqual(one.out, []);
  for (const name of NAMES) assert.ok(!(one.bold + one.text).includes(name));
});
