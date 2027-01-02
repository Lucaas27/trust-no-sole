// Every word of the practice mystery.
import type { Face, Night } from '../game/practice';

export const PRACTICE = {
  title: 'Practice mystery',
  about: 'Find the mole in two nights',
  resume: 'Carry on where you left off',
  skip: 'Skip practice',
  next: 'Continue',
  confirmed: 'Confirmed',
  onlyYou: 'Only you saw this',
  claims: 'What they say',
  opinions: 'Opinions, not proof',
  road: { title: 'Road to Rome: 5 days', rome: 'Rome', today: 'Most of today lost.', lost: 'Most of today lost. Earlier days are safe.' },
  intro: { title: 'The trip', mole: 'One of us is the mole.', you: "You're innocent.", next: 'Start night 1' },
  night1: { title: 'Night 1', ask: 'Who will you spy on?', note: 'In a real trip, stopping costs you distance.', choose: 'Choose who to spy on' },
  news: { title: 'The Headline', sabotage: 'The mole blew up the bridge', again: 'The mole blew it up again', you: 'You stopped, and said so.', spied: 'Someone spied on you today.', trick: "In a real trip a mole's trick can make a sighting wrong. Not here." },
  talk: { title: 'Table Talk', lie: 'Anyone can lie.', keep: 'Keep it private', denied: "That's not true!", kept: 'Nobody learns your clue.' },
  morning: { title: 'Morning', picks: 'Sole Suspects', ask: 'Spy on two tonight', note: 'In a real trip you only spy on two if you walk double your goal. Today it’s given.', choose: 'Choose two to spy on' },
  vote: { title: 'Your accusation', ask: 'Who is the mole?', choose: 'Choose who to accuse', sightings: 'Green: only you saw it', none: 'Not seen' },
  reveal: {
    title: 'The answer',
    right: 'You got the mole',
    good: 'Good guess',
    wrong: 'Not this time',
    youSaw: 'You saw',
    notSeen: "You didn't see",
    both: 'Both nights',
    hide: 'Hide both nights',
    full: 'Real trips: 5 days, lies and mole tricks.',
    again: 'Play again',
    home: 'Home',
  },
  night: (night: Night) => `Night ${night}`,
  stopped: 'Stopped',
  went: 'Kept going',
  lie: 'Lied',
  sabotaged: 'Sabotaged',
  you: 'You',
} as const;

const and = (names: readonly string[]) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`);

export const spyButton = (names: readonly string[]) => `Spy on ${and(names)}`;
export const accuseButton = (name: string) => `Accuse ${name}`;
export const shareLine = (name: string, stopped: boolean) => `I spied on ${name}. ${name} ${stopped ? 'stopped too' : 'kept going'}.`;
export const keptGoing = 'I kept going.';
export const trustLine = (name: string) => `I trust ${name}.`;
export const thinkLine = (name: string) => `I think it's ${name}.`;
export const relieved = (name: string) => `${name} looks relieved.`;
export const suspects = (by: string, about: string) => `${by} suspects ${about === PRACTICE.you ? 'you' : about}.`;
export const counted = (stopped: number, lied: number) => `${stopped} stopped. ${lied} lied.`;
export const saw = (name: string, stopped: boolean) => `You saw ${name} ${stopped ? 'stop' : 'keep going'}.`;
export const isMole = (name: string) => `${name} is the mole.`;

/** What each face says, as on every trip. */
export const FACE: Record<Face, string> = { shocked: 'What?!', suspicious: 'Hmm.', laughing: 'Nice try.', nervous: 'Why are you looking at me?', smug: 'I knew it.', innocent: 'Who, me?' };

// The reveal. It never claims more than the counts and your own sightings show.
export const caughtStopping = (mole: string) => `You saw ${mole} stop on night 2, when only you and one other did.`;
export const leftOver = (cleared: readonly string[], mole: string) => `The mole stopped both nights. You saw ${and(cleared)} keep going, so only ${mole} was left.`;
export const leftTwo = (two: readonly string[]) => `Your clues left ${and(two)}. Either could have done it.`;
export const pointed = (mole: string) => `Your clues did point to ${mole}.`;
export const fibbed = (name: string, spied: string) => `${name} stopped on night 1 to spy on ${spied}, then lied.`;
export const fibberCleared = (name: string, spied: string) => `${name} stopped on night 1 to spy on ${spied}, then lied. ${name} kept going on night 2, so could not have sabotaged that night.`;
export const alwaysWent = (name: string) => `${name} kept going both nights. A mole has to stop to sabotage.`;
