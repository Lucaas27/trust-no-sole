// The one explanation of the mole's tricks: its own page, inside Your notes, and in How to play. It's the same for everyone, and never says if a trick was used.
import type { PictureId } from '@trust-no-sole/art';

type Side = { picture: PictureId; text: string };
type Trick = { name: string; text: string; happened: Side; seen: Side };

const [STAYED, SLIPPED] = ['Kept going', 'Stopped'];
export const TRICKS = {
  title: "The mole's tricks",
  intro: "With a sabotage, the mole can also fool anyone who spies. You won't be told.",
  heads: ['What happened', "What you're told"],
  /** Beside each name. */
  use: 'Once a game',
  list: [
    { name: 'False Trail', text: 'Someone else looks as if they stopped.', happened: { picture: 'trailHappened', text: STAYED }, seen: { picture: 'trailSeen', text: SLIPPED } },
    { name: 'Cover Story', text: 'The mole looks as if they kept going.', happened: { picture: 'coverHappened', text: SLIPPED }, seen: { picture: 'coverSeen', text: STAYED } },
  ] as Trick[],
  trust: 'Can you trust what you saw?',
  answers: [
    { sure: true, when: 'No sabotage that day:', then: 'yes.' },
    { sure: false, when: 'Sabotage that day:', then: 'it could be a trick.' },
    { sure: true, when: "The Headline's numbers:", then: 'always true.' },
  ],
};
/** One trick with its pictures, for a screen reader. */
export const trickSpoken = ({ name, text, happened, seen }: Trick) =>
  `${name}. ${TRICKS.use}. ${text} ${TRICKS.heads[0]}: ${happened.text.toLowerCase()}. ${TRICKS.heads[1]}: ${seen.text.toLowerCase()}.`;
