// Every word of the practice mystery.
import type { Suspect } from '../game/practice';

export const PRACTICE = {
  title: 'Practice mystery',
  about: 'Two nights, about 90 seconds',
  resume: 'Carry on where you left off',
  skip: 'Skip practice',
  confirmed: 'Confirmed for everyone',
  onlyYou: 'Only you saw this',
  intro: "Six of you are travelling to Rome. One is the mole, who secretly sabotages the trip. You're innocent.",
  sabotage: 'The mole blew up the bridge',
  again: 'The mole blew up the bridge again',
  notProof: "Stopping isn't proof. Innocents stop too, for reasons of their own.",
  choose: 'Choose a suspect',
  chooseWatch: 'Choose who to watch',
  chooseAccused: 'Choose who to accuse',
  night1: { title: 'Night 1', ask: 'Who do you suspect?', about: 'Everyone will hear your answer.', label: 'Suspect' },
  breakfast: { title: 'Breakfast', ask: 'Who will you watch tonight?', about: 'To watch someone, you stop too. Then you see if they stop or keep going.', label: 'Watch' },
  night2: { title: 'Night 2', claims: 'What they say', claim: 'I kept going.', stopped: 'Two travellers stopped: you and one other.', next: 'Continue' },
  vote: { title: 'Your accusation', ask: 'Who is the mole?', about: 'One name, and no taking it back.', button: 'Cast my vote', label: 'Accuse' },
  reveal: {
    title: 'The answer',
    right: 'You got the mole',
    wrong: 'Not this time',
    full: 'The full game',
    promise: 'Innocents win if the group reaches Rome or names the mole. Either one is enough.',
    again: 'Play again',
    home: 'Home',
  },
} as const;

export const opening = (a: string, b: string) => `Only two travellers stopped last night: ${a} and ${b}. Sabotage means stopping, so the mole is one of them.`;
export const recap = (a: string, b: string) => `Night 1: only ${a} and ${b} stopped.\nNight 2: only you and one other stopped.`;
export const suspectButton = (name: string) => `Suspect ${name}`;
export const watchButton = (name: string) => `Watch ${name}`;
export const youSaid = (name: string) => `You told everyone you suspect ${name}.`;
export const saw = (name: string, stopped: boolean) => `You saw ${name} ${stopped ? 'stop' : 'keep going'}.`;
export const isMole = (name: string) => `${name} is the mole.`;
export const why = (watched: string, mole: string, stopped: boolean) =>
  stopped
    ? `On night 2 the mole struck again, and only one other traveller stopped with you. You saw ${watched} stop, so ${watched} is the mole.`
    : `You saw ${watched} keep going, so ${watched} didn't blow up the bridge on night 2. The mole is one of the two from night 1, so it's ${mole}.`;
export const notThem = (name: string) => `${name} wasn't the mole.`;
export const reasonTitle = (name: string) => `Why ${name} stopped on night 1`;

/** Each suspect: what they do when you suspect them, when you pick the other one, and why they stopped when they're innocent. */
export const CHARACTERS: Record<Suspect, { suspected: string; spared: string; reason: string }> = {
  pip: {
    suspected: 'Pip drops the jam and hugs a bag tight. "Me? Don\'t look in here!"',
    spared: 'Pip breathes out so hard the napkins fly.',
    reason: 'Pip was wrapping a present for you, and nearly gave it away at breakfast.',
  },
  otto: {
    suspected: 'Otto stops buttering. "Oh. I saved you the good jam." Then Otto moves a chair away.',
    spared: 'Otto offers everyone more toast, as if nothing happened.',
    reason: 'Otto was taking a lost duckling home, and feared nobody would believe it.',
  },
  juno: {
    suspected: 'Juno spins round mid-bite. "Suspect me all you like. Catch me first!"',
    spared: 'Juno grins and steals your last pancake.',
    reason: "Juno lost a wheel nut, and would rather be suspected than admit it.",
  },
  magda: {
    suspected: 'Magda clutches her pearls. "Me! The shock! Wait until I tell everyone."',
    spared: 'Magda leans in, delighted. "Ooh, I always had doubts about that one."',
    reason: 'Magda was posting postcards full of gossip, and some of it is about you.',
  },
};
