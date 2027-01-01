// Compares the app's words with the approved design, which is a plain script for a browser.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

import { balances, costOf, EASY, energyAfter, EXTRA, GOAL, kmAdded, viewFor, type Ending, type ErrandView, type Move, type Player, type View } from '@trust-no-sole/engine';
import { examples } from '@trust-no-sole/engine/examples';

import { choosePace, chooseTurn, firstGame, newGame, next, seen } from '../game/flow.ts';
import { lessons, notesOf, type Lessons } from './first-game.ts';
import { mixedGame, playThrough } from '../../../packages/engine/src/random-games.ts';
import { hintFor, NOTES_ADD } from './hint.ts';
import { OTHERS_MAY_NOT } from './what-you-know.ts';
import { TRICKS } from './tricks.ts';
import { AFTER_THE_VOTE, closerToday, lostWords, mapNow, roadNow, type Road } from './road.ts';
import { A_TRICK, CANT_BE, EVERYONE, GROUP_SUSPECTS, NO_DAYS, NO_NIGHTS, NOBODY_PICKED, SPY_ONE_DAY, suspectsSoFar, TABS, THE_MOST, WHAT_THEY_SAID, whatEveryoneSaid, YOU_SAW, yourDays, type Line } from './your-notes.ts';
import { alibiGroups, ASKS, askFirst, askNew, FIRST_ROW, NEXT_TIME, SKIP_FIRST, HOW_LONG, NEW_GAME, goOn, BEFORE_ERRAND, endingWords, besideSoles, energyBox, energyLine, errandReward, errandStatus, errandTask, EVERYONE_STAYED, KEEPS_OLD, kmFor, nowSpying, planSpoken, spyingShort, YOU_ADD, YOU_STAY, NEXT_MILE, notEnough, soleSpoken, trackerWords, MOLE_MUST, moveSpoken, NO_SABOTAGE, BEFORE_ONE_VOTE, verdictAbout, votesTitle, yourVote, paceSpoken, PACES, paceWorth, replayDay, replayVotes, suspectYou, toRome, uses, whoDid, LEFT_TO_ROME, newDay, nameAndShoe, ROLE, ROWS, thousands, HOW_FAR, SPY_ON, STOP_AT_ALL, youGoSlow, type Said } from './words.ts';

const file = (path: string) => readFileSync(new URL(`../../../design/${path}`, import.meta.url), 'utf8');
/** A made-up game in the design: what the Headlines said, and what only you know. */
type Sample = { names: string[]; sus: number[][]; hint: Record<number, [string, string, number[]?]>; days: { day: number; sabotage: number; slippedAway: number; lied: number; away: number[]; did: Move; me: number; all: number | null; spied: number; saw: [number, Move][] }[] };
const D = vm.runInNewContext(`${['characters/cast.js', 'characters/mole.js', 'characters/soles.js', 'brand/brand.js', 'scenes/scenes.js', 'screens/screens.js'].map(file).join('\n')};({ paceNote, er, ways, howTo, solesLeft, uses, PACE, CARDS, STAYS, MOLE_MUST, whoDid, yourNotes, erLines, molesTricks, GAME1, GAME2, GAME3, NO_DAYS, NO_NIGHTS, NOBODY_PICKED, suspectsTab, HOW_FAR, STOP_AT_ALL, SPY_ON, youGoSlow, SPY_ONE_DAY, NEW_IDEA, SCREENS })`, {}) as {
  paceNote: (left: number, days: number, pace: number, mole?: boolean, reward?: boolean) => string;
  er: (what: string, bold: string, rest: string) => string;
  howTo: (o: { rules: number; open: 'all' }) => string;
  solesLeft: (left: number, days: number) => string;
  uses: (soles: number) => string;
  PACE: [string, string][];
  CARDS: [string, string, string, string][];
  STAYS: [string, string];
  MOLE_MUST: string;
  whoDid: (slippedAway: number) => string;
  yourNotes: (game: Sample, days: number, errands: string, o?: { more?: boolean }) => string;
  erLines: (what: string, bold: string, rest: string) => string;
  molesTricks: () => string;
  GAME1: Sample;
  GAME2: Sample;
  GAME3: Sample;
  NO_DAYS: string;
  NO_NIGHTS: string;
  NOBODY_PICKED: string;
  suspectsTab: (names: string[], nights: number[][]) => string;
  HOW_FAR: string;
  STOP_AT_ALL: { ask: string; why: string };
  SPY_ON: string[];
  youGoSlow: (km: number) => string;
  SPY_ONE_DAY: string;
  NEW_IDEA: Record<'pace' | 'spying' | 'saying' | 'sabotage' | 'vote', string>;
  SCREENS: { id: string; html: (night: boolean) => string }[];
};
const plain = (html: string) => html.replace(/<[^>]+>/g, ' ').replaceAll('&nbsp;', ' ').replace(/\s+/g, ' ').trim();
const { quick } = balances;

test('the paces: their cards, a distance for each move, and what a screen reader says', () => {
  assert.deepEqual(PACES.map(({ pace, name }) => [name, ...(['stay', 'slip'] as const).map((move) => `${kmFor(quick, 6, pace, move)} km`), spyingShort(pace)]), Array.from(D.CARDS, (card) => Array.from(card)));
  assert.equal(paceSpoken(EASY, quick, 6), 'Slow, adds 40 kilometres, uses 0 soles. No spying.');
  assert.equal(paceSpoken(GOAL, quick, 6), 'Steady, adds 80 kilometres, uses 1 sole. Spy on 1 player.');
  assert.equal(paceSpoken(EXTRA, quick, 6), 'Fast, adds 160 kilometres, uses 2 soles. Spy on up to 2 players.');
  assert.equal(paceSpoken(EXTRA, quick, 6, { reward: true }), 'Fast, adds 160 kilometres, uses 1 sole, errand reward. Spy on up to 2 players.');
  assert.equal(paceSpoken(GOAL, quick, 6, { reward: true }), paceSpoken(GOAL, quick, 6));
  // They follow what you'll do.
  assert.deepEqual(PACES.map(({ pace }) => paceSpoken(pace, quick, 6, { move: 'slip' })), ['Slow, adds 40 kilometres, uses 0 soles. No spying.', 'Steady, adds 60 kilometres, uses 1 sole. Spy on 1 player.', 'Fast, adds 120 kilometres, uses 2 soles. Spy on up to 2 players.']);
  // Spying does move the group less than the card shows, as the line above the cards says.
  for (const pace of [GOAL, EXTRA]) assert.equal(kmAdded(quick, 6, pace, 'slip') * 4, kmAdded(quick, 6, pace, 'stay') * 3);
  assert.deepEqual(PACES.map(({ pace, name }) => [name, paceWorth(pace, quick, 6)]), Array.from(D.PACE, ([name, worth]) => [name, worth]));
});

/** Every way to play the days after today: how many can have a turn at most, and the most energy they can use. */
function later(energy: number, days: number, reward: boolean): { turns: number; used: number } {
  if (!days) return { turns: 0, used: 0 };
  const ways = PACES.filter(({ pace }) => costOf(pace, reward) <= energy).map(({ pace }) => {
    const cost = costOf(pace, reward);
    const rest = later(energy - cost, days - 1, reward && pace !== EXTRA);
    return { turns: rest.turns + (pace === EASY ? 0 : 1), used: rest.used + cost };
  });
  return { turns: Math.max(...ways.map((one) => one.turns)), used: Math.max(...ways.map((one) => one.used)) };
}

