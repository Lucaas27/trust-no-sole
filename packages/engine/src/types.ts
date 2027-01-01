/** A traveller's place in the group, from 0. The order never changes during a game. */
export type Seat = number;
export type ShoeId = 'bramble' | 'pip' | 'otto' | 'magda' | 'rufus' | 'juno' | 'stan' | 'duchess';
export type Player = { name: string; shoe: ShoeId; bot: boolean };

export type Move = 'stay' | 'slip';
/** The four rows in the role panel. The mole uses one. From anybody else it does nothing: saves from before 30 December 2026 can hold guesses. */
export type Row = 'nothing' | 'sabotage' | 'falseTrail' | 'coverStory';
export type Bag = { sabotage: number; falseTrail: number; coverStory: number };
/** GAMEPLAY.md, section 7. */
export type ErrandId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

/** A whole turn. The alibi is part of it, so a changed turn can't keep an old alibi. */
export type Turn = {
  move: Move;
  /** Who to follow, first pick first. Empty when staying. */
  follow: Seat[];
  alibi: Move;
  row: Row;
  /** Who should look guilty. Only a False Trail uses it, and it may be left empty. */
  trail: Seat | null;
  /** Walking trips: use the errand's reward, a free extra mile. Quick games use theirs by themselves, so leave this off. */
  free: boolean;
};

/**
 * One thing said at Table Talk, as its meaning. The words belong to the app. A line can be a lie.
 * To ask about a day is "Did you really stay?" or "Who did you spy on?", whichever fits what they told everyone that day.
 */
export type Line =
  /* Statements: they count. "I think it's you" and "I spied on…" can be answers too, and then they're free. */
  | { type: 'accuse'; who: Seat }
  | { type: 'trust'; who: Seat }
  | { type: 'claim'; who: Seat; day: number; saw: Move }
  | { type: 'ask'; who: Seat; day: number }
  /* Answers. The errand's `move` is what they admit: "I slipped away. It was my errand." */
  | { type: 'notTrue' | 'trick' | 'notMe' | 'stayed' | 'whyAsk' | 'ratherNot' }
  | { type: 'errand'; move: Move }
  /* What a bot thinks of what it just heard. 'agree' is "I think you could be right", after an accusation. */
  | { type: 'believe' | 'doubt' | 'agree' };
/** A line in the feed. `to` is the place in the feed of the line it replies to. */
export type Said = { night: number; seat: Seat; to: number | null; line: Line };
/** The one line you can answer now. */
export type OpenLine = {
  /** Its place in the feed. */
  to: number;
  /** Ready to say, in the approved order. */
  lines: Line[];
  /** The day "I spied on…" would be about, when that's one of the answers. It comes first: `{ type: 'claim', day: spied, who, saw }`. */
  spied: number | null;
};

export type Action =
  /** How far this seat gets today, in tenths of a goal. In a quick game it's the pace: 5, 10 or 20. */
  | { type: 'pace'; seat: Seat; tenths: number }
  | { type: 'turn'; seat: Seat; turn: Turn }
  | { type: 'suspect'; seat: Seat; who: Seat }
  | { type: 'vote'; seat: Seat; who: Seat }
  /** Something said at Table Talk. `to` is the line it answers, or null for a statement of your own. */
  | { type: 'say'; seat: Seat; line: Line; to: number | null }
  /** Finished with this part of the day. In a quick game it ends when everyone has. */
  | { type: 'done'; seat: Seat };

/** Day: choose a pace and a turn. Talk: after the Headline, in quick games. Night: pick a suspect. Vote: the last night, after talking. */
export type Phase = 'day' | 'talk' | 'night' | 'vote' | 'over';

