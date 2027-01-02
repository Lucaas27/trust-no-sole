// The approved words that depend on the game. Most come from design/screens/screens.js, and words.test.ts compares them.
import { maps, roadFor } from '@trust-no-sole/art';
import { costOf, EASY, energyAfter, EXTRA, GOAL, kmAdded, oneVoteDecides, type Balance, type Ending, type ErrandId, type ErrandView, type Move, type Player, type PrivateDay, type PublicDay, type ReplayDay, type Seat, type ShoeId, type View, stampFor, type Said as Spoken } from '@trust-no-sole/engine';
import { claimed } from './talk.ts';

export const thousands = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, ',');
export const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? 's' : ''}`;
const NUMBERS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'];
/** "Otto, Pip and Magda" */
export const list = (names: readonly string[]) => (names.length < 2 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`);

export const dayTitle = (day: number, { days }: Balance) => (day === days ? 'Last day' : `Day ${day} of ${days}`);

/** Home's first row while a game is on. */
export const goOn = (day: number, balance: Balance, first = false) => `${first ? 'Tutorial' : 'Quick game'}, ${dayTitle(day, balance).toLowerCase()}`;

/** Home's row for starting a game, with one on or without. */
export const NEW_GAME = 'New game';
export const HOW_LONG = '10 to 15 minutes, no walking';
export const QUICK_GAME = 'Quick game';

export const WHICH_ROLE = { title: 'Which role?', start: 'Start' } as const;
export const ROLES = [
  { role: 'innocent', name: 'Innocent', about: 'Reach Rome or name the mole' },
  { role: 'mole', name: 'Mole', about: "Stop them, and don't get named" },
  { role: 'surprise', name: 'Surprise me', about: 'Anyone could be the mole, even you.' },
] as const;
/** Before a new game ends the one that's on. It says no more about it than Home does. */
export const askNew = (day: number, { days }: Pick<Balance, 'days'>) => ({ title: 'Start a new game?', message: `Your game on ${day === days ? 'the last day' : `day ${day}`} will end. You can't get it back.`, no: 'Cancel', yes: NEW_GAME });

/** The tutorial, which the code calls the first game: the question after Your shoe, finding it again in How to play, and what its last page says about the next one. */
export const CHOICE = { title: 'Is this your first game?', text: 'Learn by playing, with a guide to help you.', play: 'Play the tutorial', skip: 'Skip the tutorial', later: 'You can play it later from How to play.' } as const;
export const FIRST_ROW = { title: CHOICE.play, about: 'Learn by playing, with a guide' };
export const askFirst: typeof askNew = (day, balance) => ({ ...askNew(day, balance), title: 'Start the tutorial?', no: 'Keep playing', yes: 'Start' });
export const NEXT_TIME = "Next time the mole also has tricks. What you see when you spy won't always be true.";

/* ---------- your role ---------- */

/** GAMEPLAY.md, section 7. */
const ERRANDS: Record<ErrandId, string> = {
  1: 'Stop to spy, and say you kept going.',
  2: 'Keep going, and say you stopped.',
  3: 'Be the top suspect after one night. A tie counts.',
  4: 'Suspect a different player on each of the first three nights.',
  5: 'Spy on the same person twice.',
  6: 'Suspect the same person as at least two others.',
  7: 'Have someone spy on you on a day you keep going.',
  8: 'Stop to spy on a Fast day.',
};
/** On Your shoe, while a game is in progress. */
export const KEEPS_OLD = 'Your current game keeps your old name and shoe.';
export const errandTask = (errand: ErrandId) => ERRANDS[errand];
export const NEXT_MILE = 'Your next Fast day uses 1 sole instead of 2.';
const either = (names: readonly string[]) => list(names).replace(/ and (?=[^ ]*$)/, ' or ');
/** For errand 5, when you spied on someone on day 1: that doesn't count. */
export const BEFORE_ERRAND = 'Day 1 was before you got this errand.';
/** How far along it is: the first part in bold, then the rest. Only for inside a cover. */
export function errandStatus({ errand, status, daysLeft, chances, soFar }: ErrandView, { free, energy, days: past }: { free: boolean; energy: number | null; days: readonly Pick<PrivateDay, 'day' | 'saw'>[] }, players: readonly Player[]): [string, string] {
  const name = (seat: Seat) => players[seat]!.name;
  const days = `${plural(daysLeft, 'day')} left.`;
  switch (status) {
    case 'used':
      return ['Done.', 'You used your reward.'];
    case 'done':
      return ['Done.', free ? NEXT_MILE : energy === 0 ? "You have no soles left, so you can't use your reward." : ''];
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
    return [`${spied.length ? 1 : 0} of 2.`, `${spied.length ? `You spied on ${list(spied)}. ` : ''}${past.some(({ day, saw }) => day === 1 && saw.length) ? `${BEFORE_ERRAND} ` : ''}${days}`];
  }
  return ['Not done yet.', errand === 3 ? `${plural(chances, 'morning')} left.` : errand === 6 ? `${plural(chances, 'night')} left.` : days];
}
/** The reward, on the finished errand's page. `last` is when only tomorrow is left. */
export const errandReward = ({ free, last }: { free: boolean; last: boolean }) =>
  !free ? "A Fast day that uses only 1 sole. But you have no soles left, so you can't use it in this game." : `${NEXT_MILE}${last ? ' Tomorrow is your last chance to use it.' : ''}`;
