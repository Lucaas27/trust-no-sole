// The approved words that depend on the game. Most come from design/screens/screens.js, and words.test.ts compares them.
import { maps } from '@trust-no-sole/art';
import { costOf, EASY, energyAfter, EXTRA, GOAL, kmAdded, type Balance, type Ending, type ErrandId, type ErrandView, type Move, type Player, type PrivateDay, type PublicDay, type ReplayDay, type Seat, type ShoeId, type View } from '@trust-no-sole/engine';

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
  5: 'Spy on the same person twice.',
  6: 'Suspect the same person as at least two others.',
  7: 'Have someone spy on you on a day you stayed.',
  8: 'Slip away on a Fast day.',
};
/** On Your shoe, while a game is in progress. */
export const KEEPS_OLD = 'Your current game keeps your old name and shoe.';
export const errandTask = (errand: ErrandId) => ERRANDS[errand];
export const NEXT_MILE = 'Your next Fast day costs 1 energy instead of 2.';
export const FINISH_ERRAND = 'Finish by day 4 and your next Fast day costs 1 energy instead of 2.';
const either = (names: readonly string[]) => list(names).replace(/ and (?=[^ ]*$)/, ' or ');
/** How far along it is: the first part in bold, then the rest. Only for inside a cover. */
export function errandStatus({ errand, status, daysLeft, chances, soFar }: ErrandView, { free, energy }: { free: boolean; energy: number | null }, players: readonly Player[]): [string, string] {
  const name = (seat: Seat) => players[seat]!.name;
  const days = `${plural(daysLeft, 'day')} left.`;
  switch (status) {
    case 'used':
      return ['Done.', 'You used your reward.'];
    case 'done':
      return ['Done.', free ? NEXT_MILE : energy === 0 ? "You have no energy left, so you can't use your reward." : ''];
    case 'missed':
      return ['Not finished.', 'Time is up. It costs you nothing.'];
    case 'blocked':
      return ["This can't be finished now.", ''];
  }
  if (errand === 4) {
    const again = either(soFar.map(({ who }) => name(who)));
    return [`${soFar.length} of 3 nights done.`, !again ? `${plural(chances, 'night')} left.` : chances === 1 ? `Tonight is the last. Don't pick ${again} again.` : `Tonight, don't pick ${again} again.`];
  }
  if (errand === 5) {
    const spied = [...new Set(soFar.map(({ day }) => day))].map((day) => `${list(soFar.filter((one) => one.day === day).map(({ who }) => name(who)))} on day ${day}`);
    return [`${spied.length ? 1 : 0} of 2.`, `${spied.length ? `You spied on ${list(spied)}. ` : ''}${days}`];
  }
  return ['Not done yet.', errand === 3 ? `${plural(chances, 'morning')} left.` : errand === 6 ? `${plural(chances, 'night')} left.` : days];
}
/** The reward, on the finished errand's page. `last` is when only tomorrow is left. */
export const errandReward = ({ free, last }: { free: boolean; last: boolean }) =>
  !free ? "A cheaper Fast day. But you have no energy left, so you can't use it in this game." : `${NEXT_MILE}${last ? ' Tomorrow is your last chance to use it.' : ''}`;
/** At the end of a green button. */
export const trackerWords = (tracker: 'open' | 'done' | 'up', daysLeft: number): [string, string] =>
  tracker === 'open' ? ['Errands', `${plural(daysLeft, 'day')} left`] : ['Errand', tracker === 'done' ? 'Done' : 'Time is up'];

