import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

import { arrivedAt, dayBar, barEnd, planEnd, barFrame, barLayers, barTall, kmCounted, leftCounted, type DayMoved } from './rome-bar.ts';

const size = { w: 350, high: 16, rome: 1800 };
const COLOURS = { on: 'on', plan: 'plan', soft: 'soft', fog: 'fog', orange: 'orange', sign: 'sign' };
const seconds = Array.from({ length: 901 }, (_, i) => i / 100);
/** A bump's circle, from its path: whole, or cut off at the base. */
const bump = (d: string) => {
  const [x, y, r, , , , , to] = (d.match(/-?[\d.]+/g) ?? []).map(Number);
  const cx = (x! + to!) / 2;
  return { cx, cy: y! - Math.sqrt(Math.max(0, r! ** 2 - (cx - x!) ** 2)), r: r! };
};
const ids = (left: number, more = {}) => barLayers({ ...size, left, ...more }, COLOURS).map(({ id }) => id);

test('it grows towards Rome, always shows, and is only ever full in Rome', () => {
  assert.equal(barEnd(1800, size), 16);
  assert.equal(barEnd(840, size), 169.6);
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
    for (let left = 10; left <= 1800; left += 10) {
      const layers = barLayers({ ...size, high, left, lost: 230 }, COLOURS);
      const sign = layers.find(({ id }) => id === 'sign')!;
      const piece = layers.find(({ id }) => id === 'piece')!;
      // Its picture has 6 to spare on both sides, and it lands 3 further on.
      assert.ok(piece.x + piece.w - 6 + 3 <= sign.x, `${left} left, ${high} high: piece`);
      const fog = barLayers({ ...size, high, left, fog: true }, COLOURS).find(({ id }) => id === 'fog')!;
      assert.ok(fog.x + fog.w <= sign.x, `${left} left, ${high} high: fog`);
    }
  }
});

test('the fog is one whole cloud, never narrower than the small one, and the bar ends under its first bump', () => {
  for (const [w, high] of [[350, 16], [335, 16], [288, 16], [362, 21.6]] as const) {
    const k = high / 16;
    for (let left = 10; left <= 1800; left += 10) {
      const options = { ...size, w, high, left, fog: true };
      const what = `${left} left, ${w} wide`;
      const layers = barLayers(options, COLOURS);
      const [track, window, fog] = ['track', 'window', 'fog'].map((id) => layers.find((one) => one.id === id)!);
      assert.ok(fog!.w >= 48 * k - 0.01, what);
      // It ends 2 past the bar, wherever it starts.
      assert.ok(Math.abs(fog!.x + fog!.w - (barEnd(0, { w, high, rome: 1800 }) + 2)) < 0.01, what);
      for (const { x, w: long } of [track!, window!]) assert.ok(Math.abs(x + long - (fog!.x + 12 * k)) < 0.01, what);
      assert.ok(barEnd(left, options) <= fog!.x + 12 * k + 0.01, what);
      // The box and every bump stay inside its picture. The base is flat.
      const [, top, wide, tall] = fog!.drawing!.box;
      const [box, ...bumps] = fog!.drawing!.shapes;
      assert.ok(bumps.length >= 3, what);
      assert.ok(box!.d.endsWith('Z'), what);
      let reach = 0;
      for (const { cx, cy, r } of bumps.map(({ d }) => bump(d))) {
        assert.ok(cx - r >= -0.01 && cx + r <= wide + 0.01 && cy - r >= top, what);
        // No hole between a bump and the one before it.
        assert.ok(cx - r <= reach + 0.01, what);
        reach = cx + r;
      }
      assert.equal(top + tall, 19);
    }
  }
});

test("the fog follows this morning's distance only, so a sabotage doesn't show", () => {
  for (const left of [10, 60, 200, 620, 1200]) {
    const seen = (more = {}) => JSON.stringify(barLayers({ ...size, left, fog: true, ...more }, COLOURS).find(({ id }) => id === 'fog'));
    assert.equal(seen({ lost: 240 }), seen());
    assert.equal(seen({ lost: 480 }), seen());
  }
});

