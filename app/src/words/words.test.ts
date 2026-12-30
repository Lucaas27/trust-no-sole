// Compares the app's words with the approved design, which is a plain script for a browser.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

import { balances, costOf, EASY, energyAfter, EXTRA, GOAL, kmAdded, viewFor, type Ending, type ErrandView, type Move, type Player, type PrivateDay, type PublicDay } from '@trust-no-sole/engine';
import { examples } from '@trust-no-sole/engine/examples';

import { newGame, next } from '../game/flow.ts';
import { mixedGame, playThrough } from '../../../packages/engine/src/random-games.ts';
import { alibiGroups, dayFacts, endingWords, energyBox, energyLine, errandReward, errandStatus, errandTask, EVERYONE_STAYED, FINISH_ERRAND, KEEPS_OLD, NEXT_MILE, trackerWords, MOLE_MUST, moveSpoken, movedLines, NO_SABOTAGE, PACE_HALVES, PACE_LEAD, paceSpoken, PACES, paceWorth, replayDay, replayVotes, saidLine, spying, suspectYou, toRome, TRAVELLED, whoDid, LEFT_TO_ROME, myDays, newDay, NO_DAYS, NOBODY_SEEN, nameAndShoe, ROLE, ROWS, SPY_FINDS, SPY_ONE_DAY, type Said } from './words.ts';

const file = (path: string) => readFileSync(new URL(`../../../design/${path}`, import.meta.url), 'utf8');
const D = vm.runInNewContext(`${['characters/cast.js', 'characters/mole.js', 'characters/soles.js', 'brand/brand.js', 'scenes/scenes.js', 'screens/screens.js'].map(file).join('\n')};({ paceNote, er, ways, howTo, PACE, CARDS, LEAD, HALVES, MOLE_MUST, LOSS, whoDid, clue, myDay, NO_DAYS, SPY_FINDS, SPY_ONE_DAY, SCREENS })`, {}) as {
  paceNote: (left: number, days: number, pace: number, mole?: boolean, reward?: boolean) => string;
  er: (what: string, bold: string, rest: string) => string;
  howTo: (o: { rules: number; open: 'all' }) => string;
  PACE: [string, string][];
  CARDS: [string, string, string][];
  LEAD: string;
  HALVES: string;
  MOLE_MUST: string;
  whoDid: (slippedAway: number) => string;
  clue: (one: [string, Move, boolean, boolean]) => string;
  myDay: (one: unknown) => string;
  NO_DAYS: string;
  SPY_FINDS: string;
  SPY_ONE_DAY: string;
  LOSS: Record<string, string>;
  SCREENS: { id: string; html: (night: boolean) => string }[];
};
const plain = (html: string) => html.replace(/<[^>]+>/g, ' ').replaceAll('&nbsp;', ' ').replace(/\s+/g, ' ').trim();
const { quick } = balances;

