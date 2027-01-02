import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Ending, Player, Seat } from '@trust-no-sole/engine';

import { moleEnding } from './mole.ts';

const players = ['You', 'Pip', 'Juno'].map((name) => ({ name })) as unknown as Player[];

const ENDINGS: [what: string, result: Ending['result'], named: Seat | null, spare: number, words: [string, string, string]][] = [
  ['short of Rome, someone else named', 'mole', 1, -220, ['It was you', 'You win', 'They were 220 km short, and they blamed Pip.']],
  ['short of Rome, a tie', 'mole', null, -10, ['It was you', 'You win', 'A tie names nobody, and they were 10 km short of Rome.']],
  ['short of Rome, you named', 'named', 0, -10, ['They got you', 'The group wins', 'They fell short of Rome, but they named you.']],
  ['in Rome, you named', 'perfect', 0, 30, ['They got you', 'A perfect win for the group', 'They reached Rome and named you.']],
  ['in Rome, someone else named', 'rome', 2, 0, ['It was you', 'The group wins', "They reached Rome, but they didn't name you."]],
  ['in Rome, a tie', 'rome', null, 0, ['It was you', 'The group wins', "They reached Rome, but they didn't name you."]],
];
for (const [what, result, named, spare, [heading, title, about]] of ENDINGS)
  test(`the mole's ending: ${what}`, () => assert.deepEqual(moleEnding({ result, named, spare }, players, 0), { heading, title, about }));
