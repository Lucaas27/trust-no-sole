import assert from 'node:assert/strict';
import { test } from 'node:test';

import { maps, roadAt } from '@trust-no-sole/art';

import { placeMap, shortest } from './new-day-place.ts';

const PHONES = [[320, 568], [375, 667], [375, 812], [390, 844], [402, 874], [440, 956], [360, 640], [412, 915]] as const;
const [calais, rome] = [roadAt(1680), roadAt(0)];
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

test('in large text all six towns and the marker fit in the space under the words, however little there is', () => {
  for (const [w] of PHONES)
    for (const h of [shortest(w), shortest(w) + 60, 560, 700].filter((one) => one >= shortest(w))) {
      const { scale, x, y, box } = placeMap(w, h, true);
      const name = `${w} by ${h}`;
      assert.ok(box[0] >= -60.001 && box[0] + box[2] <= 440.001 && box[1] >= -200 && box[1] + box[3] <= 860, name);
      assert.ok(y + (calais[1] - 66) * scale >= 0, `${name}: Calais`);
      assert.ok(y + romeName.y * scale <= h, `${name}: Rome's name`);
      assert.ok(x + 10 * scale >= 0 && x + 362 * scale <= w, `${name}: the sides`);
    }
});
