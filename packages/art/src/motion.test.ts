import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

import { bezier } from './curves.ts';
import { bridgeLayers, bridgeMove, headlineFrame, headlineLayers, townAt } from './headline-clip.ts';
import { barFrame, barLayers, kmCounted } from './rome-bar.ts';
import type { Frame, Layer } from './layers.ts';
import { lightOrder } from './light-order.ts';
import { ROLE_WAITS_AT, roleFrame, roleLayers } from './role-clip.ts';
import { slipFrame, slipLayers } from './slip-clip.ts';
import { kmOnMap, MAP_SECONDS, MAP_WAITS, roadAt, roadFor, roadTo } from './road.ts';
import { kmLeft, LIGHT, unmaskFrame, UNMASK_SECONDS, UNMASK_STILLS } from './unmask-frames.ts';
import { unmaskScene } from './unmask-scene.ts';
import { walkPose, WALKS } from './walk.ts';

const design = (file: string) => readFileSync(new URL(`../../../design/${file}`, import.meta.url), 'utf8');
const size = { w: 390, h: 844, short: false, art: 1.8 };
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
  assert.equal(kmLeft(0, 290, 0), 290);
  assert.equal(kmLeft(3.7, 290, 0), 0);
  assert.equal(kmLeft(3.7, 290, 20), 20);
  for (let t = 0; t < 4; t += 0.1) assert.equal(kmLeft(t, 290, 20) % 10, 0);
  assert.equal(kmCounted(0, 480), 0);
  assert.equal(kmCounted(3.4, 480), 480);
  for (let t = 2; t < 4; t += 0.05) assert.equal(kmCounted(t, 390) % 10, 0);
});

const [W, H] = [390, 844];
const SEATS = ['rufus', 'stan', 'bramble', 'pip', 'otto', 'magda'] as const;
const bar = (struck: boolean) => ({ w: 350, high: 16, rome: 1680, left: struck ? 660 : 420, lost: struck ? 240 : 0 });
/** Every clip in every form it has: its length, its picture at a moment, and its layers. */
const CLIPS: Record<string, { seconds: number; frame: (t: number) => Frame; layers: () => Layer[] }> = {
  role: { seconds: ROLE_WAITS_AT, frame: (t) => roleFrame(t, W, H), layers: () => roleLayers(W, H, SEATS) },
  slip: { seconds: 3.4, frame: (t) => slipFrame(t, W, H), layers: () => slipLayers(W, H, 'magda') },
  ...Object.fromEntries([true, false].flatMap((struck) => [true, false].map((foggy) => [`headline, struck ${struck}, foggy ${foggy}`, {
    seconds: 9,
    frame: (t: number) => ({ ...headlineFrame(t, { w: W, h: H, struck, bridge: bridgeMove(W, 169, false), rise: [420, 370, 300] }), ...barFrame(t, bar(struck), { from: 900, covered: foggy ? null : 480, lost: struck && !foggy ? 240 : 0 }) }),
    layers: () => [...headlineLayers(W, H, SEATS, 900, 1800, foggy), ...bridgeLayers(W, 169, 600, false, struck), ...barLayers({ ...bar(struck && !foggy), fog: foggy }, true, { on: '', soft: '', fog: '', orange: '' })],
  }]))),
  ...Object.fromEntries([true, false].map((short) => [`unmask, short ${short}`, {
    seconds: UNMASK_SECONDS,
    frame: (t: number) => unmaskFrame(t, { ...size, short, order: lightOrder(1, 5, 6) }),
    layers: () => unmaskScene(W, H, SEATS, short, 'magda'),
  }])),
};
const allLayers = (layers: readonly Layer[]): Layer[] => layers.flatMap((one) => [one, ...allLayers(one.children ?? [])]);

