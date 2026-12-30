import assert from 'node:assert/strict';
import { test } from 'node:test';

import { pictureHeight } from './headline-height.ts';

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
