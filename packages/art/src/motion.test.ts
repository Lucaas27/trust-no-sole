import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { bezier } from './curves.ts';
import { kmLeft, unmaskFrame, UNMASK_SECONDS, UNMASK_STILLS } from './unmask-frames.ts';
import { unmaskScene, type Layer } from './unmask-scene.ts';
import { walkPose, WALKS } from './walk.ts';

const design = (file: string) => readFileSync(new URL(`../../../design/${file}`, import.meta.url), 'utf8');
const size = { w: 390, h: 844, short: false };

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

test('nothing hints at the mole while everyone runs', () => {
  for (let t = 0; t < 5.9; t += 0.05) {
    const first = unmaskFrame(t, { ...size, mole: 0 });
    for (let mole = 1; mole < 6; mole++) assert.deepEqual(unmaskFrame(t, { ...size, mole }), first, `at ${t}`);
  }
});

test('the light moves at the same moments for everyone, and stops on the mole', () => {
  const lit = (t: number, mole: number) => [0, 1, 2, 3, 4, 5].find((i) => unmaskFrame(t, { ...size, mole })[`seat${i}b`][5] === 1);
  const changes = (mole: number) => {
    const list = [];
    for (let i = 590; i < 860; i++) if (lit(i / 100, mole) !== lit((i - 1) / 100, mole)) list.push(i);
    return list;
  };
  for (let mole = 0; mole < 6; mole++) {
    assert.deepEqual(changes(mole), changes(0));
    assert.equal(lit(8.5, mole), mole);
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
    const frame = unmaskFrame(t, { ...size, mole: 5 });
    for (const key of keys) {
      const opacity = frame[key][5];
      assert.ok(fades.has(key) || opacity === 0 || opacity === 1, `${key} at ${t.toFixed(2)} is ${opacity}`);
    }
  }
});