test('the paces: their cards, their one distance, and what a screen reader says', () => {
  assert.deepEqual(PACES.map(({ pace, name }) => [name, `${kmAdded(quick, 6, pace, 'stay')} km`, spying(pace)]), Array.from(D.CARDS, (card) => Array.from(card)));
  assert.deepEqual([PACE_LEAD, PACE_HALVES], [D.LEAD, D.HALVES]);
  assert.equal(paceSpoken(EASY, quick, 6), 'Slow, 40 kilometres, 0 energy. No spying.');
  assert.equal(paceSpoken(GOAL, quick, 6), 'Steady, 80 kilometres, 1 energy. Spy on 1 player.');
  assert.equal(paceSpoken(EXTRA, quick, 6), 'Fast, 160 kilometres, 2 energy. Spy on up to 2 players.');
  assert.equal(paceSpoken(EXTRA, quick, 6, true), 'Fast, 160 kilometres, 1 energy, errand reward. Spy on up to 2 players.');
  assert.equal(paceSpoken(GOAL, quick, 6, true), paceSpoken(GOAL, quick, 6));
  // Spying does halve what the card shows, as the line above the cards says.
  for (const pace of [GOAL, EXTRA]) assert.equal(kmAdded(quick, 6, pace, 'slip') * 2, kmAdded(quick, 6, pace, 'stay'));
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

test('the box under the paces is true, and only there when a different pace helps, for every day, energy, pace and reward', () => {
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
          const go = /^You have energy to spare, so you can go (Fast|Steady)\.$/.exec(box);
          if (go) {
            const to = PACES.find(({ name }) => name === go[1])!.pace;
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
          const expected = best.turns ? `You'll only have energy to spy on ${best.turns} of the next ${days} days.` : days === 1 ? "You won't have energy to spy tomorrow." : `You won't have energy to spy on any of the next ${days} days.`;
          assert.equal(box, expected, where);
        });
  for (const text of ['You have energy to spare, so you can go Fast.', 'You have energy to spare, so you can go Steady.', "You'll only have energy to spy on 1 of the next 2 days.", "You won't have energy to spy tomorrow.", "You won't have energy to spy on any of the next 2 days."]) assert.ok(seen.has(text), text);
  // The approved examples.
  assert.equal(energyBox(5, 4, EXTRA, quick), null);
  assert.equal(energyBox(5, 4, GOAL, quick), 'You have energy to spare, so you can go Fast.');
  assert.equal(energyBox(5, 3, GOAL, quick), null);
  assert.equal(energyBox(3, 3, EXTRA, quick), "You'll only have energy to spy on 1 of the next 2 days.");
  assert.equal(energyBox(1, 5, EASY, quick), 'You have energy to spare, so you can go Steady.');
  assert.equal(energyBox(0, 3, EASY, quick), null);
});

test('the line above the paces', () => {
  assert.equal(energyLine(5, 3, quick), '5 energy for today and 2 more days');
  assert.equal(energyLine(3, 4, quick), '3 energy for today and 1 more day');
  assert.equal(energyLine(1, 5, quick), '1 energy for today, the last day');
  assert.equal(energyLine(0, 5, quick), 'No energy left');
});

test('Your turn: the buttons have the distances, and the text under Slip away only says what they can\'t', () => {
  assert.equal(moveSpoken('stay', GOAL, quick, 6), 'Stay with the group, 80 kilometres.');
  assert.equal(moveSpoken('slip', GOAL, quick, 6), 'Slip away. Spy on 1 player, 40 kilometres.');
  assert.equal(moveSpoken('slip', EXTRA, quick, 6), 'Slip away. Spy on up to 2 players, 80 kilometres.');
  assert.equal(SPY_FINDS, "You'll find out if they slipped away too.");
  assert.deepEqual([SPY_FINDS, MOLE_MUST], [D.SPY_FINDS, D.MOLE_MUST]);
});

test('How to play says exactly the approved words', () => {
  type Block = Record<string, string | string[] | string[][]>;
  const { card, topics } = JSON.parse(readFileSync(new URL('how-to-play.json', import.meta.url), 'utf8')) as { card: Block[]; topics: { title: string; blocks: Block[] }[] };
  const said = (blocks: Block[]) => blocks.flatMap((block) => Object.values(block).flat(2));
  const app = [...said(card), ...topics.flatMap(({ title, blocks }) => [title, ...said(blocks)])].join(' ');
  const letters = (text: string) => text.replace(/\*\*/g, '').replace(/\s+/g, '');
  assert.equal(letters(app), letters(plain(D.howTo({ rules: 2, open: 'all' })).replace(/^How to play /, '')));
  assert.equal(card.at(-1)!.p, "The steps your phone counts don't matter in a quick game. Energy decides how far you travel.");
  // The two pages keep their names.
  assert.match(screen('suspect'), /^Sole Suspect /);
  assert.match(screen('verdict'), /^The Verdict Who is the mole\? Whoever gets the most votes is named\. A tie names nobody\. Sam/);
  // A quick game always asks for a vote.
  assert.doesNotMatch(app + screen('verdict'), /don't vote/);
});

test('alibis are counted in words', () => {
  assert.deepEqual(alibiGroups(['stay', 'stay', 'stay', 'stay', 'stay', 'stay']).map(({ title }) => title), ['All six say they stayed']);
  assert.deepEqual(alibiGroups(['stay', 'slip', 'stay', 'stay', 'stay', 'stay']).map(({ title }) => title), ['Five say they stayed', 'One says they slipped away']);
});

const screen = (id: string) => plain(D.SCREENS.find((one) => one.id === id)!.html(true));

test('the distances on the Headline', () => {
  assert.equal(TRAVELLED, 'travelled today');
  assert.equal(toRome(1080), '1,080 km left to Rome');
  assert.equal(toRome(0), "You're in Rome");
  assert.equal(movedLines(480, 240, 800).join(' '), 'So you moved 240 km. 800 km left to Rome.');
  assert.equal(movedLines(480, 480, 800).join(' '), 'So you moved 0 km. 800 km left to Rome.');
  assert.equal(movedLines(480, 240, 0).join(' '), "So you moved 240 km. You're in Rome.");
  const approved = screen('headline');
  for (const words of [`440 km ${TRAVELLED}`, '220 km lost', movedLines(440, 220, 940).join(' ')]) assert.ok(approved.includes(words), words);
  assert.ok(screen('missed').includes(`No sabotage today ${toRome(530)}`));
  assert.doesNotMatch(screen('last'), /\d km|moved|left to Rome/);
});

test('what everyone said in Notes, with you first', () => {
  assert.deepEqual([saidLine('stay', true), saidLine('slip', true), saidLine('stay'), saidLine('slip')], ['Said you stayed', 'Said you slipped away', 'Said they stayed', 'Said they slipped away']);
  for (const id of ['notes', 'notes5']) assert.match(screen(id), /What everyone said Anyone could be lying\. You Said you stayed/);
});

const PLAYERS = [{ name: 'Lena' }, { name: 'Pip' }, { name: 'Magda' }] as unknown as Player[];
const open = (day: number, sabotage: PublicDay['sabotage'], alibis: Move[]): PublicDay => ({ day, covered: 440, slippedAway: 2, lied: 0, sabotage, lost: sabotage === 'none' ? 0 : 220, left: 1460, alibis, suspected: null });
const own = (day: number, change: Partial<PrivateDay> = {}): PrivateDay => ({ day, move: 'stay', saw: [], followed: false, covered: false, noSabotage: null, errandDone: false, suspect: null, ...change });

test('the facts of a day in Notes', () => {
  const facts = (change: Partial<PublicDay>) => dayFacts({ ...open(1, 'half', []), ...change });
  assert.deepEqual(facts({ slippedAway: 3, lied: 1, lost: 200 }), [
    { title: 'Slipped away', text: '3', about: 'One is the mole', spoken: '3 slipped away. One is the mole.' },
    { title: 'Lied', text: '1', spoken: '1 lied.' },
    { title: 'Sabotage', text: '200 km lost', spoken: 'Sabotage: 200 km lost.' },
  ]);
  assert.deepEqual(facts({ slippedAway: 0, sabotage: 'none', lost: 0 }).map(({ text, about, spoken }) => [text, about, spoken]), [['0', undefined, 'Nobody slipped away.'], ['0', undefined, 'Nobody lied.'], ['None', undefined, 'No sabotage.']]);
  assert.equal(facts({ slippedAway: 1 })[0].about, "That's the mole");
  // The last day, before the vote: that there was one, and never how much.
  assert.equal(facts({ sabotage: 'hidden', lost: null })[2].text, D.LOSS.hidden);
  assert.equal(facts({ sabotage: 'none' })[2].text, D.LOSS.no);
  for (const words of ['Slipped away 2 One is the mole', 'Lied 2 0', 'Sabotage 220 km lost None']) assert.ok(screen('notes').includes(words), words);
});

test('who could have done it', () => {
  assert.equal(whoDid(3), 'One of the 3 who slipped away did it');
  assert.equal(whoDid(1), 'The only player who slipped away did it');
  for (const n of [1, 2, 5]) assert.equal(whoDid(n), D.whoDid(n));
  for (const id of ['headline', 'last']) assert.match(screen(id), /The mole blew up the bridge (One of the \d|The only player) who slipped away did it/);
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
  // In the very town, the next one is ahead.
  assert.match(said(2, 1400), /Next town: Lyon/);
  assert.match(said(2, 1410), /Next town: Paris/);
  assert.match(said(3, 1000, 10), /Next town: Rome/);
});

test('suspicions', () => {
  assert.equal(suspectYou(0), 'Nobody suspects you. Yet.');
  assert.equal(suspectYou(1), 'One player suspects you.');
  assert.equal(suspectYou(3), 'Three players suspect you.');
});

test('what each result means, and whether they lied, in the same words everywhere', () => {
  const said = (saw: Move, sabotage: PublicDay['sabotage'], alibi: Move, mole = false) => {
    const [{ seen }] = myDays([own(1, { move: 'slip', saw: [{ who: 1, saw }] })], [open(1, sabotage, ['slip', alibi, 'stay'])], PLAYERS, 0, mole) as [ReturnType<typeof myDays>[number]];
    return `${seen[0]!.title}. ${seen[0]!.text}`;
  };
  assert.equal(said('slip', 'half', 'slip'), 'Pip slipped away. Could be the mole. The bridge blew up that day.');
  assert.equal(said('stay', 'all', 'stay'), "Pip stayed. Probably isn't the mole. The bridge blew up that day.");
  assert.equal(said('slip', 'none', 'slip'), "Pip slipped away. Doesn't tell you much. No sabotage that day.");
  assert.equal(said('stay', 'none', 'stay'), 'Pip stayed. Could still be the mole. No sabotage that day.');
  // A trick can change what you saw, so after a sabotage it's only probably a lie.
  assert.equal(said('slip', 'half', 'stay'), 'Pip slipped away. Said they stayed, probably a lie. Could be the mole. The bridge blew up that day.');
  assert.equal(said('stay', 'none', 'slip'), 'Pip stayed. Said they slipped away, a lie. Could still be the mole. No sabotage that day.');
  // The last day, before the vote: that there was a sabotage, and never how much was lost.
  assert.equal(said('stay', 'hidden', 'stay'), said('stay', 'half', 'stay'));
  for (const saw of ['stay', 'slip'] as const)
    for (const struck of [false, true])
      for (const lied of [false, true]) assert.equal(said(saw, struck ? 'half' : 'none', lied === (saw === 'slip') ? 'stay' : 'slip').replace('. ', ' '), plain(D.clue(['Pip', saw, struck, lied])));
  // The mole knows who the mole is. Their own words come later.
  assert.equal(said('slip', 'half', 'stay', true), 'Pip slipped away. ');
});

test('your days in Notes: what you did, what you said, who spied on you and whom you spied on', () => {
  const days = [open(1, 'none', ['stay', 'stay', 'slip']), open(2, 'half', ['stay', 'stay', 'stay'])];
  const mine = [own(1), own(2, { move: 'slip', followed: true, saw: [{ who: 2, saw: 'slip' }, { who: 1, saw: 'stay' }] })];
  const list = myDays(mine, days, PLAYERS, 0, false);
  assert.deepEqual(list.map(({ day, did, said, lie, spied, seen }) => [day, did, said, lie, spied, seen.length]), [[2, 'Slipped away', 'Stayed', true, 'Someone', 2], [1, 'Stayed', 'Stayed', false, 'Nobody', 0]]);
  const written = ({ day, did, said, lie, spied, seen }: (typeof list)[number]) => `Day ${day} You did ${did} You said ${lie ? 'Lie ' : ''}${said} Spied on you ${spied} ${seen.map(({ title, text }) => `${title} ${text}`).join(' ') || NOBODY_SEEN}`;
  assert.deepEqual(list.map(written), [
    [2, 'slip', 'stay', 1, [['Magda', 'slip', 1, 1], ['Pip', 'stay', 1]]],
    [1, 'stay', 'stay', 0, []],
  ].map((one) => plain(D.myDay(one))));
  assert.deepEqual(list.map(({ spoken }) => spoken), ['Day 2. You slipped away. You said you stayed, which was a lie. Someone spied on you.', 'Day 1. You stayed. You said you stayed. Nobody spied on you.']);
  assert.deepEqual([NO_DAYS, SPY_ONE_DAY], [D.NO_DAYS, D.SPY_ONE_DAY]);
  // The mole knows who the mole is, so they get what they saw and not what it means.
  assert.deepEqual(myDays(mine, days, PLAYERS, 0, true)[0]!.seen.map(({ text }) => text), ['', '']);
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
  const said = (errand: ErrandView, you: { free: boolean; energy: number | null } = { free: false, energy: 3 }) => errandStatus(errand, you, CAST).join(' ').trim();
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
  assert.equal(said(going(1, { status: 'missed', daysLeft: 0 })), 'Not finished. Time is up. It costs you nothing.');
  assert.equal(said(going(1, { status: 'done' }), { free: true, energy: 3 }), 'Done. Your next Fast day costs 1 energy instead of 2.');
  assert.equal(said(going(1, { status: 'done' }), { free: false, energy: 0 }), "Done. You have no energy left, so you can't use your reward.");
  // The last day is over, so there is no next Fast day.
  assert.equal(said(going(1, { status: 'done' })), 'Done.');
  assert.equal(said(going(1, { status: 'used' })), 'Done. You used your reward.');
});

test('the errand is in the approved words on every screen that shows it', () => {
  const box = (errand: ErrandView, free = false) => plain(D.er(errandTask(errand.errand), ...errandStatus(errand, { free, energy: 3 }, CAST)));
  for (const id of ['notes', 'suspect', 'found', 'suspects']) assert.ok(screen(id).includes(box(going(1, { status: id === 'suspects' ? 'open' : 'done' }), true)), id);
  for (const id of ['last', 'verdict', 'notes5']) assert.ok(screen(id).includes(box(going(1, { status: 'used' }))), id);
  assert.ok(screen('panel').includes(`${errandTask(1)} ${FINISH_ERRAND}`));
  assert.ok(screen('errand').includes('Finish yours by day 4 and your next Fast day costs 1 energy instead of 2. Nobody else sees it.'));
  assert.ok(screen('energyr').includes('Fast 160 km 1 energy Spy on up to 2 players Errand reward'));
  // The task itself says "spy on".
  assert.equal(errandTask(5), 'Spy on the same person twice.');
  assert.equal(errandTask(7), 'Have someone spy on you on a day you stayed.');
});

test('the page for a finished errand', () => {
  assert.equal(NEXT_MILE, 'Your next Fast day costs 1 energy instead of 2.');
  assert.equal(errandReward({ free: true, last: false }), NEXT_MILE);
  assert.equal(errandReward({ free: true, last: true }), `${NEXT_MILE} Tomorrow is your last chance to use it.`);
  assert.equal(errandReward({ free: false, last: true }), "A cheaper Fast day. But you have no energy left, so you can't use it in this game.");
  assert.match(screen('finished'), /^Day 2 of 5 You have private news Check nobody is looking\. Only for you Hold, or tap twice /);
  for (const [id, words] of [['finished', errandReward({ free: true, last: false })], ['finished4', errandReward({ free: true, last: true })], ['finished0', errandReward({ free: false, last: true })]] as const) assert.ok(screen(id).includes(`Errand done ${errandTask(1)} Your reward ${words}`), id);
});

test('the errand on the green buttons gives nothing away about which one it is', () => {
  assert.deepEqual(trackerWords('open', 3), ['Errands', '3 days left']);
  assert.deepEqual(trackerWords('open', 1), ['Errands', '1 day left']);
  assert.deepEqual(trackerWords('done', 3), ['Errand', 'Done']);
  assert.deepEqual(trackerWords('up', 0), ['Errand', 'Time is up']);
  assert.ok(screen('energy').includes(`Your role Hold, or tap twice ${trackerWords('open', 2).join(' ')}`));
  assert.ok(screen('suspects').includes(`Only for you Hold, or tap twice ${trackerWords('open', 2).join(' ')}`));
  assert.ok(screen('last').includes(`Only for you Hold, or tap twice ${trackerWords('done', 0).join(' ')}`));
});

test('Your shoe has the approved line about a game in progress, and only when changing them', () => {
  assert.equal(KEEPS_OLD, 'Your current game keeps your old name and shoe.');
  assert.ok(screen('myshoe').includes(KEEPS_OLD));
  assert.ok(!screen('shoe').includes(KEEPS_OLD));
});

test('no screen of a quick game mentions a free extra mile', () => {
  for (const id of ['headline', 'found', 'notes', 'notes5', 'panel', 'last', 'suspect', 'verdict', 'howto', 'errand', 'finished']) assert.doesNotMatch(screen(id), /free extra mile/i, id);
});

test('a quick game never uses the old names of the paces', () => {
  const old = /extra mile|\b(Goal|Easy)\b/i;
  assert.doesNotMatch(readFileSync(new URL('how-to-play.json', import.meta.url), 'utf8'), old);
  for (const id of ['energy', 'energyr', 'panel', 'panelm', 'errand', 'finished', 'finished4', 'finished0', 'headline', 'found', 'suspect', 'suspects', 'notes', 'notes5', 'last', 'verdict', 'replay', 'howto', 'mybag']) assert.doesNotMatch(screen(id), old, id);
  assert.equal(errandTask(8), 'Slip away on a Fast day.');
  assert.match(plain(D.paceNote(3, 2, 0, true)), /You can't sabotage on a Slow day\.$/);
});

test('nothing a player reads says "follow", or "spy" as a person', () => {
  const app = [readFileSync(new URL('how-to-play.json', import.meta.url), 'utf8').replace('"id": "follow"', ''), ...D.SCREENS.flatMap(({ html }) => [plain(html(true)), plain(html(false))])].join('\n');
  assert.doesNotMatch(app, /follow/i);
  assert.doesNotMatch(app, /\b(a|the) spy\b|\bspies\b(?! on)/i);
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
  assert.equal(list, 'No sabotage The mole does nothing today Sabotage 3 uses Blows up the bridge. The group loses half the day\'s distance, or all of it if the mole went Fast Sabotage + False Trail 1 use Someone else looks as if they slipped away Sabotage + Cover Story 1 use The mole looks as if they stayed');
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
    while (game.at !== 'again') game = next(game, 0, game.pick === null);
    const { ending, players } = viewFor(game.trip, 0);
    results.add(ending!.result);
    const text = endingWords(ending!, players, 0);
    for (const line of text) assert.match(line, /^[A-Z].*\.$|^(A perfect win|You win|The mole wins)$/);
    assert.doesNotMatch(text.join(), /undefined|NaN|null|--/);
  }
  assert.ok(results.size >= 3, [...results].join());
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
      // The kilometres are the ones that day's own Headline gave everyone. The last day's stayed hidden then.
      const told = viewFor(moments.find((one) => one.history.length === i + 1)!, you).days[i]!;
      if (i < 4) assert.deepEqual([told.covered, told.lost], [covered, lost]);
      else assert.deepEqual([told.covered, told.lost, told.sabotage === 'none'], [null, null, !strike]);
      if (!strike) {
        assert.deepEqual([loss, blew, trick, lost], [null, null, null, 0]);
        saw('no sabotage');
      } else {
        const km = (n: number) => n.toLocaleString('en-GB');
        assert.equal(loss, lost === covered ? `All ${km(covered)} km lost` : `${km(lost)} of ${km(covered)} km lost`);
        assert.ok(lost > 0 && (strike.strength === 'all' ? lost === covered : lost * 2 === covered || lost * 2 === covered - 10));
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
          assert.deepEqual(trick, { name: strike.row === 'falseTrail' ? 'False Trail:' : 'Cover Story:', text: `made it look as if ${who(target)} ${shown === 'slip' ? 'slipped away' : 'stayed'}. It fooled ${fooled.length ? names(fooled) : 'nobody'}.` });
          saw(`${strike.row}, ${fooled.length ? 'fooled someone' : 'fooled nobody'}`);
        }
      }
      // One line for everyone who slipped away or lied, by seat, and for nobody else.
      const expected = deeds.flatMap(({ move, alibi, follows }, seat) =>
        move === 'stay' && alibi === 'stay' ? [] : [[seat, move === 'slip' ? `${Who(seat)} spied on ${names(follows.map((one) => who(one.who)))}` : `${Who(seat)} stayed`, move === alibi ? null : `Said ${seat === you ? 'you' : 'they'} ${alibi === 'slip' ? 'slipped away' : 'stayed'}`]],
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
    // The votes: everyone who voted, once, and the mole is marked.
    const votes = replayVotes(view.ending!, players, you);
    const count = votes.reduce((sum, { seat }) => sum + view.ending!.counts[seat]!, 0);
    assert.equal(count, trip.seats.filter(({ vote }) => vote !== null).length);
    for (const { seat, said } of votes) {
      const voters = trip.seats.flatMap(({ vote }, from) => (vote === seat ? [who(from)] : []));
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
  assert.equal(letters(['What really happened', ...cards, 'Who voted for whom', ...named, 'Continue'].join('')), letters(screen('replay')));
});
