// Compares the app's words with the approved design, which is a plain script for a browser.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

import { balances, EASY, EXTRA, GOAL, viewFor, type Ending, type Player } from '@trust-no-sole/engine';

import { newGame, next } from '../game/flow.ts';
import { alibiGroups, dayFacts, endingWords, energyLine, energyNote, guessLine, moveLine, onlyForYou, movedLines, paceWorth, PACES, replayDay, saidLine, suspectYou, toRome, TRAVELLED } from './words.ts';

const file = (path: string) => readFileSync(new URL(`../../../design/${path}`, import.meta.url), 'utf8');
const D = vm.runInNewContext(`${['characters/cast.js', 'characters/mole.js', 'characters/soles.js', 'brand/brand.js', 'scenes/scenes.js', 'screens/screens.js'].map(file).join('\n')};({ paceNote, ways, howTo, PACE, LOSS, SCREENS })`, {}) as {
  paceNote: (left: number, days: number, cost: number) => string;
  ways: (o: { pace: number }) => { stay: string; slip: string };
  howTo: (o: { rules: number; open: 'all' }) => string;
  PACE: [string, string, number][];
  LOSS: Record<string, string>;
  SCREENS: { id: string; html: (night: boolean) => string }[];
};
const plain = (html: string) => html.replace(/<[^>]+>/g, ' ').replaceAll('&nbsp;', ' ').replace(/\s+/g, ' ').trim();
const { quick } = balances;

test('the paces and what they are worth', () => {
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

test('what Stay and Slip away add', () => {
  for (const [pace, goals] of [[GOAL, 1], [EXTRA, 2]] as const) {
    const { stay, slip } = D.ways({ pace: goals });
    assert.equal(moveLine('stay', pace, quick, 6), stay);
    assert.equal(moveLine('slip', pace, quick, 6), slip);
  }
  assert.ok(EASY < GOAL);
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

test('facts, suspicions and the private lines', () => {
  assert.deepEqual(dayFacts({ day: 1, covered: 440, slippedAway: 2, lied: 0, sabotage: 'half', lost: 220, left: 1460, alibis: [], suspected: null }), ['2 slipped away', 'Nobody lied', D.LOSS.half]);
  assert.equal(suspectYou(0), 'Nobody suspects you. Yet.');
  assert.equal(suspectYou(1), 'One player suspects you.');
  assert.equal(suspectYou(3), 'Three players suspect you.');
  const quiet = { day: 1, move: 'stay', saw: [], followed: false, covered: false, noSabotage: null, errandDone: false, suspect: null } as const;
  const mine = { ...quiet, saw: [] };
  assert.deepEqual(onlyForYou(mine, [], false).map(({ text }) => text), ['You stayed', 'Slip away one day to follow someone.']);
  assert.deepEqual(onlyForYou(mine, [], true).map(({ text }) => text), ['You stayed']);
  assert.deepEqual(onlyForYou({ ...mine, followed: true }, [], true).map(({ text }) => text), ['You were followed today', "You stayed, so you didn't see anyone."]);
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

test('your own guess in the replay, and nothing on a day without one', () => {
  assert.equal(guessLine('sabotage'), 'Your guess: Sabotage.');
  assert.equal(guessLine('falseTrail'), 'Your guess: Sabotage + False Trail.');
  assert.equal(guessLine('coverStory'), 'Your guess: Sabotage + Cover Story.');
  assert.equal(guessLine('nothing'), null);
  // The mole has no guesses.
  assert.equal(guessLine(undefined), null);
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
