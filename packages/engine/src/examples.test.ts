import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

import { examples, playExample } from './examples.ts';

test('the example games are the ones in GAMEPLAY.md', () => {
  execFileSync('node', [fileURLToPath(new URL('../make.mjs', import.meta.url)), '--check']);
});

examples.forEach((example, i) => {
  test(`example game ${i + 1} gives exactly the results in GAMEPLAY.md`, () => {
    assert.deepEqual(playExample(example), {
      ...example.expected,
      told: example.turns.map(({ day, seat, follows }) => ({ day, seat, follows })),
      stamps: example.claims.map(({ stamp }) => stamp),
    });
  });
});