export const ROLE = {
  title: 'You are innocent',
  onSole: 'Reach Rome. Find the mole.',
  goal: 'Reach Rome together, or name the mole. Either wins.',
  moleCan: 'What the mole can do',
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
/** An innocent only reads these, the same on every day. */
export const ROWS: readonly { name: string; what: string; left: string }[] = [
  { name: 'No sabotage', what: 'The mole does nothing today', left: '' },
  { name: 'Sabotage', what: 'Destroys half the day, or all of it if the mole went Fast', left: '3 a trip' },
  { name: 'Sabotage + False Trail', what: 'Someone else looks as if they slipped away', left: '1 a trip' },
  { name: 'Sabotage + Cover Story', what: 'The mole looks as if they stayed', left: '1 a trip' },
];

/* ---------- a day ---------- */

/** The names people read. The rules and saved games still say EASY, GOAL and EXTRA. */
export const PACES = [
  { pace: EASY, name: 'Slow' },
  { pace: GOAL, name: 'Steady' },
  { pace: EXTRA, name: 'Fast' },
] as const;
const paceName = (pace: number) => PACES.find((one) => one.pace === pace)!.name;
export const PACE_LEAD = "How far you'll move the group today.";
/** After it, in bold. */
export const PACE_HALVES = 'Spying on the next page halves it.';
/** What slipping away gives you at this pace, on Your turn. */
export const spyOn = (pace: number) => (pace === EASY ? 'No spying' : `Spy on ${pace === EXTRA ? '2 players' : '1 player'}`);
/** The same on the pace's card. */
export const spying = (pace: number) => (pace === EXTRA ? 'Spy on up to 2 players' : spyOn(pace));
export const ERRAND_REWARD = 'Errand reward';
const kilometres = (balance: Balance, players: number, pace: number, move: Move) => `${kmAdded(balance, players, pace, move)} kilometres`;
/** A card on Choose a pace, for a screen reader. `reward` is an errand's, ready to use. */
export const paceSpoken = (pace: number, balance: Balance, players: number, reward = false) =>
  `${paceName(pace)}, ${kilometres(balance, players, pace, 'stay')}, ${costOf(pace, reward)} energy${reward && pace === EXTRA ? `, ${ERRAND_REWARD.toLowerCase()}` : ''}. ${spying(pace)}.`;
/** In How to play. */
export function paceWorth(pace: number, balance: Balance, players: number) {
  const [stay, slip] = [kmAdded(balance, players, pace, 'stay'), kmAdded(balance, players, pace, 'slip')];
  if (pace === EASY) return `You move the group ${stay} km. You can't spy on anyone`;
  return `You move the group ${stay} km, or ${slip} if you spy on ${pace === EXTRA ? 'two players' : 'someone'}`;
}

export function energyLine(energy: number, day: number, { days }: Balance) {
  if (!energy) return 'No energy left';
  return `${energy} energy for today${day < days ? ` and ${plural(days - day, 'more day')}` : ', the last day'}`;
}
/** The box under the paces, or null. It only says what a different pace can change. */
export function energyBox(energy: number, day: number, pace: number, balance: Balance, reward = false): string | null {
  const { left, daysAfter, easyDays, wasted } = energyAfter(balance, energy, day, pace, reward)!;
  if (wasted) {
    const fastest = costOf(EXTRA, reward) <= energy ? EXTRA : GOAL;
    return pace < fastest ? `You have energy to spare, so you can go ${paceName(fastest)}.` : null;
  }
  // Nothing is slower than Slow.
  if (!easyDays || pace === EASY) return null;
  if (left) return `You'll only have energy to spy on ${left} of the next ${daysAfter} days.`;
  return daysAfter === 1 ? "You won't have energy to spy tomorrow." : `You won't have energy to spy on any of the next ${daysAfter} days.`;
}
/** The longest the box can say. Its space is kept, so nothing moves when it comes and goes. */
export const LONGEST_BOX = "You won't have energy to spy on any of the next 3 days.";
export const notEnough = (energy: number) => (energy ? `You have ${energy} energy left.` : 'You have no energy left.');

export function moveLine(move: Move, pace: number, balance: Balance, players: number) {
  const km = `${kmAdded(balance, players, pace, move)} km today.`;
  if (move === 'stay') return `Travel with the group. You move it ${km}`;
  return `Pick ${pace === EXTRA ? '1 or 2 players' : '1 player'} to spy on. You'll find out if they slipped away too. You move the group ${km}`;
}
export const MOLE_MUST = 'The mole must slip away to blow up the bridge.';
/** The two big buttons on Your turn, for a screen reader. */
export const moveSpoken = (move: Move, pace: number, balance: Balance, players: number) => `${move === 'stay' ? 'Stay with the group' : `Slip away. ${spyOn(pace)}`}, ${kilometres(balance, players, pace, move)}.`;

/* ---------- the Headline ---------- */

export const TRAVELLED = 'travelled today';
/** Under or after the distance left, everywhere. */
export const LEFT_TO_ROME = 'left to Rome';
export const toRome = (left: number) => (left ? `${thousands(left)} km ${LEFT_TO_ROME}` : "You're in Rome");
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

/** In the orange box after a sabotage. The number is the true one, and everyone is told it. */
export const whoDid = (slippedAway: number) => (slippedAway > 1 ? `One of the ${slippedAway} who slipped away did it` : 'The only player who slipped away did it');

const sawLine = (name: string, saw: Move) => `${name} ${saw === 'slip' ? 'slipped away' : 'stayed'}`;
/** Without a sabotage there was no trick either, so what you saw is true. */
const noSabotage = (name: string, saw: Move) => `There was no sabotage, so ${saw === 'slip' ? "this doesn't tell you much" : `${name} could still be the mole`}.`;
const suspicion = (name: string, saw: Move) => (saw === 'slip' ? `${name} could be the mole.` : `${name} probably isn't the mole.`);

/** What's inside "Only for you", in order. `big` lines are headings. The mole already knows who the mole is, so they aren't told what a result means. */
export function onlyForYou(mine: PrivateDay, today: PublicDay, players: readonly Player[], { last, mole }: { last: boolean; mole: boolean }): { big: boolean; text: string }[] {
  const lines = mine.saw.flatMap(({ who, saw }) => {
    const { name } = players[who]!;
    const means = today.sabotage === 'none' ? noSabotage(name, saw) : `So ${suspicion(name, saw)} The mole had to slip away today.`;
    return [{ big: true, text: sawLine(name, saw) }, ...(mole ? [] : [{ big: false, text: means }])];
  });
  if (mine.followed) lines.push({ big: true, text: 'Someone spied on you today' });
  if (mine.followed && mine.move === 'stay') lines.push({ big: false, text: "You stayed, so you didn't see anyone." });
  if (lines.length) return lines;
  return [{ big: true, text: 'You stayed' }, ...(last ? [] : [{ big: false, text: SPY_ONE_DAY }])];
}
export const SPY_ONE_DAY = 'Slip away one day to spy on someone.';

export type Clue = { who: Seat; title: string; text: string };
/** Everyone you spied on that day, and what it means. */
function dayClues({ day, saw: all }: PrivateDay, days: readonly PublicDay[], players: readonly Player[], mole: boolean): Clue[] {
  const { alibis, sabotage } = days.find((one) => one.day === day)!;
  const struck = sabotage !== 'none';
  return all.map(({ who, saw }) => {
    const { name } = players[who]!;
    // After a sabotage a trick may have changed what you saw.
    const lie = alibis[who] === saw ? '' : `${name} said the opposite, so that was ${struck ? 'probably ' : ''}a lie. `;
    return { who, title: sawLine(name, saw), text: mole ? '' : lie + (struck ? `The bridge blew up, so ${suspicion(name, saw)}` : noSabotage(name, saw)) };
  });
}

/** "What you know": everyone you spied on, the newest day first. It uses only what you saw and what everyone was told. The mole gets no meanings. */
export function clues(mine: readonly PrivateDay[], days: readonly PublicDay[], players: readonly Player[], mole: boolean): (Clue & { day: number })[] {
  return [...mine].reverse().flatMap((one) => dayClues(one, days, players, mole).map((clue) => ({ ...clue, day: one.day, title: `Day ${one.day}: ${clue.title}` })));
}

/* ---------- notes and the morning ---------- */

export const NO_DAYS = 'Your days will show here after each Headline.';
export const NOBODY_SEEN = "You didn't spy on anyone.";
const MOVED = { stay: 'Stayed', slip: 'Slipped away' };
/**
 * Your own days in Notes, the newest first. Only for inside a cover: it says what you really did.
 * "Someone" and "Nobody" are true even after a trick. Never add what they saw: a False Trail can change it, and you aren't told.
 */
export function myDays(mine: readonly PrivateDay[], days: readonly PublicDay[], players: readonly Player[], seat: Seat, mole: boolean) {
  return [...mine].reverse().map((one) => {
    const { day, move, followed } = one;
    const alibi = days.find((other) => other.day === day)!.alibis[seat]!;
    const lie = alibi !== move;
    const spied = followed ? 'Someone' : 'Nobody';
    const spoken = `Day ${day}. You ${MOVED[move].toLowerCase()}. You said you ${MOVED[alibi].toLowerCase()}${lie ? ', which was a lie' : ''}. ${spied} spied on you.`;
    return { day, did: MOVED[move], said: MOVED[alibi], lie, spied, spoken, seen: dayClues(one, days, players, mole) };
  });
}

export type Fact = { title: string; text: string; about?: string; spoken: string };
/** The three rows of "What really happened" in Notes. */
export function dayFacts({ slippedAway, lied, sabotage, lost }: PublicDay): [Fact, Fact, Fact] {
  const about = sabotage === 'none' ? undefined : slippedAway > 1 ? 'One is the mole' : "That's the mole";
  const loss = sabotage === 'none' ? 'None' : sabotage === 'hidden' ? 'Loss hidden until the vote' : `${thousands(lost!)} km lost`;
  return [
    { title: 'Slipped away', text: String(slippedAway), about, spoken: `${slippedAway || 'Nobody'} slipped away.${about ? ` ${about}.` : ''}` },
    { title: 'Lied', text: String(lied), spoken: `${lied || 'Nobody'} lied.` },
    { title: 'Sabotage', text: loss, spoken: sabotage === 'none' ? 'No sabotage.' : `Sabotage: ${loss}.` },
  ];
}
/** What someone told everyone that day. `you` is for your own row. */
export const saidLine = (alibi: Move, you = false) => `Said ${you ? 'you' : 'they'} ${alibi === 'slip' ? 'slipped away' : 'stayed'}`;

export const suspectYou = (n: number) => (n ? `${NUMBERS[n]} player${n === 1 ? ' suspects' : 's suspect'} you.` : 'Nobody suspects you. Yet.');

/** The map that opens a new day: where the group was, where it is now, and the line under the distance. It takes only what everyone was told. */
export function newDay({ day, balance, days, left: to }: Pick<View, 'day' | 'balance' | 'left'> & { days: readonly Pick<PublicDay, 'left'>[] }) {
  const from = days.at(-2)?.left ?? balance.rome;
  // Nothing is hidden any more once they're in Rome.
  const fog = day === balance.days && to > 0;
  const town = maps.road.findIndex(({ km }) => km < to);
  const line = !to ? "Name the mole too, and it's a perfect win" : fog ? 'Fog hides the road ahead' : from === to ? 'No closer than yesterday' : `Next town: ${maps.day.towns[town]!.name}`;
  return { title: dayTitle(day, balance), from, to, line, fog };
}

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

/** One day of the replay, in the approved sentences: the mole first, then who spied on whom, then who else lied. */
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
    if (follows.length) lines.push(`${name(seat)} spied on ${list(follows.map((one) => name(one.who)))}.`);
  });
  const liars = who((seat) => deeds[seat]!.lied && !(strike && seat === mole));
  if (liars.length) lines.push(`${list(liars)} lied.`);
  return { text: lines.join(' '), lie: deeds.some(({ lied }) => lied), fooled: fooled.length > 0 };
}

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
/** "Lena, sneaker". */
export const nameAndShoe = ({ name, shoe }: { name: string; shoe: ShoeId }) => `${name}, ${SHOES.find((one) => one.shoe === shoe)!.name.replace(/^.*, an? /, '')}`;
