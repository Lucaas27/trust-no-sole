// What the round table says, and where everything sits on it. All of it comes from the night's picks, the same for every role.
import type { Named, Seat } from '@trust-no-sole/engine';

import { list, suspectYou } from './words.ts';

export const TABLE = {
  title: 'The round table',
  picked: 'Everyone has picked',
  still: 'From last night.',
  vote: 'The vote is tomorrow.',
  skip: 'Tap to see them all',
};
const NOT_PICKED = "You haven't picked anyone.";

export function pickLine(names: readonly string[], you: Seat, seat: Seat, { whom, tonight }: Named) {
  const still = tonight ? '' : 'still ';
  return seat === you ? `You ${still}suspect ${names[whom]}` : `${names[seat]} ${still}suspects ${whom === you ? 'you' : names[whom]}`;
}

export const tally = (night: readonly (Named | null)[], seats: number) => Array.from({ length: seats }, (_, seat) => night.filter((one) => one?.whom === seat).length);

/** The top suspects. One pick apiece is nobody agreeing. */
export const leaders = (counts: readonly number[]) => {
  const most = Math.max(...counts);
  return most > 1 ? counts.flatMap((count, seat) => (count === most ? [seat] : [])) : [];
};

export function tableHeadline(names: readonly string[], you: Seat, top: readonly Seat[]) {
  if (!top.length) return 'Nobody agrees yet';
  if (top.length === 1) return top[0] === you ? 'You are the top suspect' : `${names[top[0]!]} is the top suspect`;
  const said = [...(top.includes(you) ? ['You'] : []), ...top.filter((seat) => seat !== you).map((seat) => names[seat]!)];
  return `${list(said)} are the top suspects`;
}

/** Under the headline, once every pick is shown. `last` is the night before the vote. */
export const tableSub = (count: number, picked: boolean, last: boolean) => [suspectYou(count) + (picked ? '' : ` ${NOT_PICKED}`), ...(last ? [TABLE.vote] : [])];

/* ---------- where everything sits ---------- */

export type Side = 'top' | 'right' | 'bottom' | 'left';
export type Place = { x: number; y: number; side: Side };

/** The sizes, from the approved drawing. `u` is a player's face, `t` the small face of whoever picked them. */
export function tableSizes(players: number, small: boolean) {
  const many = players > 6;
  return { many, width: small ? 335 : 350, height: small ? 372 : many ? 474 : 440, u: small ? 50 : many ? 52 : 60, t: small ? 24 : 27, edge: small ? 34 : 38 };
}

/** You at the bottom, then up the left side, across the top and down the right. */
export function places(players: number, you: Seat, small: boolean): Place[] {
  const { width, height, u, edge } = tableSizes(players, small);
  const top = u / 2 + 12, bottom = height - u / 2 - 22, side = Math.ceil((players - 2) / 2), gap = (bottom - top) / (side + 1);
  return Array.from({ length: players }, (_, seat): Place => {
    const i = (seat - you + players) % players;
    if (i === 0) return { x: width / 2, y: bottom, side: 'bottom' };
    if (i <= side) return { x: edge, y: bottom - gap * i, side: 'left' };
    if (i === side + 1) return { x: width / 2, y: top, side: 'top' };
    return { x: width - edge, y: top + gap * (i - side - 1), side: 'right' };
  });
}

/** Where the k-th of `of` small faces lands beside a player. */
export function spot(at: Place, k: number, of: number, players: number, small: boolean) {
  const { u, t, many } = tableSizes(players, small);
  const gap = t + 3;
  if (at.side === 'top' || at.side === 'bottom') {
    const across = many ? 4 : 3, row = Math.floor(k / across), inRow = Math.min(across, of - row * across);
    return { x: at.x + ((k % across) - (inRow - 1) / 2) * gap, y: at.side === 'top' ? at.y + u / 2 + 38 + row * gap : at.y - u / 2 - 22 - row * gap };
  }
  const rows = Math.min(of, of > 4 ? 3 : 2), row = k % rows, column = Math.floor(k / rows);
  return { x: at.x + (at.side === 'left' ? 1 : -1) * (u / 2 + t / 2 + 9 + column * gap), y: at.y + (row - (rows - 1) / 2) * gap };
}

/** Where a player's card lies, face down, before it turns. It moves over once faces have landed beside them. */
export function cardSpot(at: Place, landed: number, players: number, small: boolean) {
  const { u, t } = tableSizes(players, small);
  const past = landed && (at.side === 'left' || at.side === 'right') ? Math.ceil(landed / 2) * (t + 3) : 0;
  const aside = landed ? (landed * (t + 3)) / 2 + 14 : 0;
  if (at.side === 'left') return { x: at.x + u / 2 + 23 + past, y: at.y };
  if (at.side === 'right') return { x: at.x - u / 2 - 23 - past, y: at.y };
  if (at.side === 'top') return { x: at.x + aside, y: at.y + u / 2 + 42 };
  return { x: at.x + aside, y: at.y - u / 2 - 26 };
}
