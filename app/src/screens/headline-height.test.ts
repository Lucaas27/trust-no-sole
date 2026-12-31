import assert from 'node:assert/strict';
import { test } from 'node:test';

import { approvedHeight, pictureHeight, wordsRise } from './headline-height.ts';

// An iPhone 17e: 390 by 844.
const phone = { approved: 333, height: 844, top: 79, width: 390 };

test('the picture keeps its approved height when everything fits', () => {
  assert.equal(pictureHeight({ ...phone, below: 340, buttons: 164 }), 333);
  // Before anything is measured.
  assert.equal(pictureHeight({ ...phone, below: 0, buttons: 0 }), 333);
});

test('it gives up just enough for the faces to stay above the buttons', () => {
  const tall = pictureHeight({ ...phone, below: 458, buttons: 164 });
  assert.equal(tall, 222);
  assert.equal(tall + 458 + 164, 844);
});

test('it never gets so short that the bridge goes, so the page scrolls instead', () => {
  const least = pictureHeight({ ...phone, below: 700, buttons: 226 });
  assert.equal(least, pictureHeight({ ...phone, below: 900, buttons: 226 }));
  assert.ok(least > 79 + 120 && least < 230);
  // The approved height is already less than that on some phones, and stays.
  assert.equal(pictureHeight({ ...phone, approved: 180, below: 900, buttons: 226 }), 180);
});

test('the approved height is the whole bridge, and less of the page on a small phone', () => {
  assert.equal(approvedHeight(390, 79, false), 325);
  assert.equal(approvedHeight(375, 46, true), 214);
});

test('in the clip the words stay at the bottom of the screen, and rise for each fact', () => {
  const [first, second, third] = wordsRise({ height: 844, tall: 248, ends: [120, 165, 235], small: false, inset: 34 });
  assert.equal(first + 7 + 120 + 248, 844 - 52);
  assert.ok(first > second && second > third && third > 0);
  assert.equal(third + 13 + 235 + 248, 844 - 52);
});

test('large text can need more room than there is, and then the words stay where they will be', () => {
  assert.deepEqual(wordsRise({ height: 667, tall: 290, ends: [330, 500, 700], small: true, inset: 0 }), [0, 0, 0]);
});
