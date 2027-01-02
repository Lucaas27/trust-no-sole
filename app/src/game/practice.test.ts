// Every path of the practice mystery, judged by facts worked out here from first principles, not by the code under test.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { ShoeId } from '@trust-no-sole/engine';

import { SHOES } from '../words/words.ts';
import { claim, clueRows, says, happened, nameOf, newsRows, PRACTICE, replies, roadLines, sawYesterday, shareButton, shoeOf, talkOpening, verdict, type Reply } from '../words/practice.ts';
import { advance, candidates, counts, newPractice, readPractice, SEATS, type Deal, type Pair, type Practice, type Seat, type Step } from './practice.ts';

const PAIRS: Pair[] = SEATS.flatMap((a) => SEATS.filter((b) => b > a).map((b) => [a, b] as const));
const BOOLS = [false, true];
const base = newPractice('rufus', 1);
const names = SEATS.map((seat) => nameOf(base, seat));
const seatNamed = (name: string) => {
  const seat = names.indexOf(name);
  assert.ok(seat >= 0, `no suspect called ${name}`);
  return seat;
};

/** Facts of a play. Yesterday you, the mole and the other liar stop; today you and the mole. */
const went = { yesterday: (d: Deal, seat: Seat) => seat !== d.mole && seat !== d.liar, today: (d: Deal, seat: Seat) => seat !== d.mole };
const halted = (d: Deal, seat: Seat, day: 'yesterday' | 'today') => !went[day](d, seat);

/** Every possible mole and other liar, tried against the sightings. The news is the same for every pair, which the counts test shows. */
function possible(d: Deal, one: Seat, two: Pair): Seat[] {
  const left = new Set<Seat>();
  for (const mole of SEATS) {
    for (const liar of SEATS) {
      if (mole === liar) continue;
      const w = { ...d, mole, liar };
      if (halted(w, one, 'yesterday') === halted(d, one, 'yesterday') && two.every((seat) => halted(w, seat, 'today') === halted(d, seat, 'today'))) left.add(mole);
    }
  }
  return [...left].sort();
}

/** Every deal the seed could give: the mole, the other liar, which of them admits and whom each spied on. */
function* deals(road = base.deal.road): Generator<Deal> {
  for (const mole of SEATS) for (const liar of SEATS) {
    if (liar === mole) continue;
    for (const admits of [mole, liar]) for (const byMole of SEATS) for (const byLiar of SEATS) {
      if (byMole === mole || byLiar === liar) continue;
      const first = SEATS.find((seat) => seat !== admits)!;
      yield { mole, liar, admits, spied: [byMole, byLiar], road, rumour: 0, talk: [first, SEATS.find((seat) => seat !== first)!] };
    }
  }
}
const targetOf = (d: Deal, seat: Seat) => d.spied[seat === d.mole ? 0 : 1];

test('the news counts what was really done and said, and never who', () => {
  for (const deal of deals()) {
    for (const lie1 of BOOLS) for (const lie2 of BOOLS) {
      const p = { ...base, deal, lie1, lie2 };
      assert.deepEqual(counts(p, 'yesterday'), { stopped: 3, lied: 2 + Number(lie1) });
      assert.deepEqual(counts(p, 'today'), { stopped: 2, lied: 1 + Number(lie2) });
      assert.deepEqual(newsRows(p).map((row) => row.counted), [`3 stopped, ${2 + Number(lie1)} lied`, `2 stopped, ${1 + Number(lie2)} lied`]);
    }
  }
});

