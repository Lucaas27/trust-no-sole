import assert from 'node:assert/strict';
import { test } from 'node:test';

import { SHOES } from '../words/words.ts';
import { advance, answer, aside, candidates, clues, counts, intro, newPractice, opening, picks, readPractice, SEATS, sightings, spiedOn, stopped, verdict, type Parts, type Practice, type Seat, type Who } from './practice.ts';

const SHOE_IDS = SHOES.map((one) => one.shoe);
const PAIRS: [Seat, Seat][] = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]];
const SHUFFLES = SEATS.flatMap((a) => SEATS.flatMap((b) => SEATS.flatMap((c) => SEATS.map((d) => [a, b, c, d] as Parts)))).filter((parts) => new Set(parts).size === 4);
const start = newPractice({ shoe: 'rufus', name: 'Lena' }, 0);

function play(parts: Parts, seed: number, one: Seat, share: boolean, two: [Seat, Seat], vote: Seat) {
  let p: Practice = { ...start, parts, seed };
  for (const [from, choice] of [['intro'], ['night1', one], ['news1'], ['talk', share], ['said'], ['morning', two], ['news2'], ['vote', vote]] as const) p = advance(p, from, choice);
  assert.equal(p.at, 'reveal');
  return p;
}

test('four different travellers, whatever your shoe and name', () => {
  for (const shoe of SHOE_IDS) {
    for (const name of ['Lena', 'Pip', ' otto ', 'JUNO', 'Magda', 'Rufus', 'Bramble']) {
      const { four } = newPractice({ shoe, name }, 0);
      assert.equal(new Set([shoe, ...four]).size, 5, `${shoe} ${name}`);
      assert.ok(!four.includes(name.trim().toLowerCase() as never), `${shoe} ${name}`);
    }
  }
  assert.deepEqual(start.four, ['pip', 'otto', 'juno', 'magda']);
});

test('chance gives every part to every traveller', () => {
  const seen = new Set<string>();
  for (let seed = 0; seed < 2000; seed++) seen.add(newPractice({ shoe: 'rufus', name: 'Lena' }, seed).parts.join());
  assert.equal(seen.size, 24);
});

test('every shuffle, night 1 target, night 2 pair, choice to share and accusation holds together', () => {
  for (const parts of SHUFFLES) {
    const [mole, fibber, c, d] = parts;
    const certain = new Map<string, boolean>();
    for (const one of SEATS) for (const two of PAIRS) for (const share of [true, false]) for (const vote of SEATS) for (const seed of [1, 7, 4_000_000_000]) {
      const p = play(parts, seed, one, share, two, vote);
      // The counts are what happened, with your own turn: you stop both nights and say so.
      assert.deepEqual([counts(p, 1), counts(p, 2)], [{ stopped: 3, lied: 2 }, { stopped: 2, lied: 1 }]);
      assert.deepEqual(SEATS.filter((seat) => stopped(p, seat, 1)).sort(), [mole, fibber].sort());
      assert.deepEqual(SEATS.filter((seat) => stopped(p, seat, 2)), [mole]);
      assert.deepEqual(SEATS.map((seat) => spiedOn(p, seat, 1)), SEATS.map((seat) => (seat === mole ? c : seat === fibber ? d : null)));
      assert.equal(spiedOn(p, mole, 2), 'you');
      for (const seen of sightings(p)) assert.equal(seen.stopped, stopped(p, seen.seat, seen.night));

      // Whoever is left by the evidence includes the mole, and certainty means exactly one is left.
      const left = candidates(p);
      assert.ok(left.includes(mole) && left.length <= 2);
      assert.deepEqual(verdict(p), { right: vote === mole, certain: left.length === 1 });
      certain.set(`${one} ${two}`, left.length === 1);

      // Nobody names themself, or someone they saw keep going.
      const may = (by: Seat, about: Who) => {
        assert.notEqual(by, about);
        if (about !== 'you' && spiedOn(p, by, 1) === about) assert.ok(stopped(p, about, 1), `${by} saw ${about} keep going`);
      };
      const { trust, think } = opening(p);
      assert.notEqual(trust.by, think.by);
      assert.notEqual(trust.by, trust.about);
      may(think.by, think.about);
      const said = answer(p);
      assert.equal(said.kind, !share ? 'kept' : stopped(p, one, 1) ? 'stop' : 'went');
      const [first, second] = intro(p);
      assert.notEqual(first, second);
      const lean = picks(p);
      for (const { by, about } of lean) may(by, about);
      if (said.kind === 'kept') {
        assert.equal(lean[said.asks]!.about, 'you');
        assert.notEqual(said.asks, think.by);
        assert.ok(said.face.by !== said.asks && said.face.by !== think.by);
      }

      // The reveal's one sentence and one row are true of this play.
      const why = clues(p);
      assert.equal(why.left.length === 1, why.kind !== 'two');
      assert.deepEqual(why.left, left);
      const went = sightings(p).filter((seen) => !seen.stopped).map((seen) => seen.seat);
      if (why.kind === 'caught') assert.deepEqual(why.shown, [{ seat: mole, night: 2, stopped: true }]);
      else assert.deepEqual(why.shown.map((seen) => seen.seat).sort(), [...new Set(went)].sort());
      if (why.kind === 'others') assert.equal(why.shown.length, 3);
      if (why.kind === 'two') assert.equal(why.shown.length, 2);
      for (const seen of why.shown) assert.equal(seen.stopped, stopped(p, seen.seat, seen.night));
      const row = aside(p);
      assert.equal(row.seat, vote === mole ? fibber : vote);
      assert.notEqual(row.seat, mole);
      if (row.spied === null) assert.ok(!stopped(p, row.seat, 1) && !stopped(p, row.seat, 2));
      else assert.ok(stopped(p, row.seat, 1) && !stopped(p, row.seat, 2) && row.spied === spiedOn(p, row.seat, 1));

      if (said.kind !== 'kept') {
        may(said.accuses.by, said.accuses.about);
        assert.equal(said.about, one);
      }
      if (said.kind === 'stop') {
        assert.equal(lean[one]!.about, 'you');
        assert.equal(lean.filter((pick) => pick.about === one).length, 2);
      }
      if (said.kind === 'went') {
        assert.notEqual(said.accuses.about, one);
        assert.ok(lean.every((pick) => pick.about !== one));
      }
    }
    // 14 of the 24 paths settle it, whoever has which part: every pair with the mole, and two lucky ones.
    assert.equal([...certain.values()].filter(Boolean).length, 14, parts.join());
  }
});

