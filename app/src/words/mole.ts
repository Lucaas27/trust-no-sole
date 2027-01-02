// What only someone who played as the mole reads. Their own days are only for inside the green cover of Your notes.
import type { Ending, Move, Player, Row, Seat, Bag } from '@trust-no-sole/engine';

import { thousands } from './words.ts';

/** What your own sabotage did that day. */
export type Mine = { title: string; lines: string[] };

const NOT_USED: Record<Exclude<Row, 'nothing'>, string> = {
  sabotage: "the sabotage didn't happen and wasn't used up",
  falseTrail: "the sabotage and False Trail didn't happen and weren't used up",
  coverStory: "the sabotage and Cover Story didn't happen and weren't used up",
};
const COVERED = 'Cover Story. Anyone spying on you saw you keep going.';

/** In Your days, on a day you saw nobody. */
export const NO_SPY = "You didn't spy on anyone.";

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

/* ---------- Your role. All of it is under the cover. ---------- */

export const MOLE_ROLE = {
  title: 'You are the mole',
  goal: "Stop the group reaching Rome, and don't get named. You need both.",
  reachedRome: "They've reached Rome, so you can't win. Don't get named, or it's a perfect win for them.",
  can: 'What you can do today',
  slow: "You can't sabotage on a Slow day.",
  needsStop: 'This only works if you stop.',
  noTrail: "Pick someone, or the trail isn't used.",
};

/** What each row does, in the mole's words. `all`: they go Fast, so a sabotage takes the whole day. */
export function moleRow(row: Row, all: boolean) {
  const bridge = 'Blows up the bridge.';
  return {
    nothing: 'Nothing happens today.',
    sabotage: `${bridge} The group loses ${all ? 'all' : 'most'} of today's distance.`,
    falseTrail: `${bridge} Who should look guilty? Anyone spying on them sees them stop.`,
    coverStory: `${bridge} Anyone spying on you sees you keep going.`,
  }[row];
}

/** How many of a row are left. A trick also needs a sabotage. Null: it never runs out. */
export const leftOf = (bag: Bag, row: Row) => (row === 'nothing' ? null : bag.sabotage && bag[row]);
export const leftWords = (left: number) => (left ? `${left} left` : 'None left');

/** A row's name for a screen reader, with what is at its end. */
export const rowSpoken = (name: string, end: string, chosen: boolean) => `${name}${end && `, ${end.toLowerCase()}`}.${chosen ? ' Chosen.' : ''}`;
