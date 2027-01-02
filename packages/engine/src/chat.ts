import { type Habits, HABITS, LIES_AS_MOLE } from './habits.ts';
import { mix, type Random, randomFrom } from './random.ts';
import { couldBeMole, reallyAway, suspicions, trustIn } from './suspicion.ts';
import type { Line, Move, Said, Seat, View } from './types.ts';

// What a bot would say at Table Talk. It gets its seat's view and its own luck, like the rest of the bot.
// It gives meanings, not sentences, and says nothing about a face: a face follows from the meaning, so it can't give anyone away.

/** Something a bot would say now, and how much it wants to. */
export type Offer = { seat: Seat; line: Line; to: number | null; weight: number };

/** Below this a bot says nothing, so some nights are quiet. */
const WORTH_SAYING = 46;

type Self = { view: View; luck: number; habits: Habits; others: Seat[] };
/** Whom it suspects aloud goes by the story it told, not by what only it knows. See asTold. */
type Mind = Self & { suspicion: number[] };

/** Whom it suspects in front of the others: what it says, and whom it names at night. */
export function toldSuspicions(view: View, luck: number): number[] {
  const others = view.players.map((_, i) => i).filter((i) => i !== view.seat);
  return suspicions(asTold({ view, luck, habits: HABITS[view.players[view.seat]!.shoe], others }), luck);
}

export function offers(view: View, luck: number): Offer[] {
  const { seat, players, phase, you, said, day, balance } = view;
  if (phase !== 'talk' || you.done) return [];
  const self: Self = { view, luck, habits: HABITS[players[seat]!.shoe], others: players.map((_, i) => i).filter((i) => i !== seat) };
  const mind: Mind = { ...self, suspicion: toldSuspicions(view, luck) };
  const offer = (line: Line | null, to: number | null, weight: number): Offer[] => (line && weight >= WORTH_SAYING ? [{ seat, line, to, weight }] : []);
  const talks = (weight: number) => Math.round((weight * mind.habits.talks) / 100);

  const found: Offer[] = [];
  if (you.answer) found.push(...offer(answer(mind), you.answer.to, 130));
  const last = said.at(-1);
  if (last && last.night === day && last.seat !== seat) {
    const to = said.length - 1;
    if (last.to !== null && said[last.to]!.seat === seat) found.push(...offer(judge(mind, last, to), to, players[last.seat]!.bot ? 48 : 130));
    if (last.to === null) {
      const { line, weight } = react(mind, last, to);
      found.push(...offer(line, to, talks(weight)));
    }
  }
  // On the last night even the quiet ones name somebody.
  if (you.sayLeft > 0 && day === balance.days) for (const { line, weight } of lastWord(mind)) found.push(...offer(line, null, weight));
  else if (you.sayLeft > 0) for (const { line, weight } of statements(mind)) found.push(...offer(line, null, talks(weight)));
  return found;
}

/* ---------- what it says it saw ---------- */

type Sighting = { who: Seat; saw: Move };
/**
 * What this bot says about a day, true or not. It never changes, so it can't contradict itself. Whoever said they slipped away has a story,
 * whether they did or made it up, or having none would show that they lied.
 */
function story({ view, luck, habits, others }: Self, day: number): Sighting[] {
  const { move, saw } = view.you.days[day - 1]!;
  const { alibis, sabotage } = view.days[day - 1]!;
  // The tutorial's bots never get wrong what they saw. Only their script's own lies are told there.
  if (view.firstGame) return alibis[view.seat] === 'slip' ? saw : [];
  const random = randomFrom(mix(luck, 6, day));
  const untrue = random.chance(habits.fudges * (view.you.mole ? LIES_AS_MOLE : 1));
  const told = stance(view, day);
  if (alibis[view.seat] === 'slip') {
    // Whoever never gets it wrong won't make one up either. If she only told when she had one, keeping quiet would show that she lied, so she always does.
    if (told === 'admitted' || !habits.fudges) return [];
    if (move === 'slip') return saw.map((one, i): Sighting => (untrue && i === 0 ? { who: one.who, saw: one.saw === 'slip' ? 'stay' : 'slip' } : one));
    // As likely to be "slipped away" as what it would say after really spying on that player, mistakes included.
    const who = random.pick(others);
    const alike = others.filter((one) => alibis[one] === alibis[who]).length;
    const away = random.chance((100 * reallyAway(view.days[day - 1]!)[alibis[who]!]) / alike);
    return [{ who, saw: away !== untrue ? 'slip' : 'stay' }];
  }
  // Said they stayed, but spied on somebody and saw something that matters. Now and then that's worth owning up for.
  const matters = saw.filter((one) => one.saw === 'slip' && (sabotage !== 'none' || alibis[one.who] === 'stay'));
  return random.chance(35) && told !== 'denied' ? matters : [];
}

