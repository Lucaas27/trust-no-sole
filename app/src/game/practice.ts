// The practice mystery: one short, set puzzle over two nights. It is no part of a game, and is saved apart from it.
import type { ShoeId } from '@trust-no-sole/engine';

export type Suspect = 'pip' | 'otto' | 'juno' | 'magda';
/** One of the two suspects, by place. */
export type Which = 0 | 1;
export type PracticeStep = 'night1' | 'breakfast' | 'night2' | 'vote' | 'reveal';
export type Practice = {
  version: 1;
  /** The two suspects. */
  pair: readonly [Suspect, Suspect];
  /** The other three travellers, besides you and the suspects. */
  rest: readonly ShoeId[];
  mole: Which;
  at: PracticeStep;
  /** Said in public. */
  suspect?: Which;
  watch?: Which;
  vote?: Which;
};

// In this order: Pip and Otto, unless one of them is you.
const SUSPECTS: readonly Suspect[] = ['pip', 'otto', 'juno', 'magda'];
const OTHERS: readonly ShoeId[] = ['bramble', 'rufus', 'magda', 'juno', 'stan', 'otto', 'pip'];

/** Nobody else has your shoe, or a name like yours. `mole` is any whole number from chance. */
export function newPractice(you: { shoe: ShoeId; name: string }, mole: number): Practice {
  const free = (shoe: ShoeId) => shoe !== you.shoe && shoe !== you.name.trim().toLowerCase();
  const [first, second] = SUSPECTS.filter(free) as [Suspect, Suspect];
  const rest = OTHERS.filter((one) => free(one) && one !== first && one !== second).slice(0, 3);
  return { version: 1, pair: [first, second], rest, mole: (mole % 2) as Which, at: 'night1' };
}

export const other = (one: Which): Which => (one === 0 ? 1 : 0);
/** The mole stops on both nights, so the one you watch is seen to stop only if it's them. */
export const sawStop = (practice: Practice) => practice.watch === practice.mole;

/** One step on, with the choice that step asks for. From any other step, or without it, nothing happens, so nothing can be said twice. */
export function advance(practice: Practice, from: PracticeStep, choice?: Which): Practice {
  if (practice.at !== from) return practice;
  if (from === 'night2') return { ...practice, at: 'vote' };
  if (choice === undefined) return practice;
  if (from === 'night1') return { ...practice, at: 'breakfast', suspect: choice };
  if (from === 'breakfast') return { ...practice, at: 'night2', watch: choice };
  if (from === 'vote') return { ...practice, at: 'reveal', vote: choice };
  return practice;
}

const STEPS: readonly PracticeStep[] = ['night1', 'breakfast', 'night2', 'vote', 'reveal'];
const isWhich = (one: unknown) => one === 0 || one === 1;

/** Anything this version can't read counts as not there. */
export function readPractice(text: string | null): Practice | null {
  try {
    const p = JSON.parse(text ?? '') as Practice;
    const at = STEPS.indexOf(p.at);
    const ok = p.version === 1 && at >= 0 && isWhich(p.mole) && p.pair.length === 2 && p.pair[0] !== p.pair[1] && p.pair.every((one) => SUSPECTS.includes(one)) && p.rest.every((one) => OTHERS.includes(one))
      && (at < 1 || isWhich(p.suspect)) && (at < 2 || isWhich(p.watch)) && (at < 4 || isWhich(p.vote));
    return ok ? p : null;
  } catch {
    return null;
  }
}
