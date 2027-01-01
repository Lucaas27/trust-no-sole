// Turns the three example games in GAMEPLAY.md, section 16, into data the engine can replay. Nothing is typed by hand.
// Run: node packages/engine/make.mjs. With --check it changes nothing and fails if data/ is out of date.
import { readFileSync, writeFileSync } from 'node:fs';

const file = new URL('data/examples.json', import.meta.url);
const section = readFileSync(new URL('../../GAMEPLAY.md', import.meta.url), 'utf8').split('\n## 16. Test data')[1];
const CAST = ['Bramble', 'Pip', 'Otto', 'Magda', 'Rufus', 'Juno', 'Stan', 'Duchess'];

const must = (text, pattern) => {
  const found = text.match(pattern);
  if (!found) throw new Error(`GAMEPLAY.md: no ${pattern} in "${text}"`);
  return found;
};

/** The rows of the first table after a heading, each as an object with the column names. */
function table(text, heading) {
  const lines = must(text, new RegExp(`\\*\\*${heading}[^\\n]*\\n([^]*)`))[1].split('\n');
  const start = lines.findIndex((line) => line.startsWith('|'));
  const end = lines.findIndex((line, i) => i > start && !line.startsWith('|'));
  const [names, , ...rows] = lines.slice(start, end).map((line) => line.slice(1, -1).split('|').map((cell) => cell.trim()));
  return rows.map((row) => Object.fromEntries(names.map((name, i) => [name, row[i]])));
}

function example(text) {
  const movement = table(text, 'Movement and errands');
  const names = movement.map((row) => row.Player.replace(' (mole)', ''));
  const seat = (name) => {
    if (!names.includes(name)) throw new Error(`GAMEPLAY.md: nobody is called "${name}"`);
    return names.indexOf(name);
  };
  const saw = (words) => ({ 'kept going': 'stay', stopped: 'slip', 'stopped too': 'slip' })[words] ?? must(words, /never/);
  const levels = movement.map((row) => row['Levels, days 1 to 5'].split(', '));
  const verdict = must(text, /Votes: (.*?)\. Named: \*\*(.*?)\*\*.*Journey: \*\*(.*?)\*\*\. Result: \*\*(.*?)\*\*/);
  const journey = must(verdict[3], /^(\d+) km short$|^Rome reached with (\d+) km to spare$/);
  const picks = table(text, 'Sole Suspects and votes');
  return {
    players: names.map((name) => ({ name, bot: CAST.includes(name) })),
    mole: movement.findIndex((row) => row.Player.endsWith(' (mole)')),
    errands: movement.map((row) => Number(row.Errand)),
    /** In tenths of a goal. */
    levels: levels.map((row) => row.map((level) => Math.round(parseFloat(level) * 10))),
    /** The days marked *: goal reached, then the errand's reward used for the extra mile. */
    free: levels.map((row) => row.flatMap((level, i) => (level.endsWith('*') ? [i + 1] : []))),
    turns: table(text, 'Turns').map((row) => ({
      day: Number(row.Day),
      seat: seat(row.Stopped),
      follows: row["Spies on, and what they're told"].split('; ').map((one) => one.split(': ')).map(([who, words]) => ({ who: seat(who), saw: saw(words) })),
      alibi: saw(must(row.Alibi, /^I (kept going|stopped)/)[1]),
      row: /False Trail/.test(row["Mole's action"]) ? 'falseTrail' : /Cover Story/.test(row["Mole's action"]) ? 'coverStory' : row["Mole's action"] === 'Sabotage' ? 'sabotage' : 'nothing',
      trail: /False Trail on /.test(row["Mole's action"]) ? seat(must(row["Mole's action"], /False Trail on (\w+)/)[1]) : null,
    })),
    suspects: [1, 2, 3, 4].map((night) => names.map((name) => seat(picks.find((row) => row.Player === name)[`Night ${night}`]))),
    votes: names.map((name) => seat(picks.find((row) => row.Player === name).Verdict)),
    claims: table(text, 'Table Talk claims').map((row) => {
      const [, speaker, target, day, about, words] = must(row.Claim, /^(\w+): "I spied on (\w+) on day (\d)\. (\w+) (kept going|stopped too)\."$/);
      if (about !== target) throw new Error('GAMEPLAY.md: a claim about two people');
      return { night: Number(must(row['Said after'], /^Day (\d)$/)[1]), seat: seat(speaker), day: Number(day), who: seat(target), saw: saw(words), stamp: { None: null, FOOLED: 'fooled', LIE: 'lie' }[row.Stamp] };
    }),
    expected: {
      days: table(text, 'Expected results').map((row) => ({
        covered: Number(row.Covered),
        slippedAway: Number(row.Stopped),
        lied: Number(row.Lied),
        lost: Number(row.Lost),
        left: Number(row['Left to Rome']),
        followed: row['Told "Someone spied on you"'].split(', ').map(seat).sort(),
      })),
      errandsDone: movement.map((row) => (row.Finished === 'No' ? null : Number(must(row.Finished, /^Day (\d)$/)[1]))),
      votes: names.map((name) => Number(verdict[1].match(new RegExp(`${name} (\\d)`))?.[1] ?? 0)),
      named: verdict[2].startsWith('nobody') ? null : seat(verdict[2]),
      /** Kilometres past Rome, or short of it if below nothing. */
      spare: journey[1] ? -Number(journey[1]) : Number(journey[2]),
      result: must(verdict[4], /^the mole wins$|^perfect win for the group$/)[0] === 'the mole wins' ? 'mole' : 'perfect',
    },
  };
}

const games = section.split(/\n#### Game \d test data\n/).slice(1).map(example);
if (games.length !== 3) throw new Error(`GAMEPLAY.md: ${games.length} example games, not 3`);
const text = `${JSON.stringify(games, null, 1)}\n`;

if (process.argv.includes('--check')) {
  if (readFileSync(file, 'utf8') !== text) {
    console.error("packages/engine/data doesn't match GAMEPLAY.md. Run node packages/engine/make.mjs");
    process.exit(1);
  }
} else writeFileSync(file, text);
