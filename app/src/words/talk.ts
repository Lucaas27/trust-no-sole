// Table Talk's words. The engine says what a line means; here it gets its words and its face.
// One plain meaning first, then at most four words of character, and only for bots.
import type { Mood } from '@trust-no-sole/art';
import type { Line, Move, Said, Seat, ShoeId, View } from '@trust-no-sole/engine';

export const TALK = {
  title: 'Table Talk',
  empty: 'Nobody has anything to say tonight.',
  say: 'Say something',
  sayIt: 'Say it',
  who: 'Who is it about?',
  about: 'Everyone will hear it. It can be a lie.',
  you: 'You',
  spied: 'I spied on…',
  trick: "What's a False Trail?",
  ratherNot: "I'd rather not say.",
  beforeVote: 'Talk before you vote',
};
export const left = (n: number) => `${n} left`;
export const aboutName = (name: string) => `About ${name}`;
export const dayChoice = (day: number, today: number) => (day === today ? 'Today' : `Day ${day}`);
export const claimed = (name: string, saw: Move) => `saw ${name} ${saw === 'stay' ? 'keep going' : 'stop'}`;

/** What a character adds to a statement, and what they say instead of the plain answers. */
type Voice = { accuse?: string; trust?: string; stayed?: string; slipped?: string; notMe?: string; believe?: string; doubt?: string; agree?: string };
const VOICES: Record<ShoeId, Voice> = {
  bramble: { accuse: 'I always have.', trust: "That's settled.", notMe: 'Not me. Drop it.', doubt: "I won't, either." },
  pip: { accuse: 'Not me!', trust: 'Mostly.', stayed: 'Phew.', notMe: 'Not me! Ask anyone!', believe: 'Please be true.', doubt: 'Sorry!' },
  otto: { accuse: 'Sorry, {name}.', stayed: 'Good.', notMe: 'Not me. No hard feelings.', believe: 'Of course.', doubt: 'I wanted to.' },
  magda: { trust: "Don't tell.", slipped: '!', notMe: 'Me? Not me!', believe: 'For now.', doubt: 'Delicious.', agree: '!' },
  rufus: { accuse: 'Honestly.', trust: 'I mean it.', notMe: 'Not me. No sneaking.', believe: 'Fair enough.', doubt: "It doesn't add up." },
  juno: { accuse: 'Final answer.', trust: 'Today.', stayed: 'So dull.', notMe: 'Not me. Next!', believe: 'Moving on.', doubt: 'Nope.' },
  stan: {},
  duchess: { accuse: 'Obviously.', trust: 'Within reason.', stayed: 'Naturally.', notMe: 'Not me. Really, now.', believe: 'This once.', doubt: 'Nice try.' },
};
/** Magda follows Juno, only when Juno has just said the same. */
const AFTER_JUNO = 'Juno is right!';

type Table = Pick<View, 'players' | 'seat' | 'days' | 'day'>;
const add = (text: string, more: string | undefined) => (more ? `${text} ${more}` : text);
const when = (day: number, today: number) => (day === today ? 'today' : `on day ${day}`);

/** A question or a claim about one day. `seat` is who it's about, as the listener hears it. */
function words(line: Line, table: Table): string {
  const { players, seat: you, days, day: today } = table;
  const name = 'who' in line ? (line.who === you ? 'you' : players[line.who]!.name) : '';
  const Name = 'who' in line && line.who === you ? 'You' : name;
  switch (line.type) {
    case 'accuse': return `I think it's ${name}.`;
    case 'trust': return `I trust ${name}.`;
    case 'claim': return `I spied on ${name} ${when(line.day, today)}. ${Name} ${line.saw === 'stay' ? 'kept going' : 'stopped too'}.`;
    case 'ask': {
      const question = days[line.day - 1]!.alibis[line.who] === 'slip' ? 'who did you spy on' : 'did you really keep going';
      const rest = `${question} ${when(line.day, today)}?`;
      return line.who === you ? `${rest[0]!.toUpperCase()}${rest.slice(1)}` : `${name}, ${rest}`;
    }
    case 'errand': return `I ${line.move === 'slip' ? 'stopped' : 'kept going'}. It was my errand.`;
    case 'notTrue': return "That's not true.";
    case 'trick': return 'It was a False Trail.';
    case 'notMe': return 'Not me.';
    case 'stayed': return 'Yes, I kept going.';
    case 'whyAsk': return 'Why do you ask?';
    case 'ratherNot': return TALK.ratherNot;
    case 'believe': return 'I believe you.';
    case 'doubt': return "I don't believe you.";
    case 'agree': return 'I think you could be right.';
  }
}

/** What you can tap, as you'd say it. "I think it's you." goes back to whoever said it to you. */
export const answerWords = (line: Line, table: Table) => (line.type === 'accuse' ? "I think it's you." : words(line, table));
/** One of your own sentences. */
export const ownWords = words;

/** Line `i` of everything said, in its speaker's words. */
export function spokenLine(said: readonly Said[], i: number, table: Table): string {
  const { line, seat, to } = said[i]!;
  const { players, seat: you } = table;
  const back = line.type === 'accuse' && to !== null && said[to]!.seat === line.who;
  const text = back ? "I think it's you." : words(line, table);
  const { shoe, bot } = players[seat]!;
  if (!bot) return text;
  const voice = VOICES[shoe];
  switch (line.type) {
    case 'accuse': {
      if (back) return text;
      const before = said[i - 1];
      if (shoe === 'magda' && before && players[before.seat]!.shoe === 'juno' && before.line.type === 'accuse' && before.line.who === line.who) return add(text, AFTER_JUNO);
      return add(text, voice.accuse?.replace('{name}', line.who === you ? players[you]!.name : players[line.who]!.name));
    }
    case 'trust': return add(text, voice.trust);
    case 'claim': {
      const tail = line.saw === 'stay' ? voice.stayed : voice.slipped;
      return tail === '!' ? `${text.slice(0, -1)}!` : add(text, tail);
    }
    case 'notMe': return voice.notMe ?? text;
    case 'believe': return add(text, voice.believe);
    case 'doubt': return add(text, voice.doubt);
    case 'agree': return voice.agree ? `${text.slice(0, -1)}${voice.agree}` : text;
    default: return text;
  }
}

/** A face follows the meaning, never the speaker or their role. */
const MOODS: Record<Line['type'], Mood> = {
  accuse: 'suspicious', trust: 'neutral', claim: 'neutral', ask: 'suspicious', errand: 'innocent', notTrue: 'shocked', trick: 'shocked',
  notMe: 'nervous', stayed: 'innocent', whyAsk: 'suspicious', ratherNot: 'nervous', believe: 'smug', doubt: 'suspicious', agree: 'shocked',
};
export const moodOf = (line: Line): Mood => (line.type === 'claim' && line.saw === 'slip' ? 'shocked' : MOODS[line.type]);

/** What you can say about `who` and `day`, as the five sentences. */
export const statements = (who: Seat, day: number): Line[] => [
  { type: 'accuse', who },
  { type: 'trust', who },
  { type: 'claim', who, day, saw: 'stay' },
  { type: 'claim', who, day, saw: 'slip' },
  { type: 'ask', who, day },
];
