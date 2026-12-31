import { readFile } from 'node:fs/promises';
import { recommendation, sessionsFrom, track } from '../site/analysis.mjs';

const raw = await readFile(new URL('../site/rounds.json', import.meta.url), 'utf8');
const rows = track(sessionsFrom(JSON.parse(raw))).map(row => {
  const { before, after, ...identity } = row;
  return {
    ...identity, before: before.n, after: after.n,
    priorCounts: before.counts, nextCounts: after.counts,
    via: recommendation(row, row.leader, false)
  };
});
console.log(JSON.stringify(rows));
