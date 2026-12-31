import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

import { maps } from '@trust-no-sole/art';

import { crewMarker } from './marker.ts';
import { placeMap, shortest, touchesShoes, WORDS } from './map-place.ts';

const SHOES = ['rufus', 'otto', 'duchess', 'magda', 'juno', 'bramble', 'pip', 'stan'] as const;

const PHONES = [[320, 568], [375, 667], [375, 812], [390, 844], [402, 874], [440, 956], [360, 640], [412, 915]] as const;
const [calais, rome] = [maps.road[0]!.at, maps.road.at(-1)!.at];
const romeName = maps.day.towns.at(-1)!;

test('the map covers the whole screen, with Calais in it and Rome above the button', () => {
  for (const [w, h] of PHONES) {
    const { scale, x, y, box } = placeMap(w, h, false);
    const name = `${w} by ${h}`;
    // Nothing of the drawing's own edges shows.
    assert.ok(box[0] >= -60 && box[0] + box[2] <= 440 && box[1] >= -200 && box[1] + box[3] <= 860, name);
    assert.ok(x + (calais[0] - 24) * scale > 0 && y + (calais[1] - 66) * scale > 20, `${name}: the marker at Calais`);
    assert.ok(y + romeName.y * scale < h - 12 - 54, `${name}: Rome's name`);
    assert.ok(x + (rome[0] + 24) * scale < w, `${name}: the marker in Rome`);
  }
});

/** Where the Colosseum stands on the boot's toe, as in design/scenes/scenes.js. */
const COLOSSEUM = 540;

test('in large text all six towns and the marker fit in the space under the words, however little there is', () => {
  for (const [w] of PHONES)
    for (const h of [shortest(w), shortest(w) + 60, 560, 700].filter((one) => one >= shortest(w))) {
      const { scale, x, y, box } = placeMap(w, h, true);
      const name = `${w} by ${h}`;
      for (const first of [false, true]) assert.ok(placeMap(w, h, true, first).y + COLOSSEUM * scale <= h, `${name}: the Colosseum`);
      assert.ok(box[0] >= -60.001 && box[0] + box[2] <= 440.001 && box[1] >= -200 && box[1] + box[3] <= 860, name);
      assert.ok(y + (calais[1] - 66) * scale >= 0, `${name}: Calais`);
      assert.ok(y + romeName.y * scale <= h, `${name}: Rome's name`);
      assert.ok(x + 10 * scale >= 0 && x + 362 * scale <= w, `${name}: the sides`);
    }
});

test("day 1's marker is the approved one, for 4 to 8 players, with everyone in it", () => {
  const file = (path: string) => readFileSync(new URL(`../../../design/${path}`, import.meta.url), 'utf8');
  const D = vm.runInNewContext(`${['characters/cast.js', 'characters/mole.js', 'characters/soles.js', 'brand/brand.js', 'scenes/scenes.js'].map(file).join('\n')};({ crewMarker })`, {}) as { crewMarker: (ids: string[], at: number[]) => string };
  for (let players = 4; players <= 8; players++) {
    const shoes = SHOES.slice(0, players);
    const svg = D.crewMarker([...shoes], [...calais]);
    const rect = (found: RegExpMatchArray) => found.slice(1, 5).map(Number);
    const { w, h, up, tip, tiles } = crewMarker(shoes);
    const [left, top] = [calais[0] - tip, calais[1] - up];
    assert.deepEqual([left, top, w, h], rect(svg.match(/<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)" rx="12"/)!));
    assert.deepEqual(tiles.map(({ x, y, size }) => [x + left, y + top, size, size]), [...svg.matchAll(/<rect class="tl" x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/g)].map(rect));
    assert.deepEqual(tiles.map(({ shoe }) => shoe), shoes);
  }
});

test("day 1's marker is never cut off, and its words never lie over it", () => {
  const { w, up } = crewMarker(SHOES);
  for (const [width, height] of PHONES) {
    const name = `${width} by ${height}`;
    for (const stacked of [false, true])
      for (const h of stacked ? [shortest(width), 560, 700] : [height]) {
        const { scale, x, y } = placeMap(width, h, stacked, true);
        assert.ok(y + (calais[1] - up) * scale >= 0, `${name}: its top`);
        assert.ok(x + (calais[0] + 24 - w) * scale >= 0, `${name}: its left`);
      }
  }
  assert.deepEqual(PHONES.map(([width, height]) => touchesShoes(width, height, 1)), PHONES.map(([width]) => width < 350));
  assert.equal(touchesShoes(360, 640, 1.2), true);
  assert.equal(touchesShoes(390, 844, 1.2), false);
  assert.equal(WORDS, 152);
});