/** Whether this bot has already taken back what it told everyone about a day, or stuck to it. */
function stance({ seat, said, days }: View, day: number): 'admitted' | 'denied' | null {
  for (const one of said) {
    if (one.seat !== seat) continue;
    // Saying whom they spied on is what they'd say if they slipped away.
    if (one.line.type === 'claim' && one.line.day === day) return days[day - 1]!.alibis[seat] === 'stay' ? 'admitted' : 'denied';
    const about = one.to === null ? null : said[one.to]!.line;
    if (!about || !('day' in about) || about.day !== day || about.who !== seat) continue;
    if (one.line.type === 'errand') return 'admitted';
    if (one.line.type === 'stayed' || one.line.type === 'notTrue' || one.line.type === 'trick') return 'denied';
  }
  return null;
}

/**
 * What this bot can openly know about where somebody was: about itself, what it told the table, and about others, what it says it saw.
 * Whatever it says aloud goes by this and never by the truth, or its replies would show which of its stories are lies.
 */
function openly(mind: Self, who: Seat, day: number): Move | undefined {
  const { view } = mind;
  const told = view.days[day - 1]!.alibis[view.seat]!;
  if (who === view.seat) return stance(view, day) === 'admitted' ? (told === 'stay' ? 'slip' : 'stay') : told;
  const claimed = view.said.flatMap(({ seat, line }) => (seat === view.seat && line.type === 'claim' && line.day === day && line.who === who ? [line.saw] : []))[0];
  // Somebody who said they stayed can't have seen anybody.
  return claimed ?? (told === 'slip' ? story(mind, day).find((one) => one.who === who)?.saw : undefined);
}

/**
 * The view it would have if what it told everyone were true. A bot that hid slipping away knows who the Headline's numbers clear,
 * and blaming by that would show that it hid something.
 * Everybody reads what it says and whom it names at night, so both go by this. Its vote still goes by all it knows.
 */
const asTold = (self: Self): View => {
  const { view, others } = self;
  const days = view.you.days.map((one) => ({
    ...one,
    move: openly(self, view.seat, one.day)!,
    saw: others.flatMap((who) => {
      const saw = openly(self, who, one.day);
      return saw ? [{ who, saw }] : [];
    }),
  }));
  return { ...view, you: { ...view.you, days } };
};

/* ---------- its own statements ---------- */

type Idea = { line: Line; weight: number };

