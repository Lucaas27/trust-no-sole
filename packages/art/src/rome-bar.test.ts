import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

import { arrivedAt, barEnd, barFrame, barLayers, barTall, kmCounted, leftCounted, type DayMoved } from './rome-bar.ts';

const size = { w: 350, high: 16, rome: 1680 };
const COLOURS = { on: 'on', soft: 'soft', fog: 'fog', orange: 'orange', sign: 'sign' };
const seconds = Array.from({ length: 901 }, (_, i) => i / 100);
const ids = (left: number, more = {}) => barLayers({ ...size, left, ...more }, COLOURS).map(({ id }) => id);

test('it grows towards Rome, always shows, and is only ever full in Rome', () => {
  assert.equal(barEnd(1680, size), 16);
  assert.equal(barEnd(840, size), 159);
  assert.equal(barEnd(10, size), 315);
  assert.equal(barEnd(0, size), 318);
  // Large text has a larger sign.
  assert.equal(barEnd(0, { ...size, high: 21.6 }), 310);
});

test('only a sabotage leaves a piece, and only the hidden day has fog', () => {
  assert.deepEqual(ids(520), ['track', 'window', 'sign']);
  assert.deepEqual(ids(520, { lost: 240 }), ['track', 'window', 'broken', 'piece', 'sign']);
  assert.deepEqual(ids(220, { fog: true }), ['track', 'window', 'fog', 'sign']);
  // Nothing undoes reaching Rome.
  assert.deepEqual(ids(0, { fog: true, lost: 240 }), ['track', 'window', 'sign']);
});

test('the fog and the broken piece stop before the sign, also right in front of Rome', () => {
  for (const high of [16, 21.6]) {
    for (let left = 10; left <= 1680; left += 10) {
      const layers = barLayers({ ...size, high, left, lost: 230 }, COLOURS);
      const sign = layers.find(({ id }) => id === 'sign')!;
      const piece = layers.find(({ id }) => id === 'piece')!;
      // Its picture has 6 to spare on both sides, and it lands 3 further on.
      assert.ok(piece.x + piece.w - 6 + 3 <= sign.x, `${left} left, ${high} high: piece`);
      const fog = barLayers({ ...size, high, left, fog: true }, COLOURS).find(({ id }) => id === 'fog')!;
      const ends = fog.drawing!.shapes.map(({ d }) => (d.match(/-?[\d.]+/g) ?? []).map(Number)).map(([x, , r]) => x! + 2 * r!);
      assert.ok(Math.max(...ends) <= sign.x, `${left} left, ${high} high: fog`);
    }
  }
});

test('the broken piece can always be seen, also right in front of Rome', () => {
  for (const [left, lost] of [[60, 230], [10, 10], [1680, 480], [1420, 260]] as const) {
    const piece = barLayers({ ...size, left, lost }, COLOURS).find(({ id }) => id === 'piece')!;
    assert.ok(piece.w >= 26 + 12, `${left} left`);
  }
});

test('the clip grows it by the whole day, then takes the loss off, and the number and what is left always agree', () => {
  const day: DayMoved = { from: 760, covered: 480, lost: 240 };
  assert.deepEqual([2.5, 3.4, 5.8, 6.5, 9].map((t) => [kmCounted(t, 480, 240), leftCounted(t, day)]), [[0, 760], [480, 280], [480, 280], [240, 520], [240, 520]]);
  assert.deepEqual([kmCounted(5.9, 480, 240), leftCounted(5.9, day)], [450, 310]);
  for (const t of seconds) assert.equal(kmCounted(t, 480, 240) + leftCounted(t, day), 760);
  // Half a day isn't always a whole ten either way, and the end is exact.
  assert.equal(kmCounted(9, 390, 190), 200);
});

test('at the start it is where the group slept, and at the end where it is', () => {
  const day: DayMoved = { from: 760, covered: 480, lost: 240 };
  const options = { ...size, left: 520, lost: 240 };
  assert.equal(barFrame(2, options, day).fill![0], barEnd(760, size));
  assert.equal(barFrame(3.4, options, day).fill![0], barEnd(280, size));
  for (const t of seconds) {
    const { fill, broken, piece } = barFrame(t, options, day);
    assert.equal(fill![5] + broken![5], 1);
    assert.equal(piece![5], t >= 5.8 ? 1 : 0);
  }
  assert.deepEqual(barFrame(9, options, day).piece!.slice(0, 3), [3, 7, 5]);
  assert.equal(barFrame(9, { ...size, left: 280 }, { ...day, lost: 0 }).fill![0], barEnd(280, size));
});

