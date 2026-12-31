import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { sessionsFrom, track, lanes, maps, signals, clubs } from '../site/analysis.mjs';
import { rehearsal, ids, sheet, pad, ratio, summary } from '../site/notes.mjs';

const data = JSON.parse(await readFile(new URL('../site/rounds.json', import.meta.url)));
const rows = track(sessionsFrom(data));

test('a pocket note names both windows, roles and subjects for all 864 review states', () => {
  assert.equal(new Set(rows.map(ids)).size, rows.length);
  for (const row of rows) {
    for (const focus of lanes) {
      for (const own of [true, false]) {
        const note = rehearsal(row, focus, own);
        const text = sheet(row, focus, own);
        assert.equal(note.teamSide === row.side, own);
        for (const key of [note.title, note.task, note.fallback, note.cause, summary(row),
          signals[row.signal], clubs[row.club], maps[row.map][focus], pad(row.session),
          ratio(row.before, focus), ratio(row.after, focus), 'Fictional', '0:30']) {
          assert.ok(text.includes(key));
        }
        if (own || focus !== row.leader) assert.equal(note.via, null);
        if (note.via) assert.ok(text.includes('Rehearse via ' + note.via));
        else assert.ok(text.includes('No route drawn'));
        assert.doesNotMatch(text, /undefined|NaN|null/);
      }
    }
  }
});

test('a failed read never becomes a directional call', () => {
  const missed = rows.filter(r => r.verdict === 'drop');
  assert.ok(missed.length);
  for (const row of missed) {
    const p = rehearsal(row, row.leader);
    assert.equal(p.via, null);
    assert.match(p.title, /^Retire/);
    assert.match(sheet(row, row.leader, false), /Dropped off/);
  }
});

test('selecting another lane changes the inspection but preserves the original read', () => {
  const row = rows.find(r => r.leader === 'C' && r.verdict === 'repeat');
  const first = rehearsal(row, 'C');
  const next = rehearsal(row, 'A');
  assert.notEqual(next.title, first.title);
  assert.equal(next.check, first.check);
  assert.ok(next.cause.includes(maps[row.map].A));
  assert.ok(next.fallback.includes(maps[row.map].C));
  assert.equal(next.via, null);
});

test('replays label late or missing observations without fabricating times', () => {
  const row = rows.find(r => r.map === 'kiln' && r.side === 'Attack' && r.club === 'ferry' && r.session === 4);
  const text = sheet(row, 'A', true);
  assert.match(text, /R03 excluded/);
  assert.equal(row.after.n, 5);
  assert.equal(row.verdict, 'thin');
});

test('the downloaded note distinguishes a late event from an unlogged round', () => {
  const row = rows.find(r => r.club === 'kites' && r.side === 'Defense' && r.map === 'salt'
    && r.session === 4 && r.signal === 'recon');
  const log = data.sessions.find(s => s.club === row.club && s.map === row.map
    && s.side === row.side && s.session === row.session);
  const delayed = log.rounds[1].events.find(([tag]) => tag === 'recon');
  assert.equal(delayed[2], 34);
  const note = sheet(row, delayed[1], false);
  assert.match(note, /R02 absent by 0:30/);
  assert.match(note, /earlier observations and the size of the next sample/);
});