function statements(mind: Mind): Idea[] {
  const { view, luck, habits, suspicion, others } = mind;
  const { seat, day, days, said } = view;
  const random = randomFrom(mix(luck, day, 3));
  const mine = said.filter((one) => one.seat === seat);
  const ideas: Idea[] = [];

  for (const { day: about, sabotage, alibis } of days) {
    for (const { who, saw } of story(mind, about)) {
      if (mine.some(({ line }) => line.type === 'claim' && line.day === about && line.who === who)) continue;
      const struck = sabotage !== 'none';
      const useful = saw === 'slip' ? (struck ? 80 : alibis[who] === 'stay' ? 65 : 25) : struck ? 55 : 28;
      ideas.push({ line: { type: 'claim', who, day: about, saw }, weight: useful - 12 * (day - about) + random.below(20) });
    }
  }

  const [top, second = null] = ranked(mind, couldBeMole(view)) as [Seat, Seat?];
  const before = mine.filter(({ line, night }) => line.type === 'accuse' && night === day - 1).some(({ line }) => 'who' in line && line.who === top);
  if (!repeats(mind)) ideas.push({ line: { type: 'accuse', who: top }, weight: 18 + (second === null ? 35 : Math.min(35, suspicion[top]! - suspicion[second]!)) - (before && habits.clings < 10 ? 20 : 0) + random.below(25) });
  else {
    const who = justAccused(mind);
    if (who !== null) ideas.push({ line: { type: 'accuse', who }, weight: 35 + random.below(25) });
  }

  const least = ranked(mind).at(-1)!;
  const average = others.reduce((sum, who) => sum + suspicion[who]!, 0) / others.length;
  if (!mine.some(({ line }) => line.type === 'trust' && line.who === least)) ideas.push({ line: { type: 'trust', who: least }, weight: 5 + Math.min(30, Math.round(average - suspicion[least]!)) + Math.round(habits.credits / 5) + random.below(20) });

  const { alibis, sabotage, lied } = days.at(-1)!;
  const quiet = others.filter((who) => alibis[who] === 'slip' && !said.some((one) => one.seat === who && one.line.type === 'claim' && one.line.day === day));
  if (quiet.length) ideas.push({ line: { type: 'ask', who: random.pick(quiet), day }, weight: (sabotage === 'none' ? 12 : 28) + random.below(25) });
  if (lied && alibis[top] === 'stay') ideas.push({ line: { type: 'ask', who: top, day }, weight: 22 + random.below(25) });
  return ideas;
}

/** The last night: everyone names a suspect. */
function lastWord(mind: Mind): Idea[] {
  const { view, luck } = mind;
  const { said, day, seat, players } = view;
  if (said.some((one) => one.night === day && one.seat === seat && one.to === null)) return [];
  const weight = 60 + randomFrom(mix(luck, day, 3)).below(40);
  const who = repeats(mind) ? justAccused(mind) : ranked(mind, couldBeMole(view))[0]!;
  if (who !== null) return [{ line: { type: 'accuse', who }, weight }];
  // Everybody else has spoken, and nobody named anyone she could repeat.
  const spoken = new Set(said.flatMap((one) => (one.night === day && one.line.type === 'accuse' ? [one.seat] : [])));
  return players.every(({ bot }, i) => !bot || i === seat || spoken.has(i)) ? [{ line: { type: 'accuse', who: ranked(mind, couldBeMole(view))[0]! }, weight }] : [];
}

/** Magda only repeats what others say. */
const repeats = ({ view }: Self) => view.players[view.seat]!.shoe === 'magda';
function justAccused({ view }: Mind): Seat | null {
  const { said, day, seat } = view;
  const possible = couldBeMole(view);
  return said.flatMap((one) => (one.night === day && one.seat !== seat && one.line.type === 'accuse' && possible.includes(one.line.who) ? [one.line.who] : [])).at(-1) ?? null;
}

const ranked = ({ suspicion, others }: Mind, from = others) => [...from].sort((a, b) => suspicion[b]! - suspicion[a]!);

/* ---------- its answers ---------- */

/** What it answers when somebody names it or asks. The mole answers as anybody would who did the same. */
function answer(mind: Mind): Line | null {
  const { view, luck } = mind;
  const { you, said, players } = view;
  const { to, lines, spied } = you.answer!;
  const { seat: speaker, line: heard } = said[to]!;
  const random = randomFrom(mix(luck, view.day, 5, to));
  const day = 'day' in heard ? heard.day : null;
  const before = day === null ? null : stance(view, day);
  /** One of these by chance, if it's on offer. */
  const choose = (...wanted: [Line['type'], number][]): Line => {
    const allowed = wanted.flatMap(([type, share]) => lines.filter((line) => line.type === type).map((line) => ({ line, share })));
    let at = random.below(allowed.reduce((sum, { share }) => sum + share, 0));
    return allowed.find(({ share }) => (at -= share) < 0)!.line;
  };
  if (heard.type === 'accuse') return choose(['notMe', 80], ['accuse', players[speaker]!.bot && couldBeMole(view).includes(speaker) ? 20 : 0]);
  if (day === null) return lines[0]!;
  if (spied !== null) {
    // It never starts a second conversation with a person: one line a night is enough.
    const free = story(mind, day).filter(({ who, saw }) => players[who]!.bot || view.days[day - 1]!.alibis[who] === saw);
    const one = free.find(({ who }) => said.some((one) => one.seat === view.seat && one.line.type === 'claim' && one.line.day === day && one.line.who === who)) ?? free[0];
    return one && random.chance(80) ? { type: 'claim', day, ...one } : { type: 'ratherNot' };
  }
  const stayed = you.days[day - 1]!.move === 'stay';
  // First, does it own up? If not, it denies a lie exactly as it would deny something untrue.
  if (before === 'admitted' || (stayed !== (view.days[day - 1]!.alibis[view.seat] === 'stay') && random.chance(50))) {
    const admits = lines.find(({ type }) => type === 'errand');
    if (admits && before !== 'denied') return admits;
  }
  if (heard.type === 'ask') return before === 'admitted' ? choose(['whyAsk', 100]) : choose(['stayed', 80], ['whyAsk', 20]);
  // It has said so itself, but it can't blame an errand on this day.
  if (before === 'admitted') return null;
  return choose(['notTrue', 65], ['trick', 35]);
}

