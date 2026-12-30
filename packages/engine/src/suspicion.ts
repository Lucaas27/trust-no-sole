import { type Habits, HABITS } from './habits.ts';
import { mix, type Random, randomFrom } from './random.ts';
import type { Move, PublicDay, Said, Seat, View } from './types.ts';

// Who a bot suspects, and how much. It hears everything in the order it happened, so it trusts each speaker as much as it did at that moment.
// The mole thinks as an innocent would in its seat, so its picks, votes and answers never give it away.

/** The mole usually hides slipping away, so saying it openly on a sabotage day counts in somebody's favour. */
const OWNS_UP = 26;

/** How much this bot suspects each player now. The same view and luck always give the same answer. */
export const suspicions = (view: View, luck: number): number[] =>
  suspect(view, HABITS[view.players[view.seat]!.shoe], randomFrom(mix(luck, 0)), randomFrom(mix(luck, view.day, view.phase === 'day' ? 1 : 2)));

/**
 * Everyone who lied either hid that they slipped away or made it up. The Headline's two counts and the alibis say exactly how many did each,
 * so they also say how many of those who told the same story really slipped away.
 */
export function reallyAway({ alibis, slippedAway, lied }: PublicDay): Record<Move, number> {
  const claimed = alibis.filter((alibi) => alibi === 'slip').length;
  const hid = (slippedAway - claimed + lied) / 2;
  return { stay: hid, slip: claimed - (lied - hid) };
}

/**
 * The others who could still be the mole, from what everyone was told. On a sabotage day the mole slipped away, so if nobody who told a story did, all of them are innocent.
 * The mole goes by it too, or blaming somebody innocent would give it away. Once everyone else is proven innocent it's known anyway, and it can blame anybody.
 */
export function couldBeMole({ seat, players, days }: View): Seat[] {
  const others = players.map((_, who) => who).filter((who) => who !== seat);
  const left = others.filter((who) => !days.some((day) => day.sabotage !== 'none' && reallyAway(day)[day.alibis[who]!] === 0));
  return left.length ? left : others;
}