for (const [name, { seconds, frame, layers }] of Object.entries(CLIPS)) {
  test(`${name}: the same moment always gives the same picture, in any order`, () => {
    const moments = times(0, seconds);
    const forwards = moments.map(frame);
    const backwards = moments.toReversed().map(frame).toReversed();
    assert.deepEqual(backwards, forwards);
    assert.deepEqual(layers(), layers());
    for (const one of forwards) for (const place of Object.values(one)) for (const n of place) assert.ok(Number.isFinite(n));
  });

  test(`${name}: every moving layer has a place, and only the fading ones are ever half visible`, () => {
    const moving = allLayers(layers()).filter(({ key }) => key);
    for (const t of times(0, seconds)) {
      const now = frame(t);
      for (const { key, fades } of moving) {
        const opacity = now[key!]?.[5];
        assert.ok(fades ? opacity !== undefined : opacity === 0 || opacity === 1, `${key} at ${t} is ${opacity}`);
      }
    }
  });
}

test('the road on the map is the one in the design, at every distance', () => {
  const D = vm.runInNewContext(`${['characters/cast.js', 'characters/mole.js', 'characters/soles.js', 'brand/brand.js', 'scenes/scenes.js'].map(design).join('\n')};({ at, cut })`, {}) as { at: (km: number) => number[]; cut: (km: number) => string };
  const numbers = (d: string) => (d.match(/-?[\d.]+/g) ?? []).map(Number);
  const road = roadFor(1800);
  for (let km = 0; km <= 1800; km += 10) {
    const [x, y] = D.at(km) as [number, number];
    near(roadAt(road, km)[0], x, `${km} km, x`);
    near(roadAt(road, km)[1], y, `${km} km, y`);
    // The design rounds to a tenth.
    const [mine, theirs] = [numbers(roadTo(road, km)), numbers(D.cut(km))];
    assert.equal(mine.length, theirs.length);
    for (let i = 0; i < mine.length; i++) assert.ok(Math.abs(mine[i]! - theirs[i]!) < 0.051, `${km} km: ${roadTo(road, km)}`);
  }
});

test('a game with a nearer Rome has the same road, with every town where it was', () => {
  assert.deepEqual(roadFor(1800).map(({ km }) => km), [1800, 1500, 1080, 620, 380, 0]);
  // The towns as they were when Rome was 1,680 km away.
  assert.deepEqual(roadFor(1680).map(({ km }) => km), [1680, 1400, 1010, 580, 350, 0]);
  for (const rome of [1680, 1800]) {
    const road = roadFor(rome);
    assert.deepEqual([roadAt(road, rome), roadAt(road, 0)], [road[0]!.at, road.at(-1)!.at]);
    for (const { km, at } of road) assert.deepEqual(roadAt(road, km), at);
  }
  assert.deepEqual([1010, 1000, 350, 340].map((left) => townAt(left, 1680).id), ['lyon', 'lyon', 'pisa', 'pisa']);
  assert.deepEqual([1020, 1010, 360, 350].map((left) => townAt(left, 1680).id), ['paris', 'lyon', 'milan', 'pisa']);
  assert.deepEqual([1090, 1080, 390, 380].map((left) => townAt(left, 1800).id), ['paris', 'lyon', 'milan', 'pisa']);
});

test('the group waits, moves for 2 seconds, only forward, and stops exactly there', () => {
  assert.equal(MAP_SECONDS - MAP_WAITS, 2);
  for (const [from, to] of [[1680, 1120], [280, 0], [1120, 1120], [0, 0]] as const) {
    assert.equal(kmOnMap(0, from, to), from);
    assert.equal(kmOnMap(MAP_WAITS, from, to), from);
    near(kmOnMap(MAP_WAITS + 1, from, to), (from + to) / 2, 'halfway');
    assert.equal(kmOnMap(MAP_SECONDS, from, to), to);
    let last = from as number;
    for (let t = 0; t <= MAP_SECONDS; t += 0.01) {
      const now = kmOnMap(t, from, to);
      assert.ok(now <= last && now >= to);
      last = now;
    }
  }
});