/* ---------- what it makes of what it heard ---------- */

/** Does it believe this answer? Null when there's nothing to believe. */
function judge(mind: Mind, { seat: speaker, line, to }: Said, at: number): Line | null {
  const { view, luck, habits, suspicion } = mind;
  const { said, days } = view;
  const question = said[to!]!.line;
  const about = 'day' in question ? question.day : null;
  const struck = about !== null && days[about - 1]!.sabotage !== 'none';
  const seen = about === null ? undefined : openly(mind, speaker, about);
  /** They've used this excuse before, about another day. */
  const again = said.slice(0, at).some((one) => one.seat === speaker && one.line.type === line.type && one.night !== view.day);
  let chance: number;
  switch (line.type) {
    case 'notTrue':
      chance = seen === undefined ? 45 : struck ? 30 : 12;
      break;
    case 'errand':
      chance = (struck ? 40 : 65) - (again ? 30 : 0);
      break;
    case 'trick':
      chance = 40 - (said.slice(0, at).some((one) => one.line.type === 'trick') ? 25 : 0);
      break;
    case 'notMe':
      chance = 45;
      break;
    case 'stayed':
      chance = seen === 'slip' ? 8 : 55;
      break;
    case 'claim': {
      const known = openly(mind, line.who, line.day);
      chance = known === undefined ? 60 : known === line.saw ? 90 : 5;
      break;
    }
    default:
      return null;
  }
  chance += (habits.credits - 50) / 2 - Math.max(0, Math.min(35, (suspicion[speaker]! - 12) / 2));
  return { type: randomFrom(mix(luck, view.day, 4, at)).chance(Math.max(3, Math.min(95, chance))) ? 'believe' : 'doubt' };
}

/** What it says when somebody else says something that isn't to it. */
function react(mind: Mind, { seat: speaker, line }: Said, at: number): { line: Line | null; weight: number } {
  const { view, luck, suspicion, others } = mind;
  const random: Random = randomFrom(mix(luck, view.day, 7, at));
  const nothing = { line: null, weight: 0 };
  if (line.type === 'accuse' && line.who !== view.seat) {
    const rest = others.filter((who) => who !== speaker && who !== line.who);
    const average = rest.reduce((sum, who) => sum + suspicion[who]!, 0) / rest.length;
    const gap = Math.round(suspicion[line.who]! - average);
    return { line: { type: gap > 0 && couldBeMole(view).includes(line.who) ? 'agree' : 'doubt' }, weight: 14 + Math.min(40, Math.abs(gap)) + random.below(20) };
  }
  if (line.type !== 'claim') return nothing;
  const known = openly(mind, line.who, line.day);
  // A claim against what it told everyone gets an answer instead.
  if (line.who === view.seat) return line.saw === view.days[line.day - 1]!.alibis[view.seat] ? { line: { type: known === line.saw ? 'believe' : 'doubt' }, weight: 40 } : nothing;
  if (known) return { line: { type: known === line.saw ? 'believe' : 'doubt' }, weight: 70 };
  return { line: { type: random.chance(trustIn(suspicion, speaker, view.seat) - 35) ? 'believe' : 'doubt' }, weight: 22 + random.below(25) };
}
