// How often each side wins a quick game, and what Table Talk changes. It measures and changes nothing.
// Run: node packages/engine/odds.mjs [games]
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';

import { viewFor } from './src/index.ts';
import { playThrough } from './src/random-games.ts';
import { suspicions } from './src/suspicion.ts';

/** The person's own suspicions, worked out the way a bot does it. */
const suspects = (view) => suspicions(view, 1 + view.light);
const top = (view) => suspects(view).reduce((most, one, who, all) => (one > all[most] ? who : most), view.seat ? 0 : 1);
const tonight = ({ said, day }) => said.filter(({ night, seat, to }) => night === day && seat === 0 && to === null);
const accuse = (who) => ({ line: { type: 'accuse', who }, to: null });
/** Someone picked by chance, the same all night. */
const anyone = ({ light, day }) => 1 + ((light >>> (3 * day)) % 5);

/** What they really saw and haven't said yet, the most telling first. */
function sightings({ days, you, said }) {
  const worth = ({ day, who, saw }) => (days[day - 1].sabotage === 'none' ? 0 : 2) + (saw === 'slip' ? 1 : 0) + (saw === 'slip' && days[day - 1].alibis[who] === 'stay' ? 1 : 0);
  return you.days
    .flatMap(({ day, saw }) => saw.map((one) => ({ type: 'claim', day, ...one })))
    .filter((one) => !said.some(({ seat, line }) => seat === 0 && line.type === 'claim' && line.day === one.day && line.who === one.who))
    .sort((a, b) => worth(b) - worth(a));
}
/** An honest answer. */
function honest(view) {
  const { to, lines, spied } = view.you.answer;
  const { line } = view.said[to];
  const has = (type) => lines.find((one) => one.type === type);
  if (spied !== null) {
    const saw = view.you.days[spied - 1].saw[0];
    return { to, line: saw ? { type: 'claim', day: spied, ...saw } : has('ratherNot') };
  }
  if (line.type === 'accuse') return { to, line: has('notMe') };
  const move = view.you.days[line.day - 1].move;
  if (line.type === 'ask') return { to, line: move === 'stay' ? has('stayed') : (has('errand') ?? has('whyAsk')) };
  return { to, line: move === line.saw ? (has('errand') ?? null) : has('notTrue') };
}

/** Slips away every day, spies on whoever they suspect most, and owns up to it. */
function spy(view) {
  const { energy } = view.you;
  const left = view.balance.days - view.day;
  const tenths = energy > left + 1 ? 20 : 10;
  const follow = [1, 2, 3, 4, 5].sort((a, b) => suspects(view)[b] - suspects(view)[a]).slice(0, tenths / 10);
  return [{ type: 'pace', seat: 0, tenths }, { type: 'turn', seat: 0, turn: { move: 'slip', follow, alibi: 'slip', row: 'nothing', trail: null, free: false } }, { type: 'done', seat: 0 }];
}

const PEOPLE = {
  'says nothing': {},
  'tells the truth': {
    says: (view) => {
      if (view.you.answer) {
        const said = honest(view);
        if (said.line) return said;
      }
      if (!view.you.sayLeft) return null;
      const [saw] = sightings(view);
      return saw ? { line: saw, to: null } : tonight(view).some(({ line }) => line.type === 'accuse') ? null : accuse(top(view));
    },
  },
  'says only what they saw': {
    says: (view) => {
      if (view.you.answer) {
        const said = honest(view);
        if (said.line) return said;
      }
      const [saw] = view.you.sayLeft ? sightings(view) : [];
      return saw ? { line: saw, to: null } : null;
    },
  },
  'spies daily, says nothing': { days: spy },
  'spies daily, says what they saw': { days: spy, says: (view) => PEOPLE['says only what they saw'].says(view) },
  'accuses at random': { says: (view) => (view.you.sayLeft && !tonight(view).length ? accuse(anyone(view)) : null), picks: anyone },
  'always names the same one': { says: (view) => (view.you.sayLeft ? accuse(1) : null), picks: () => 1 },
  // Not asked for by anybody, but the sort of trick a player would try.
  'lies about a favourite': {
    says: (view) => (view.you.sayLeft && tonight(view).length < view.day ? { line: tonight(view).length ? { type: 'claim', who: top(view), day: view.days.findLastIndex(({ sabotage }) => sabotage !== 'none') + 1 || view.day, saw: 'slip' } : { type: 'claim', who: top(view), day: view.day, saw: 'slip' }, to: null } : null),
  },
  'accuses who the bots accuse': {
    says: (view) => {
      const named = view.said.filter(({ night, line, seat }) => night === view.day && seat && line.type === 'accuse' && line.who).at(-1)?.line.who;
      return view.you.sayLeft && named && !tonight(view).length ? accuse(named) : null;
    },
  },
  'always blames an errand': {
    says: (view) => {
      const line = view.you.answer?.lines.find(({ type }) => type === 'errand' || type === 'notMe');
      return line ? { line, to: view.you.answer.to } : null;
    },
  },
};
/** Everything measured, each on its own so they can run side by side. */
const RUNS = [
  ...Object.keys(PEOPLE).flatMap((person) => [{ role: 'innocent', person, talk: false }, { role: 'innocent', person, talk: true }]).filter(({ person, talk }) => talk || PEOPLE[person].picks || !PEOPLE[person].says),
  { role: 'mole', person: 'says nothing', talk: false },
  { role: 'mole', person: 'says nothing', talk: true },
];