test('the sentence beside the soles is true, and only there when a different pace helps, for every day, energy, pace and reward', () => {
  const seen = new Set<string>();
  for (const reward of [false, true])
    for (let day = 1; day <= 5; day++)
      for (let energy = 0; energy <= 7; energy++)
        PACES.forEach(({ pace }, i) => {
          const after = energyAfter(quick, energy, day, pace, reward);
          if (!after) return;
          const where = `${energy} energy on day ${day}, ${PACES[i]!.name}${reward ? ', with the reward' : ''}`;
          const days = 5 - day;
          const box = energyBox(energy, day, pace, quick, reward);
          assert.equal(box ?? '', plain(D.paceNote(energy, days, i, false, reward)), `the design: ${where}`);
          const best = later(after.left, days, reward && pace !== EXTRA);
          const spare = after.left - best.used;
          assert.equal(spare, after.wasted, where);
          if (!box) {
            // Nothing to say, or nothing to do about it.
            assert.ok(pace === EXTRA || !spare, where);
            assert.ok(pace === EASY || best.turns === days, where);
            return;
          }
          seen.add(box);
          const go = /^(Soles|A sole) to spare\. You can go (Fast|Steady)\.$/.exec(box);
          if (go) {
            const to = PACES.find(({ name }) => name === go[2])!.pace;
            assert.equal(go[1], energy === 1 ? 'A sole' : 'Soles', where);
            assert.ok(spare > 0 && to > pace, where);
            const then = energyAfter(quick, energy, day, to, reward);
            assert.ok(then, `can be paid for: ${where}`);
            assert.equal(later(then.left, days, reward && to !== EXTRA).turns, days, `costs no later turn: ${where}`);
            assert.ok(to === EXTRA || costOf(EXTRA, reward) > energy, `the fastest one: ${where}`);
            assert.ok(then.wasted < spare || to === EXTRA && reward, `wastes less: ${where}`);
            return;
          }
          // A shortage: a slower pace would leave more turns.
          assert.ok(pace !== EASY && best.turns < days, where);
          assert.ok(later(energy, days, reward).turns > best.turns, where);
          const expected = best.turns ? `After this, only ${best.turns} more day${best.turns > 1 ? 's' : ''} of spying.` : days === 1 ? 'After this, no spying tomorrow.' : `After this, no spying for ${days} days.`;
          assert.equal(box, expected, where);
        });
  for (const text of ['Soles to spare. You can go Fast.', 'A sole to spare. You can go Steady.', 'A sole to spare. You can go Fast.', 'After this, only 1 more day of spying.', 'After this, no spying tomorrow.', 'After this, no spying for 2 days.']) assert.ok(seen.has(text), text);
  // The approved examples.
  assert.equal(energyBox(5, 4, EXTRA, quick), null);
  assert.equal(energyBox(5, 4, GOAL, quick), 'Soles to spare. You can go Fast.');
  assert.equal(energyBox(5, 3, GOAL, quick), null);
  assert.equal(energyBox(3, 3, EXTRA, quick), 'After this, only 1 more day of spying.');
  assert.equal(energyBox(1, 5, EASY, quick, true), 'A sole to spare. You can go Fast.');
  assert.equal(energyBox(1, 5, EASY, quick), 'A sole to spare. You can go Steady.');
  assert.equal(energyBox(0, 3, EASY, quick), null);
});

test('the words beside the soles', () => {
  assert.deepEqual(([[7, 1], [6, 2], [1, 4], [3, 5], [1, 5], [0, 3]] as const).map(([energy, day]) => energyLine(energy, day, quick)), ['Make 7 soles last 5 days.', 'Make 6 soles last 4 days.', 'Make 1 sole last 2 days.', '3 soles for today.', '1 sole for today.', 'You have no soles left.']);
  for (let left = 0; left <= 7; left++) for (let day = 1; day <= 5; day++) assert.equal(plain(D.solesLeft(left, 5 - day)), energyLine(left, day, quick));
  // Before a pace is chosen there is nothing it uses.
  assert.equal(soleSpoken(7, 7, null), '7 of 7 soles left.');
  assert.equal(soleSpoken(7, 7, 1), '7 of 7 soles left. This pace uses 1.');
  assert.equal(soleSpoken(0, 7, 0), '0 of 7 soles left. This pace uses 0.');
});

test('what a pace uses, and a pace you have too few soles for', () => {
  assert.deepEqual([0, 1, 2].map(uses), ['Uses 0 soles', 'Uses 1 sole', 'Uses 2 soles']);
  assert.deepEqual([0, 1, 2].map(uses), [0, 1, 2].map((soles) => D.uses(soles)));
  assert.deepEqual([1, 0].map(notEnough), ['You only have 1 sole left.', 'You have no soles left.']);
});

test('room is kept for everything a tap can put beside the soles, as far as a real game can go', () => {
  // Every number of soles a day can begin with, with and without a reward.
  const could = new Set<string>();
  const go = (day: number, energy: number, reward: boolean) => {
    for (const text of besideSoles(energy, day, quick, reward)) could.add(text);
    if (day === 5) return;
    for (const { pace } of PACES) {
      const left = energy - costOf(pace, reward);
      if (left < 0) continue;
      const box = energyBox(energy, day, pace, quick, reward);
      if (box) assert.ok(besideSoles(energy, day, quick, reward).includes(box));
      for (const earned of [reward && pace !== EXTRA, day > 0]) go(day + 1, left, earned);
    }
  };
  go(1, 7, false);
  assert.ok(![...could].some((text) => /(for|only) [34] /.test(text)), [...could].join('\n'));
  assert.equal([...could].sort((a, b) => b.length - a.length)[0], 'After this, only 1 more day of spying.');
});

test('no screen of the design, and no words of the app, say energy', () => {
  for (const { id } of D.SCREENS) assert.doesNotMatch(screen(id), /energy/i, id);
  assert.doesNotMatch(plain(D.howTo({ rules: 5, open: 'all' })), /energy/i);
  const { card, topics } = JSON.parse(readFileSync(new URL('how-to-play.json', import.meta.url), 'utf8')) as { card: object[]; topics: { title: string; blocks: object[] }[] };
  assert.doesNotMatch(JSON.stringify([card, topics.map(({ title, blocks }) => [title, blocks])]), /energy/i);
});