/** At the end of a green button. */
export const trackerWords = (tracker: 'open' | 'done' | 'up', daysLeft: number): [string, string] =>
  tracker === 'open' ? ['Errands', `${plural(daysLeft, 'day')} left`] : ['Errand', tracker === 'done' ? 'Done' : 'Time is up'];

export const ROLE = {
  title: 'You are innocent',
  onSole: 'Reach Rome or name the mole.',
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
export const NO_SABOTAGE = 'No sabotage';
/** An innocent only reads these, the same on every day. */
export const ROWS: readonly { name: string; what: string; left: string }[] = [
  { name: NO_SABOTAGE, what: 'The mole does nothing today', left: '' },
  { name: 'Sabotage', what: "Blows up the bridge. The group loses most of the day's distance, or all of it if the mole went Fast", left: '3 uses' },
  { name: 'Sabotage + False Trail', what: 'Someone else looks as if they stopped', left: '1 use' },
  { name: 'Sabotage + Cover Story', what: 'The mole looks as if they kept going', left: '1 use' },
];

/* ---------- a day ---------- */

/** The names people read. The rules and saved games still say EASY, GOAL and EXTRA. */
export const PACES = [
  { pace: EASY, name: 'Slow' },
  { pace: GOAL, name: 'Steady' },
  { pace: EXTRA, name: 'Fast' },
] as const;
const paceName = (pace: number) => PACES.find((one) => one.pace === pace)!.name;
/** Above the distance on a pace's card, and before it on both buttons. */
export const YOU_ADD = 'You add';
/** What stopping gives you at this pace, on its card. */
export const spyingShort = (pace: number) => (pace === EASY ? 'No spying' : `Spy on ${pace === EXTRA ? 'up to 2' : '1'}`);
/** The same for a screen reader. */
export const spying = (pace: number) => (pace === EASY ? spyingShort(pace) : `${spyingShort(pace)} ${pace === EXTRA ? 'players' : 'player'}`);
export const ERRAND_REWARD = 'Errand reward';
/** The km you'd add. Everyone stays on a Slow day, whatever was chosen before. */
export const kmFor = (balance: Balance, players: number, pace: number, move: Move) => kmAdded(balance, players, pace, pace === EASY ? 'stay' : move);
/** What a choice gives the group, for a screen reader. On the screen it's "You add 80 km". */
const adds = (balance: Balance, players: number, pace: number, move: Move) => `adds ${kmFor(balance, players, pace, move)} kilometres`;
/** What you choose a pace with. The rules and saved games call it energy. */
const soles = (count: number) => `${count} ${count === 1 ? 'sole' : 'soles'}`;
/** What a pace costs, on its card. */
export const uses = (cost: number) => `Uses ${soles(cost)}`;
/** A pace's card, for a screen reader. Its distance follows what you'll do. `reward` is an errand's, ready to use. */
export const paceSpoken = (pace: number, balance: Balance, players: number, { move = 'stay', reward = false }: { move?: Move; reward?: boolean } = {}) =>
  `${paceName(pace)}, ${adds(balance, players, pace, move)}, uses ${soles(costOf(pace, reward))}${reward && pace === EXTRA ? `, ${ERRAND_REWARD.toLowerCase()}` : ''}. ${spying(pace)}.`;
/** In How to play. */
export function paceWorth(pace: number, balance: Balance, players: number) {
  const [stay, slip] = [kmAdded(balance, players, pace, 'stay'), kmAdded(balance, players, pace, 'slip')];
  if (pace === EASY) return `You move the group ${stay} km. You can't spy on anyone`;
  return `You move the group ${stay} km, or ${slip} if you spy${pace === EXTRA ? '' : ' on someone'}`;
}

/** Beside the soles: how many days they have to last, today included. */
export const energyLine = (energy: number, day: number, balance: Balance) => (!energy ? notEnough(0) : day < balance.days ? `Make ${soles(energy)} last ${plural(balance.days - day + 1, 'day')}.` : `${soles(energy)} for today.`);
/** The seven soles, for a screen reader. `cost` is null before a pace is chosen. */
export const soleSpoken = (energy: number, all: number, cost: number | null) => `${energy} of ${all} soles left.${cost === null ? '' : ` This pace uses ${cost}.`}`;
/** What takes the place of those words, or null. It only says what a different pace can change. */
export function energyBox(energy: number, day: number, pace: number, balance: Balance, reward = false): string | null {
  const { left, daysAfter, easyDays, wasted } = energyAfter(balance, energy, day, pace, reward)!;
  if (wasted) {
    const fastest = costOf(EXTRA, reward) <= energy ? EXTRA : GOAL;
    return pace < fastest ? `${energy === 1 ? 'A sole' : 'Soles'} to spare. You can go ${paceName(fastest)}.` : null;
  }
  // Nothing is slower than Slow.
  if (!easyDays || pace === EASY) return null;
  if (left) return `After this, only ${left} more ${left === 1 ? 'day' : 'days'} of spying.`;
  return daysAfter === 1 ? 'After this, no spying tomorrow.' : `After this, no spying for ${daysAfter} days.`;
}
export const notEnough = (energy: number) => (energy ? `You only have ${soles(energy)} left.` : 'You have no soles left.');
/** Everything a tap on a pace can put beside the soles today. Room is kept for the longest, so nothing moves when they change. */
export const besideSoles = (energy: number, day: number, balance: Balance, reward = false) => [
  ...PACES.flatMap(({ pace }) => (costOf(pace, reward) <= energy ? energyBox(energy, day, pace, balance, reward) ?? [] : notEnough(energy))),
];

/** The day's first question. */
export const HOW_FAR = 'How far will you go today?';
/** The second, and what stopping does. */
export const STOP_AT_ALL = { ask: 'Will you stop to spy?', why: 'Stop, and see if someone stopped too.' };
/** The third: at Steady, then at Fast. */
export const SPY_ON = ['Who will you spy on?', 'Spy on one or two players'] as const;
/** With no soles left. */
export const youGoSlow = (km: number) => `Today you go Slow and add ${km} km.`;
/** On a Slow day, in place of what there is to choose. */
export const YOU_STAY = { bold: "On a Slow day there's no time to stop.", text: 'Everyone is told that you kept going.' };
/** Going down a pace takes the second player away, further down the page than the tap. Only for a screen reader. */
export const nowSpying = (name: string) => `Now spying on ${name} only.`;
/** After the bar's own words, for a screen reader. */
export const planSpoken = (km: number) => `You plan to add ${km} kilometres today.`;
/** Keep going and Stop to spy, for a screen reader, with whoever is picked. */
export const moveSpoken = (move: Move, pace: number, balance: Balance, players: number, names: string[] = []) =>
  `${move === 'stay' ? 'Keep going' : names.length ? `Stop to spy on ${list(names)}` : 'Stop to spy'}, ${adds(balance, players, pace, move)}.`;

/** What a page's main button is waiting for: the first four on a day's page, then Sole Suspect and the Verdict, then Name and shoe. */
export const ASKS = { far: 'Choose how far you go.', do: "Choose what you'll do.", who: 'Pick a player to spy on.', say: "Choose what you'll tell everyone.", pick: 'Pick one player.', name: 'Enter your name.', talk: 'Pick what to say.' } as const;

/* ---------- the Headline ---------- */

/** Beside what the day came to. */
export const CLOSER = 'closer today';
/** Under or after the distance left, everywhere. */
export const LEFT_TO_ROME = 'left to Rome';
export const inRome = "You're in Rome";
export const toRome = (left: number) => (left ? `${thousands(left)} km ${LEFT_TO_ROME}` : inRome);
export function alibiGroups(alibis: readonly Move[]): { title: string; seats: Seat[] }[] {
  const said = (move: Move) => alibis.flatMap((one, seat) => (one === move ? [seat] : []));
  const group = (move: Move, what: string) => {
    const seats = said(move);
    const who = seats.length === alibis.length ? `All ${NUMBERS[seats.length]!.toLowerCase()} say` : `${NUMBERS[seats.length]} say${seats.length === 1 ? 's' : ''}`;
    return { title: `${who} they ${what}`, seats };
  };
  return [group('stay', 'kept going'), group('slip', 'stopped')].filter(({ seats }) => seats.length);
}

/** In the orange box after a sabotage. The number is the true one, and everyone is told it. */
export const whoDid = (slippedAway: number) => (slippedAway > 1 ? `One stopped to do it, the other ${slippedAway > 2 ? `${slippedAway - 1} ` : ''}to spy` : 'The only player who stopped did it');

/* ---------- the morning ---------- */

/** What someone told everyone that day. `you` is for your own row. */
export const saidLine = (alibi: Move, you = false) => `Said ${you ? 'you' : 'they'} ${alibi === 'slip' ? 'stopped' : 'kept going'}`;

export const suspectYou = (n: number) => (n ? `${NUMBERS[n]} player${n === 1 ? ' suspects' : 's suspect'} you.` : 'Nobody suspects you. Yet.');

/** Day 1 opens at the start, with where the trip is going. The same words for every role: it's "the mole", never "you". */
const GOAL_OF_TRIP = 'Reach Rome together';
const MOLE_WANTS = 'The mole wants the trip to fail';

/** What any map says about the road ahead. */
export const PERFECT_NEXT = "Name the mole too, and it's a perfect win";
export const FOG_AHEAD = 'Fog hides the road ahead';
export const nextTown = (left: number, rome: number) => `Next town: ${maps.day.towns[roadFor(rome).findIndex(({ km }) => km < left)]!.name}`;

/** The map that opens a new day: where the group was, where it is now, and the words around the distance. `first` is day 1, before anyone has moved. It takes only what everyone was told. */
export function newDay({ day, balance, days, left: to }: Pick<View, 'day' | 'balance' | 'left'> & { days: readonly Pick<PublicDay, 'left'>[] }) {
  if (day === 1) return { title: GOAL_OF_TRIP, from: to, to, under: `in ${plural(balance.days, 'day')}`, line: MOLE_WANTS, fog: false, first: true };
  const from = days.at(-2)?.left ?? balance.rome;
  // Nothing is hidden any more once they're in Rome.
  const fog = day === balance.days && to > 0;
  const line = !to ? PERFECT_NEXT : fog ? FOG_AHEAD : from === to ? 'No closer than yesterday' : nextTown(to, balance.rome);
  return { title: dayTitle(day, balance), from, to, under: LEFT_TO_ROME, line, fog, first: false };
}

/* ---------- the vote ---------- */

/** Under the Verdict's title. One line for both roles: two different lines would give the role away. */
export const verdictAbout = (view: Pick<View, 'balance' | 'players'>) =>
  oneVoteDecides(view) ? "If you're innocent, your vote decides. If you're the mole, the most votes decide." : 'Whoever gets the most votes is named. A tie names nobody.';

/** How to play as it was, for a game saved when the most votes still decided: today's line, then the line from before. */
export const BEFORE_ONE_VOTE: Readonly<Record<string, string>> = {
  "On day 5, there's a vote on who the mole is.": 'On day 5, everyone votes on who the mole is.',
  "On day 5 there's a vote on who the mole is. If you're innocent, only your vote counts. If you're the mole, everyone votes, and the player with the most votes is **named**.": 'On day 5 everyone votes, the mole too. The player with the most votes is **named** as the mole.',
  'When everyone votes, a tie names nobody.': "If there's a tie, nobody is named.",
};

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

/** A sentence in parts. Whoever it's about is bold, and so are you. */
export type Said = { text: string; bold?: boolean }[];
/** "you and Duchess" */
const people = (seats: readonly Seat[], players: readonly Player[], you: Seat): Said =>
  seats.flatMap((seat, i) => {
    const one = seat === you ? { text: 'you', bold: true } : { text: players[seat]!.name };
    return i ? [{ text: i === seats.length - 1 ? ' and ' : ', ' }, one] : [one];
  });
/** The page for what the mole took on the last day, which nothing said until the vote. */
export const lossWords = (lost: number, of: number) => ({
  title: 'The last day',
  took: 'The mole took',
  much: `${lost === of ? 'All ' : ''}${thousands(lost)} km`,
  counts: `${lost === of ? 'None' : `Only ${thousands(of - lost)}`} of today's ${thousands(of)}\u00a0km ${lost === of ? 'counts' : 'count'}.`,
});

/** Only true on a day when nobody stopped or lied. */
export const EVERYONE_STAYED = 'Everyone kept going. Nobody lied.';

/** One day of "What really happened": the sabotage, its trick, then a line for everyone who stopped or lied. `lie` is what they said, when it was a lie. */
export function replayDay({ day, strike, players: deeds }: ReplayDay, { covered, lost }: Pick<PublicDay, 'covered' | 'lost'>, players: readonly Player[], you: Seat, mole: Seat, said: readonly Spoken[] = [], replay: readonly ReplayDay[] = []) {
  const name = (seat: Seat) => (seat === you ? 'you' : players[seat]!.name);
  const Name = (seat: Seat) => (seat === you ? 'You' : players[seat]!.name);
  const lines = deeds.flatMap(({ move, alibi, lied, follows }, seat): { seat: Seat; said: Said; lie: string | null }[] => {
    // Claims at Table Talk about this day that weren't true. Being fooled by a trick isn't a lie.
    const claims = [...new Set(said.flatMap(({ seat: by, line }) => (by === seat && line.type === 'claim' && line.day === day && stampFor(replay, { seat, ...line }) === 'lie' ? [`Said ${seat === you ? 'you' : 'they'} ${claimed(name(line.who), line.saw)}`] : [])))];
    if (move === 'stay' && !lied && !claims.length) return [];
    const did = move === 'stay' ? [{ text: ' kept going' }] : [{ text: ' spied on ' }, ...people(follows.map(({ who }) => who), players, you)];
    const lie = [...(lied ? [saidLine(alibi, seat === you)] : []), ...claims].join('. ');
    return [{ seat, said: [{ text: Name(seat), bold: true }, ...did], lie: lie || null }];
  });
  const trick = () => {
    // A False Trail on nobody changes nothing.
    const falseTrail = strike?.row === 'falseTrail';
    const target = falseTrail ? strike.trail : strike?.row === 'coverStory' ? mole : null;
    if (target === null) return null;
    const fooled = deeds.flatMap(({ follows }, seat) => (follows.some((one) => one.fooled) ? [name(seat)] : []));
    return { name: falseTrail ? 'False Trail:' : 'Cover Story:', text: `made it look as if ${name(target)} ${falseTrail ? 'stopped' : 'kept going'}. It fooled ${list(fooled) || 'nobody'}.` };
  };
  return {
    title: `Day ${day}`,
    loss: strike && `${lost === covered ? 'All' : `${thousands(lost!)} of`} ${thousands(covered!)} km lost`,
    blew: strike && `${Name(mole)} blew up the bridge`,
    trick: trick(),
    lines,
  };
}

/** On the unmasking when only your vote counted. Null if you had none. */
export function yourVote({ counts }: Pick<Ending, 'counts'>, players: readonly Player[]): { seat: Seat; said: Said } | null {
  const [seat] = ranked(counts);
  return seat === undefined ? null : { seat, said: [{ text: 'You voted for ' }, { text: players[seat]!.name, bold: true }] };
}
/** Above the votes in What really happened. */
export const votesTitle = ({ oneVote }: Pick<Ending, 'oneVote'>) => (oneVote ? 'Your vote' : 'Who voted for whom');
/** "You and Magda voted for Duchess", the most votes first. */
export const replayVotes = ({ votes, counts, mole }: Pick<Ending, 'votes' | 'counts' | 'mole'>, players: readonly Player[], you: Seat) =>
  ranked(counts).map((seat) => {
    const who = list(votes.flatMap((one, from) => (one === seat ? [from === you ? 'you' : players[from]!.name] : []))).replace(/^you\b/, 'You');
    return { seat, said: [{ text: `${who} voted for ` }, { text: seat === you ? 'you' : players[seat]!.name, bold: true }, ...(seat === mole ? [{ text: ', the mole' }] : [])] as Said };
  });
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
