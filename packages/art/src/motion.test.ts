import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { bezier } from './curves.ts';
import { lightOrder } from './light-order.ts';
import { kmLeft, LIGHT, unmaskFrame, UNMASK_SECONDS, UNMASK_STILLS } from './unmask-frames.ts';
import { unmaskScene, type Layer } from './unmask-scene.ts';
import { walkPose, WALKS } from './walk.ts';

const design = (file: string) => readFileSync(new URL(`../../../design/${file}`, import.meta.url), 'utf8');
const size = { w: 390, h: 844, short: false };
const MOLES = [0, 1, 2, 3, 4, 5];
const at = (t: number, order: readonly number[]) => unmaskFrame(t, { ...size, order });
const nervous = (t: number, order: readonly number[]) => MOLES.find((i) => at(t, order)[`seat${i}b`][5] === 1);
const seatOf = (i: number) => [size.w * (0.2 + 0.3 * (i % 3)), size.h * (i > 2 ? 0.6 : 0.4)] as const;
const near = (a: number, b: number, why: string) => assert.ok(Math.abs(a - b) < 1e-6, `${why}: ${a} and ${b}`);
const times = (from: number, to: number) => Array.from({ length: Math.round((to - from) * 200) }, (_, i) => from + i / 200);

test('curves start and end where they should', () => {
  for (const curve of [[0.25, 0.1, 0.25, 1], [0.3, 1.7, 0.5, 1]]) {
    assert.equal(bezier(0, curve), 0);
    assert.equal(bezier(1, curve), 1);
  }
  assert.ok(Math.abs(bezier(0.5, [0.25, 0.1, 0.25, 1]) - 0.8024) < 0.001);
});

test('every walk is a loop, as long as in motion.css', () => {
  const css = design('characters/motion.css');
  for (const [shoe, walk] of Object.entries(WALKS)) {
    assert.deepEqual(walkPose(walk, 0), walkPose(walk, walk.seconds * 2), shoe);
    assert.equal(Number(css.match(new RegExp(`\\.go \\.${shoe}\\{--t:([\\d.]+)s`))![1]), walk.seconds, shoe);
  }
});

test('the unmasking keeps the length and still pictures of the approved clip', () => {
  const clips = JSON.parse(design('handoff/clips.json'));
  const text = JSON.stringify(clips);
  assert.ok(text.includes(String(UNMASK_SECONDS)));
  for (const [at] of UNMASK_STILLS) assert.ok(text.includes(String(at)));
});

test('nothing hints at the mole before the light heads for the last shoe', () => {
  // The same seed with every mole. The ninth shoe can differ, so this stops when the light reaches the eighth. The big shoe is hidden until 8.6.
  for (let seed = 0; seed < 20; seed++) {
    const orders = MOLES.map((mole) => lightOrder(seed, mole, 6));
    for (let t = 0; t < LIGHT[7]!; t += 0.02) {
      const shown = (order: readonly number[]) => ({ ...at(t, order), pool: null, one: null });
      for (const order of orders.slice(1)) assert.deepEqual(shown(order), shown(orders[0]!), `at ${t}`);
    }
  }
});

test('the light reaches each shoe on time, and no face changes before it arrives', () => {
  for (let seed = 0; seed < 60; seed++) {
    const order = lightOrder(seed, seed % 6, 6);
    LIGHT.forEach((time, k) => {
      const [x, y] = seatOf(order[k]!);
      near(at(time, order).light[0], x, 'x');
      near(at(time, order).light[1], y, 'y');
      assert.equal(nervous(time, order), order[k]);
      assert.notEqual(nervous(time - 0.005, order), order[k]);
    });
    assert.equal(nervous(8.5, order), seed % 6);
  }
});

test('before 10.0 seconds the timing is the same whatever the order', () => {
  // What is left once the seats are taken out: how far along each step the light is, and everything else that moves.
  const timing = (t: number, order: readonly number[]) => {
    const { light, pool, one, ...rest } = at(t, order);
    const k = Math.max(0, LIGHT.findLastIndex((time) => t >= time));
    const [from, to, end] = [seatOf(order[k]!), seatOf(order[Math.min(k + 1, 9)]!), seatOf(order[9]!)];
    const far = Math.hypot(to[0] - from[0], to[1] - from[1]);
    return {
      numbers: [
        far ? Math.hypot(light[0] - from[0], light[1] - from[1]) / far : 0,
        pool[1] / (end[1] - size.h * 0.41), one[1] / (end[1] + size.w * 0.02 - size.h * 0.41),
        ...light.slice(2), ...pool.slice(2), ...one.slice(2),
      ],
      still: Object.entries(rest).filter(([key]) => !key.startsWith('seat')),
      lit: nervous(t, order) !== undefined,
    };
  };
  const orders = Array.from({ length: 24 }, (_, seed) => lightOrder(seed, seed % 6, 6));
  for (const t of times(0, 10)) {
    const first = timing(t, orders[0]!);
    for (const order of orders.slice(1)) {
      const other = timing(t, order);
      other.numbers.forEach((n, i) => near(n, first.numbers[i]!, `number ${i} at ${t}`));
      assert.deepEqual([other.still, other.lit], [first.still, first.lit], `at ${t}`);
    }
  }
});

test('the light never leaps, and the last shoe grows from exactly where it was', () => {
  for (let seed = 0; seed < 60; seed++) {
    const order = lightOrder(seed, seed % 6, 6);
    const f = at(8.6, order);
    const [x, y] = seatOf(seed % 6);
    near(size.w / 2 + f.pool[0], x, 'pool x');
    near(size.h * 0.41 + f.pool[1], y, 'pool y');
    near(f.pool[3] * 0.92, 0.41, 'pool size');
    near(size.w / 2 + f.one[0], x, 'shoe x');
    near(size.h * 0.41 - size.w * 0.03 + f.one[1], y - size.w * 0.01, 'shoe y');
    near(f.one[3] * 0.7, 0.3, 'shoe size');
    // From one frame to the next at 60 a second, it never moves further than its own width.
    for (let t = 5.9; t < 8.6; t += 1 / 60) {
      const [a, b] = [at(t, order).light, at(t + 1 / 60, order).light];
      assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < size.w * 0.41, `at ${t}`);
    }
  }
});

test('the distance counts down in whole tens', () => {
  assert.equal(kmLeft(0, false), 290);
  assert.equal(kmLeft(3.7, false), 0);
  assert.equal(kmLeft(3.7, true), 20);
  for (let t = 0; t < 4; t += 0.1) assert.equal(kmLeft(t, true) % 10, 0);
});

test('only the layers marked as fading are ever half visible', () => {
  const fades = new Set<string>();
  const keys = new Set<string>();
  const visit = (layers: readonly Layer[]) => {
    for (const l of layers) {
      if (l.key) keys.add(l.key);
      if (l.key && l.fades) fades.add(l.key);
      visit(l.children ?? []);
    }
  };
  visit(unmaskScene(390, 844, ['rufus', 'stan', 'bramble', 'pip', 'otto', 'magda'], false));
  for (let t = 0; t <= UNMASK_SECONDS; t += 0.02) {
    const frame = at(t, lightOrder(1, 5, 6));
    for (const key of keys) {
      const opacity = frame[key][5];
      assert.ok(fades.has(key) || opacity === 0 || opacity === 1, `${key} at ${t.toFixed(2)} is ${opacity}`);
    }
  }
});