/** The numbers that decide how hard a game is. Each way of playing has its own, and a trip keeps the set it began with. */
export type Balance = {
  rome: number;
  /** One goal is worth this many kilometres, divided by the number of players. */
  groupKm: number;
  /** How much of your distance still counts when you slip away, in hundredths. Missing in games saved before 31 December 2026: half. */
  slipKeeps?: number;
  /** How much of a day a sabotage destroys, in hundredths, unless it takes all of it. Missing in the same games: half. */
  strikeTakes?: number;
  days: number;
  /** For the whole game. Null when real movement is used instead. */
  energy: number | null;
  bag: Bag;
  /** Errands must be finished by this day's Headline. 0 means there are none. */
  errandsBy: number;
  /** Alone and innocent, only your vote counts. It says nothing about your role: every new game has it. Missing in games saved before 1 January 2027: the most votes decide. */
  oneVote?: boolean;
};

/** What one seat really did on a finished day. */
export type Deed = {
  /** In tenths, with a walking trip's free extra mile counted and before slipping away takes its part. */
  tenths: number;
  move: Move;
  alibi: Move;
  follows: { who: Seat; saw: Move }[];
  row: Row;
  trail: Seat | null;
  /** The errand's reward was used. */
  free: boolean;
};
/** 'half' is only a name: it's `Balance.strikeTakes`. Saved games hold it. */
export type Strike = { strength: 'half' | 'all'; row: Exclude<Row, 'nothing'>; trail: Seat | null };
export type DayRecord = {
  deeds: Deed[];
  strike: Strike | null;
  covered: number;
  lost: number;
  /** Everyone's Sole Suspect that night. Null until they're counted in the morning, and on the last day. */
  suspects: (Seat | null)[] | null;
  /** Who picked that night, rather than leaving an earlier pick standing. Missing in nights counted before 1 January 2027, where every pick counts as that night's. */
  picked?: boolean[];
};

/** The whole truth, as plain data. Save it as JSON. Screens and bots never get it: they get `viewFor`. */
export type Trip = {
  version: 1;
  balance: Balance;
  /** When each part ends: day 1, night 1, day 2 and so on, then the vote. Null when a part ends once everyone is done. */
  schedule: number[] | null;
  /** For the unmasking's light. Picked by chance on its own, because players may see it. */
  light: number;
  players: Player[];
  mole: Seat;
  /** One for each seat, or none at all in a game without errands. */
  errands: ErrandId[];
  /** Only in the scripted first game: the bot who plays each part, the mole's first. Secret. */
  parts?: Seat[];
  /** One for each seat, so one bot's luck never depends on another's. */
  luck: number[];
  day: number;
  phase: Phase;
  seats: {
    energy: number | null;
    tenths: number | null;
    turn: Turn | null;
    done: boolean;
    suspect: Seat | null;
    /** They made their pick tonight. Missing in games saved before 1 January 2027, where it counts as if they did. */
    picked?: boolean;
    vote: Seat | null;
    errandDone: number | null;
    freeUsed: boolean;
  }[];
  bag: Bag;
  history: DayRecord[];
  /** Everything said at Table Talk, in order. Missing in games saved before it existed. */
  said?: Said[];
  /** Everything anyone chose, to find out what went wrong. Never played again through newer rules. */
  log: { at: number; action: Action }[];
};

/* ---------- what one player may know ---------- */

/** What the Headline told everybody. */
export type PublicDay = {
  day: number;
  /** Null for the last day, until the end. */
  covered: number | null;
  slippedAway: number;
  lied: number;
  /** 'hidden' is a sabotage on the last day: how much was lost stays secret until the end. */
  sabotage: 'none' | 'half' | 'all' | 'hidden';
  lost: number | null;
  left: number | null;
  alibis: Move[];
  /** How many suspect each player, from the next morning. Null before that. */
  suspected: number[] | null;
};

/** Whom a player named on a night. `tonight` is false when they made no pick then and an earlier one stood. */
export type Named = { whom: Seat; tonight: boolean };

