// The approved words that depend on the game. Most come from design/screens/screens.js, and words.test.ts compares them.
import { costOf, EASY, energyAfter, EXTRA, GOAL, kmAdded, type Balance, type Ending, type ErrandId, type Move, type Player, type PrivateDay, type PublicDay, type ReplayDay, type Row, type Seat, type ShoeId } from '@trust-no-sole/engine';

export const thousands = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, ',');
const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? 's' : ''}`;
const NUMBERS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'];
/** "Otto, Pip and Magda" */
const list = (names: readonly string[]) => (names.length < 2 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`);

export const dayTitle = (day: number, { days }: Balance) => (day === days ? 'Last day' : `Day ${day} of ${days}`);

/** Home's first row while a game is on. */
export const goOn = (day: number, balance: Balance) => `Quick game, ${dayTitle(day, balance).toLowerCase()}`;

/* ---------- your role ---------- */

/** GAMEPLAY.md, section 7. */
const ERRANDS: Record<ErrandId, string> = {
  1: 'Slip away and say you stayed.',
  2: 'Stay and say you slipped away.',
  3: 'Be the top suspect one morning. A tie counts.',
  4: 'Suspect a different player on each of the first three nights.',
  5: 'Follow the same person twice.',
  6: 'Suspect the same person as at least two others.',
  7: 'Get followed on a day you stayed.',
  8: 'Go the extra mile on a day you slip away.',
};
export const errandLine = ({ errand, doneOn, ended }: { errand: ErrandId; doneOn: number | null; ended: boolean }) =>
  doneOn !== null ? `Done on day ${doneOn}.` : ended ? 'Your errand has ended.' : `${ERRANDS[errand]} Finish by day 4 for a free extra mile.`;

export const ROLE = {
  title: 'You are innocent',
  onSole: 'Reach Rome. Find the mole.',
  goal: 'Reach Rome together, or name the mole. Either wins.',
  guess: 'What will the mole do? Guess if you like.',
} as const;

/** What the clips say, from design/screens/moments.js. A quick game leaves out "You can still change it." */
export const CLIP = {
  become: 'One of you has just become the mole',
  turnOver: 'Turn your shoe over',
  holdIt: 'Hold it. Check nobody is looking.',
  keep: 'Keep it to yourself',
  tied: 'Your plan is tied up',
  nobody: 'Nobody can see it.',
  hiding: 'The mole was\nhiding in…',
} as const;
/** How the run to Rome ends. */
export const arrival = (spare: number): [string, string] =>
  spare >= 0 ? ['Rome!', `With ${thousands(spare)} km to spare`] : [`${thousands(-spare)} km short`, 'It all depends on the vote'];
export const ROWS: readonly { row: Row; name: string; what: string; left: string }[] = [
  { row: 'nothing', name: 'No guess today', what: 'You never have to', left: '' },
  { row: 'sabotage', name: 'Sabotage', what: 'Destroys half the day, or all of it with an extra mile', left: '3 a trip' },
  { row: 'falseTrail', name: 'Sabotage + False Trail', what: 'Someone else looks as if they slipped away', left: '1 a trip' },
  { row: 'coverStory', name: 'Sabotage + Cover Story', what: 'The mole looks as if they stayed', left: '1 a trip' },
];

/* ---------- a day ---------- */

export const PACES = [
  { pace: EASY, name: 'Easy' },
  { pace: GOAL, name: 'Goal' },
  { pace: EXTRA, name: 'Extra mile' },
] as const;
export function paceWorth(pace: number, balance: Balance, players: number) {
  const [stay, slip] = [kmAdded(balance, players, pace, 'stay'), kmAdded(balance, players, pace, 'slip')];
  if (pace === EASY) return `You add ${stay} km. You can't follow anyone`;
  return `You add ${stay} km, or ${slip} if you follow ${pace === EXTRA ? 'two players' : 'someone'}`;
}

