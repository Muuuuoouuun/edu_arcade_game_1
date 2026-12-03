import assert from 'node:assert/strict';
import test from 'node:test';
import { createKingdom, latestStage, serializeKingdom } from '../rush/kingdom.ts';
import { legionBest, rushProgress } from './titleProgress.ts';

test('no save, a broken save or an untouched kingdom shows no continue card', () => {
  assert.equal(rushProgress(null), null);
  assert.equal(rushProgress('{oops'), null);
  assert.equal(rushProgress('{"version":2,"stars":[3]}'), null);
  assert.equal(rushProgress(serializeKingdom(createKingdom(0))), null);
});

test('reads the real save format and agrees with the engine on the furthest stage', () => {
  for (const stars of [[1], [3, 2], [3, 3, 1, 0, 2], [3, 3, 3, 3, 3, 3, 3, 3, 3, 3]]) {
    const k = { ...createKingdom(0), castle: 2, stars: [...stars, ...Array(10).fill(0)].slice(0, 10) };
    const p = rushProgress(serializeKingdom(k));
    assert.ok(p);
    assert.equal(p.stage, latestStage(k), `stars ${stars}`);
    assert.equal(p.stars, stars.reduce((a, b) => a + b, 0));
    assert.equal(p.castle, 2);
    assert.equal(p.maxStars, 30);
  }
});

test('legionBest mirrors the legion save clamp', () => {
  assert.equal(legionBest(null), 0);
  assert.equal(legionBest('abc'), 0);
  assert.equal(legionBest('42.9'), 42);
  assert.equal(legionBest('-5'), 0);
  assert.equal(legionBest('999999'), 100000);
});