/** What only you know about a finished day. */
export type PrivateDay = {
  day: number;
  move: Move;
  /** What you added to the group's kilometres. The shares can miss the group's number by a few, because that one is rounded. */
  km: number;
  saw: { who: Seat; saw: Move }[];
  followed: boolean;
  /** You were followed, and your Cover Story made you look as if you stayed. */
  covered: boolean;
  /** The mole chose this but stayed, so it didn't happen and wasn't used up. */
  noSabotage: Exclude<Row, 'nothing'> | null;
  /** Your errand was finished at this Headline. */
  errandDone: boolean;
  suspect: Seat | null;
};

export type ReplayDay = {
  day: number;
  strike: Strike | null;
  players: {
    move: Move;
    alibi: Move;
    lied: boolean;
    /** Fooled: a trick changed what they saw. */
    follows: { who: Seat; saw: Move; fooled: boolean }[];
    suspect: Seat | null;
  }[];
};
export type Ending = {
  mole: Seat;
  /** Only the vote of the one person playing counted. The others' votes aren't in here. */
  oneVote: boolean;
  votes: (Seat | null)[];
  counts: number[];
  /** Null after a tie, or if nobody voted. */
  named: Seat | null;
  /** Kilometres past Rome, or below nothing if they fell short. */
  spare: number;
  /** 'perfect': reached Rome and named the mole. 'rome' and 'named': only one of them. 'mole': neither. */
  result: 'perfect' | 'rome' | 'named' | 'mole';
  replay: ReplayDay[];
  errands: { errand: ErrandId; doneOn: number | null }[];
};

/** Your own errand. Everything but `daysLeft` is only for you, so it stays covered. */
export type ErrandView = {
  errand: ErrandId;
  /** The day of the Headline that finished it, or of the night before the morning that did. */
  doneOn: number | null;
  /** The same as 'missed'. */
  ended: boolean;
  /**
   * 'open': it can still be finished, as far as you can know. 'blocked': it certainly can't, though there are days left.
   * 'missed': time is up. 'done': finished, and the reward isn't used. `you.free` says if it still can be. 'used': the reward too.
   */
  status: 'open' | 'blocked' | 'missed' | 'done' | 'used';
  /** Headlines still to come before time is up. The same for every errand, so it can show without giving yours away. */
  daysLeft: number;
  /** Mornings or nights left for errands 3, 4 and 6, tonight included. Days for the others, today included. */
  chances: number;
  /** Errand 4: whom you suspected on each night counted so far. Errand 5: whom you followed, from day 2. Empty for the others. */
  soFar: { day: number; who: Seat }[];
};

export type View = {
  seat: Seat;
  players: Player[];
  balance: Balance;
  light: number;
  /** The scripted first game, or the tutorial on the same script: no tricks and no Table Talk. Only the tutorial has errands and suspects. */
  firstGame: boolean;
  day: number;
  phase: Phase;
  /** At the last Headline that showed it. */
  left: number;
  days: PublicDay[];
  /** Whom each player suspects, for each night that has been counted, by seat. Null: they have never picked. */
  nights: (Named | null)[][];
  /** Table Talk so far, the same for everyone. */
  said: Said[];
  you: {
    mole: boolean;
    /** What's left. Null unless you're the mole. */
    bag: Bag | null;
    /** Left before today's pace is taken off. */
    energy: number | null;
    tenths: number | null;
    turn: Turn | null;
    done: boolean;
    suspect: Seat | null;
    vote: Seat | null;
    /** Statements you can still make tonight. */
    sayLeft: number;
    /** What somebody said to you, while you can still answer it. */
    answer: OpenLine | null;
    /** Null until the first Headline, and always in a game without errands. */
    errand: ErrandView | null;
    /** Your errand's reward can still be used, today or later. Walking: a free extra mile. Quick games: the next extra mile costs 1 energy, and never with no energy left. */
    free: boolean;
    days: PrivateDay[];
  };
  ending: Ending | null;
};