export function energyLine(energy: number, day: number, { days }: Balance) {
  if (!energy) return 'No energy left';
  return `${energy} energy for today${day < days ? ` and ${plural(days - day, 'more day')}` : ', the last day'}`;
}
/** The box under the paces: the cost in bold, then what it leaves. */
export function energyNote(energy: number, day: number, pace: number, balance: Balance): [string, string] {
  const bold = `${PACES.find((one) => one.pace === pace)!.name}: ${costOf(pace)} energy.`;
  const { left, daysAfter, easyDays, wasted } = energyAfter(balance, energy, day, pace)!;
  if (!energy) return [bold, "You can't follow anyone today."];
  if (!daysAfter) return [bold, wasted ? `${wasted} will be wasted.` : ''];
  const then = easyDays
    ? `You'll have to choose Easy on at least ${plural(easyDays, 'later day')}. You can't follow anyone ${easyDays > 1 ? 'on those days' : 'that day'}.`
    : wasted
      ? `You can use at most ${2 * daysAfter}, so ${wasted} will be wasted.`
      : `That's enough to follow someone ${daysAfter === 1 ? 'that day' : pace === EASY ? 'on each of those days' : 'every day'}.`;
  return [bold, `Leaves ${left} for ${plural(daysAfter, 'day')}. ${then}`];
}
export const notEnough = (energy: number) => (energy ? `You have ${energy} energy left.` : 'You have no energy left.');

export function moveLine(move: Move, pace: number, balance: Balance, players: number) {
  const adds = `You add ${kmAdded(balance, players, pace, move)} km to the group's distance today.`;
  if (move === 'stay') return `Travel with the group. ${adds}`;
  return `Follow ${pace === EXTRA ? 'two players' : 'one player'} to find out if they slipped away. ${adds}`;
}

/* ---------- the Headline ---------- */

export const TRAVELLED = 'travelled today';
export const toRome = (left: number) => (left ? `${thousands(left)} km left to Rome` : "You're in Rome");
/** Under the loss, in two sentences: what is left of the day's distance, and of the road. */
export const movedLines = (covered: number, lost: number, left: number) => [`So you moved ${thousands(covered - lost)} km.`, `${toRome(left)}.`] as const;

export function alibiGroups(alibis: readonly Move[]): { title: string; seats: Seat[] }[] {
  const said = (move: Move) => alibis.flatMap((one, seat) => (one === move ? [seat] : []));
  const group = (move: Move, what: string) => {
    const seats = said(move);
    const who = seats.length === alibis.length ? `All ${NUMBERS[seats.length]!.toLowerCase()} say` : `${NUMBERS[seats.length]} say${seats.length === 1 ? 's' : ''}`;
    return { title: `${who} they ${what}`, seats };
  };
  return [group('stay', 'stayed'), group('slip', 'slipped away')].filter(({ seats }) => seats.length);
}

const sawLine = (players: readonly Player[], { who, saw }: { who: Seat; saw: Move }) => `${players[who]!.name} ${saw === 'slip' ? 'slipped away' : 'stayed'}`;

/** What's inside "Only for you", in order. `big` lines are headings. */
export function onlyForYou(mine: PrivateDay, players: readonly Player[], last: boolean): { big: boolean; text: string }[] {
  const lines = mine.saw.map((one) => ({ big: true, text: sawLine(players, one) }));
  if (mine.followed) lines.push({ big: true, text: 'You were followed today' });
  if (mine.followed && mine.move === 'stay') lines.push({ big: false, text: "You stayed, so you didn't see anyone." });
  if (mine.errandDone) lines.push({ big: false, text: 'Errand done. You have a free extra mile.' });
  if (lines.length) return lines;
  return [{ big: true, text: 'You stayed' }, ...(last ? [] : [{ big: false, text: 'Slip away one day to follow someone.' }])];
}

/* ---------- notes and the morning ---------- */

const LOSS: Record<PublicDay['sabotage'], string> = {
  half: 'Sabotage: half the distance lost',
  all: 'Sabotage: all the distance lost',
  hidden: 'Sabotage: loss still hidden',
  none: 'No sabotage',
};
export const dayFacts = ({ slippedAway, lied, sabotage }: PublicDay) => [`${slippedAway || 'Nobody'} slipped away`, `${lied || 'Nobody'} lied`, LOSS[sabotage]];
/** What someone told everyone that day. `you` is for your own row. */
export const saidLine = (alibi: Move, you = false) => `Said ${you ? 'you' : 'they'} ${alibi === 'slip' ? 'slipped away' : 'stayed'}`;
export const youSaw = (days: readonly PrivateDay[], players: readonly Player[]) =>
  days.filter(({ saw }) => saw.length).map(({ day, saw }) => `Day ${day}: ${saw.map((one) => `${sawLine(players, one)}.`).join(' ')}`);

export const suspectYou = (n: number) => (n ? `${NUMBERS[n]} player${n === 1 ? ' suspects' : 's suspect'} you.` : 'Nobody suspects you. Yet.');

/* ---------- the end ---------- */

