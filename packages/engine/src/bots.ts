import { EASY, energyAfter, EXTRA, GOAL, PACES } from './balance.ts';
import { toldSuspicions } from './chat.ts';
import { type Habits, HABITS } from './habits.ts';
import { mix, type Random, randomFrom } from './random.ts';
import { couldBeMole, latestTotals, suspect } from './suspicion.ts';
import type { Action, ErrandId, Move, Row, Seat, Turn, View } from './types.ts';

// What a bot does with its day, its suspect and its vote. What it says is in chat.ts, and what it believes in suspicion.ts.
// They get a seat's view and that seat's own luck, and nothing else. See GAMEPLAY.md, section 11.

type Mind = {
  view: View;
  habits: Habits;
  random: Random;
  others: Seat[];
  /** How much this bot suspects each seat. */
  suspicion: number[];
  /** Some bots hide what they do for a whole game, whatever their role. */
  secretive: boolean;
  /** The errand it can still finish. */
  errand: ErrandId | null;
};

/** What a bot does with its day, night or vote. The same view and luck always give the same answer. */
export function decide(view: View, luck: number): Action[] {
  const { seat, players, day, phase, you } = view;
  if (phase === 'over' || you.done) return [];
  const habits = HABITS[players[seat]!.shoe];
  const random = randomFrom(mix(luck, day, phase === 'day' ? 1 : 2));
  const mind: Mind = {
    view,
    habits,
    random,
    others: players.map((_, i) => i).filter((i) => i !== seat),
    secretive: randomFrom(mix(luck, 3)).chance(25),
    // Everybody reads whom it names at night, so that goes by what it has told them. Its day and its vote go by all it knows.
    suspicion: phase === 'night' ? toldSuspicions(view, luck) : suspect(view, habits, randomFrom(mix(luck, 0)), random),
    errand: you.errand && you.errand.doneOn === null && !you.errand.ended ? you.errand.errand : null,
  };
  const done: Action = { type: 'done', seat };
  if (phase === 'talk') return [done];
  if (phase === 'day') return [...planDay(mind), done];
  if (phase === 'vote') return [{ type: 'vote', seat, who: mostSuspect(mind) }, done];
  return [{ type: 'suspect', seat, who: tonightsPick(mind) }, done];
}

/* ---------- the night ---------- */

const mostSuspect = ({ suspicion, view }: Mind, from = couldBeMole(view)) => from.reduce((top, who) => (suspicion[who]! > suspicion[top]! ? who : top));

function tonightsPick(mind: Mind): Seat {
  const { errand, view } = mind;
  const possible = couldBeMole(view);
  const before = view.you.days.map(({ suspect: who }) => who);
  if (errand === 4) {
    const fresh = possible.filter((who) => !before.includes(who));
    if (fresh.length) return mostSuspect(mind, fresh);
  }
  const totals = latestTotals(view.days);
  if (errand === 6 && totals) return possible.reduce((top, who) => (totals[who]! > totals[top]! ? who : top));
  return mostSuspect(mind);
}

/* ---------- the day ---------- */

function planDay(mind: Mind): Action[] {
  const { view, random, habits, errand, secretive } = mind;
  const { seat, day, you } = view;
  const strikes = you.bag !== null && wantsToStrike(mind);
  const slips = strikes || random.chance(day === 1 ? habits.slips / 2 : habits.slips + (errand === 1 || errand === 5 || errand === 8 ? 30 : 0));
  const tenths = choosePace(mind, slips, strikes);
  const pace: Action = { type: 'pace', seat, tenths };
  if (tenths < GOAL) return [pace];

  const lies = random.chance(habits.lies);
  const hides = random.chance(strikes ? 65 : errand === 1 && lies ? 100 : habits.fibs * (secretive ? 3 : 1));
  const truth: Move = slips ? 'slip' : 'stay';
  const turn: Turn = {
    move: truth,
    follow: slips ? whoToFollow(mind).slice(0, tenths === EXTRA ? 2 : 1) : [],
    alibi: slips && hides ? 'stay' : !slips && errand === 2 && lies ? 'slip' : truth,
    row: 'nothing',
    trail: null,
    free: false,
  };
  return [pace, { type: 'turn', seat, turn: strikes ? { ...turn, ...chooseTrick(mind) } : turn }];
}

/** Bots waste as little energy as they can, so only paces that leave neither too much nor too little are possible. */
function choosePace({ view, random, habits, errand }: Mind, slips: boolean, strikes: boolean): number {
  const { day, you, balance } = view;
  const after = PACES.map((tenths) => energyAfter(balance, you.energy!, day, tenths, you.free));
  const least = Math.min(...after.map((one) => one?.wasted ?? Infinity));
  const weights = PACES.map((tenths, i) => {
    const one = after[i];
    if (!one || one.wasted > least) return 0;
    let weight = habits.paces[i]!;
    if (tenths === EASY && slips) return 1;
    // A goal costs the same as a rewarded extra mile, so it only makes sense to save the reward for later.
    if (tenths === GOAL && you.free && (slips || day === balance.days)) return 0;
    if (tenths === EXTRA && you.free) weight += 60;
    if (tenths === EXTRA && (strikes || (slips && errand === 8))) weight += 40;
    // Running out means a day with no turn.
    return one.easyDays ? Math.ceil(weight / 5) : weight;
  });
  let at = random.below(weights.reduce((sum, weight) => sum + weight, 0));
  return PACES[weights.findIndex((weight) => (at -= weight) < 0)]!;
}

function whoToFollow({ view, random, others, suspicion, errand }: Mind): Seat[] {
  const ranked = random.chance(75) ? [...others].sort((a, b) => suspicion[b]! - suspicion[a]!) : random.shuffle(others);
  const before = view.you.days.filter(({ day }) => day > 1).flatMap(({ saw }) => saw.map(({ who }) => who));
  return errand === 5 && before.length ? [before[0]!, ...ranked.filter((who) => who !== before[0])] : ranked;
}

/* ---------- the mole ---------- */

function wantsToStrike({ view, random }: Mind): boolean {
  const { day, balance, left, you } = view;
  const { sabotage } = you.bag!;
  if (sabotage === 0) return false;
  // Nothing can undo reaching Rome.
  if (left === 0) return random.chance(10);
  if (day === 1) return random.chance(15);
  const days = balance.days - day + 1;
  return random.chance(sabotage >= days ? 90 : (100 * sabotage) / days);
}

function chooseTrick({ view, random, others }: Mind): { row: Row; trail: Seat | null } {
  const { seat, day, balance, you } = view;
  const bag = you.bag!;
  const totals = latestTotals(view.days);
  const accusers = new Set(view.said.flatMap(({ night, seat: who, line }) => (night === day - 1 && line.type === 'accuse' && line.who === seat ? [who] : [])));
  const nervous = day === balance.days || (totals !== null && totals[seat]! >= 2) || accusers.size >= 2 || you.days.at(-1)?.followed === true;
  if (bag.coverStory && nervous && random.chance(70)) return { row: 'coverStory', trail: null };
  if (bag.falseTrail && random.chance(45)) {
    // Someone the group already doubts makes the best target.
    const mixed = random.shuffle(others);
    return { row: 'falseTrail', trail: totals ? mixed.reduce((top, who) => (totals[who]! > totals[top]! ? who : top)) : mixed[0]! };
  }
  return { row: 'sabotage', trail: null };
}
