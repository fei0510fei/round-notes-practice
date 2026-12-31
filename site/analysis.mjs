export const clubs = { kites: 'Copper Kites', ash: 'Ash Row', pier: 'North Pier', ferry: 'Night Ferry' };
export const maps = {
  salt: { name: 'Salt Works', A: 'Pump house', B: 'Dry dock', C: 'Tide gate' },
  kiln: { name: 'Brick Works', A: 'Hoist', B: 'Furnace', C: 'West yard' }
};
export const sides = ['Defense', 'Attack'];
export const signals = { sensor: 'Trip sensor', recon: 'Recon pulse', rifle: 'Long rifle' };
export const lanes = ['A', 'B', 'C'];
export const verdicts = {
  drop: 'Dropped off', mixed: 'Mixed', higher: 'Stronger', repeat: 'Repeated',
  thin: 'Too few rounds', tie: 'Tied lanes', weak: 'No strong pattern'
};
export const cutoff = 30;

function valid(ok) {
  if (!ok) throw new Error('Incomplete practice log.');
}

export function sessionsFrom(log) {
  valid(log?.fictional === true && log.schema === 1);
  valid(Array.isArray(log.sessions) && log.sessions.length === 64);
  const keys = new Set();
  for (const { club, map, side, session, rounds } of log.sessions) {
    valid(Object.hasOwn(clubs, club) && Object.hasOwn(maps, map) && sides.includes(side));
    valid([1, 2, 3, 4].includes(session));
    const key = [club, map, side, session].join('.');
    valid(!keys.has(key));
    keys.add(key);
    valid(Array.isArray(rounds) && rounds.length === 12);
    rounds.forEach(({ round, logged, full, events }, index) => {
      valid(round === index + 1 && typeof logged === 'boolean' && typeof full === 'boolean');
      valid(Array.isArray(events) && (logged || events.length === 0));
      for (const event of events) {
        valid(Array.isArray(event) && event.length === 3);
        const [tag, lane, second] = event;
        valid(Object.hasOwn(signals, tag) && lanes.includes(lane));
        valid(Number.isInteger(second) && second >= 0 && second <= 99);
      }
    });
  }
  return log.sessions;
}

export function observations(rounds, signal) {
  const counts = { A: 0, B: 0, C: 0 };
  let n = 0;
  const annotated = rounds.map(({ round, logged, full, events }) => {
    const eligible = logged && (signal !== 'rifle' || full);
    const at = {};
    if (eligible) {
      n++;
      for (const [tag, lane, second] of events) {
        if (signal !== tag || second > cutoff) continue;
        at[lane] = Math.min(at[lane] ?? Infinity, second);
      }
      for (const lane of Object.keys(at)) counts[lane]++;
    }
    return { round, eligible, at, logged };
  });
  return { n, counts, rounds: annotated };
}

function choose(n, k) {
  let value = 1n;
  for (let j = 1; j <= Math.min(k, n - k); j++) {
    value = value * BigInt(n - j + 1) / BigInt(j);
  }
  return value;
}

// With a uniform beta prior, the common denominator cancels in the CDF.
export function band(hits, earlier, size) {
  valid([hits, earlier, size].every(n => Number.isInteger(n) && n >= 0) && hits <= earlier);
  const weights = Array.from({ length: size + 1 }, (_, k) =>
    choose(k + hits, k) * choose(size - k + earlier - hits, size - k));
  const total = weights.reduce((a, b) => a + b);
  return [1n, 19n].map(q => {
    let cumulative = 0n;
    return weights.findIndex(weight => {
      cumulative += weight;
      return 20n * cumulative >= q * total;
    });
  });
}

export function compare(earlier, next, signal) {
  const before = observations(earlier.flatMap(s => s.rounds), signal);
  const after = observations(next.rounds, signal);
  const high = Math.max(...Object.values(before.counts));
  const best = lanes.filter(l => before.counts[l] === high);
  const leader = best.length === 1 ? best[0] : null;
  const limits = leader ? band(high, before.n, after.n) : null;
  const actual = leader ? after.counts[leader] : null;
  let verdict;
  if (earlier.length < 2 || before.n < 16 || after.n < 6) verdict = 'thin';
  else if (!leader) verdict = 'tie';
  else if (high * 2 < before.n) verdict = 'weak';
  else if (actual < limits[0]) verdict = 'drop';
  else if (actual > limits[1]) verdict = 'higher';
  else if (actual * 2 >= after.n) verdict = 'repeat';
  else verdict = 'mixed';
  return { before, after, leader, limits, verdict };
}

export function track(sessions) {
  const rows = [];
  for (const club of Object.keys(clubs)) {
    for (const map of Object.keys(maps)) {
      for (const side of sides) {
        const sample = sessions.filter(s => s.club === club && s.map === map && s.side === side)
          .sort((a, b) => a.session - b.session);
        for (const signal of Object.keys(signals)) {
          sample.slice(1).forEach((current, i) => {
            const result = compare(sample.slice(0, i + 1), current, signal);
            rows.push({ club, map, side, signal, session: current.session, ...result });
          });
        }
      }
    }
  }
  return rows;
}

export function recommendation(row, focus, ownSide) {
  if (ownSide || focus !== row.leader || !['repeat', 'higher'].includes(row.verdict)) return null;
  const quieter = lanes.filter(lane => lane !== focus && [row.before, row.after].every(
    window => window.counts[lane] < window.counts[focus]));
  return quieter.sort((a, b) => row.before.counts[a] - row.before.counts[b])[0] ?? null;
}