/** Checks one Table Talk, and gives how many paths it was. */
function checkTalk(p: Practice) {
  const d = p.deal;
  const P = p.one!;
  const D = d.admits;
  const [A] = d.talk;
  const rows = replies(p);
  assert.equal(rows.length, 3);
  // The second to speak has already named the first, so they give no other opinion and don't wave it away.
  for (const row of rows) if (row.kind === 'opinion' || row.kind === 'proof') assert.notEqual(row.seat, d.talk[1], row.line);
  assert.equal(new Set(rows.map((row) => row.seat)).size, 3, 'three different shoes');
  for (const row of rows) assert.ok(SEATS.includes(row.seat));
  const stoppedP = halted(d, P, 'yesterday');
  assert.equal(shareButton(p), `Say ${names[P]} ${stoppedP ? 'stopped' : 'kept going'}`);
  assert.deepEqual(talkOpening(p).map((one) => one.line), ['I kept going!', `I think it’s ${names[A]}.`]);
  const byKind = (kind: Reply['kind']) => rows.filter((row) => row.kind === kind);
  const sight = (line: string) => {
    const [, name, verb] = /I saw (\w+) (stop|keep going)\.$/.exec(line)!;
    const target = seatNamed(name!);
    assert.equal(target, targetOf(d, D), 'whom they really spied on');
    assert.equal(verb === 'stop', halted(d, target, 'yesterday'), 'and what they really saw');
  };
  // The one who admits speaks once, and only as listed.
  const own = rows.filter((row) => row.seat === D);
  assert.equal(own.length, 1);
  assert.equal(own[0]!.kind, 'admits');
  assert.ok(halted(d, D, 'yesterday'));
  for (const row of rows) {
    const opinion = [/^I knew it was (\w+)\.$/, /^It’s (\w+)! Or is it\?$/, /^(\w+)\? I can’t believe it\.$/, /^I heard it was (\w+)\.$/, /^I think (\w+) did it\.$/, /^It’s (\w+)\. Obviously\.$/, /^I’d watch (\w+)\.$/, /^(\w+), naturally\.$/].map((re) => re.exec(row.line)?.[1]).find(Boolean);
    assert.equal(opinion !== undefined, row.kind === 'opinion', row.line);
    if (opinion === undefined) continue;
    const about = seatNamed(opinion);
    assert.notEqual(about, row.seat, 'nobody gives an opinion about themself');
    // The voice is the speaker's.
    const voice: Partial<Record<ShoeId, string>> = { bramble: 'I knew', pip: 'Or is it', otto: 'believe', magda: 'I heard', rufus: 'did it', juno: 'Obviously', stan: 'I’d watch', duchess: 'naturally' };
    assert.ok(row.line.includes(voice[shoeOf(p, row.seat)]!), row.line);
    if (!p.share) assert.equal(about, D, 'about the one who then answers');
    else if (stoppedP) assert.equal(about, P);
    else assert.notEqual(about, P);
  }
  if (!p.share) {
    assert.deepEqual(rows.map((row) => row.kind), ['asks', 'opinion', 'admits']);
    const magda = SEATS.find((seat) => shoeOf(p, seat) === 'magda' && seat !== D);
    if (magda !== undefined) assert.equal(rows[0]!.seat, magda);
    // Three of us really did stop.
    assert.equal(rows[0]!.line, p.lie1 ? 'Three of us stopped. Who?' : magda === undefined ? 'What did you see?' : 'Ooh, a secret! Who was it?');
    assert.equal(rows[2]!.line, 'I did stop. I’m not the mole!');
    assert.equal(claim(p).line, '“I did stop. I’m not the mole!”');
  } else {
    const caughtOut = byKind('how');
    assert.equal(caughtOut.length, p.lie1 ? 1 : 0, 'only someone who lied is asked how they know');
    if (p.lie1) {
      assert.equal(rows[0]!.line, 'How do you know? You said you kept going.');
      assert.notEqual(rows[0]!.seat, P);
    }
    if (stoppedP && P === D) {
      assert.deepEqual(rows.map((row) => row.kind), p.lie1 ? ['how', 'admits', 'proof'] : ['admits', 'opinion', 'proof']);
      assert.ok(own[0]!.line.startsWith('All right, I stopped. '));
      assert.equal(byKind('proof')[0]!.line, 'Stopping isn’t proof.');
    } else {
      assert.deepEqual(rows.map((row) => row.kind), [p.lie1 ? 'how' : stoppedP ? 'denial' : 'thanks', p.lie1 ? (stoppedP ? 'denial' : 'thanks') : 'opinion', 'admits']);
      const theirs = rows.find((row) => row.seat === P)!;
      assert.equal(theirs.line, stoppedP ? 'That’s not true!' : 'Thank you! I\u00A0did.');
      // Only someone who really kept going thanks you, and only the mole or the other liar can be caught stopping.
      assert.equal(theirs.kind === 'thanks', !stoppedP);
      assert.ok(own[0]!.line.startsWith('I stopped too! '));
    }
    sight(own[0]!.line);
    sight(claim(p).line.replace(/”$/, ''));
  }
  assert.equal(claim(p).seat, D);
  return 1;
}

