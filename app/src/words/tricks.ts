// The one explanation of the mole's tricks: its own page, inside Your notes, and in How to play. It's the same for everyone, and never says if a trick was used.
import type { PictureId } from '@trust-no-sole/art';

type Side = { picture: PictureId; text: string };
type Trick = { name: string; text: string; happened: Side; seen: Side };

const [STAYED, SLIPPED] = ['Stayed', 'Slipped away'];
export const TRICKS = {
  title: "The mole's tricks",
  intro: "With a sabotage, the mole can also fool spies. You won't be told.",
  heads: ['What happened', 'What a spy sees'],
  /** Beside each name, only in How to play. */
  use: '1 use',
  list: [
    { name: 'False Trail', text: 'Someone else looks as if they slipped away.', happened: { picture: 'trailHappened', text: STAYED }, seen: { picture: 'trailSeen', text: SLIPPED } },
    { name: 'Cover Story', text: 'The mole looks as if they stayed.', happened: { picture: 'coverHappened', text: SLIPPED }, seen: { picture: 'coverSeen', text: STAYED } },
  ] as Trick[],
  trust: 'Can you trust what you saw?',
  answers: [
    { sure: true, when: 'No sabotage that day:', then: 'yes.' },
    { sure: false, when: 'Sabotage that day:', then: 'it could be a trick.' },
    { sure: true, when: "The Headline's numbers:", then: 'always true.' },
  ],
};
/** One pair of pictures, for a screen reader. */
export const trickSpoken = ({ name, text, happened, seen }: Trick, use = false) =>
  `${name}${use ? `, ${TRICKS.use}` : ''}. ${text} ${TRICKS.heads[0]}: ${happened.text.toLowerCase()}. ${TRICKS.heads[1]}: ${seen.text.toLowerCase()}.`;
