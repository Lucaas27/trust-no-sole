// Every word of the practice mystery. A sentence that depends on the path is a function, so the tests read what the screens show.
import { mix, randomFrom, type ShoeId } from '@trust-no-sole/engine';

import { candidates, counts, saidKept, SEATS, sightings, spiedBy, stopped, suspectsOf, type Day, type Practice, type Seat } from '../game/practice.ts';
import { SHOES } from './words.ts';

export const PRACTICE = {
  title: 'Practice mystery',
  about: 'Find the mole in two days',
  resume: 'Carry on where you left off',
  leave: 'Leave practice',
  skip: 'Skip practice',
  next: 'Continue',
  close: 'Close',
  you: 'You',
  theMole: 'The mole',
  onlyYou: 'Only you saw this',
  opinions: 'Opinions aren’t proof',
  meet: { title: 'One of us is the mole', notMe: 'It’s not me!', go: 'Let’s go', choose: 'Choose who to spy on' },
  spy: { one: 'Who will you spy on?', two: 'Spy on two', gift: 'Your practice gift', chooseOne: 'Choose who to spy on', chooseTwo: 'Choose two to spy on' },
  say: { ask: 'What will you tell them?', note: 'You stopped to spy. You can lie.', stopped: 'I stopped', kept: 'I kept going', choose: 'Choose what to say' },
  news: { first: 'The mole blew up the bridge', again: 'The mole struck again', stopped: 'stopped', lied: 'lied', onlyYou: 'Only you know', see: 'What did you see?' },
  saw: { mustStop: 'The mole has to stop to sabotage', spyOrSabotage: 'To spy? Or to sabotage?', today: 'Only you saw this', vote: 'Who is the mole?' },
  talk: { keptGoing: 'I kept going!', keep: 'Keep it private' },
  gift: { title: 'The mole slowed us down', without: 'Without the mole', here: 'We’re here', rome: 'Rome', two: 'Spy on two today', note: 'A practice gift. In the full game, an extra mile earns it.', choose: 'Choose two' },
  vote: { ask: 'Who is the mole?', choose: 'Choose who to accuse' },
  clues: { title: 'Your clues', saw: 'You saw', news: 'The news', said: 'They said', lie: 'Might be a lie', notMole: 'Not the mole', yesterday: 'Yesterday', today: 'Today' },
  reveal: { told: 'Told you!', happened: 'What happened', again: 'Play again', full: 'Full games last five days, and mole tricks can fake what you see.' },
} as const;

export const shoeOf = (p: Practice, seat: Seat): ShoeId => suspectsOf(p.you)[seat]!;
export const shoeName = (shoe: ShoeId) => SHOES.find((one) => one.shoe === shoe)!.name.split(',')[0]!;
export const nameOf = (p: Practice, seat: Seat) => shoeName(shoeOf(p, seat));

const and = (names: readonly string[]) => names.join(' and ');
export const spyButton = (names: readonly string[]) => `Spy on ${and(names)}`;
export const sayButton = (kept: boolean) => `Say “${kept ? PRACTICE.say.kept : PRACTICE.say.stopped}”`;
export const accuseButton = (name: string) => `Accuse ${name}`;
/** What a screen reader hears: a space that only keeps words together on the screen is read as any other. */
export const says = (name: string, line: string) => `${name} says: ${line.replace(/\u00A0/g, ' ')}`;

// On the road.
export function roadLines(p: Practice): { seat: Seat; line: string }[] {
  const lines: Record<ShoeId, string> = {
    pip: 'I didn’t do it! …Do what?',
    magda: `I know something about ${nameOf(p, p.deal.rumour)}.`,
    stan: 'I’ll say one thing. No.',
    juno: 'I stop whenever I like.',
    bramble: 'I’ve already picked my suspect.',
    otto: 'I trust all of you!',
    duchess: 'Ask me nothing.',
    rufus: 'I’ll be honest. My laces hurt.',
  };
  return p.deal.road.map((seat) => ({ seat, line: lines[shoeOf(p, seat)] }));
}