test('every Table Talk: whatever you saw, said and shared', () => {
  let paths = 0;
  // Every shoe of your own, and several draws of who says what.
  for (const you of SHOES.map((one) => one.shoe)) {
    const mine = newPractice(you, 0);
    const mineNames = SEATS.map((seat) => nameOf(mine, seat));
    assert.equal(new Set([you, ...SEATS.map((seat) => shoeOf(mine, seat))]).size, 8);
    names.splice(0, 7, ...mineNames);
    const seeds = you === 'rufus' ? [1, 2, 3] : [you.length];
    for (const seed of seeds) {
      for (const deal of deals()) {
        // The other liar's target is never said at Table Talk when someone else admits.
        if (targetOf(deal, deal.admits === deal.mole ? deal.liar : deal.mole) !== (deal.admits === 0 ? 1 : 0)) continue;
        for (const one of SEATS) for (const lie1 of BOOLS) for (const share of BOOLS) {
          const p = { ...mine, seed, deal, one, lie1, share };
          // One shoe and seed also tries every other second speaker.
          const seconds = you === 'rufus' && seed === 1 ? SEATS.filter((seat) => seat !== deal.talk[0]) : [deal.talk[1]];
          for (const second of seconds) paths += checkTalk({ ...p, deal: { ...deal, talk: [deal.talk[0], second] } });
        }
      }
    }
  }
  names.splice(0, 7, ...SEATS.map((seat) => nameOf(base, seat)));
  console.log(`Table Talk paths: ${paths}`);
});

const PROOF = /That had to be the mole|The mole had to stop|^Only you and/;