function measure({ role, person, talk }, from, to) {
  const count = { games: 0, perfect: 0, rome: 0, named: 0, mole: 0, you: 0, votedRight: 0, claims: 0, untrue: 0, untrueByMole: 0, liars: 0, moleLiars: 0, lines: 0, nights: 0 };
  for (let seed = from; seed < to; seed++) {
    const { trip } = playThrough(seed, 'bot', { role, talk, ...PEOPLE[person] });
    const { ending, said } = viewFor(trip, 0);
    count.games++;
    count[ending.result]++;
    if (ending.named === 0) count.you++;
    if (ending.votes[0] === ending.mole) count.votedRight++;
    const liars = new Set();
    for (const { seat, line } of said) {
      if (!seat) continue;
      count.lines++;
      if (line.type !== 'claim') continue;
      count.claims++;
      if (trip.history[line.day - 1].deeds[seat].follows.some(({ who, saw }) => who === line.who && saw === line.saw)) continue;
      count.untrue++;
      if (seat === trip.mole) count.untrueByMole++;
      liars.add(seat);
    }
    count.liars += liars.size;
    if (liars.has(trip.mole)) count.moleLiars++;
  }
  return count;
}

if (!isMainThread) {
  for (const [i, from, to] of workerData) parentPort.postMessage([i, measure(RUNS[i], from, to)]);
} else {
  const games = Number(process.argv[2] ?? 6000);

  const workers = 4;
  const totals = RUNS.map(() => ({}));
  await Promise.all(
    Array.from({ length: workers }, (_, n) => new Promise((done, fail) => {
      const jobs = RUNS.map((_, i) => [i, Math.floor((games * n) / workers), Math.floor((games * (n + 1)) / workers)]);
      const worker = new Worker(new URL(import.meta.url), { workerData: jobs, argv: process.argv.slice(2) });
      worker.on('message', ([i, count]) => {
        for (const [key, value] of Object.entries(count)) totals[i][key] = (totals[i][key] ?? 0) + value;
      });
      worker.on('error', fail);
      worker.on('exit', done);
    })),
  );
  const percent = (n, of) => `${((100 * n) / of).toFixed(1)}%`.padStart(6);
  console.log(`${games} games each\n${'You'.padEnd(36)}talk  mole named  group wins  Rome  you named  you vote right`);
  RUNS.forEach(({ role, person, talk }, i) => {
    const { perfect, named, rome, mole, you, votedRight } = totals[i];
    console.log(`${`${role}, ${person}`.padEnd(36)}${talk ? 'yes ' : 'no  '} ${percent(perfect + named, games)}      ${percent(games - mole, games)}    ${percent(perfect + rome, games)}  ${percent(you, games)}     ${percent(votedRight, games)}`);
  });
  const talked = totals[RUNS.findIndex(({ talk, role, person }) => talk && role === 'innocent' && person === 'says nothing')];
  console.log(`\nWhat bots said they saw: ${percent(talked.untrue, talked.claims)} untrue, and ${percent(talked.untrueByMole, talked.untrue)} of that came from the mole.`);
  console.log(`Bots that said something untrue: ${(talked.liars / games).toFixed(2)} a game. The mole was ${percent(talked.moleLiars, talked.liars)} of them.`);
}
