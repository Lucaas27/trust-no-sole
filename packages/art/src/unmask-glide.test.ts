import assert from 'node:assert/strict';
import { test } from 'node:test';

import { LIGHT, unmaskFrame, UNMASK_SECONDS } from './unmask-frames.ts';
import { glideFrame, glideScene } from './unmask-glide.ts';
import type { Layer } from './unmask-scene.ts';

const size = { w: 390, h: 844, short: false };
const MOLES = [0, 1, 2, 3, 4, 5];
const seatOf = (i: number) => [size.w * (0.2 + 0.3 * (i % 3)), size.h * (i > 2 ? 0.6 : 0.4)] as const;
const nervous = (t: number, mole: number) => MOLES.find((i) => glideFrame(t, { ...size, mole })[`seat${i}b`][5] === 1);
/** The shoes in the order the approved light visits them. */
const visits = (mole: number) => LIGHT.map((at) => MOLES.find((i) => unmaskFrame(at + 0.001, { ...size, mole })[`seat${i}b`][5] === 1)!);
const times = (from: number, to: number) => Array.from({ length: Math.round((to - from) * 200) }, (_, i) => from + i / 200);
const near = (a: number, b: number, why: string) => assert.ok(Math.abs(a - b) < 1e-6, `${why}: ${a} and ${b}`);

test('before the light, and from 10.0 seconds on, it is the approved clip', () => {
  for (const mole of MOLES) {
    for (const t of [...times(0, 5.8), ...times(10, UNMASK_SECONDS), UNMASK_SECONDS]) {
      assert.deepEqual(glideFrame(t, { ...size, mole }), unmaskFrame(t, { ...size, mole }), `at ${t}`);
    }
  }
});

test('the light reaches the same shoes, in the same order, at the same times', () => {
  for (const mole of MOLES) {
    visits(mole).forEach((shoe, k) => {
      const [x, y] = glideFrame(LIGHT[k], { ...size, mole }).light;
      near(x, seatOf(shoe)[0], 'x');
      near(y, seatOf(shoe)[1], 'y');
      assert.equal(nervous(LIGHT[k], mole), shoe);
    });
  }
});

test('a face never changes before the light arrives', () => {
  for (const mole of MOLES) {
    const order = visits(mole);
    LIGHT.forEach((at, k) => assert.notEqual(nervous(at - 0.005, mole), order[k]));
  }
});

test('before 10.0 seconds the timing is the same for all six moles', () => {
  // What is left once the seats are taken out: how far along each step the light is, and everything that doesn't move.
  const timing = (t: number, mole: number) => {
    const f = glideFrame(t, { ...size, mole });
    const order = visits(mole);
    const k = Math.max(0, LIGHT.findLastIndex((at) => t >= at));
    const [from, to] = [seatOf(order[k]), seatOf(order[Math.min(k + 1, 9)])];
    const far = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const along = far ? Math.hypot(f.light[0] - from[0], f.light[1] - from[1]) / far : 0;
    const away = (key: string, dy: number) => {
      const [x, y] = seatOf(mole);
      return t < 8.6 ? 0 : f[key][0] / (x - size.w / 2 || NaN) || f[key][1] / (y + dy - size.h * 0.41);
    };
    const { light, pool, one, ...rest } = f;
    const still = Object.entries(rest).filter(([key]) => !key.startsWith('seat'));
    return {
      numbers: [along, away('pool', 0), away('one', size.w * 0.02), ...light.slice(2), ...pool.slice(2), ...one.slice(2)],
      still,
      step: order.indexOf(nervous(t, mole)!) >= 0,
    };
  };
  for (const t of times(5.8, 10)) {
    const first = timing(t, 0);
    for (const mole of MOLES.slice(1)) {
      const other = timing(t, mole);
      other.numbers.forEach((n, i) => near(n, first.numbers[i], `number ${i} at ${t}`));
      assert.deepEqual(other.still, first.still, `at ${t}`);
      assert.equal(other.step, first.step, `at ${t}`);
    }
  }
});

test('the light slows down, and nothing jumps when the last shoe grows', () => {
  const steps = LIGHT.slice(1).map((at, i) => at - LIGHT[i]);
  steps.slice(1).forEach((step, i) => assert.ok(step >= steps[i] - 1e-9));
  for (const mole of MOLES) {
    const f = glideFrame(8.6, { ...size, mole });
    const [x, y] = seatOf(mole);
    near(size.w / 2 + f.pool[0], x, 'pool x');
    near(size.h * 0.41 + f.pool[1], y, 'pool y');
    near(f.pool[3] * 0.92, 0.41, 'pool size');
    near(size.w / 2 + f.one[0], x, 'shoe x');
    near(size.h * 0.41 - size.w * 0.03 + f.one[1], y - size.w * 0.01, 'shoe y');
    near(f.one[3] * 0.7, 0.3, 'shoe size');
    // From one frame to the next at 60 a second, the light never leaps further than its own width.
    for (let t = 5.9; t < 8.6; t += 1 / 60) {
      const [a, b] = [glideFrame(t, { ...size, mole }).light, glideFrame(t + 1 / 60, { ...size, mole }).light];
      assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < size.w * 0.41, `at ${t}`);
    }
  }
});

test('only the layers marked as fading are ever half visible', () => {
  const layers: Layer[] = [];
  const visit = (all: readonly Layer[]) => all.forEach((l) => { layers.push(l); visit(l.children ?? []); });
  visit(glideScene(390, 844, ['rufus', 'stan', 'bramble', 'pip', 'otto', 'magda'], false));
  for (const t of times(0, UNMASK_SECONDS)) {
    const frame = glideFrame(t, { ...size, mole: 5 });
    for (const { key, fades } of layers) if (key) assert.ok(fades || frame[key][5] === 0 || frame[key][5] === 1, `${key} at ${t}`);
  }
});
