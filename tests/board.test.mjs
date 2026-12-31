import test from 'node:test';
import assert from 'node:assert/strict';
import { board } from '../site/board.mjs';
import { lanes, maps, sides } from '../site/analysis.mjs';

test('every lane on each practice board is a labeled keyboard control', () => {
  for (const map of Object.keys(maps)) {
    for (const side of sides) {
      for (const focus of lanes) {
        for (const via of [...lanes, null]) {
          const counts = { A: 0, B: 9, C: 36 };
          const svg = board({ map, side, focus, via, counts });
          assert.match(svg.trim(), /^<svg\b[\s\S]*<\/svg>$/);
          assert.match(svg, /viewBox=/);
          assert.doesNotMatch(svg, /<script|<image|<foreignObject|\bon\w+\s*=|https?:\/\/(?!www\.w3\.org\/2000\/svg)/i);
          const groups = [...svg.matchAll(/<g\b[^>]*\bdata-zone=["']([ABC])["'][^>]*>/g)];
          assert.deepEqual(groups.map(g => g[1]).sort(), lanes);
          for (const [element, lane] of groups) {
            assert.match(element, /role=["']button["']/);
            assert.match(element, /tabindex=["']0["']/);
            assert.match(element, new RegExp('aria-pressed=["\']' + String(focus === lane) + '["\']'));
            const label = element.match(/aria-label=["']([^"']+)["']/)?.[1];
            assert.ok(label?.includes(maps[map][lane]));
            assert.ok(label.includes(String(counts[lane])));
          }
        }
      }
    }
  }
});

test('floor plans are distinct, routes change with side and can be omitted', () => {
  const args = { map: 'salt', side: 'Defense', counts: { A: 3, B: 1, C: 13 }, focus: 'C', via: 'B' };
  const plate = board(args);
  assert.notEqual(plate, board({ ...args, map: 'kiln' }));
  assert.notEqual(plate, board({ ...args, side: 'Attack' }));
  assert.notEqual(plate, board({ ...args, via: null }));
  assert.notEqual(plate, board({ ...args, via: 'A' }));
});
