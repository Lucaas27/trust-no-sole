// How often each side wins a quick game. It measures and changes nothing.
// Run: node packages/engine/odds.mjs [games]
import { viewFor } from './src/index.ts';
import { playThrough } from './src/random-games.ts';

const games = Number(process.argv[2] ?? 20_000);
const percent = (n) => `${((100 * n) / games).toFixed(1)}%`;
for (const role of ['innocent', 'mole', 'surprise']) {
  for (const you of ['bot', 'chance']) {
    const count = { perfect: 0, rome: 0, named: 0, mole: 0, slipped: 0, lied: 0, strikes: 0 };
    for (let seed = 0; seed < games; seed++) {
      const { trip } = playThrough(seed, you, { role });
      const { days, ending } = viewFor(trip, 0);
      count[ending.result]++;
      for (const day of days) {
        count.slipped += day.slippedAway;
        count.lied += day.lied;
        count.strikes += day.sabotage === 'none' ? 0 : 1;
      }
    }
    console.log(`You: ${role}, playing ${you === 'bot' ? 'like a bot' : 'by chance'}`.padEnd(38),
      `group wins ${percent(games - count.mole)}, mole wins ${percent(count.mole)}, Rome reached ${percent(count.perfect + count.rome)}, mole named ${percent(count.perfect + count.named)}`,
      `| a day: ${(count.slipped / games / 5).toFixed(2)} slip away, ${(count.lied / games / 5).toFixed(2)} lie | ${(count.strikes / games).toFixed(2)} sabotages a game`);
  }
}
