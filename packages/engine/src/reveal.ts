import type { Named, Seat } from './types.ts';

/**
 * The order a night's picks turn over, the same for everyone: every player's first name, then every second one, and so on, by seat.
 * The top two stay level for as long as the picks allow, and nothing but who named whom decides it.
 */
export function revealOrder(night: (Named | null)[]): Seat[] {
  const named = night.map((one, seat) => night.slice(0, seat).filter((before) => before?.whom === one?.whom).length);
  return night.flatMap((one, seat) => (one ? [seat] : [])).sort((a, b) => named[a]! - named[b]!);
}