test('every vote and reveal: suspects left, the note, the clues and no claim beyond them', () => {
  let paths = 0;
  const kinds = new Map<string, number>();
  for (const deal of deals()) {
    // Whom they spied on changes nothing here, so one of each is enough. What happened has its own test.
    if (deal.spied[0] !== (deal.mole === 0 ? 1 : 0) || deal.spied[1] !== (deal.liar === 0 ? 1 : 0)) continue;
    const { mole: M, admits: D } = deal;
    for (const one of SEATS) for (const two of PAIRS) {
      const left = possible(deal, one, two);
      const seenToday = (seat: Seat) => two.includes(seat);
      const clearedBy = (seat: Seat) => (one === seat && !halted(deal, seat, 'yesterday')) || (seenToday(seat) && !halted(deal, seat, 'today'));
      for (const lie1 of BOOLS) for (const lie2 of BOOLS) {
        const p: Practice = { ...base, deal, one, two, lie1, lie2, share: false, at: 'vote' };
        assert.deepEqual(candidates(p), left);
        assert.ok(left.includes(M) && [1, 4, 5].includes(left.length), `${left.length} left`);
        const rows = clueRows(p);
        assert.equal(rows.length, 3);
        for (const row of rows) {
          assert.equal(row.stopped, halted(deal, row.seat, row.day));
          assert.equal(row.line, `${names[row.seat]} ${row.stopped ? 'stopped' : 'kept going'} ${row.day}`);
          assert.equal(row.cleared, !row.stopped, 'Not the mole only for who you saw keep going');
        }
        for (const Y of SEATS) {
          paths++;
          const { right, title, note, spoken } = verdict({ ...p, vote: Y });
          assert.equal(right, Y === M);
          assert.equal(title, right ? `You caught ${names[M]}!` : `${names[M]} got away`);
          assert.ok(spoken.startsWith(right ? 'Right. ' : 'Wrong. '));
          const proven = left.length === 1;
          const said = /left (\d+) suspects/.exec(note)?.[1];
          if (said) assert.equal(Number(said), left.length);
          if (PROOF.test(note)) assert.ok(proven || clearedBy(Y), `proof claimed without it: ${note}`);
          if (/good clue|[Gg]ood guess|could have been/.test(note)) assert.ok(!proven, note);
          const sawMoleToday = seenToday(M);
          let kind: string;
          if (right) {
            if (note === `Only you and ${names[M]} stopped today.`) {
              kind = 'right proven';
              assert.ok(sawMoleToday && proven);
            } else if (note === `You saw ${names[M]} stop yesterday. A good clue, not proof.`) {
              kind = 'right clue';
              assert.ok(!sawMoleToday && one === M);
            } else if (note === `${names[M]} admitted stopping. A good clue, not proof.`) {
              kind = 'right admitted';
              assert.ok(!sawMoleToday && one !== M && D === M);
            } else {
              kind = 'right guess';
              assert.equal(note, `Good guess. Your clues left ${left.length} suspects.`);
              assert.ok(!sawMoleToday && one !== M && D !== M);
            }
          } else if (note === `You saw ${names[M]} stop today. That had to be the mole.`) {
            kind = 'wrong, mole seen';
            assert.ok(sawMoleToday && proven);
          } else if (note === `You saw ${names[Y]} keep going. The mole had to stop.`) {
            kind = 'wrong, cleared';
            assert.ok(!sawMoleToday && clearedBy(Y));
          } else if (note === `You saw ${names[Y]} stop yesterday, but only to spy.`) {
            kind = 'wrong, saw stop';
            assert.ok(!sawMoleToday && !clearedBy(Y) && one === Y && halted(deal, Y, 'yesterday'));
          } else if (note === `${names[Y]} did stop yesterday, but only to spy.`) {
            kind = 'wrong, admitted';
            assert.ok(!sawMoleToday && !clearedBy(Y) && one !== Y && D === Y && halted(deal, Y, 'yesterday'));
          } else {
            kind = 'wrong, open';
            assert.equal(note, `It could have been ${names[Y]}. Your clues left ${left.length} suspects.`);
            assert.ok(!sawMoleToday && left.includes(Y) && D !== Y && one !== Y);
          }
          kinds.set(kind, (kinds.get(kind) ?? 0) + 1);
        }
      }
    }
  }
  assert.equal(kinds.size, 9, [...kinds.keys()].join('; '));
  console.log(`Reveal paths: ${paths}`, Object.fromEntries(kinds));
});

test('what happened matches, for whomever each spied on', () => {
  let paths = 0;
  for (const deal of deals()) {
    for (const one of SEATS) for (const two of [PAIRS[paths % PAIRS.length]!, PAIRS[(paths + 7) % PAIRS.length]!]) for (const lie1 of BOOLS) for (const lie2 of BOOLS) {
      paths++;
      const { yesterday, today } = happened({ ...base, deal, one, two, lie1, lie2 });
      assert.deepEqual(yesterday, [
        { who: deal.mole, line: 'Sabotaged, then lied' },
        { who: deal.liar, line: `Spied on ${names[targetOf(deal, deal.liar)]}, then lied` },
        { who: 'you', line: `You spied on ${names[one]}${lie1 ? ', then lied' : ''}` },
      ]);
      assert.deepEqual(today, [
        { who: deal.mole, line: 'Sabotaged, then lied' },
        { who: 'you', line: `You spied on ${names[two[0]]} and ${names[two[1]]}${lie2 ? ', then lied' : ''}` },
      ]);
    }
  }
  console.log(`What happened paths: ${paths}`);
});

/** All that a player can read before the reveal. */
const shown = (p: Practice) => JSON.stringify([roadLines(p), sawYesterday(p), talkOpening(p), shareButton(p), replies(p), claim(p), newsRows(p), clueRows(p)]);

test('nothing before the reveal tells the mole from the other liar, until you have seen the difference', () => {
  let paths = 0;
  for (const deal of deals()) {
    const swapped: Deal = { ...deal, mole: deal.liar, liar: deal.mole, spied: [deal.spied[1], deal.spied[0]] };
    const apart = SEATS.filter((seat) => seat !== deal.mole && seat !== deal.liar);
    const two: Pair = [apart[paths % 5]!, apart[(paths + 1) % 5]!];
    for (const one of SEATS) for (const share of BOOLS) for (const lie1 of BOOLS) {
      paths++;
      const p = { ...base, deal, one, two, share, lie1, lie2: lie1 };
      assert.equal(shown(p), shown({ ...p, deal: swapped }));
    }
  }
  console.log(`Swapped paths: ${paths}`);
});

