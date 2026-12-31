import assert from 'node:assert/strict';
import { test } from 'node:test';

import { bridge, pictures } from './data.ts';
import { bridgeAt, bridgeLayers, bridgeMove, bridgeWhole } from './headline-clip.ts';
import { place, type Drawing } from './shapes.ts';

/** From the burst's top point to the ends of the torn laces. */
const [TOP, BOTTOM] = [-6, 234];

test('on a short picture the whole bridge shows, in the middle', () => {
  for (const [w, h] of [[375, 120], [375, 127], [320, 110], [390, 143], [375, 200], [768, 345]] as const) {
    const { scale, x, y } = bridgeAt(w, h);
    assert.ok(y + TOP * scale >= 0 && y + BOTTOM * scale <= h, `${w} by ${h}`);
    assert.ok(Math.abs(x + 200 * scale - w / 2) < 1e-6);
  }
});

test('where it already fits, nothing changes', () => {
  for (const [w, h] of [[390, 254], [390, 244], [360, 256], [400, 250]] as const) {
    assert.deepEqual(bridgeAt(w, h), place(bridge.behind.box, w, h, 'slice-top'));
    assert.equal(bridgeWhole(bridge.behind, w, h), bridge.behind);
  }
});

test('it shrinks smoothly from there', () => {
  assert.ok(Math.abs(bridgeAt(400, 250).scale - bridgeAt(400, 249.99).scale) < 1e-3);
});

test('the clip ends with every part exactly where the still picture has it, and starts with the bridge as wide as the screen', () => {
  for (const [w, h, small] of [[375, 168, true], [390, 169, false], [390, 246, false], [430, 271, false]] as const) {
    const still = bridgeAt(w, h);
    const move = bridgeMove(w, h, small);
    assert.ok(Math.abs(move.unit * (small ? 400 : 350) - w) < 1e-6);
    const [group] = bridgeLayers(w, h, 600, small, true);
    for (const { id, drawing, ...one } of group!.children![0]!.children!) {
      const at = place(drawing!.box, one.w, one.h);
      assert.ok(Math.abs(at.scale - move.unit) < 1e-6, id);
      // A point of the drawing, on the screen at the end.
      const [x, y] = [move.x + move.size * (one.x + at.x + 200 * at.scale), move.y + move.size * (one.y + at.y + 110 * at.scale)];
      assert.ok(Math.abs(x - (still.x + 200 * still.scale)) < 1e-6 && Math.abs(y - (still.y + 110 * still.scale)) < 1e-6, id);
    }
  }
});

test('the land behind the bridge fills the screen, large and small', () => {
  for (const [w, h, tall, small] of [[375, 168, 480, true], [390, 125, 640, false], [430, 271, 740, false]] as const) {
    const { unit, x, size } = bridgeMove(w, h, small);
    const land = bridgeLayers(w, h, tall, small, false)[0]!.children![0]!.children![0]!;
    assert.ok(land.x <= 0 && land.x + land.w >= w && land.y <= 0 && land.y + land.h >= tall, `large, ${w} by ${tall}`);
    assert.ok(x + size * land.x <= 0 && x + size * (land.x + land.w) >= w, `small, ${w} by ${h} at ${unit}`);
  }
});

test('the hills and the ground reach both edges of the widest picture', () => {
  const across = ({ shapes }: Drawing, fill: string) => shapes.filter((one) => one.fill === fill).flatMap(({ d }) => [...d.matchAll(/[MHLQ ](-?\d+)/g)].map(([, n]) => Number(n)));
  // The least of it that ever shows is 0.32 of the width.
  const wide = 250 / 0.32;
  for (const picture of [pictures.bridgeDay, pictures.bridgeNight, pictures.bridgeBlownDay, pictures.bridgeBlownNight, bridge.behind]) {
    const fills = [...new Set(picture.shapes.map(({ fill }) => fill))].filter((fill) => fill && across(picture, fill).some((x) => x < 200 - wide / 2) && across(picture, fill).some((x) => x > 200 + wide / 2));
    // The sky, the hills, the grass and the ground.
    assert.ok(fills.length >= 4, String(fills));
  }
});
