// Compares the app's words with the approved design, which is a plain script for a browser.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

import { balances, EASY, EXTRA, GOAL, kmAdded, viewFor, type Ending, type Move, type Player, type PrivateDay, type PublicDay } from '@trust-no-sole/engine';

import { newGame, next } from '../game/flow.ts';
import { alibiGroups, clues, dayFacts, endingWords, energyLine, energyNote, errandLine, moveLine, MOLE_MUST, moveSpoken, onlyForYou, movedLines, PACE_LEAD, paceSpoken, PACES, paceWorth, replayDay, saidLine, spyOn, suspectYou, toRome, TRAVELLED, whoDid, LEFT_TO_ROME, myDays, NO_DAYS, NOBODY_SEEN, nameAndShoe, ROLE, ROWS } from './words.ts';

const file = (path: string) => readFileSync(new URL(`../../../design/${path}`, import.meta.url), 'utf8');
const D = vm.runInNewContext(`${['characters/cast.js', 'characters/mole.js', 'characters/soles.js', 'brand/brand.js', 'scenes/scenes.js', 'screens/screens.js'].map(file).join('\n')};({ paceNote, ways, howTo, PACE, CARDS, LEAD, MOLE_MUST, LOSS, whoDid, means, clue, myDay, NO_DAYS, SCREENS })`, {}) as {
  paceNote: (left: number, days: number, cost: number) => string;
  ways: (o: { pace: number }) => { stay: string; slip: string };
  howTo: (o: { rules: number; open: 'all' }) => string;
  PACE: [string, string][];
  CARDS: [string, string, string, string?][];
  LEAD: string;
  MOLE_MUST: string;
  whoDid: (slippedAway: number) => string;
  means: (name: string, saw: Move, struck: boolean) => string;
  clue: (one: [number, string, Move, boolean, boolean]) => string;
  myDay: (one: unknown) => string;
  NO_DAYS: string;
  LOSS: Record<string, string>;
  SCREENS: { id: string; html: (night: boolean) => string }[];
};
const plain = (html: string) => html.replace(/<[^>]+>/g, ' ').replaceAll('&nbsp;', ' ').replace(/\s+/g, ' ').trim();
const { quick } = balances;

test('the paces: their cards, their distances, and what a screen reader says', () => {
  const km = (pace: number, move: Move) => `${kmAdded(quick, 6, pace, move)} km`;
  assert.deepEqual(
    PACES.map(({ pace, name }) => (pace === EASY ? [name, km(pace, 'stay'), spyOn(pace)] : [name, km(pace, 'stay'), spyOn(pace), km(pace, 'slip')])),
    Array.from(D.CARDS, (card) => Array.from(card)),
  );
  assert.equal(PACE_LEAD, D.LEAD);
  assert.equal(paceSpoken(EASY, quick, 6), 'Easy, 0 energy. Stay, 40 kilometres. No spying.');
  assert.equal(paceSpoken(GOAL, quick, 6), 'Goal, 1 energy. Stay, 80 kilometres. Spy on 1 player, 40 kilometres.');
  assert.equal(paceSpoken(EXTRA, quick, 6), 'Extra mile, 2 energy. Stay, 160 kilometres. Spy on 2 players, 80 kilometres.');
  assert.deepEqual(PACES.map(({ pace, name }) => [name, paceWorth(pace, quick, 6)]), Array.from(D.PACE, ([name, worth]) => [name, worth]));
});

test('the note under the paces, for every energy and day', () => {
  for (let day = 1; day <= 5; day++)
    for (let energy = 0; energy <= 7; energy++)
      PACES.forEach(({ pace }, cost) => {
        if (cost > energy) return;
        assert.equal(energyNote(energy, day, pace, quick).join(' ').trim(), plain(D.paceNote(energy, 5 - day, cost)), `${energy} energy on day ${day}, ${cost}`);
      });
  assert.equal(energyLine(5, 3, quick), '5 energy for today and 2 more days');
  assert.equal(energyLine(3, 4, quick), '3 energy for today and 1 more day');
  assert.equal(energyLine(1, 5, quick), '1 energy for today, the last day');
  assert.equal(energyLine(0, 5, quick), 'No energy left');
});

test('how far Stay and Slip away move the group', () => {
  for (const [pace, goals] of [[GOAL, 1], [EXTRA, 2]] as const) {
    const { stay, slip } = D.ways({ pace: goals });
    assert.equal(moveLine('stay', pace, quick, 6), stay);
    assert.equal(moveLine('slip', pace, quick, 6), slip);
  }
  assert.equal(moveSpoken('stay', GOAL, quick, 6), 'Stay with the group, 80 kilometres.');
  assert.equal(moveSpoken('slip', GOAL, quick, 6), 'Slip away. Spy on 1 player, 40 kilometres.');
  assert.equal(moveSpoken('slip', EXTRA, quick, 6), 'Slip away. Spy on 2 players, 80 kilometres.');
  assert.equal(MOLE_MUST, D.MOLE_MUST);
});

