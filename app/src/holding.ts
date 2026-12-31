// How a green cover and the role shoe open. Hold for 0.3 seconds, or tap twice within 0.6 seconds.
// `held` shuts when the finger lifts. `kept` stays until it is hidden, tapped, left alone for a while, or the app is left.
export type Kind = 'peek' | 'stay';
export type Holding = { open: 'no' | 'held' | 'kept'; pressed: boolean; closing: boolean; tappedAt: number | null };
export type Move =
  | { type: 'press'; at: number }
  | { type: 'held' }
  | { type: 'release'; at: number }
  | { type: 'open' }
  | { type: 'close' };

export const HOLD_MS = 300;
export const TWO_TAPS_MS = 600;
export const CLOSE_AFTER_MS = 15_000;
/** Your notes have more to read. */
export const NOTES_CLOSE_AFTER_MS = 30_000;
export const CLOSED: Holding = { open: 'no', pressed: false, closing: false, tappedAt: null };

export function move(kind: Kind, now: Holding, step: Move): Holding {
  switch (step.type) {
    case 'press':
      // One more tap shuts something that was left open. That tap never counts towards opening it again.
      if (now.open !== 'no') return { ...CLOSED, pressed: true, closing: true };
      return { ...now, pressed: true, closing: false };
    case 'held':
      if (!now.pressed || now.closing || now.open !== 'no') return now;
      return { ...now, open: kind === 'stay' ? 'kept' : 'held', tappedAt: null };
    case 'release':
      if (!now.pressed) return now;
      if (now.open === 'held' || now.closing) return CLOSED;
      if (now.open === 'kept') return { ...now, pressed: false };
      if (now.tappedAt !== null && step.at - now.tappedAt <= TWO_TAPS_MS) return { ...CLOSED, open: 'kept' };
      return { ...CLOSED, tappedAt: step.at };
    case 'open':
      return { ...CLOSED, open: 'kept' };
    case 'close':
      return CLOSED;
  }
}