export function endingWords({ result, named, spare }: Ending, players: readonly Player[], you: Seat): [string, string] {
  switch (result) {
    case 'perfect':
      return ['A perfect win', 'You reached Rome and named the mole.'];
    case 'named':
      return ['You win', "You didn't reach Rome, but you named the mole."];
    case 'rome':
      return ['You win', `You reached Rome, though ${named === null ? 'a tie named nobody' : named === you ? 'the group named you' : 'you blamed the wrong player'}.`];
    case 'mole':
      return ['The mole wins', named === null ? `A tie names nobody, and you were ${thousands(-spare)} km short of Rome.` : `You were ${thousands(-spare)} km short, and ${named === you ? 'the group named you' : `you blamed ${players[named]!.name}`}.`];
  }
}

/** One day of the replay, in the approved sentences: the mole first, then who followed whom, then who else lied. */
export function replayDay({ strike, players: deeds }: ReplayDay, players: readonly Player[], mole: Seat): { text: string; lie: boolean; fooled: boolean } {
  const name = (seat: Seat) => players[seat]!.name;
  const who = (test: (seat: Seat) => boolean) => deeds.flatMap((_, seat) => (test(seat) ? [name(seat)] : []));
  const lines: string[] = [];
  if (strike) {
    const did = [`destroyed ${strike.strength === 'all' ? 'the whole' : 'half the'} day`];
    if (deeds[mole]!.lied) did.push('said they stayed');
    if (strike.row === 'falseTrail' && strike.trail !== null) did.push(`laid a False Trail on ${name(strike.trail)}`);
    const cover = strike.row === 'coverStory' ? ', behind a Cover Story' : '';
    lines.push(`${name(mole)} ${did.length > 2 ? `${did[0]}, ${did[1]}, and ${did[2]}` : did.join(' and ')}${cover}.`);
  } else lines.push('No sabotage.');
  const fooled = who((seat) => deeds[seat]!.follows.some((one) => one.fooled));
  if (fooled.length) lines.push(`${list(fooled)} believed it.`);
  deeds.forEach(({ follows }, seat) => {
    if (follows.length) lines.push(`${name(seat)} followed ${list(follows.map((one) => name(one.who)))}.`);
  });
  const liars = who((seat) => deeds[seat]!.lied && !(strike && seat === mole));
  if (liars.length) lines.push(`${list(liars)} lied.`);
  return { text: lines.join(' '), lie: deeds.some(({ lied }) => lied), fooled: fooled.length > 0 };
}

/** Your own guess, under its day in the replay. Nobody else ever sees it. Null without one. */
export const guessLine = (guess: Row | undefined) => (guess && guess !== 'nothing' ? `Your guess: ${ROWS.find(({ row }) => row === guess)!.name}.` : null);

/** "Lena, Sam, Otto" voted for "Magda", the most votes first. */
export function votesFor({ votes, counts }: Ending, players: readonly Player[]) {
  return ranked(counts).map((seat) => ({ who: votes.flatMap((one, from) => (one === seat ? [players[from]!.name] : [])).join(', '), named: players[seat]!.name }));
}
/** Everyone with a vote or a suspicion, the most first. */
export const ranked = (counts: readonly number[]) => counts.flatMap((count, seat) => (count ? [seat] : [])).sort((a, b) => counts[b]! - counts[a]! || a - b);

/* ---------- the shoes ---------- */

export const SHOES: readonly { shoe: ShoeId; name: string; about: string }[] = [
  { shoe: 'rufus', name: 'Rufus, a sneaker', about: 'Painfully honest, and tired of the joke.' },
  { shoe: 'bramble', name: 'Bramble, a work boot', about: 'Stubborn and loyal. Picks a suspect on day one and never lets go.' },
  { shoe: 'pip', name: 'Pip, a wellington', about: 'Panics. Sounds guilty even when innocent, every single game.' },
  { shoe: 'otto', name: 'Otto, a sandal', about: 'Trusts everybody. Being suspicious takes real effort.' },
  { shoe: 'magda', name: 'Magda, an ankle boot', about: 'Lives for gossip. Shock is a favourite feeling, and the pearls are for clutching.' },
  { shoe: 'juno', name: 'Juno, a roller skate', about: 'Acts first. Rolls off alone and changes direction halfway.' },
  { shoe: 'stan', name: 'Stan, a clog', about: 'A wooden face in every sense.' },
  { shoe: 'duchess', name: 'Duchess, a fluffy mule', about: 'Pampered, and above all this. Utter shock is one raised eyebrow.' },
];
