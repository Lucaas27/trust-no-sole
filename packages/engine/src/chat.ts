import { type Habits, HABITS, LIES_AS_MOLE } from './habits.ts';
import { mix, type Random, randomFrom } from './random.ts';
import { couldBeMole, suspicions, trustIn } from './suspicion.ts';
import type { Line, Move, Said, Seat, View } from './types.ts';

// What a bot would say at Table Talk. It gets its seat's view and its own luck, like the rest of the bot.
// It gives meanings, not sentences, and says nothing about a face: a face follows from the meaning, so it can't give anyone away.

/** Something a bot would say now, and how much it wants to. */
export type Offer = { seat: Seat; line: Line; to: number | null; weight: number };

/** Below this a bot says nothing, so some nights are quiet. */
const WORTH_SAYING = 46;

type Mind = { view: View; luck: number; habits: Habits; suspicion: number[]; others: Seat[] };

export function offers(view: View, luck: number): Offer[] {
  const { seat, players, phase, you, said, day, balance } = view;
  if (phase !== 'talk' || you.done) return [];
  const mind: Mind = { view, luck, habits: HABITS[players[seat]!.shoe], suspicion: suspicions(view, luck), others: players.map((_, i) => i).filter((i) => i !== seat) };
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
/** What this bot says about a day, true or not. It never changes, so it can't contradict itself. `asked` is what it would only say when somebody asks. */
function story({ view, luck, habits, others }: Mind, day: number): { free: Sighting[]; asked: Sighting[] } {
  const { move, saw } = view.you.days[day - 1]!;
  const { alibis, sabotage } = view.days[day - 1]!;
  const random = randomFrom(mix(luck, 6, day));
  const untrue = random.chance(habits.fudges * (view.you.mole ? LIES_AS_MOLE : 1));
  const told = alibis[view.seat];
  if (told === 'slip' && move === 'slip') {
    const all = saw.map((one, i): Sighting => (untrue && i === 0 ? { who: one.who, saw: one.saw === 'slip' ? 'stay' : 'slip' } : one));
    return { free: all, asked: all };
  }
  // Said they slipped away, but stayed. Asked whom they spied on, they have to make it up. Whoever never gets it wrong won't say.
  if (told === 'slip') return { free: [], asked: habits.fudges ? [{ who: random.pick(others), saw: random.chance(75) ? 'stay' : 'slip' }] : [] };
  // Said they stayed, but spied on somebody and saw something that matters. Now and then that's worth owning up for.
  const matters = saw.filter((one) => one.saw === 'slip' && (sabotage !== 'none' || alibis[one.who] === 'stay'));
  const all = random.chance(35) && stance(view, day) !== 'denied' ? matters : [];
  return { free: all, asked: all };
}

/** What this bot has already told the table about a day it said it stayed: that it slipped away after all, or that it really stayed. */
function stance({ seat, said }: View, day: number): 'admitted' | 'denied' | null {
  for (const one of said) {
    if (one.seat !== seat) continue;
    if (one.line.type === 'claim' && one.line.day === day) return 'admitted';
    const about = one.to === null ? null : said[one.to]!.line;
    if (!about || !('day' in about) || about.day !== day || about.who !== seat) continue;
    if (one.line.type === 'errand') return 'admitted';
    if (one.line.type === 'stayed' || one.line.type === 'notTrue' || one.line.type === 'trick') return 'denied';
  }
  return null;
}

/* ---------- its own statements ---------- */

type Idea = { line: Line; weight: number };

function statements(mind: Mind): Idea[] {
  const { view, luck, habits, suspicion, others } = mind;
  const { seat, day, days, said } = view;
  const random = randomFrom(mix(luck, day, 3));
  const mine = said.filter((one) => one.seat === seat);
  const ideas: Idea[] = [];

  for (const { day: about, sabotage, alibis } of days) {
    for (const { who, saw } of story(mind, about).free) {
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
const repeats = ({ view }: Mind) => view.players[view.seat]!.shoe === 'magda';
function justAccused({ view }: Mind): Seat | null {
  const { said, day, seat } = view;
  const possible = couldBeMole(view);
  return said.flatMap((one) => (one.night === day && one.seat !== seat && one.line.type === 'accuse' && possible.includes(one.line.who) ? [one.line.who] : [])).at(-1) ?? null;
}

const ranked = ({ suspicion, others }: Mind, from = others) => [...from].sort((a, b) => suspicion[b]! - suspicion[a]!);

/* ---------- its answers ---------- */

/** What it answers when somebody names it or asks. The mole answers as anybody would who did the same. */
function answer(mind: Mind): Line {
  const { view, luck } = mind;
  const { you, said, players } = view;
  const { to, lines, spied } = you.answer!;
  const { seat: speaker, line: heard } = said[to]!;
  const random = randomFrom(mix(luck, view.day, 5, to));
  const day = 'day' in heard ? heard.day : null;
  const before = day === null ? null : stance(view, day);
  /** One of these by chance, if it's on offer and doesn't contradict what this bot said before. */
  const choose = (...wanted: [Line['type'], number][]): Line => {
    const offered = wanted.flatMap(([type, share]) => lines.filter((line) => line.type === type).map((line) => ({ line, share })));
    const fits = offered.filter(({ line: { type } }) => (before === 'admitted' ? type === 'errand' || type === 'whyAsk' : before !== 'denied' || type !== 'errand'));
    const allowed = fits.length ? fits : offered;
    let at = random.below(allowed.reduce((sum, { share }) => sum + share, 0));
    return allowed.find(({ share }) => (at -= share) < 0)!.line;
  };
  if (heard.type === 'accuse') return choose(['notMe', 80], ['accuse', players[speaker]!.bot && couldBeMole(view).includes(speaker) ? 20 : 0]);
  if (day === null) return lines[0]!;
  if (spied !== null) {
    // It never starts a second conversation with a person: one line a night is enough.
    const free = story(mind, day).asked.filter(({ who, saw }) => players[who]!.bot || view.days[day - 1]!.alibis[who] === saw);
    const one = free.find(({ who }) => said.some((one) => one.seat === view.seat && one.line.type === 'claim' && one.line.day === day && one.line.who === who)) ?? free[0];
    return one && random.chance(80) ? { type: 'claim', day, ...one } : { type: 'ratherNot' };
  }
  const stayed = you.days[day - 1]!.move === 'stay';
  if (heard.type === 'ask') return stayed ? choose(['stayed', 80], ['whyAsk', 20]) : choose(['stayed', 40], ['errand', 45], ['whyAsk', 15]);
  if (heard.type === 'claim' && heard.saw === 'slip') return stayed ? choose(['notTrue', 65], ['trick', 35]) : choose(['notTrue', 35], ['errand', 50], ['trick', 15]);
  return stayed ? choose(['errand', 60], ['notTrue', 40]) : choose(['notTrue', 100]);
}

/* ---------- what it makes of what it heard ---------- */

/** Does it believe this answer? Null when there's nothing to believe. */
function judge({ view, luck, habits, suspicion }: Mind, { seat: speaker, line, to }: Said, at: number): Line | null {
  const { said, days, you } = view;
  const question = said[to!]!.line;
  const about = 'day' in question ? question.day : null;
  const struck = about !== null && days[about - 1]!.sabotage !== 'none';
  const seen = about === null ? undefined : you.days[about - 1]!.saw.find(({ who }) => who === speaker)?.saw;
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
      const known = line.who === view.seat ? you.days[line.day - 1]!.move : you.days[line.day - 1]!.saw.find(({ who }) => who === line.who)?.saw;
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
function react({ view, luck, suspicion, others }: Mind, { seat: speaker, line }: Said, at: number): { line: Line | null; weight: number } {
  const random: Random = randomFrom(mix(luck, view.day, 7, at));
  const nothing = { line: null, weight: 0 };
  if (line.type === 'accuse' && line.who !== view.seat) {
    const rest = others.filter((who) => who !== speaker && who !== line.who);
    const average = rest.reduce((sum, who) => sum + suspicion[who]!, 0) / rest.length;
    const gap = Math.round(suspicion[line.who]! - average);
    return { line: { type: gap > 0 && couldBeMole(view).includes(line.who) ? 'agree' : 'doubt' }, weight: 14 + Math.min(40, Math.abs(gap)) + random.below(20) };
  }
  if (line.type !== 'claim') return nothing;
  const mine = view.you.days[line.day - 1]!;
  if (line.who === view.seat) return line.saw === view.days[line.day - 1]!.alibis[view.seat] ? { line: { type: mine.move === line.saw ? 'believe' : 'doubt' }, weight: 40 } : nothing;
  const known = mine.saw.find(({ who }) => who === line.who)?.saw;
  if (known) return { line: { type: known === line.saw ? 'believe' : 'doubt' }, weight: 70 };
  return { line: { type: random.chance(trustIn(suspicion, speaker, view.seat) - 35) ? 'believe' : 'doubt' }, weight: 22 + random.below(25) };
}
