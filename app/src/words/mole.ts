// What only someone who played as the mole reads. Their own days are only for inside the green cover of Your notes.
import type { Ending, Move, Player, Row, Seat } from '@trust-no-sole/engine';

import { thousands } from './words.ts';

/** What your own sabotage did that day. */
export type Mine = { title: string; lines: string[] };

const NOT_USED: Record<Exclude<Row, 'nothing'>, string> = {
  sabotage: "the sabotage didn't happen and wasn't used up",
  falseTrail: "the sabotage and False Trail didn't happen and weren't used up",
  coverStory: "the sabotage and Cover Story didn't happen and weren't used up",
};
const COVERED = 'Cover Story. Anyone spying on you saw you keep going.';

/** Null on a day you chose no sabotage. `trail` is the name of who your False Trail was on, and `noSabotage` what you chose and then kept going. */
export function moleDay({ row, sabotaged, trail, followed, noSabotage }: { row: Row; sabotaged: boolean; trail: string | null; followed: boolean; noSabotage: Row | null }): Mine | null {
  if (!sabotaged) {
    if (row === 'nothing') return null;
    // With the goal missed too, there's no sentence for it.
    return { title: "Your sabotage didn't happen", lines: noSabotage && noSabotage !== 'nothing' ? [`You kept going, so ${NOT_USED[noSabotage]}.`] : [] };
  }
  const covered = row === 'coverStory';
  return {
    title: 'You blew up the bridge',
    lines: [
      ...(row === 'falseTrail' && trail !== null ? [`False Trail on ${trail}.`] : []),
      // With a Cover Story, anyone spying saw you keep going.
      ...(covered ? [COVERED] : followed ? ['Someone saw you stop.'] : []),
    ],
  };
}

/** What you saw of someone, and whether they're any use to blame. `framed`: your False Trail was on them. */
export function moleSight({ name, saw, said, sabotaged, framed }: { name: string; saw: Move; said: Move; sabotaged: boolean; framed: boolean }) {
  const lie = saw === 'slip' && said === 'stay' ? 'Said they kept going, a lie. ' : '';
  const use = !sabotaged
    ? 'Not much use to you. No sabotage that day.'
    : saw === 'slip'
      ? 'You could blame them. The bridge blew up on a day they stopped.'
      : framed
        ? 'Your False Trail made them look as if they stopped.'
        : 'Hard to blame. The bridge blew up, but they kept going.';
  return `${lie}${name} ${saw === 'slip' ? 'stopped' : 'kept going'}. ${use}`;
}

/** The unmasking when you were the mole: its heading, the result and one sentence about it. */
export function moleEnding({ result, named, spare }: Pick<Ending, 'result' | 'named' | 'spare'>, players: readonly Player[], you: Seat) {
  const words = (title: string, about: string) => ({ heading: named === you ? 'They got you' : 'It was you', title, about });
  switch (result) {
    case 'perfect':
      return words('A perfect win for the group', 'They reached Rome and named you.');
    case 'rome':
      return words('The group wins', "They reached Rome, but they didn't name you.");
    case 'named':
      return words('The group wins', 'They fell short of Rome, but they named you.');
    case 'mole':
      return words('You win', named === null ? `A tie names nobody, and they were ${thousands(-spare)} km short of Rome.` : `They were ${thousands(-spare)} km short, and they blamed ${players[named]!.name}.`);
  }
}