test('the broken piece can always be seen, also right in front of Rome', () => {
  for (const [left, lost] of [[60, 230], [10, 10], [1800, 480], [1420, 260]] as const) {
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
  for (const left of [1200, 620, 220, 10]) {
    const svg = D.roadBar({ ...size, left, fog: 1 });
    const [, from, paths] = svg.match(/<g class="fog" transform="translate\(([\d.]+) 7\)"[^>]*>(.*?)<\/g>/)!;
    const mine = barLayers({ ...size, left, fog: true }, COLOURS);
    const fog = mine.find(({ id }) => id === 'fog')!;
    same([fog.x], [Number(from)], 'fog');
    same(fog.drawing!.shapes.flatMap(({ d }) => numbers(d)), [...paths!.matchAll(/ d="([^"]+)"/g)].flatMap(([, d]) => numbers(d!)), 'fog');
    const [track, fill] = [...svg.matchAll(/<rect y="7" width="([^"]+)"/g)].map(([, one]) => Number(one));
    same([mine[0]!.w, barFrame(0, { ...size, left, fog: true }, { from: left, covered: null, lost: 0 }).fill![0]!], [track!, fill!], 'bar in fog');
  }
  const [, x, y, scale, d] = D.roadBar({ ...size, left: 520 }).match(/class="sign" transform="translate\(([\d.]+) ([\d.]+)\) scale\(([\d.]+)\)"><path d="([^"]+)"/)!;
  const sign = barLayers({ ...size, left: 520 }, COLOURS).find(({ id }) => id === 'sign')!;
  same([sign.x, sign.y, sign.w / sign.drawing!.box[2]], [Number(x), Number(y), Number(scale)], 'sign');
  assert.equal(sign.drawing!.shapes[0]!.d, d);
});

test('your part goes on from the bar as far as your km, just as thick, and stops in Rome', () => {
  const far = (left: number, plan: number, more = {}) => planEnd(left, plan, { ...size, ...more }) - barEnd(left, { ...size, ...more });
  for (const plan of [40, 60, 80, 120, 160]) for (const left of [1800, 1180, 720, 280]) assert.ok(Math.abs(far(left, plan) - (plan / 1800) * 318) < 0.01, `${plan} of ${left}`);
  assert.equal(planEnd(100, 160, size), 318);
  assert.equal(planEnd(20, 40, size), 318);
  for (const more of [{}, { high: 21.6 }]) {
    const layers = barLayers({ ...size, ...more, left: 1180, plan: 60 }, COLOURS);
    assert.deepEqual(layers.map(({ id }) => id), ['track', 'plan', 'window', 'sign']);
    const [track, plan] = layers;
    assert.deepEqual([plan!.x, plan!.y, plan!.h, plan!.round, plan!.colour], [track!.x, track!.y, track!.h, true, 'plan']);
    assert.equal(plan!.w, planEnd(1180, 60, { ...size, ...more }));
  }
  // Nowhere else, and not once the group is there.
  assert.deepEqual(ids(1180), ['track', 'window', 'sign']);
  assert.deepEqual(ids(0, { plan: 60 }), ['track', 'window', 'sign']);
});

test("the last day's bar: what counts, then the orange piece the mole took, and all orange when it took everything", () => {
  const colours = { on: 'lilac', orange: 'orange' };
  assert.deepEqual(dayBar(610, 820, colours).shapes.map(({ fill }) => fill), ['lilac', 'orange']);
  assert.deepEqual(dayBar(820, 820, colours).shapes.map(({ fill }) => fill), ['orange']);
  // It breaks where the part that counts ends.
  assert.match(dayBar(410, 820, colours).shapes[0]!.d, /^M15 8L166 8/);
});
