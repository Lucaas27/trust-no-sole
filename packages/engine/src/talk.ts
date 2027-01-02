import type { Balance, Line, Move, OpenLine, Player, PublicDay, Said, Seat } from './types.ts';

// Table Talk in a quick game: GAMEPLAY.md, section 8. It uses only what everybody knows, so nothing here can give anyone away.

/** What the table has heard so far. */
export type Table = { day: number; balance: Balance; players: readonly Player[]; days: PublicDay[]; said: Said[] };

/** Statements for one night. Answers don't count. */
export const statementsOn = (day: number, { days }: Balance) => (day === days ? 3 : 1);
export const statementsLeft = ({ day, balance, said }: Table, seat: Seat) => statementsOn(day, balance) - said.filter((one) => one.night === day && one.seat === seat && one.to === null).length;

const isDay = (day: unknown, { days }: Table) => Number.isInteger(day) && (day as number) >= 1 && (day as number) <= days.length;
const isMove = (move: unknown) => move === 'stay' || move === 'slip';

/** Something you may say by yourself. */
export function isStatement(line: Line, seat: Seat, table: Table): boolean {
  if (line.type !== 'accuse' && line.type !== 'trust' && line.type !== 'claim' && line.type !== 'ask') return false;
  if (line.who === seat || table.players[line.who] === undefined) return false;
  if (line.type === 'accuse' || line.type === 'trust') return true;
  return isDay(line.day, table) && (line.type === 'ask' || isMove(line.saw));
}

/** What this seat could answer to a line, or null when there's nothing to answer. It never looks at what really happened. */
function answersTo({ line, seat: speaker }: Said, seat: Seat, { days, balance }: Table): Omit<OpenLine, 'to'> | null {
  if (!('who' in line) || line.who !== seat) return null;
  if (line.type === 'accuse') return { lines: [{ type: 'notMe' }, { type: 'accuse', who: speaker }], spied: null };
  if (line.type === 'trust') return null;
  const { alibis, sabotage } = days[line.day - 1]!;
  const told = alibis[seat]!;
  // Errands are given out after day 1, and end with this day.
  const errand = (move: Move): Line[] => (line.day > 1 && line.day <= balance.errandsBy ? [{ type: 'errand', move }] : []);
  if (line.type === 'claim') {
    if (line.saw === told) return null;
    return { lines: [{ type: 'notTrue' }, ...errand(line.saw), ...(line.saw === 'slip' && sabotage !== 'none' && balance.bag.falseTrail > 0 ? [{ type: 'trick' } as const] : [])], spied: null };
  }
  return told === 'stay' ? { lines: [{ type: 'stayed' }, ...errand('slip'), { type: 'whyAsk' }], spied: null } : { lines: [{ type: 'ratherNot' }], spied: line.day };
}

/** The last thing said to this seat tonight that has answers, unless it has been answered. */
export function openLine(table: Table, seat: Seat): OpenLine | null {
  const { said, day } = table;
  for (let to = said.length - 1; to >= 0 && said[to]!.night === day; to--) {
    const answers = answersTo(said[to]!, seat, table);
    if (answers) return said.some((one) => one.seat === seat && one.to === to && !isView(one.line)) ? null : { to, ...answers };
  }
  return null;
}

const isView = ({ type }: Line) => type === 'believe' || type === 'doubt' || type === 'agree';
const same = (a: Line, b: Line) => {
  const [one, other] = [a, b] as Record<string, unknown>[];
  return Object.keys({ ...one, ...other }).every((key) => one![key] === other![key]);
};

/** Something you may say back to line `to`: one of the answers, or, for a bot, what it thinks of what it heard. */
export function isReply(line: Line, to: number, seat: Seat, table: Table): boolean {
  if (isView(line)) return table.players[seat]!.bot && canJudge(line, to, seat, table);
  const open = openLine(table, seat);
  if (!open || open.to !== to) return false;
  if (line.type === 'claim' && open.spied !== null) return line.day === open.spied && isStatement(line, seat, table);
  return open.lines.some((one) => same(one, line));
}

function canJudge({ type }: Line, to: number, seat: Seat, { said, day }: Table): boolean {
  const about = said[to];
  if (!about || about.night !== day || about.seat === seat || isView(about.line)) return false;
  if (said.some((one) => one.seat === seat && one.to === to)) return false;
  return type !== 'agree' || (about.line.type === 'accuse' && about.line.who !== seat);
}
