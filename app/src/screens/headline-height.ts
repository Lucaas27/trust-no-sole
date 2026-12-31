// How much of the screen the Headline's picture gets.

/** The least of the bridge to show, as a share of the width. A 390-point phone needs this little on a day with a sabotage and two groups of faces. */
const LEAST = 0.32;

/**
 * The approved height, or less when what everyone said would end up behind the buttons.
 * `top` is where the bridge starts, `below` the height of the page under the picture, and `buttons` theirs with the space around them.
 * All of that is told to everyone. Never give it anything from "Only for you", or the picture would give it away.
 */
export function pictureHeight({ approved, height, width, top, below, buttons }: { approved: number; height: number; width: number; top: number; below: number; buttons: number }) {
  return Math.min(approved, Math.max(Math.round(top + width * LEAST), Math.floor(height - below - buttons)));
}

/** The approved height: the whole bridge, with no empty sky. A small phone's page scrolls, so there it never gets less. */
export const approvedHeight = (width: number, top: number, small: boolean) => Math.round(top + width * (small ? 0.448 : 0.63));

/** What stays free under the words while the bridge fills the screen. */
const UNDER = { phone: 52, small: 40 };
/**
 * How far down the words are in the clip once the distance, the counts and the box have come in. `ends` is where each of those ends on the page under a picture `tall` high.
 * While they are apart, each has 3 points more above it than the one before, from 4. They never go up over the picture.
 */
export function wordsRise({ height, tall, ends, small, inset }: { height: number; tall: number; ends: readonly [number, number, number]; small: boolean; inset: number }) {
  const floor = height - tall - Math.max(small ? UNDER.small : UNDER.phone, inset + 18);
  const down = (i: 0 | 1 | 2) => Math.max(0, Math.floor(floor - ends[i] - 7 - 3 * i));
  return [down(0), down(1), down(2)] as const;
}

/** How wide each face's place is, and how much of it a name may use. A long name gets a wider one while all of its group still fit in a row. */
export function facePlace(names: readonly string[], small: boolean): readonly [place: number, name: number] {
  if (names.length <= 4 && names.some((name) => name.length > 8)) return [76, 76];
  return [small ? 45 : 47, 60];
}
