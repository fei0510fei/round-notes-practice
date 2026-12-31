import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  sessionsFrom, observations, compare, band, track, recommendation, lanes
} from '../site/analysis.mjs';

const raw = JSON.parse(await readFile(new URL('../site/rounds.json', import.meta.url)));
const sessions = sessionsFrom(raw);
const all = track(sessions);
const row = all.find(r => r.club === 'kites' && r.map === 'salt' &&
  r.side === 'Defense' && r.signal === 'sensor' && r.session === 4);
const round = (events, full = true, logged = true) => ({ round: 1, events, full, logged });
const seq = (lane, count) => Array.from({ length: count }, (_, i) =>
  ({ ...round(lane ? [['sensor', lane, 12]] : []), round: i + 1 }));
const base = (a, last) => compare([{ rounds: a }, { rounds: a }], { rounds: last }, 'sensor');

test('four fictional clubs have four complete sessions for each side and exercise', () => {
  assert.equal(sessions.length, 64);
  assert.equal(all.length, 144);
  assert.equal(all.filter(x => x.session === 4).length, 48);
  assert.deepEqual(track([...sessions].reverse()), all);
});

test('a double placement counts once at a lane and two lanes can share a round', () => {
  const sample = observations([round([['sensor', 'A', 30], ['sensor', 'A', 2],
    ['sensor', 'B', 7], ['sensor', 'C', 31], ['recon', 'C', 0]])], 'sensor');
  assert.equal(sample.n, 1);
  assert.deepEqual(sample.counts, { A: 1, B: 1, C: 0 });
  assert.equal(sample.rounds[0].at.A, 2);
});

test('missing logs never enter a denominator and rifle needs a full buy', () => {
  const sample = [round([], false), round([], true), round([], true, false)];
  assert.equal(observations(sample, 'sensor').n, 2);
  assert.equal(observations(sample, 'rifle').n, 1);
  assert.equal(observations(sample, 'rifle').rounds[0].eligible, false);
});

test('the next session cannot change the earlier leader or the reference interval', () => {
  const hit = base(seq('B', 8), seq('B', 6));
  const miss = base(seq('B', 8), seq('A', 6));
  assert.equal(hit.leader, 'B');
  assert.equal(miss.leader, 'B');
  assert.deepEqual(hit.limits, miss.limits);
  assert.equal(miss.verdict, 'drop');
  assert.equal(recommendation(miss, 'B', false), null);
});

test('boundaries are inclusive and ties, thin samples and weak leaders are held out', () => {
  const tie = [...seq('B', 4), ...seq('C', 4)];
  const weak = [...seq('C', 3), ...seq(null, 5)];
  assert.equal(base(tie, seq('A', 6)).verdict, 'tie');
  assert.equal(base(tie, seq('A', 6)).leader, null);
  assert.equal(base(weak, seq('C', 6)).verdict, 'weak');
  assert.equal(base(seq('A', 7), seq('A', 6)).verdict, 'thin');
  assert.equal(base(seq('A', 8), seq('A', 5)).verdict, 'thin');
  const half = [...seq('C', 4), ...seq(null, 4)];
  assert.equal(base(half, [...seq('C', 3), ...seq(null, 3)]).verdict, 'repeat');
  assert.equal(base(half, seq('C', 12)).verdict, 'higher');
  assert.equal(compare([{ rounds: seq('C', 22) }], { rounds: seq('C', 6) }, 'sensor').verdict, 'thin');
});

test('quantiles cover the zero- and all-hit edges without a normal approximation', () => {
  assert.deepEqual(band(0, 0, 9), [0, 9]);
  assert.deepEqual(band(1, 2, 0), [0, 0]);
  assert.deepEqual(band(0, 36, 12), [0, 2]);
  assert.deepEqual(band(36, 36, 12), [10, 12]);
  assert.throws(() => band(2, 1, 9));
});

test('the opening rehearsal has an annotated alternative in both windows', () => {
  assert.equal(row.leader, 'C');
  assert.equal(row.before.n, 36);
  assert.equal(row.before.counts.C, 27);
  assert.equal(row.after.counts.C, 8);
  assert.equal(row.after.n, 12);
  assert.equal(row.verdict, 'repeat');
  assert.equal(recommendation(row, 'C', false), 'B');
  assert.equal(recommendation(row, 'B', false), null);
  assert.equal(recommendation(row, 'C', true), null);
});

test('the map never recommends the focus lane or an equally busy alternative', () => {
  for (const r of all) {
    for (const focus of lanes) {
      const via = recommendation(r, focus, false);
      if (!via) continue;
      assert.equal(focus, r.leader);
      assert.notEqual(via, focus);
      assert.ok(['repeat', 'higher'].includes(r.verdict));
      for (const portion of [r.before, r.after]) {
        assert.ok(portion.counts[via] < portion.counts[focus]);
      }
    }
  }
});

test('bad input cannot introduce a new team, a duplicate session or an invalid event', () => {
  for (const mutate of [
    x => x.fictional = false,
    x => x.sessions[0].club = '<markup>',
    x => x.sessions[1].session = 1,
    x => x.sessions.pop(),
    x => x.sessions[0].rounds[0].events.push(['sensor', 'D', 3]),
    x => x.sessions[0].rounds[0].events[0][2] = -1,
    x => x.sessions[0].rounds[0].logged = false
  ]) {
    const tampered = structuredClone(raw);
    mutate(tampered);
    assert.throws(() => sessionsFrom(tampered));
  }
});