test('what is said never depends on who has which part, beyond what they saw', () => {
  for (let seed = 0; seed < 200; seed++) {
    const all = SHUFFLES.map((parts) => opening({ ...start, parts, seed }));
    assert.equal(new Set(all.map((one) => `${one.trust.by}${one.trust.about}${one.think.by}`)).size, 1);
    const quiet = SHUFFLES.map((parts) => answer({ ...start, parts, seed }));
    assert.equal(new Set(quiet.map((one) => JSON.stringify(one))).size, 1);
    assert.equal(new Set(SHUFFLES.map((parts) => intro({ ...start, parts, seed }).join())).size, 1);
    // Told: whether they stopped may change the answer, and nothing else may.
    for (const one of SEATS) {
      const told = SHUFFLES.map((parts) => {
        const p: Practice = { ...start, parts, seed, one, share: true };
        const said = answer(p);
        assert.ok(said.kind !== 'kept');
        return { stop: stopped(p, one, 1), by: said.accuses.by, faces: said.kind === 'stop' ? JSON.stringify(said.faces) : '' };
      });
      assert.equal(new Set(told.map((one) => one.by)).size, 1);
      assert.ok(new Set(told.filter((one) => one.stop).map((one) => one.faces)).size <= 1);
    }
  }
});

test('a step takes its choice once, and only from that step', () => {
  const night = advance(start, 'intro');
  assert.equal(advance(night, 'night1'), night);
  assert.equal(advance(night, 'vote', 1), night);
  const news = advance(night, 'night1', 0);
  assert.equal(advance(news, 'night1', 1), news);
  const morning = { ...news, at: 'morning' as const, share: true };
  assert.equal(advance(morning, 'morning', [1, 1]), morning);
});

test('what was saved comes back, and anything else, such as an older practice, counts as not there', () => {
  const p = play([2, 0, 1, 3], 9, 1, true, [0, 2], 3);
  assert.deepEqual(readPractice(JSON.stringify(p)), p);
  assert.deepEqual(readPractice(JSON.stringify(start)), start);
  const old = { version: 1, pair: ['pip', 'otto'], rest: ['juno', 'magda', 'bramble'], mole: 0, at: 'night1' };
  const bad = [old, {}, { ...p, version: 1 }, { ...p, at: 'breakfast' }, { ...p, parts: [0, 0, 1, 2] }, { ...p, four: ['pip', 'pip', 'otto', 'juno'] }, { ...p, two: [1, 1] }, { ...p, vote: 4 }, { ...p, share: undefined }];
  for (const text of [null, '', '{', 'null', ...bad.map((one) => JSON.stringify(one))]) assert.equal(readPractice(text), null, String(text));
});
