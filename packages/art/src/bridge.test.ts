import assert from 'node:assert/strict';
import { test } from 'node:test';

import { bridge, pictures } from './data.ts';
import { bridgeAt, bridgeLayers, bridgeWhole } from './headline-clip.ts';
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

test('the still picture and every part of the clip are in the same place', () => {
  for (const [w, h] of [[375, 127], [390, 254]] as const) {
    const at = bridgeAt(w, h);
    const parts = bridgeLayers(w, h, true)[0]!.children!.map(({ drawing }) => drawing!);
    for (const one of [bridgeWhole(pictures.bridgeBlownNight, w, h), ...parts]) assert.deepEqual(place(one.box, w, h, 'slice-top'), at);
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