test('chance decides everything, evenly, and says nothing it should not', () => {
  const moles = new Map<Seat, number>();
  const firsts = new Map<string, number>();
  let admitted = 0;
  const runs = 40_000;
  for (let seed = 0; seed < runs; seed++) {
    const { deal } = newPractice('rufus', seed);
    assert.ok(readPractice(JSON.stringify(newPractice('rufus', seed))), `seed ${seed}`);
    moles.set(deal.mole, (moles.get(deal.mole) ?? 0) + 1);
    firsts.set(`${deal.talk[0] === deal.mole}`, (firsts.get(`${deal.talk[0] === deal.mole}`) ?? 0) + 1);
    admitted += Number(deal.admits === deal.mole);
    const road = roadLines(newPractice('rufus', seed));
    assert.equal(new Set(road.map((one) => one.seat)).size, 3);
    for (const { seat, line } of road) {
      if (shoeOf(base, seat) !== 'magda') continue;
      const about = /^I know something about (\w+)\.$/.exec(line)![1]!;
      assert.ok(about !== 'Magda' && names.includes(about), line);
    }
  }
  for (const count of moles.values()) assert.ok(Math.abs(count / runs - 1 / 7) < 0.01);
  assert.ok(Math.abs(admitted / runs - 0.5) < 0.01);
  assert.ok(Math.abs(firsts.get('true')! / runs - 1 / 7) < 0.01);
});

test('a step takes its choice once, only from that step, and the whole way is thirteen pages', () => {
  let p = base;
  const choices: Partial<Record<Step, Seat | boolean | Pair>> = { spy1: 0, say1: false, talk: true, spy2: [1, 2], say2: true, vote: 3 };
  const seen: Step[] = [p.at];
  while (p.at !== 'reveal') {
    const from = p.at;
    if (from in choices) assert.equal(advance(p, from), p, `${from} needs its choice`);
    p = advance(p, from, choices[from]);
    assert.equal(advance(p, from, choices[from]), p);
    assert.deepEqual(readPractice(JSON.stringify(p)), p);
    seen.push(p.at);
  }
  // The road and the replies are on the same page as what came before.
  assert.equal(seen.filter((step) => step !== 'road' && step !== 'replies').length, 13);
  assert.deepEqual([p.one, p.lie1, p.share, p.two, p.lie2, p.vote], [0, false, true, [1, 2], true, 3]);
});

test('anything else that was saved, such as an older practice, counts as not there', () => {
  const p = { ...base, at: 'reveal' as const, one: 0, lie1: true, share: false, two: [1, 2] as Pair, lie2: false, vote: 3 };
  assert.deepEqual(readPractice(JSON.stringify(p)), p);
  const old = { version: 2, four: ['pip', 'otto', 'juno', 'magda'], parts: [0, 1, 2, 3], seed: 1, at: 'intro' };
  const d = p.deal;
  const bad = [old, {}, { ...p, version: 2 }, { ...p, at: 'breakfast' }, { ...p, you: 'slipper' }, { ...p, deal: { ...d, liar: d.mole } }, { ...p, deal: { ...d, admits: 9 } }, { ...p, deal: { ...d, talk: [d.admits, d.mole] } }, { ...p, deal: undefined }, { ...p, two: [1, 1] }, { ...p, vote: 7 }, { ...p, lie1: undefined }];
  for (const text of [null, '', '{', 'null', ...bad.map((one) => JSON.stringify(one))]) assert.equal(readPractice(text), null, String(text));
});

test('the words never speak of nights, and a screen reader hears plain spaces', () => {
  assert.doesNotMatch(JSON.stringify(PRACTICE), /\bnights?\b/i);
  assert.equal(says('Juno', 'Thank you! I\u00A0did.'), 'Juno says: Thank you! I did.');
});
