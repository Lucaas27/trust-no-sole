// How much of the screen the Headline's picture gets.

/** The least of the bridge to show, as a share of the width: what a small phone's Last Headline has shown all along. */
const LEAST = 0.36;

/**
 * The approved height, or less when what everyone said would end up behind the buttons.
 * `top` is where the bridge starts, `below` the height of the page under the picture, and `buttons` theirs with the space around them.
 * All of that is told to everyone. Never give it anything from "Only for you", or the picture would give it away.
 */
export function pictureHeight({ approved, height, width, top, below, buttons }: { approved: number; height: number; width: number; top: number; below: number; buttons: number }) {
  return Math.min(approved, Math.max(Math.round(top + width * LEAST), Math.floor(height - below - buttons)));
}
