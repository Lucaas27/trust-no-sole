import assert from 'node:assert/strict';
import { test } from 'node:test';

import { around, shade, type Rect } from './guide-dark.ts';

const area = (all: readonly Rect[]) => all.reduce((sum, { width, height }) => sum + width * height, 0);
const over = (a: Rect, b: Rect) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

test('the dark covers all of the screen but the lit parts', () => {
  const screen = { width: 100, height: 200 };
  const holes = [{ x: 10, y: 50, width: 80, height: 60 }, { x: 0, y: 0, width: 20, height: 20 }];
  const dark = around(screen, holes);
  assert.equal(area(dark), 100 * 200 - 80 * 60 - 20 * 20);
  for (const one of dark) for (const hole of holes) assert.ok(!over(one, hole));
});

test('a hole past the edge is cut to the screen, and no holes is all dark', () => {
  assert.equal(area(around({ width: 100, height: 100 }, [{ x: -10, y: 90, width: 30, height: 30 }])), 10000 - 200);
  assert.deepEqual(around({ width: 100, height: 100 }, []), [{ x: 0, y: 0, width: 100, height: 100 }]);
});

test('the dark follows the rounded corners of what is lit, and a square hole of the largest radius is a circle', () => {
  const path = shade({ width: 100, height: 200 }, [{ x: 10, y: 50, width: 80, height: 60, radius: 20 }, { x: 0, y: 0, width: 44, height: 44, radius: 99 }]);
  assert.equal(path, 'M0 0H100V200H0Z' +
    'M30 50H70A20 20 0 0 1 90 70V90A20 20 0 0 1 70 110H30A20 20 0 0 1 10 90V70A20 20 0 0 1 30 50Z' +
    'M22 0H22A22 22 0 0 1 44 22V22A22 22 0 0 1 22 44H22A22 22 0 0 1 0 22V22A22 22 0 0 1 22 0Z');
});