test('what you\'ll do: the buttons have the distances, and the page says the rest', () => {
  assert.equal(moveSpoken('stay', GOAL, quick, 6), 'Keep going, adds 80 kilometres.');
  assert.equal(moveSpoken('slip', GOAL, quick, 6), 'Stop to spy, adds 60 kilometres.');
  assert.equal(moveSpoken('slip', EXTRA, quick, 6, ['Juno', 'Pip']), 'Stop to spy on Juno and Pip, adds 120 kilometres.');
  assert.equal(HOW_FAR, 'How far will you go today?');
  assert.deepEqual(STOP_AT_ALL, { ask: 'Will you stop to spy?', why: 'Stop, and see if someone stopped too.' });
  assert.deepEqual(SPY_ON, ['Who will you spy on?', 'Spy on one or two players']);
  assert.equal(youGoSlow(40), 'Today you go Slow and add 40 km.');
  assert.deepEqual([HOW_FAR, STOP_AT_ALL.ask, STOP_AT_ALL.why, ...SPY_ON, youGoSlow(40), MOLE_MUST], [D.HOW_FAR, D.STOP_AT_ALL.ask, D.STOP_AT_ALL.why, ...D.SPY_ON, D.youGoSlow(40), D.MOLE_MUST]);
  assert.ok(screen('dayslip').includes(`${HOW_FAR} `));
  assert.ok(screen('dayslip').includes(`${STOP_AT_ALL.ask} ${STOP_AT_ALL.why} Keep going ${YOU_ADD} 160 km Stop to spy ${YOU_ADD} 120 km ${SPY_ON[1]}`));
  assert.deepEqual([YOU_STAY.bold, YOU_STAY.text], Array.from(D.STAYS));
  assert.equal(planSpoken(60), 'You plan to add 60 kilometres today.');
  assert.equal(nowSpying('Bramble'), 'Now spying on Bramble only.');
});

test('what a page asks for is what the design says, once, inside the frame around what is missing', () => {
  for (const [id, words, next] of [['turnfar', ASKS.far, 'Slow'], ['turnask', ASKS.do, 'Stop, and'], ['turnwho', ASKS.who, 'Otto'], ['turnsay', ASKS.say, 'I kept going'], ['suspectask', ASKS.pick, 'Sam'], ['verdictask', ASKS.pick, 'Sam'], ['shoeask', ASKS.name, 'Continue']] as const) {
    const [before, after, ...more] = screen(id).split(words);
    assert.equal(more.length, 0, id);
    assert.ok(after!.trim().startsWith(next), id);
    // Never above the button.
    assert.ok(!before!.includes('Your notes Hold'), id);
  }
});

test('Home with a game: the design has the same rows, and the question never says more than the day', () => {
  assert.ok(screen('homegame').includes(`Continue ${goOn(3, quick)} ${NEW_GAME} ${HOW_LONG}`));
  assert.equal(askNew(3, quick).message, "Your game on day 3 will end. You can't get it back.");
  assert.equal(askNew(5, quick).message, "Your game on the last day will end. You can't get it back.");
  // The first game's own lines.
  assert.ok(screen('firsthome').includes(`Continue ${goOn(2, quick, true)} ${NEW_GAME} ${HOW_LONG}`));
  assert.equal(goOn(5, quick, true), 'First game, last day');
  assert.ok(screen('howto').includes(`${FIRST_ROW.title} ${FIRST_ROW.about} Getting to Rome`));
  assert.ok(screen('shoe').endsWith(`Continue ${SKIP_FIRST}`));
  assert.ok(!screen('myshoe').includes(SKIP_FIRST));
  assert.ok(screen('firstagain').includes(`When are we playing again? ${NEXT_TIME}`));
  assert.ok(!screen('again').includes(NEXT_TIME));
  const { title, message, no, yes } = askFirst(3, quick);
  assert.deepEqual([title, message, no, yes], ['Start the first game?', "Your game on day 3 will end. You can't get it back.", 'Keep playing', 'Start']);
});

/** Everything the explanation shows, from the top. */
const tricks = [TRICKS.intro, ...TRICKS.list.flatMap(({ name, text, happened, seen }) => [name, TRICKS.use, text, ...TRICKS.heads, happened.text, seen.text]), TRICKS.trust, ...TRICKS.answers.flatMap(({ when, then }) => [when, then])];
test("the mole's tricks: the same words on their own page, inside Your notes and in How to play", () => {
  const words = tricks.join(' ');
  assert.equal(plain(D.molesTricks()), words);
  assert.equal(screen('tricks'), `${TRICKS.title} ${words} Continue`);
  assert.ok(screen('notestrick').includes(`Back ${TRICKS.title} ${words}`));
  assert.equal(TRICKS.use, 'Once a game');
  // It explains the rules, and never what happened in this game.
  assert.doesNotMatch(words, /was used|has used|have used|today|tonight/i);
});