/** What you saw yesterday. */
export function sawYesterday(p: Practice) {
  const seen = stopped(p, p.one!, 'yesterday');
  return { stopped: seen, title: `${nameOf(p, p.one!)} ${seen ? 'stopped' : 'kept going'}`, about: seen ? PRACTICE.saw.spyOrSabotage : PRACTICE.saw.mustStop };
}
export const sawLine = (name: string, seen: boolean) => `${name} ${seen ? 'stopped' : 'kept going'}`;

// Table Talk.
export const talkOpening = (p: Practice) => [
  { seat: p.deal.talk[0], line: PRACTICE.talk.keptGoing },
  { seat: p.deal.talk[1], line: `I think it’s ${nameOf(p, p.deal.talk[0])}.` },
];
export const shareButton = (p: Practice) => `Say ${nameOf(p, p.one!)} ${stopped(p, p.one!, 'yesterday') ? 'stopped' : 'kept going'}`;

const OPINION: Record<ShoeId, (x: string) => string> = {
  bramble: (x) => `I knew it was ${x}.`,
  pip: (x) => `It’s ${x}! Or is it?`,
  otto: (x) => `${x}? I can’t believe it.`,
  magda: (x) => `I heard it was ${x}.`,
  rufus: (x) => `I think ${x} did it.`,
  juno: (x) => `It’s ${x}. Obviously.`,
  stan: (x) => `I’d watch ${x}.`,
  duchess: (x) => `${x}, naturally.`,
};

export type Mood = 'shocked' | 'suspicious' | 'laughing' | 'nervous' | 'innocent' | 'neutral';
/** `kind` is what the row is for. Its face goes by the kind alone, so it says nothing about the mole. */
export type Reply = { seat: Seat; kind: 'denial' | 'admits' | 'thanks' | 'opinion' | 'proof' | 'how' | 'asks'; line: string; mood: Mood };
const MOOD: Record<Reply['kind'], Mood> = { denial: 'shocked', admits: 'nervous', thanks: 'laughing', opinion: 'suspicious', proof: 'neutral', how: 'suspicious', asks: 'laughing' };

/** What the one who admits stopping says they saw. It is true. */
function admittedSight(p: Practice) {
  const target = spiedBy(p, p.deal.admits);
  return `I saw ${nameOf(p, target)} ${stopped(p, target, 'yesterday') ? 'stop' : 'keep going'}.`;
}

/** The three answers once you have told them what you saw, or kept it to yourself. Three different shoes. */
export function replies(p: Practice): Reply[] {
  const random = randomFrom(mix(p.seed, 1));
  const seen = p.one!;
  const admits = p.deal.admits;
  // The second to speak has named the first already, so the opinions and the doubting are left to others.
  const second = p.deal.talk[1];
  const taken: Seat[] = [admits];
  const reply = (seat: Seat, kind: Reply['kind'], line: string): Reply => ({ seat, kind, line, mood: MOOD[kind] });
  const someone = (not: readonly Seat[] = []) => {
    const seat = random.pick(SEATS.filter((one) => !taken.includes(one) && !not.includes(one)));
    taken.push(seat);
    return seat;
  };
  const opinion = (about: Seat, not: readonly Seat[] = []) => {
    const seat = someone([about, second, ...not]);
    return reply(seat, 'opinion', OPINION[shoeOf(p, seat)](nameOf(p, about)));
  };
  const admission = () => reply(admits, 'admits', `I stopped too! ${admittedSight(p)}`);

  if (!p.share) {
    const magda = SEATS.find((seat) => shoeOf(p, seat) === 'magda' && seat !== admits);
    const asker = magda ?? someone();
    taken.push(asker);
    const ask = reply(asker, 'asks', p.lie1 ? 'Three of us stopped. Who?' : magda === undefined ? 'What did you see?' : 'Ooh, a secret! Who was it?');
    return [ask, opinion(admits), reply(admits, 'admits', 'I did stop. I’m not the mole!')];
  }

  const truly = stopped(p, seen, 'yesterday');
  const how = (): Reply => reply(someone([seen]), 'how', 'How do you know? You said you kept going.');
  if (truly && seen === admits) {
    const own = reply(seen, 'admits', `All right, I stopped. ${admittedSight(p)}`);
    const heard = p.lie1 ? how() : opinion(seen);
    const doubt = reply(someone([seen, second]), 'proof', 'Stopping isn’t proof.');
    return p.lie1 ? [heard, own, doubt] : [own, heard, doubt];
  }
  taken.push(seen);
  const own = truly ? reply(seen, 'denial', 'That’s not true!') : reply(seen, 'thanks', 'Thank you! I\u00A0did.');
  if (p.lie1) return [how(), own, admission()];
  const about = truly ? seen : random.pick(SEATS.filter((seat) => seat !== seen));
  return [own, opinion(about), admission()];
}

