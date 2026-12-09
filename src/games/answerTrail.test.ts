import assert from 'node:assert/strict';
import test from 'node:test';
import { REVIEW_COMBO, reviewPick, startCombo, trailView } from './answerTrail.ts';

test('answer trail: cells in order with gaps every five, folded head, first miss for review', () => {
  const trail = Array.from({ length: 21 }, (_, i) => ({ ok: i % 4 !== 3 }));
  const all = trailView(trail, 30);
  assert.equal(all.cells.length, 21);
  assert.equal(all.hidden, 0);
  assert.equal(all.right, 16);
  assert.equal(all.total, 21);
  assert.deepEqual(all.cells.slice(0, 7).map(c => [c.n, c.ok, c.gap]), [[1, true, false], [2, true, false], [3, true, false], [4, false, false], [5, true, false], [6, true, true], [7, true, false]]);

  const folded = trailView(trail, 12);
  assert.equal(folded.hidden, 9);
  assert.equal(folded.cells[0].n, 10);
  assert.equal(folded.cells[0].gap, false, 'no gap before the first shown cell');
  assert.equal(folded.cells.find(c => c.n === 11)!.gap, true);
  assert.equal(folded.right, 16, 'right answers count the whole round');

  assert.equal(reviewPick(trail), 3);
  assert.equal(reviewPick([{ ok: true }, { ok: true }]), -1);
  assert.deepEqual(trailView([]), { cells: [], hidden: 0, right: 0, total: 0 });

  assert.equal(startCombo(true), REVIEW_COMBO);
  assert.equal(startCombo(false), 0);
});

test('review pick skips misses folded out of view (design loop 150)', () => {
  const trail = [{ ok: false }, { ok: true }, { ok: false }, { ok: true }];
  assert.equal(reviewPick(trail, 1), 2);
  assert.equal(reviewPick(trail, 3), -1);
});