test('How to play says exactly the approved words', () => {
  type Block = Record<string, string | string[] | string[][]>;
  const { card, topics } = JSON.parse(readFileSync(new URL('how-to-play.json', import.meta.url), 'utf8')) as { card: Block[]; topics: { title: string; blocks: Block[] }[] };
  const said = (blocks: Block[]) => blocks.flatMap((block) => (block.tricks ? tricks : Object.values(block).flat(2)));
  const app = [...said(card), FIRST_ROW.title, FIRST_ROW.about, ...topics.flatMap(({ title, blocks }) => [title, ...said(blocks)])].join(' ');
  const letters = (text: string) => text.replace(/\*\*/g, '').replace(/\s+/g, '');
  assert.equal(letters(app), letters(plain(D.howTo({ rules: 2, open: 'all' })).replace(/^How to play /, '')));
  assert.equal(card.at(-1)!.p, "The steps your phone counts don't matter in a quick game. You choose how fast to go, and going faster uses more soles.");
  const energy = (JSON.parse(readFileSync(new URL('how-to-play.json', import.meta.url), 'utf8')) as { topics: { id: string; title: string }[] }).topics.find(({ id }) => id === 'energy')!;
  assert.equal(energy.title, 'Quick game: your day and your soles');
  // The two pages keep their names.
  assert.match(screen('suspect'), /^Sole Suspect /);
  assert.match(screen('verdict'), /^The Verdict 150 km left this morning Today: after the vote Who is the mole\? Whoever gets the most votes is named\. A tie names nobody\. It could still be anyone\./);
  // A quick game always asks for a vote.
  assert.doesNotMatch(app + screen('verdict'), /don't vote/);
});

test('alibis are counted in words', () => {
  assert.deepEqual(alibiGroups(['stay', 'stay', 'stay', 'stay', 'stay', 'stay']).map(({ title }) => title), ['All six say they kept going']);
  assert.deepEqual(alibiGroups(['stay', 'slip', 'stay', 'stay', 'stay', 'stay']).map(({ title }) => title), ['Five say they kept going', 'One says they stopped']);
});

const html = (id: string) => D.SCREENS.find((one) => one.id === id)!.html(true);
const screen = (id: string) => plain(html(id));

test('the distances on the Headline', () => {
  assert.equal(toRome(1080), '1,080 km left to Rome');
  assert.equal(toRome(0), "You're in Rome");
  assert.ok(screen('headline').includes(`${closerToday(150)} ${toRome(870)} ${lostWords(430, 580)} 2 stopped`));
  assert.ok(screen('missed').includes(`${closerToday(590)} ${toRome(280)} 1 stopped 0 lied No sabotage today`));
  // Each distance is there once.
  for (const id of ['headline', 'missed']) assert.doesNotMatch(screen(id), /travelled|moved|to go/, id);
  assert.ok(screen('last').includes(`Did you make it? 150 km left this morning ${AFTER_THE_VOTE} 1 stopped`));
  assert.doesNotMatch(screen('last'), /closer|km lost|left to Rome|hidden/);
});
test('the bar has the approved words on every page', () => {
  const told = { balance: quick, ending: null };
  const day = (covered: number | null, lost: number | null, left: number | null) => ({ day: 1, covered, lost, left, sabotage: 'none' as const, slippedAway: 0, lied: 0, alibis: [], suspected: null });
  const has = (id: string, { words, right }: Road) => assert.ok(screen(id).includes(`${words} ${right}`), `${id}: ${words} ${right}`);
  has('energy', roadNow({ ...told, day: 3, phase: 'day', left: 870, days: [day(580, 430, 870)] }));
  has('suspect', roadNow({ ...told, day: 2, phase: 'night', left: 870, days: [day(580, 430, 870)] }));
  for (const id of ['last', 'verdict']) has(id, roadNow({ ...told, day: 5, phase: 'vote', left: 150, days: [day(520, 390, 150), day(null, null, null)] }));
  has('replay', roadNow({ ...told, day: 5, phase: 'over', left: 0, days: [day(580, 430, 870), day(520, 390, 150), day(620, 460, 0)], ending: { spare: 10 } }));
  // It stays off the private pages, the map and the ending, which say it themselves or shouldn't.
  for (const id of ['role', 'errand', 'finished', 'suspects', 'newday', 'barmap', 'unmask', 'howto']) assert.ok(!html(id).includes('class="road"'), id);
});

/** What the player of one of the design's games may know after some days. */
const sample = ({ names, days }: Sample, n: number, mole = false) => ({
  seat: 0,
  balance: quick,
  players: Array.from(names, (name) => ({ name })),
  days: Array.from(days.slice(0, n), ({ day, all, sabotage, slippedAway, lied, away }) => ({ day, covered: all, sabotage: sabotage ? 'half' : 'none', slippedAway, lied, alibis: Array.from(names, (_, i) => (away.includes(i) ? 'slip' : 'stay')) })),
  you: { mole, days: Array.from(days.slice(0, n), ({ day, me, did, spied, saw }) => ({ day, km: me, move: did, followed: !!spied, saw: Array.from(saw, ([who, what]) => ({ who, saw: what })) })) },
}) as unknown as View;
const inFull = ({ text, trick, end }: Line) => text + (trick ? A_TRICK : '') + end;

/** Every word on Suspects: the table, then the same by night for large text. */
function nightsInFull(names: readonly string[], totals: readonly number[][]) {
  const { nights, rows, key, nobody } = suspectsSoFar({ seat: 0, players: Array.from(names, (name) => ({ name })), days: Array.from(totals, (one, i) => ({ day: i + 1, suspected: Array.from(one) })) } as unknown as View);
  const legend = key ? [THE_MOST] : [];
  const table = [...nights.map(({ night }) => `Night ${night}`), ...rows.flatMap(({ seat, name }) => [name, ...nights.map(({ counts }) => counts[seat]!)])];
  return [GROUP_SUSPECTS, ...table, ...legend, ...(nobody ? [nobody] : []), GROUP_SUSPECTS, ...legend, ...nights.flatMap(({ night, lines }) => [`Night ${night}`, ...(lines.length ? lines.flatMap(({ name, count }) => [name, count]) : [NOBODY_PICKED])])].join(' ');
}

test('Your notes says exactly the approved words, in every tab', () => {
  for (const [game, n] of [[D.GAME1, 2], [D.GAME1, 3], [D.GAME1, 5], [D.GAME2, 3], [D.GAME2, 5], [D.GAME3, 5]] as const) {
    const view = sample(game, n);
    if (game.hint[n]) {
      const { bold, text, out } = hintFor(view);
      const [approved, why, who = []] = game.hint[n]!;
      assert.deepEqual([bold, text, out], [approved, why, Array.from(who)]);
    }

    const html = D.yourNotes(game, n, '').replace(/<div class="yw">.*?(?=<\/div><div class="tp|<div class="ys")/g, '').split('<div class="yk"')[0]!;
    const design = plain(html.replaceAll(' .', '.'));
    const said = whatEveryoneSaid(view);
    const low = (move: Move) => (move === 'slip' ? 'stopped' : 'kept going');
    const heads = said.days.map(({ day, sabotage }) => `Day ${day}${sabotage ? ' Sabotage' : ''}`).join(' ');
    const rows = (all: typeof said.rows) => all.map(({ name, squares }) => [name, ...squares.map((one) => (one.said === 'slip' ? 'Stopped' : 'Kept going')), ...squares.flatMap(({ clash }) => (clash ? [`You saw: ${low(clash)}`] : []))].join(' ')).join(' ');
    const { box } = said;
    const first = [...TABS, box.bold, box.text.join(A_TRICK), ...(box.yours ? [OTHERS_MAY_NOT] : []), heads, rows(said.rows), ...said.saw.map(inFull), ...(said.ruledOut ? [said.ruledOut.title, ...(said.ruledOut.text ? [said.ruledOut.text] : []), ...said.ruledOut.rows.map(({ name }) => name), WHAT_THEY_SAID, rows(said.ruledOut.rows)] : [])].join(' ');
    assert.ok(design.replaceAll(' .', '.').includes(first), `${first}\n${design}`);

    const { days, saw, waits } = yourDays(view);
    const row = (name: string, square: (day: (typeof days)[number]) => string | number) => `${name} ${days.map(square).join(' ')}`;
    const did = (move: Move) => (move === 'slip' ? 'Stopped' : 'Kept going');
    const second = [heads, row('You did', (day) => did(day.did)), row('You said', (day) => did(day.said) + (day.lie ? ' Lie' : '')), row('Spied on you', ({ spied }) => (spied ? 'Yes' : 'No')), row('You added', ({ km, of }) => `${km} km of ${of ?? '?'}`), EVERYONE, row('Stopped', ({ slippedAway }) => slippedAway), row('Lied', ({ lied }) => lied), ...(waits ? [waits] : [])].join(' ');
    // The same marks as in the design, in the same places: on the rows, then before the lines.
    const marks = [...said.rows.flatMap(({ squares }) => squares), ...said.saw, ...(said.ruledOut?.rows.flatMap(({ squares }) => squares) ?? [])].flatMap(({ mark }) => (mark ? [mark] : []));
    assert.deepEqual(Array.from(html.matchAll(/class="mk( ne)?"/g), ([, not]) => (not ? 'other' : 'same')), marks);
    assert.ok(design.includes(second), `${second}\n${design}`);
    assert.ok(design.includes([YOU_SAW, ...saw.map((line) => `Day ${line.day} ${inFull(line)}`), GROUP_SUSPECTS].join(' ')), design);
    assert.ok(design.endsWith(nightsInFull(game.names, game.sus.slice(0, n - 1))), design);
  }
  assert.ok(screen('notes').includes(CANT_BE));
  assert.deepEqual([NO_DAYS, SPY_ONE_DAY], [D.NO_DAYS, D.SPY_ONE_DAY]);
});

test('Suspects says exactly the approved words before the first morning, after a tie and after a night with no picks', () => {
  const names = ['Lena', 'Otto', 'Juno'];
  for (const nights of [[[0, 2, 1]], [[1, 1, 0], [0, 0, 0]], [[0, 0, 0], [0, 0, 0]]]) assert.equal(plain(D.suspectsTab(names, nights)), nightsInFull(names, nights));
  assert.equal(plain(D.suspectsTab(names, [])), NO_NIGHTS);
});

test('the hint is on both pages where you pick someone', () => {
  for (const [id, n] of [['suspect', 2], ['verdict', 5]] as const) {
    const { bold, text } = hintFor(sample(D.GAME1, n));
    assert.ok(screen(id).includes(`${bold} ${text} ${NOTES_ADD}`), id);
  }
});

test('who could have done it', () => {
  assert.equal(whoDid(3), 'One stopped to do it, the other 2 to spy');
  assert.equal(whoDid(1), 'The only player who stopped did it');
  assert.equal(whoDid(2), 'One stopped to do it, the other to spy');
  for (const n of [1, 2, 5]) assert.equal(whoDid(n), D.whoDid(n));
  for (const id of ['headline', 'last']) assert.match(screen(id), /The mole blew up the bridge (One stopped to do it, the other (\d )?to spy|The only player who stopped did it)/);
});

test('the map that opens from the bar has the approved words', () => {
  const told = { balance: quick, ending: null };
  const day = (covered: number | null, lost: number | null, left: number | null) => ({ day: 1, covered, lost, left, sabotage: 'none' as const, slippedAway: 0, lied: 0, alibis: [], suspected: null });
  const said = (view: Parameters<typeof mapNow>[0]) => {
    const { title, distance, under, line } = mapNow(view);
    return [title, distance, under, line].filter(Boolean).join(' ');
  };
  const approved = (id: string) => screen(id).replace(/^ ?Calais Paris Lyon Milan Pisa Rome /, '');
  assert.equal(said({ ...told, day: 3, phase: 'day', left: 870, days: [day(580, 430, 870)] }), approved('barmap'));
  assert.equal(said({ ...told, day: 2, phase: 'night', left: 870, days: [day(580, 430, 870)] }), approved('barmapnight'));
  assert.equal(said({ ...told, day: 5, phase: 'vote', left: 150, days: [day(520, 390, 150), day(null, null, null)] }), approved('barmapfog'));
  assert.equal(said({ ...told, day: 4, phase: 'night', left: 0, days: [day(480, 0, 0)] }), approved('barmaprome'));
  assert.equal(said({ ...told, day: 5, phase: 'over', left: 10, days: [day(540, 400, 880), day(580, 580, 200), day(740, 550, 10)], ending: { spare: -10 } }), approved('barmapend'));
});

test('the map that opens a new day', () => {
  const said = (day: number, ...lefts: number[]) => {
    const { title, to, line } = newDay({ day, balance: quick, days: lefts.map((left) => ({ left })), left: lefts.at(-1)! });
    return `${title} ${toRome(to)} ${line} Continue`;
  };
  // The map's own words are the six towns.
  const approved = (id: string) => screen(id).replace(/ Calais Paris Lyon Milan Pisa Rome /, ' ');
  assert.equal(said(2, 1120), approved('newday'));
  assert.equal(said(3, 1120, 1120), approved('newdaystay'));
  assert.equal(said(5, 1120, 840, 280, 280), approved('newdayfog'));
  assert.equal(said(4, 400, 60, 0), approved('newdayrome'));
  // Day 1, before anyone has moved, in its own words. It says the days as well.
  const first = newDay({ day: 1, balance: quick, days: [], left: 1800 });
  assert.equal(`${first.title} ${thousands(first.to)} km ${first.under} ${first.line} Continue`, approved('newday1'));
  assert.deepEqual([first.from, first.first, first.fog], [1800, true, false]);
  assert.equal(newDay({ day: 1, balance: { ...quick, days: 1 }, days: [], left: 1800 }).under, 'in 1 day');
  // In the very town, the next one is ahead.
  assert.match(said(2, 1500), /Next town: Lyon/);
  assert.match(said(2, 1510), /Next town: Paris/);
  assert.match(said(3, 1000, 10), /Next town: Rome/);
});

test('suspicions', () => {
  assert.equal(suspectYou(0), 'Nobody suspects you. Yet.');
  assert.equal(suspectYou(1), 'One player suspects you.');
  assert.equal(suspectYou(3), 'Three players suspect you.');
});

test('your name and shoe, as on Home and in Settings', () => {
  assert.equal(nameAndShoe({ name: 'Lena', shoe: 'rufus' }), 'Lena, sneaker');
  assert.equal(nameAndShoe({ name: 'Sam', shoe: 'magda' }), 'Sam, ankle boot');
  assert.ok(screen('home2').includes('Name and shoe Lena, sneaker'));
});

test('the distance left has the same words everywhere', () => {
  assert.equal(toRome(290), `290 km ${LEFT_TO_ROME}`);
  for (const id of ['day', 'evening', 'map', 'mapfog', 'off']) assert.match(screen(id), /\d km left to Rome/);
});

const going = (errand: ErrandView['errand'], change: Partial<ErrandView> = {}): ErrandView => ({ errand, doneOn: null, ended: false, status: 'open', daysLeft: 2, chances: 2, soFar: [], ...change });
const CAST = ['Lena', 'Otto', 'Magda', 'Pip'].map((name) => ({ name })) as unknown as Player[];

test('how far along each errand is', () => {
  const said = (errand: ErrandView, you: { free: boolean; energy: number | null; days?: { day: number; saw: { who: number; saw: Move }[] }[] } = { free: false, energy: 3 }) => errandStatus(errand, { days: [], ...you }, CAST).join(' ').trim();
  for (const errand of [1, 2, 7, 8] as const) assert.equal(said(going(errand)), 'Not done yet. 2 days left.');
  assert.equal(said(going(1, { daysLeft: 1, chances: 1 })), 'Not done yet. 1 day left.');
  assert.equal(said(going(3)), 'Not done yet. 2 mornings left.');
  assert.equal(said(going(6, { chances: 1 })), 'Not done yet. 1 night left.');
  assert.equal(said(going(4, { chances: 3 })), '0 of 3 nights done. 3 nights left.');
  assert.equal(said(going(4, { soFar: [{ day: 1, who: 1 }] })), "1 of 3 nights done. Tonight, don't pick Otto again.");
  assert.equal(said(going(4, { chances: 1, soFar: [{ day: 1, who: 1 }, { day: 2, who: 2 }] })), "2 of 3 nights done. Tonight is the last. Don't pick Otto or Magda again.");
  assert.equal(said(going(5, { daysLeft: 3, chances: 3 })), '0 of 2. 3 days left.');
  assert.equal(said(going(5, { soFar: [{ day: 2, who: 2 }, { day: 2, who: 3 }] })), '1 of 2. You spied on Magda and Pip on day 2. 2 days left.');
  assert.equal(said(going(5, { daysLeft: 1, chances: 1, soFar: [{ day: 2, who: 3 }, { day: 3, who: 1 }] })), '1 of 2. You spied on Pip on day 2 and Otto on day 3. 1 day left.');
  assert.equal(said(going(4, { status: 'blocked' })), "This can't be finished now.");
  // Whoever spied on day 1 may think it counts.
  const spied = (day: number) => ({ free: false, energy: 3, days: [{ day, saw: [{ who: 2, saw: 'stay' as const }] }] });
  assert.equal(said(going(5, { soFar: [{ day: 2, who: 2 }] }), spied(1)), `1 of 2. You spied on Magda on day 2. ${BEFORE_ERRAND} 2 days left.`);
  assert.equal(said(going(5), spied(1)), `0 of 2. ${BEFORE_ERRAND} 2 days left.`);
  assert.equal(BEFORE_ERRAND, 'Day 1 was before you got this errand.');
  assert.doesNotMatch(said(going(5, { soFar: [{ day: 2, who: 2 }] }), spied(2)), /Day 1/);
  for (const one of [going(1), going(4), going(7), going(5, { status: 'blocked' }), going(5, { status: 'missed' }), going(5, { status: 'done' }), going(5, { status: 'used' })]) assert.doesNotMatch(said(one, spied(1)), /Day 1/);
  assert.equal(said(going(1, { status: 'missed', daysLeft: 0 })), 'Not finished. Time is up. It costs you nothing.');
  assert.equal(said(going(1, { status: 'done' }), { free: true, energy: 3 }), 'Done. Your next Fast day uses 1 sole instead of 2.');
  assert.equal(said(going(1, { status: 'done' }), { free: false, energy: 0 }), "Done. You have no soles left, so you can't use your reward.");
  // The last day is over, so there is no next Fast day.
  assert.equal(said(going(1, { status: 'done' })), 'Done.');
  assert.equal(said(going(1, { status: 'used' })), 'Done. You used your reward.');
});

test('the errand is in the approved words on every screen that shows it', () => {
  const box = (errand: ErrandView, free = false) => plain(D.erLines(errandTask(errand.errand), ...errandStatus(errand, { free, energy: 3, days: [] }, CAST)));
  for (const id of ['suspect', 'found', 'suspects']) assert.ok(screen(id).includes(box(going(1, { status: id === 'suspects' ? 'open' : 'done' }), true)), id);
  for (const id of ['last', 'verdict', 'notes5', 'notesdays']) assert.ok(screen(id).includes(box(going(1, { status: 'used' }))), id);
  // Your role no longer has it.
  assert.doesNotMatch(screen('panel').split('What the mole can do')[0]!, /errand/i);
  assert.ok(screen('errand').includes('Finish yours by day 4 and your next Fast day uses 1 sole instead of 2. Nobody else sees it.'));
  assert.ok(screen('energyr').includes('Errand reward Fast Uses 1 sole Spy on up to 2'));
  // The task itself says "spy on".
  assert.equal(errandTask(5), 'Spy on the same person twice.');
  assert.equal(errandTask(7), 'Have someone spy on you on a day you keep going.');
});

test('the page for a finished errand', () => {
  assert.equal(NEXT_MILE, 'Your next Fast day uses 1 sole instead of 2.');
  assert.equal(errandReward({ free: true, last: false }), NEXT_MILE);
  assert.equal(errandReward({ free: true, last: true }), `${NEXT_MILE} Tomorrow is your last chance to use it.`);
  assert.equal(errandReward({ free: false, last: true }), "A Fast day that uses only 1 sole. But you have no soles left, so you can't use it in this game.");
  assert.match(screen('finished'), /^Day 2 of 5 You have private news Check nobody is looking\. Only for you Hold, or tap twice /);
  for (const [id, words] of [['finished', errandReward({ free: true, last: false })], ['finished4', errandReward({ free: true, last: true })], ['finished0', errandReward({ free: false, last: true })]] as const) assert.ok(screen(id).includes(`Errand done ${errandTask(1)} Your reward ${words}`), id);
});

test('the errand on the green buttons gives nothing away about which one it is', () => {
  assert.deepEqual(trackerWords('open', 3), ['Errands', '3 days left']);
  assert.deepEqual(trackerWords('open', 1), ['Errands', '1 day left']);
  assert.deepEqual(trackerWords('done', 3), ['Errand', 'Done']);
  assert.deepEqual(trackerWords('up', 0), ['Errand', 'Time is up']);
  assert.ok(screen('energy').includes(`Your notes Hold, or tap twice ${trackerWords('open', 2).join(' ')}`));
  assert.ok(screen('suspects').includes(`Your notes Hold, or tap twice ${trackerWords('open', 2).join(' ')}`));
  assert.ok(screen('last').includes(`Your notes Hold, or tap twice ${trackerWords('done', 0).join(' ')}`));
});

test('Your shoe has the approved line about a game in progress, and only when changing them', () => {
  assert.equal(KEEPS_OLD, 'Your current game keeps your old name and shoe.');
  assert.ok(screen('myshoe').includes(KEEPS_OLD));
  assert.ok(!screen('shoe').includes(KEEPS_OLD));
});

test('no screen of a quick game mentions a free extra mile', () => {
  for (const id of ['headline', 'found', 'notes', 'notes5', 'notesdays', 'tricks', 'panel', 'last', 'suspect', 'verdict', 'howto', 'errand', 'finished']) assert.doesNotMatch(screen(id), /free extra mile/i, id);
});

test('a quick game never uses the old names of the paces', () => {
  const old = /extra mile|\b(Goal|Easy)\b/i;
  assert.doesNotMatch(readFileSync(new URL('how-to-play.json', import.meta.url), 'utf8'), old);
  for (const id of ['energy', 'energyr', 'panel', 'panelm', 'errand', 'finished', 'finished4', 'finished0', 'headline', 'found', 'suspect', 'suspects', 'notes', 'notes5', 'notesdays', 'tricks', 'last', 'verdict', 'replay', 'howto', 'mybag']) assert.doesNotMatch(screen(id), old, id);
  assert.equal(errandTask(8), 'Stop to spy on a Fast day.');
  assert.match(plain(D.paceNote(3, 2, 0, true)), /You can't sabotage on a Slow day\.$/);
});

test('nothing a player reads says "follow", or "spy" as a person outside the explanation of the tricks', () => {
  const app = [readFileSync(new URL('how-to-play.json', import.meta.url), 'utf8').replace('"id": "follow"', ''), ...D.SCREENS.flatMap(({ html }) => [plain(html(true)), plain(html(false))])].join('\n');
  assert.doesNotMatch(app, /follow/i);
  // Approved on 31 December 2026 for that one place, where it means anyone who spies.
  assert.doesNotMatch(app.replaceAll(TRICKS.intro, '').replaceAll(TRICKS.heads[1]!, ''), /\b(a|the) spy\b|\bspies\b(?! on)/i);
});

test('when your vote decides: the Verdict, the unmasking and the replay say what the design says', () => {
  const players = ['Lena', 'Sam', 'Bramble', 'Pip', 'Otto', 'Magda'].map((name, seat) => ({ name, shoe: 'rufus', bot: seat > 0 })) as Player[];
  const mine = { oneVote: true, votes: [5, null, null, null, null, null], counts: [0, 0, 0, 0, 0, 1], mole: 5, named: 5, spare: -10, result: 'named' } as unknown as Ending;
  for (const id of ['verdict1', 'verdictask']) assert.ok(screen(id).includes(`Who is the mole? ${verdictAbout({ balance: quick, players })} It could still be anyone.`), id);
  // With a friend, or in a game from before, the most votes decide.
  const { oneVote: _, ...before } = quick;
  for (const view of [{ balance: quick, players: players.map((one, seat) => ({ ...one, bot: seat > 1 })) }, { balance: before, players }]) assert.ok(screen('verdict').includes(`Who is the mole? ${verdictAbout(view)} It could still be anyone.`));
  const letters = (text: string) => text.replace(/\s+/g, '');
  assert.ok(letters(screen('unmask1')).includes(letters(['It was Magda', flat(yourVote(mine, players)!.said), ...endingWords(mine, players, 0), 'See what'].join(''))));
  const [vote, ...more] = replayVotes(mine, players, 0);
  assert.equal(more.length, 0);
  assert.ok(letters(screen('replay1')).endsWith(letters(`${votesTitle(mine)}${flat(vote!.said)}Continue`)));
  assert.equal(yourVote({ counts: [0, 0, 0, 0, 0, 0] }, players), null);
});

test('How to play from a game where the most votes decide puts back exactly the lines that changed', () => {
  const { topics } = JSON.parse(readFileSync(new URL('how-to-play.json', import.meta.url), 'utf8')) as { topics: { blocks: { p?: string; ul?: string[] }[] }[] };
  const lines = topics.flatMap(({ blocks }) => blocks.flatMap(({ p, ul }) => [...(p ? [p] : []), ...(ul ?? [])]));
  for (const line of Object.keys(BEFORE_ONE_VOTE)) assert.equal(lines.filter((one) => one === line).length, 1, line);
});

test('the ending says so when the group named you', () => {
  const players = [{ name: 'Lena' }, { name: 'Pip' }, { name: 'Otto' }] as unknown as Player[];
  const about = (result: Ending['result'], named: number | null, spare: number) => endingWords({ result, named, spare } as Ending, players, 0)[1];
  assert.equal(about('rome', 0, 40), 'You reached Rome, though the group named you.');
  assert.equal(about('mole', 0, -1220), 'You were 1,220 km short, and the group named you.');
  assert.equal(about('rome', 1, 40), 'You reached Rome, though you blamed the wrong player.');
  assert.equal(about('mole', 1, -220), 'You were 220 km short, and you blamed Pip.');
  assert.equal(about('rome', null, 40), 'You reached Rome, though a tie named nobody.');
});

test('what the mole can do, in an innocent\'s role panel: a list, with nothing to tap', () => {
  const list = ROWS.map(({ name, what, left }) => `${name} ${left} ${what}`.replace('  ', ' ')).join(' ');
  assert.equal(list, 'No sabotage The mole does nothing today Sabotage 3 uses Blows up the bridge. The group loses most of the day\'s distance, or all of it if the mole went Fast Sabotage + False Trail 1 use Someone else looks as if they stopped Sabotage + Cover Story 1 use The mole looks as if they kept going');
  // Walking trips keep the old names until their screens are designed again, for Milestone 5.
  for (const [id, rows] of [['panel', list], ['panel5', list.replace('if the mole went Fast', 'with an extra mile')]] as const) {
    assert.ok(screen(id).includes(`${ROLE.moleCan} ${rows}`), id);
    assert.equal(D.SCREENS.find((one) => one.id === id)!.html(false).includes('class="opt" aria-pressed'), false);
  }
});

test('every ending of a hundred games has words, and none says undefined', () => {
  const results = new Set<string>();
  for (let seed = 1; seed <= 100; seed++) {
    let game = newGame({ name: 'Lena', shoe: 'rufus' }, seed, 1);
    while (game.at !== 'again') game = next(game.at === 'energy' ? chooseTurn(choosePace(game, game.trip.seats[0]!.energy ? GOAL : EASY), { move: 'stay', alibi: 'stay' }) : game.at === 'verdict' ? { ...game, pick: 1 + (seed % 5) } : game, 0, { skip: game.pick === null });
    const { ending, players } = viewFor(game.trip, 0);
    results.add(ending!.result);
    const text = endingWords(ending!, players, 0);
    for (const line of text) assert.match(line, /^[A-Z].*\.$|^(A perfect win|You win|The mole wins)$/);
    assert.doesNotMatch(text.join(), /undefined|NaN|null|--/);
  }
  assert.equal(results.size, 4, [...results].join());
});

const flat = (said: Said) => said.map(({ text }) => text).join('');
/** "Otto, Pip and Magda", written again here so that the test doesn't trust the app's own. */
const names = (all: string[]) => all.join(', ').replace(/, ([^,]*)$/, ' and $1');

test('What really happened is true: every sentence of thousands of simulated games, against what the players really did', () => {
  const seen: Record<string, number> = {};
  const saw = (what: string) => (seen[what] = (seen[what] ?? 0) + 1);
  // Bots only, as in a real game, and then every odd choice the rules allow, with you as the mole too.
  const games = [...Array.from({ length: 1500 }, (_, i) => playThrough(i + 1, 'bot', { role: 'innocent', keep: true })), ...Array.from({ length: 1500 }, (_, i) => mixedGame(i + 1))];
  for (const { trip, moments } of games) {
    const you = 0;
    const { players, mole, history } = trip;
    const view = viewFor(trip, you);
    const who = (seat: number) => (seat === you ? 'you' : players[seat]!.name);
    const Who = (seat: number) => (seat === you ? 'You' : players[seat]!.name);
    history.forEach(({ deeds, strike, covered, lost }, i) => {
      const { title, loss, blew, trick, lines } = replayDay(view.ending!.replay[i]!, view.days[i]!, players, you, mole);
      assert.equal(title, `Day ${i + 1}`);
      // The kilometres are the ones that day's own Headline gave everyone. The last day's kept going hidden then.
      const told = viewFor(moments.find((one) => one.history.length === i + 1)!, you).days[i]!;
      if (i < 4) assert.deepEqual([told.covered, told.lost], [covered, lost]);
      else assert.deepEqual([told.covered, told.lost, told.sabotage === 'none'], [null, null, !strike]);
      if (!strike) {
        assert.deepEqual([loss, blew, trick, lost], [null, null, null, 0]);
        saw('no sabotage');
      } else {
        const km = (n: number) => n.toLocaleString('en-GB');
        assert.equal(loss, lost === covered ? `All ${km(covered)} km lost` : `${km(lost)} of ${km(covered)} km lost`);
        assert.ok(lost > 0 && (strike.strength === 'all' ? lost === covered : lost === Math.floor((covered * 3) / 40) * 10));
        assert.equal(blew, `${Who(mole)} blew up the bridge`);
        saw(strike.strength);
        // Fooled: told something that wasn't so. The mole always gets the truth.
        const fooled = deeds.flatMap(({ follows }, seat) => (follows.some((one) => one.saw !== deeds[one.who]!.move) ? [who(seat)] : []));
        const target = strike.row === 'falseTrail' ? strike.trail : strike.row === 'coverStory' ? mole : null;
        if (target === null) {
          assert.equal(trick, null);
          assert.deepEqual(fooled, []);
        } else {
          const shown = strike.row === 'falseTrail' ? 'slip' : 'stay';
          // Everyone who spied on them, but the mole, was told what the trick shows.
          for (const [seat, { follows }] of deeds.entries()) for (const one of follows) if (seat !== mole && one.who === target) assert.equal(one.saw, shown);
          assert.deepEqual(trick, { name: strike.row === 'falseTrail' ? 'False Trail:' : 'Cover Story:', text: `made it look as if ${who(target)} ${shown === 'slip' ? 'stopped' : 'kept going'}. It fooled ${fooled.length ? names(fooled) : 'nobody'}.` });
          saw(`${strike.row}, ${fooled.length ? 'fooled someone' : 'fooled nobody'}`);
        }
      }
      // One line for everyone who stopped or lied, by seat, and for nobody else.
      const expected = deeds.flatMap(({ move, alibi, follows }, seat) =>
        move === 'stay' && alibi === 'stay' ? [] : [[seat, move === 'slip' ? `${Who(seat)} spied on ${names(follows.map((one) => who(one.who)))}` : `${Who(seat)} kept going`, move === alibi ? null : `Said ${seat === you ? 'you' : 'they'} ${alibi === 'slip' ? 'stopped' : 'kept going'}`]],
      );
      assert.deepEqual(lines.map(({ seat, said, lie }) => [seat, flat(said), lie]), expected);
      // Whoever acts is in bold, and so are you.
      for (const { said } of lines) assert.deepEqual(said.filter(({ bold }) => bold).map(({ text }) => text), [said[0]!.text, ...said.slice(1).filter(({ text }) => text === 'you').map(({ text }) => text)]);
      if (!lines.length) {
        assert.ok(deeds.every(({ move, alibi }) => move === 'stay' && alibi === 'stay'), EVERYONE_STAYED);
        // A sabotage always has the mole's own line, so this only ever goes with "No sabotage".
        assert.equal(strike, null);
        saw('nothing to list');
      }
      saw(`${lines.length} lines`);
    });
    // The votes: everyone who voted, once, and the mole is marked. Alone and innocent, only yours.
    const counted = trip.seats.map(({ vote }, seat) => (mole === you || seat === you ? vote : null));
    const votes = replayVotes(view.ending!, players, you);
    const count = votes.reduce((sum, { seat }) => sum + view.ending!.counts[seat]!, 0);
    assert.equal(count, counted.filter((vote) => vote !== null).length);
    for (const { seat, said } of votes) {
      const voters = counted.flatMap((vote, from) => (vote === seat ? [who(from)] : []));
      assert.equal(flat(said), `${names(voters)} voted for ${who(seat)}${seat === mole ? ', the mole' : ''}`.replace(/^you/, 'You'));
      assert.deepEqual(said.filter(({ bold }) => bold), [{ text: who(seat), bold: true }]);
    }
  }
  for (const what of ['no sabotage', 'half', 'all', 'falseTrail, fooled someone', 'falseTrail, fooled nobody', 'coverStory, fooled someone', 'coverStory, fooled nobody', 'nothing to list', '6 lines']) assert.ok(seen[what]! > 0, `${what}: ${JSON.stringify(seen)}`);
});

test('What really happened in the approved words, for the example game in the design', () => {
  const { players: cast, mole, turns, votes, expected } = examples[1]!;
  const players = cast as unknown as Player[];
  const cards = expected.days.map(({ covered, lost }, i) => {
    const day = i + 1;
    const of = (seat: number) => turns.find((one) => one.day === day && one.seat === seat);
    const { row = 'nothing', trail = null } = of(mole) ?? {};
    const deeds = players.map((_, seat) => {
      const turn = of(seat);
      const [move, alibi]: Move[] = turn ? ['slip', turn.alibi] : ['stay', 'stay'];
      return { move: move!, alibi: alibi!, lied: move !== alibi, suspect: null, follows: (turn?.follows ?? []).map((one) => ({ ...one, fooled: one.saw !== (of(one.who) ? 'slip' : 'stay') })) };
    });
    const strike = row === 'nothing' ? null : { strength: lost === covered ? 'all' as const : 'half' as const, row, trail };
    const { title, loss, blew, trick, lines } = replayDay({ day, strike, players: deeds }, { covered, lost }, players, 0, mole);
    return [title, loss ?? NO_SABOTAGE, blew, trick && `${trick.name} ${trick.text}`, ...(lines.length ? lines.map(({ said, lie }) => `${flat(said)}${lie ? ` Lie ${lie}` : ''}`) : [EVERYONE_STAYED])].filter(Boolean).join(' ');
  });
  const named = replayVotes({ votes, counts: expected.votes, mole }, players, 0).map(({ said }) => flat(said));
  const letters = (text: string) => text.replace(/\s+/g, '');
  assert.equal(letters(['What really happened', "You're in Rome", '1,280 km lost to the mole', ...cards, 'Who voted for whom', ...named, 'Continue'].join('')), letters(screen('replay')));
});

test('the first game: its new lines and its notes say what the design says', () => {
  // The design's own game: you go Fast, then spy on the parts that Juno, Pip, Magda, and Otto and Magda have there.
  const spied = [[], [1], [4], [3], [0, 3]];
  const play = (slow: readonly number[] = []) => {
    let game = firstGame({ name: 'Lena', shoe: 'rufus' }, 3, 9);
    const views = new Map<string, View>();
    while (game.at !== 'unmask') {
      const { day, parts } = game.trip;
      views.set(`${game.at} ${day}`, seen(game).view);
      if (game.at === 'energy') game = choosePace(game, slow.includes(day) ? EASY : day === 1 || day === 5 ? EXTRA : GOAL);
      if (game.at === 'energy' && day > 1) game = chooseTurn(chooseTurn(game, { move: 'slip' }), { follow: spied[day - 1]!.map((part) => parts![part]!), ...(day > 2 && { alibi: 'slip' }) });
      game = next({ ...game, pick: 1 }, 0);
    }
    return (at: string) => views.get(at)!;
  };
  const view = play();
  const says = (at: string, place: keyof Lessons) => { const { bold, text } = lessons(view(at))[place]!; return `<b>${bold}</b> ${text}`; };
  const { pace, spying: spies, saying, sabotage, vote } = D.NEW_IDEA;
  assert.deepEqual([says('energy 1', 'pace'), says('energy 2', 'spying'), says('energy 3', 'saying'), says('headline 4', 'news'), says('verdict 5', 'vote')], [pace, spies, saying, sabotage, vote]);

  const page = (id: string) => plain(D.SCREENS.find((one) => one.id === id)!.html(true));
  const notes = (at: string) => {
    const { box, saw } = notesOf(view(at));
    const named = (text: string) => ['Otto', 'Juno', 'Bramble', 'Magda', 'Pip'].reduce((words, name, part) => words.replaceAll(view(at).players[partsOf[part]!]!.name, `<${name}>`), text).replace(/<|>/g, '');
    return { box: box && named(`${box.bold} ${box.text}`), saw: saw.map(({ day, lines }) => `Day ${day} ${[...lines].map(named).sort().reverse().join(' ')}`) };
  };
  const partsOf = firstGame({ name: 'Lena', shoe: 'rufus' }, 3, 9).trip.parts!;
  for (const [at, id] of [['headline 2', 'firstnews2'], ['headline 4', 'firstnotes4'], ['verdict 5', 'firstnotes5']] as const) {
    const { box, saw } = notes(at);
    // The names come in the order of the seats, which the deal changes.
    if (box) for (const word of box.split(/[ ,.]+/)) assert.ok(page(id).includes(word), word);
    for (const line of saw) assert.ok(page(id).includes(line), `${id}: ${line}`);
    assert.ok(page(id).includes(YOU_SAW));
  }
  for (const id of ['firstpace', 'first', 'firstpace2', 'firstturn2', 'firstnews2', 'firstturn3', 'firstnews3', 'firstslow3', 'firstnews4', 'firstturn5', 'firstverdict']) assert.doesNotMatch(page(id), /[Ee]rrand|trick|[Ss]uspect|Your role|No sabotage/);
  assert.doesNotMatch(page('firstpace') + page('first'), /[Ss]py|slip/);
});
