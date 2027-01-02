import assert from 'node:assert/strict';
import { test } from 'node:test';

import { SHOES } from '../words/words.ts';
import { advance, newPractice, readPractice, sawStop, type Practice, type Which } from './practice.ts';

const SHOE_IDS = SHOES.map((one) => one.shoe);
const NAMES = ['Lena', 'Pip', ' otto ', 'JUNO', 'Magda', 'Rufus'];
const BOTH = [0, 1] as const;

test('six different travellers, whatever your shoe and name, and neither suspect is like you', () => {
  for (const shoe of SHOE_IDS) {
    for (const name of NAMES) {
      const { pair, rest } = newPractice({ shoe, name }, 0);
      const all = [shoe, ...pair, ...rest];
      assert.equal(new Set(all).size, 6, `${shoe} ${name}`);
      assert.ok(![...pair, ...rest].includes(name.trim().toLowerCase() as never), `${shoe} ${name}`);
    }
  }
  assert.deepEqual(newPractice({ shoe: 'rufus', name: 'Lena' }, 0).pair, ['pip', 'otto']);
  assert.deepEqual(newPractice({ shoe: 'pip', name: 'Otto' }, 0).pair, ['juno', 'magda']);
});

test('chance picks either suspect as the mole', () => {
  assert.deepEqual([4, 7].map((luck) => newPractice({ shoe: 'rufus', name: 'Lena' }, luck).mole), [0, 1]);
});

test('whoever you suspect and watch, what you saw names the mole, and the vote settles it', () => {
  for (const mole of BOTH) for (const suspect of BOTH) for (const watch of BOTH) for (const vote of BOTH) {
    let practice: Practice = newPractice({ shoe: 'rufus', name: 'Lena' }, mole);
    practice = advance(practice, 'night1', suspect);
    practice = advance(practice, 'breakfast', watch);
    // One other stops on night 2, and it's the mole. So: you saw a stop, or you saw the other suspect's mole keep going.
    assert.equal(sawStop(practice) ? watch : 1 - watch, mole);
    practice = advance(advance(practice, 'night2'), 'vote', vote as Which);
    assert.deepEqual([practice.at, practice.mole, practice.suspect, practice.watch, practice.vote], ['reveal', mole, suspect, watch, vote]);
  }
});

test('a step takes its choice once, and only from that step', () => {
  const start = newPractice({ shoe: 'rufus', name: 'Lena' }, 0);
  assert.equal(advance(start, 'night1'), start);
  assert.equal(advance(start, 'vote', 1), start);
  const said = advance(start, 'night1', 0);
  assert.equal(advance(said, 'night1', 1), said);
});

test('what was saved comes back, and anything else counts as not there', () => {
  const said = advance(newPractice({ shoe: 'rufus', name: 'Lena' }, 1), 'night1', 1);
  assert.deepEqual(readPractice(JSON.stringify(said)), said);
  for (const bad of [null, '', '{', 'null', '{}', JSON.stringify({ ...said, mole: 2 }), JSON.stringify({ ...said, at: 'night2' }), JSON.stringify({ ...said, pair: ['pip', 'pip'] }), JSON.stringify({ ...said, version: 2 })]) {
    assert.equal(readPractice(bad), null, String(bad));
  }
});
