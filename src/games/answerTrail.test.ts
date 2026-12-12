import assert from 'node:assert/strict';
import test from 'node:test';
import { REVIEW_COMBO, missedWords, reviewPick, startCombo, trailView } from './answerTrail.ts';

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

test('missed words: review word first, then newest misses, each word once (design loop 158)', () => {
  const w = (ok: boolean, prompt: string, answer: string) => ({ ok, prompt, answer });
  const trail = [w(false, '별', 'star'), w(true, '책', 'book'), w(false, '숲', 'forest'), w(false, '별', 'star'), w(false, '섬', 'island'), w(true, '꿈', 'dream'), w(false, '춤추다', 'dance')];
  const r = missedWords(trail, 2);
  assert.deepEqual(r.words.map(x => [x.index, x.answer, x.review]), [[2, 'forest', true], [6, 'dance', false], [4, 'island', false]]);
  assert.equal(r.more, 1, 'star (missed twice) is one word left out');
  const none = missedWords(trail, -1, 5);
  assert.deepEqual(none.words.map(x => x.index), [6, 4, 3, 2]);
  assert.equal(none.words.some(x => x.review), false);
  assert.equal(none.more, 0);
  assert.deepEqual(missedWords([w(true, '책', 'book')], -1), { words: [], more: 0 });
  const eq = missedWords([{ ok: false, prompt: '7 + 4', answer: '11', selected: '12' }, { ok: true, prompt: '2 × 3', answer: '6', selected: '6' }, { ok: false, prompt: '9 - 5', answer: '4', selected: '3' }], 0);
  assert.deepEqual(eq.words.map(x => [x.prompt, x.answer, x.selected, x.review]), [['7 + 4', '11', '12', true], ['9 - 5', '4', '3', false]], 'equations keep my answer for the red tag');
});

test('catchBar: caught out of asked as a fill, distinct missed words (design loop 225 · 226)', async () => {
  const { catchBar } = await import('./answerTrail.ts');
  const t = (ok: boolean, prompt: string) => ({ ok, prompt, answer: prompt.toUpperCase() });
  const bar = catchBar([t(true, 'a'), t(false, 'b'), t(true, 'c'), t(false, 'b'), t(false, 'd')]);
  assert.deepEqual(bar, { right: 2, total: 5, fill: 0.4, missed: 2 });
  assert.deepEqual(catchBar([]), { right: 0, total: 0, fill: 0, missed: 0 });
});