// The news.
export const counted = (stopped: number, lied: number) => `${stopped} stopped, ${lied} lied`;

// Your clues.
export function clueRows(p: Practice) {
  return sightings(p).map((one) => ({ ...one, line: `${sawLine(nameOf(p, one.seat), one.stopped)} ${one.day}`, cleared: !one.stopped }));
}
export const newsRows = (p: Practice) => (['yesterday', 'today'] as const).map((day: Day) => {
  const n = counts(p, day);
  return { day: PRACTICE.clues[day], counted: counted(n.stopped, n.lied) };
});
/** What was claimed by the one who admitted stopping. */
export const claim = (p: Practice) => ({ seat: p.deal.admits, line: p.share ? `“I stopped. ${admittedSight(p)}”` : '“I did stop. I’m not the mole!”' });

// The reveal. It never claims more than your own sightings, the news and what was admitted can show. The first that fits is used.
export function verdict(p: Practice) {
  const { mole, admits } = p.deal;
  const vote = p.vote!;
  const [m, y] = [nameOf(p, mole), nameOf(p, vote)];
  const right = vote === mole;
  const seen = (seat: Seat, day: Day) => sightings(p).find((one) => one.seat === seat && one.day === day);
  const left = candidates(p).length;
  const guess = `Your clues left ${left} suspects.`;
  const note = right
    ? seen(mole, 'today') ? `Only you and ${m} stopped today.`
      : seen(mole, 'yesterday') ? `You saw ${m} stop yesterday. A good clue, not proof.`
        : mole === admits ? `${m} admitted stopping. A good clue, not proof.`
          : `Good guess. ${guess}`
    : seen(mole, 'today') ? `You saw ${m} stop today. That had to be the mole.`
      : sightings(p).some((one) => one.seat === vote && !one.stopped) ? `You saw ${y} keep going. The mole had to stop.`
        : seen(vote, 'yesterday') ? `You saw ${y} stop yesterday, but only to spy.`
          : vote === admits ? `${y} did stop yesterday, but only to spy.`
            : `It could have been ${y}. ${guess}`;
  const title = right ? `You caught ${m}!` : `${m} got away`;
  return { right, title, note, spoken: `${right ? 'Right' : 'Wrong'}. ${title}` };
}

export type Part = { who: Seat | 'you'; line: string };
/** What happened, both days: the mole, the other liar and you. */
export function happened(p: Practice): { yesterday: Part[]; today: Part[] } {
  const { mole, liar } = p.deal;
  const lied = (day: Day) => (saidKept(p, 'you', day) ? ', then lied' : '');
  const struck = 'Sabotaged, then lied';
  return {
    yesterday: [
      { who: mole, line: struck },
      { who: liar, line: `Spied on ${nameOf(p, spiedBy(p, liar))}, then lied` },
      { who: 'you', line: `You spied on ${nameOf(p, p.one!)}${lied('yesterday')}` },
    ],
    today: [
      { who: mole, line: struck },
      { who: 'you', line: `You spied on ${and(p.two!.map((seat) => nameOf(p, seat)))}${lied('today')}` },
    ],
  };
}
