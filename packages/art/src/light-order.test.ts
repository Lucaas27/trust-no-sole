import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

import { LIGHT_STEPS, lightOrder } from './light-order.ts';

const TRIPS = 30_000;
const GROUPS = [4, 5, 6, 7, 8];
const upTo = (n: number) => Array.from({ length: n }, (_, i) => i);

test('ten steps that end on the mole, visit everyone and never stay put', () => {
  for (const n of GROUPS) {
    for (let seed = 0; seed < 3000; seed++) {
      const mole = seed % n;
      const order = lightOrder(seed, mole, n);
      assert.equal(order.length, LIGHT_STEPS);
      assert.equal(order.at(-1), mole);
      assert.equal(new Set(order.slice(0, n)).size, n);
      order.slice(1).forEach((shoe, i) => assert.notEqual(shoe, order[i]));
      assert.deepEqual(lightOrder(seed, mole, n), order, 'the same seed gives the same order');
    }
  }
});

test('the first eight steps are the same whoever the mole is', () => {
  for (const n of GROUPS) {
    for (let seed = 0; seed < 3000; seed++) {
      const first = lightOrder(seed, 0, n).slice(0, 8);
      for (const mole of upTo(n).slice(1)) assert.deepEqual(lightOrder(seed, mole, n).slice(0, 8), first);
    }
  }
});

test('at every step before the last, each shoe is about equally likely whoever the mole is', () => {
  for (const n of GROUPS) {
    for (const mole of upTo(n)) {
      const counts = upTo(LIGHT_STEPS - 1).map(() => upTo(n).map(() => 0));
      for (let seed = 0; seed < TRIPS; seed++) lightOrder(seed, mole, n).slice(0, -1).forEach((shoe, step) => counts[step]![shoe]!++);
      counts.forEach((shoes, step) => shoes.forEach((count, shoe) => {
        // The ninth step is the exception: it can't be the mole, or the light would stay there for the tenth.
        const share = step < 8 ? 1 / n : shoe === mole ? 0 : 1 / (n - 1);
        assert.ok(Math.abs(count / TRIPS - share) < 0.015, `${n} travellers, mole ${mole}, step ${step + 1}, shoe ${shoe}: ${count / TRIPS}, not ${share}`);
      }));
    }
  }
});

test('the design picks the same order', () => {
  const source = readFileSync(new URL('../../../design/screens/moments.js', import.meta.url), 'utf8').match(/^const lightOrder = .*$/m)![0];
  const design = runInNewContext(`${source}\nlightOrder`) as typeof lightOrder;
  for (const n of GROUPS) for (let seed = 0; seed < 500; seed++) assert.deepEqual([...design(seed, seed % n, n)], lightOrder(seed, seed % n, n));
});