test('How to play says exactly the approved words', () => {
  type Block = Record<string, string | string[] | string[][]>;
  const { card, topics } = JSON.parse(readFileSync(new URL('how-to-play.json', import.meta.url), 'utf8')) as { card: Block[]; topics: { title: string; blocks: Block[] }[] };
  const said = (blocks: Block[]) => blocks.flatMap((block) => Object.values(block).flat(2));
  const app = [...said(card), ...topics.flatMap(({ title, blocks }) => [title, ...said(blocks)])].join(' ');
  const letters = (text: string) => text.replace(/\*\*/g, '').replace(/\s+/g, '');
  assert.equal(letters(app), letters(plain(D.howTo({ rules: 2, open: 'all' })).replace(/^How to play /, '')));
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

test('suspicions', () => {
  assert.equal(suspectYou(0), 'Nobody suspects you. Yet.');
  assert.equal(suspectYou(1), 'One player suspects you.');
  assert.equal(suspectYou(3), 'Three players suspect you.');
});

test('Only for you says what each result means', () => {
  const said = (mine: PrivateDay, today: PublicDay, { last = false, mole = false } = {}) => onlyForYou(mine, today, PLAYERS, { last, mole }).map(({ text }) => text);
  const quiet = open(1, 'none', ['stay', 'stay', 'stay']);
  assert.deepEqual(said(own(1), quiet), ['You stayed', 'Slip away one day to spy on someone.']);
  assert.deepEqual(said(own(1), quiet, { last: true }), ['You stayed']);
  assert.deepEqual(said(own(1, { followed: true }), quiet), ['Someone spied on you today', "You stayed, so you didn't see anyone."]);
  for (const saw of ['stay', 'slip'] as const)
    for (const sabotage of ['none', 'half', 'all', 'hidden'] as const)
      assert.deepEqual(said(own(1, { move: 'slip', saw: [{ who: 1, saw }] }), open(1, sabotage, ['stay', 'stay', 'stay'])), [`Pip ${saw === 'slip' ? 'slipped away' : 'stayed'}`, D.means('Pip', saw, sabotage !== 'none')]);
  // The mole knows who the mole is. Their own words come later.
  assert.deepEqual(said(own(1, { move: 'slip', saw: [{ who: 1, saw: 'slip' }] }), open(1, 'half', ['stay', 'stay', 'stay']), { mole: true }), ['Pip slipped away']);
});

test('What you know: the newest day first, with what it means and whether they lied', () => {
  const days = [open(1, 'none', ['stay', 'stay', 'slip']), open(2, 'half', ['stay', 'stay', 'stay']), open(3, 'none', ['stay', 'slip', 'stay'])];
  const mine = [own(1, { saw: [{ who: 1, saw: 'stay' }] }), own(2, { saw: [{ who: 2, saw: 'slip' }, { who: 1, saw: 'stay' }] }), own(3, { saw: [{ who: 1, saw: 'stay' }] })];
  const list = clues(mine, days, PLAYERS, false);
  assert.deepEqual(list.map(({ day, who }) => [day, who]), [[3, 1], [2, 2], [2, 1], [1, 1]]);
  assert.deepEqual(list.map(({ title, text }) => `${title} ${text}`), ([[3, 'Pip', 'stay', false, true], [2, 'Magda', 'slip', true, true], [2, 'Pip', 'stay', true, false], [1, 'Pip', 'stay', false, false]] as const).map((one) => plain(D.clue([...one]))));
  assert.equal(list[0]!.text, 'Pip said the opposite, so that was a lie. There was no sabotage, so Pip could still be the mole.');
  assert.equal(list[1]!.text, 'Magda said the opposite, so that was probably a lie. The bridge blew up, so Magda could be the mole.');
  assert.deepEqual(clues(mine, days, PLAYERS, true).map(({ text }) => text), Array(4).fill(''));
  assert.deepEqual(clues([own(1)], days, PLAYERS, false), []);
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
  assert.equal(NO_DAYS, D.NO_DAYS);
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

test('the errands say "spy on"', () => {
  const line = (errand: 5 | 7) => errandLine({ errand, doneOn: null, ended: false });
  assert.match(line(5), /^Spy on the same person twice\./);
  assert.match(line(7), /^Have someone spy on you on a day you stayed\./);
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
  assert.equal(list, 'No sabotage The mole does nothing today Sabotage 3 a trip Destroys half the day, or all of it with an extra mile Sabotage + False Trail 1 a trip Someone else looks as if they slipped away Sabotage + Cover Story 1 a trip The mole looks as if they stayed');
  for (const id of ['panel', 'panel5']) {
    assert.ok(screen(id).includes(`${ROLE.moleCan} ${list}`), id);
    assert.equal(D.SCREENS.find((one) => one.id === id)!.html(false).includes('class="opt" aria-pressed'), false);
  }
});

test('every ending and every replay day of a hundred games has words, and none says undefined', () => {
  const results = new Set<string>();
  for (let seed = 1; seed <= 100; seed++) {
    let game = newGame({ name: 'Lena', shoe: 'rufus' }, seed, 1);
    while (game.at !== 'again') game = next(game, 0, game.pick === null);
    const { ending, players } = viewFor(game.trip, 0);
    results.add(ending!.result);
    const text = [...endingWords(ending!, players, 0), ...ending!.replay.map((day) => replayDay(day, players, ending!.mole).text)];
    for (const line of text) assert.match(line, /^[A-Z].*\.$|^(A perfect win|You win|The mole wins)$/);
    assert.doesNotMatch(text.join(), /undefined|NaN|null|--/);
  }
  assert.ok(results.size >= 3, [...results].join());
});