/** The evidence in GAMEPLAY.md, section 11. A trick may be in play, so nothing is certain. */
export function suspect(view: View, { hunch, mood, clings, crowd, sways }: Habits, always: Random, tonight: Random): number[] {
  const { seat, players, days, you, said } = view;
  const suspicion = players.map(() => always.below(hunch + 1) + tonight.below(mood + 1));
  /** What each player last made of each other player, so saying it again adds nothing. */
  const opinions = new Map<string, number>();
  const known = new Set<string>();
  days.forEach(({ sabotage, alibis, day }, i) => {
    const struck = sabotage !== 'none';
    for (const { who, saw } of you.days[i]!.saw) {
      if (struck) suspicion[who]! += saw === 'slip' ? 40 : -35;
      if (saw === 'slip' && alibis[who] === 'stay') suspicion[who]! += 30;
    }
    alibis.forEach((alibi, who) => {
      // Only a little either way: the mole usually lies, so owning up is mostly what honest players do.
      if (alibi === 'slip') suspicion[who]! += struck ? 2 : -6;
    });
    if (said.length && struck) count(day);
    for (const one of said) if (one.night === day) hear(one);
  });
  // Most of the group suspects them.
  latestTotals(days)?.forEach((count, who) => (suspicion[who]! += count >= 3 ? crowd : 0));
  if (you.suspect !== null) suspicion[you.suspect]! += clings;
  suspicion[seat] = -1000;
  return suspicion;

  /**
   * How likely each player slipped away on a sabotage day, from the Headline's numbers. Bots only weigh this up once the table talks.
   */
  function count(day: number) {
    const { alibis, slippedAway } = days[day - 1]!;
    const mine = you.days[day - 1]!;
    const really = reallyAway(days[day - 1]!);
    const others = alibis.map((_, who) => who).filter((who) => who !== seat);
    const average = (100 * (slippedAway - (mine.move === 'slip' ? 1 : 0))) / others.length;
    for (const told of ['stay', 'slip'] as const) {
      const group = others.filter((who) => alibis[who] === told);
      const away = really[told] - (alibis[seat] === told && mine.move === 'slip' ? 1 : 0);
      const points = away === 0 ? -50 : Math.round(((100 * away) / group.length - average) / 2) - (told === 'slip' ? OWNS_UP : 0);
      for (const who of group) if (!mine.saw.some((one) => one.who === who)) suspicion[who]! += points;
    }
    // Staying on a sabotage day all but clears somebody. Only a Cover Story could fake it.
    for (const { who, saw } of mine.saw) if (saw === 'stay') suspicion[who]! -= 30;
  }

  function hear({ seat: speaker, line, to }: Said) {
    const answered = to === null ? null : said[to]!;
    const weigh = (points: number) => Math.round((points * trustIn(suspicion, speaker, seat)) / 100);
    const think = (who: Seat, points: number) => {
      const key = `${speaker} ${who}`;
      suspicion[who]! += points - (opinions.get(key) ?? 0);
      opinions.set(key, points);
    };
    if (speaker === seat) {
      // It means what it says.
      if (line.type === 'believe') suspicion[answered!.seat]! -= 8 + Math.round(Math.max(0, suspicion[answered!.seat]!) * 0.4);
      if (line.type === 'agree' && answered!.line.type === 'accuse') think(answered!.line.who, 6);
      if (line.type === 'accuse') think(line.who, 5);
      if (line.type === 'trust') think(line.who, -4);
      return;
    }
    switch (line.type) {
      case 'accuse':
        if (line.who !== seat) think(line.who, weigh(sways));
        // They named me, and I know better.
        else if (!known.has(`${speaker} names me`)) {
          known.add(`${speaker} names me`);
          suspicion[speaker]! += 3;
        }
        return;
      case 'trust':
        if (line.who !== seat) think(line.who, -weigh(sways));
        return;
      case 'claim':
        return weighClaim(speaker, line, weigh);
      case 'errand': {
        // Whoever asked says if they believe it. For the rest it's a small thing, like owning up in the first place.
        if (answered!.seat === seat || !('day' in answered!.line)) return;
        const struck = days[answered!.line.day - 1]!.sabotage !== 'none';
        suspicion[speaker]! += line.move === 'slip' ? (struck ? 4 : -3) : struck ? -4 : 0;
      }
    }
  }

  function weighClaim(speaker: Seat, { who, day, saw }: { who: Seat; day: number; saw: 'stay' | 'slip' }, weigh: (points: number) => number) {
    const key = `${speaker} ${who} ${day}`;
    if (known.has(key)) return;
    known.add(key);
    const { sabotage, alibis, slippedAway } = days[day - 1]!;
    const mine = you.days[day - 1]!;
    const struck = sabotage !== 'none';
    /** A sabotage may have come with a trick, so a wrong sighting may be an honest one. */
    const wrong = struck ? 5 : 14;
    // About itself a bot goes by what it told everyone. If only a liar turned on whoever got it wrong, its next lines would show the lie.
    const truth = who === seat ? alibis[seat] : mine.saw.find((one) => one.who === who)?.saw;
    if (truth !== undefined) {
      suspicion[speaker]! += truth === saw ? -5 : wrong;
      return;
    }
    // Whoever spied slipped away too, and so did I if I did. The Headline counted everyone.
    const least = 1 + (mine.move === 'slip' ? 1 : 0);
    if (slippedAway < least) suspicion[speaker]! += 14;
    else if (saw === 'slip' && slippedAway === least) suspicion[speaker]! += wrong;
    else {
      // They told everyone they stayed, and now they say they spied.
      const changed = alibis[speaker] === 'stay';
      if (changed) suspicion[speaker]! += 4;
      let points = 0;
      // If they're the only one left who could have done it, it counts for more.
      if (struck) points += saw === 'stay' ? -70 : slippedAway === least + 1 ? 65 : 42;
      if (saw === 'slip' && alibis[who] === 'stay') points += 26;
      suspicion[who]! += weigh(changed ? points / 2 : points);
    }
  }
}

/** Out of a hundred: how much somebody's word counts with this bot. The more it suspects them compared with the others, the less it listens. */
export function trustIn(suspicion: readonly number[], speaker: Seat, seat: Seat): number {
  const others = suspicion.filter((_, who) => who !== seat);
  const average = others.reduce((sum, one) => sum + one, 0) / others.length;
  return Math.max(10, Math.min(100, Math.round(100 - 2 * (suspicion[speaker]! - average))));
}

export const latestTotals = (days: View['days']) => days.reduce<number[] | null>((latest, { suspected }) => suspected ?? latest, null);