test('on the last day nothing in it ever moves', () => {
  const still = barFrame(0, { ...size, left: 220, fog: true }, { from: 220, covered: null, lost: 0 });
  for (const t of seconds) assert.deepEqual(barFrame(t, { ...size, left: 220, fog: true }, { from: 220, covered: null, lost: 0 }), still);
});

test("a day that goes past Rome fills it, and \"You're in Rome\" waits for the result", () => {
  const lucky: DayMoved = { from: 200, covered: 480, lost: 240 };
  const unlucky: DayMoved = { from: 300, covered: 480, lost: 240 };
  for (const day of [lucky, unlucky]) {
    assert.equal(leftCounted(3.4, day), 0);
    assert.equal(barFrame(3.4, { ...size, left: 60, lost: 240 }, day).fill![0], 318);
    assert.equal(arrivedAt(5.79, day), false);
  }
  assert.equal(arrivedAt(5.8, lucky), true);
  assert.equal(leftCounted(9, lucky), 0);
  assert.equal(arrivedAt(9, unlucky), false);
  assert.equal(leftCounted(9, unlucky), 60);
  assert.equal(arrivedAt(0, { from: 0, covered: 480, lost: 0 }), true);
});

test('it is the bar of the approved design', () => {
  const file = (path: string) => readFileSync(new URL(`../../../design/${path}`, import.meta.url), 'utf8');
  const D = vm.runInNewContext(`${['characters/cast.js', 'characters/mole.js', 'characters/soles.js', 'brand/brand.js', 'scenes/scenes.js', 'screens/screens.js'].map(file).join('\n')};({ roadBar })`, {}) as { roadBar: (o: object) => string };
  const numbers = (d: string) => (d.match(/-?[\d.]+/g) ?? []).map(Number);
  const same = (mine: number[], theirs: number[], what: string) => {
    assert.equal(mine.length, theirs.length, what);
    mine.forEach((one, i) => assert.ok(Math.abs(one - theirs[i]!) < 0.11, `${what}: ${mine} and ${theirs}`));
  };
  assert.equal(barTall(16), 28);
  for (const [left, lost] of [[520, 240], [60, 230], [10, 10], [1420, 260], [760, 520]] as const) {
    const svg = D.roadBar({ ...size, left, lost, of: 2 * lost });
    const [broken, piece] = [...svg.matchAll(/<path d="([^"]+)" fill="var\(--(?:on|orange)\)"/g)].map(([, d]) => numbers(d!));
    const mine = barLayers({ ...size, left, lost }, COLOURS);
    const drawn = (id: string) => mine.find((one) => one.id === id)!;
    same(numbers(drawn('broken').drawing!.shapes[0]!.d), broken!, 'broken');
    // The piece's own picture starts at its corner.
    const { x, y, drawing } = drawn('piece');
    const [corners, theirs] = [numbers(drawing!.shapes[0]!.d), piece!];
    for (let i = 0; i < 12; i += 2) same([corners[i]! + x, corners[i + 1]! + y], theirs.slice(i, i + 2), 'piece');
  }
  for (const left of [220, 10]) {
    const fog = [...D.roadBar({ ...size, left, fog: 1 }).matchAll(/<circle cx="([^"]+)" cy="([^"]+)" r="([^"]+)"/g)].map((one) => one.slice(1).map(Number));
    const mine = barLayers({ ...size, left, fog: true }, COLOURS).find(({ id }) => id === 'fog')!.drawing!.shapes.map(({ d }) => numbers(d));
    same(mine.flatMap(([x, y, r]) => [x! + r!, y!, r!]), fog.flat(), 'fog');
  }
  const [, x, y, scale, d] = D.roadBar({ ...size, left: 520 }).match(/class="sign" transform="translate\(([\d.]+) ([\d.]+)\) scale\(([\d.]+)\)"><path d="([^"]+)"/)!;
  const sign = barLayers({ ...size, left: 520 }, COLOURS).find(({ id }) => id === 'sign')!;
  same([sign.x, sign.y, sign.w / sign.drawing!.box[2]], [Number(x), Number(y), Number(scale)], 'sign');
  assert.equal(sign.drawing!.shapes[0]!.d, d);
});
