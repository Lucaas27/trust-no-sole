// What each clip plays: its length, its vibration and its still pictures, all from the approved list.
// Which list it is depends on one public fact at most. A role, a turn or a name can't be handed to anything here.
import type { Ending, PublicDay } from '@trust-no-sole/engine';

import clips from '../../../design/handoff/clips.json' with { type: 'json' };

export type Buzz = keyof typeof clips.vibration;
export type Cue = { at: number; buzz: Buzz };
export type Still = { at: number; hold: number };
export type Clip = { seconds: number; cues: readonly Cue[]; stills: readonly Still[] };
type Listed = { at: number; sinceStep?: number; step?: string; vibration?: string };

/** How long each vibration lasts on Android. */
export const BUZZ_MS = Object.fromEntries(Object.entries(clips.vibration).map(([name, { ms }]) => [name, ms])) as Record<Buzz, number>;

const find = (id: string) => clips.clips.find((one) => one.id === id)!;
// Sounds are in the list too. They get played from Milestone 4.
const felt = (cues: readonly Listed[], at: (cue: Listed) => number) => cues.flatMap((cue) => (cue.vibration ? [{ at: at(cue), buzz: cue.vibration as Buzz }] : []));
const listed = (id: string, when: string): readonly Listed[] => find(id).cueLists.find((one) => one.when === when)!.cues;
const whole = (id: string, when: string): Clip => ({ seconds: find(id).seconds, stills: find(id).short, cues: felt(listed(id, when), ({ at }) => at) });

const HEADLINE = { struck: whole('headline', 'sabotage'), quiet: whole('headline', 'quiet day') };
const UNMASK = { rome: whole('unmask', 'Rome reached'), short: whole('unmask', 'fell short') };

export const slipClip = whole('slip', 'always');
/** The first game leaves out what it hasn't taught yet, and then nothing lands on the page at that moment either. */
type Shown = { spying: boolean; saying: boolean; sabotage: boolean };
const LANDS = { slipped: 3.7, lied: 4.3, noSabotage: 5.8, faces: 7 };
const without = (clip: Clip, { spying, saying, sabotage }: Shown): Clip => ({
  ...clip,
  cues: clip.cues.filter(({ at }) => (spying || at !== LANDS.slipped) && (saying || (at !== LANDS.lied && at < LANDS.faces)) && (sabotage || at !== LANDS.noSabotage)),
});
export function headlineClip({ sabotage }: Pick<PublicDay, 'sabotage'>, shown?: Shown): Clip {
  const clip = sabotage === 'none' ? HEADLINE.quiet : HEADLINE.struck;
  return !shown || (shown.spying && shown.saying && shown.sabotage) ? clip : without(clip, shown);
}
export const unmaskClip = ({ spare }: Pick<Ending, 'spare'>) => (spare >= 0 ? UNMASK.rome : UNMASK.short);

/* ---------- the role reveal, which waits for a finger ---------- */

export type RoleStep = 'opening' | 'holding' | 'open' | 'closed';
/** The cues of one step, counted from when that step began. */
export const roleCues = (step: RoleStep) => felt(listed('role', 'always').filter((cue) => cue.step === step), ({ sinceStep }) => sinceStep!);

const { waitAt = 0, short } = find('role');
/** Only its first part plays by itself. The last picture is the wait, so that one isn't held. */
export const roleClip: Clip = {
  seconds: waitAt,
  cues: roleCues('opening'),
  stills: short.filter(({ at }) => at <= waitAt).map(({ at, hold }) => ({ at, hold: at === waitAt ? 0.1 : hold })),
};
