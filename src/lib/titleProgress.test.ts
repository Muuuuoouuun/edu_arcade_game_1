import assert from 'node:assert/strict';
import test from 'node:test';
import { createKingdom, latestStage, serializeKingdom } from '../rush/kingdom.ts';
import { legionBest, modeCards, rushProgress } from './titleProgress.ts';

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

test('mode cards: first visit shows no progress and marks legion new', () => {
  const cards = modeCards({ rush: null, cleared: 0, stageCount: 12, journey: false, legion: 0 });
  assert.deepEqual(cards.map(c => c.id), ['rush', 'camp', 'legion', 'frontier']);
  assert.equal(cards[0].progress, null);
  assert.equal(cards[1].name, '원정');
  assert.equal(cards[2].isNew, true);
  assert.equal(cards[2].label, '군단 방어, 새 모드');
  assert.deepEqual(cards[3].progress, { kind: 'tag', text: '연습' });
});

test('mode cards: saved progress becomes gauges and a medal with matching labels', () => {
  const cards = modeCards({ rush: { stage: 4, stars: 8, maxStars: 30, castle: 2 }, cleared: 3, stageCount: 12, journey: true, legion: 37 });
  assert.deepEqual(cards[0].progress, { kind: 'gauge', icon: 'star', value: 8, max: 30 });
  assert.equal(cards[0].label, '마을 수비, 별 8/30');
  assert.equal(cards[1].name, '원정');
  assert.equal(cards[1].label, '원정 이어가기, 구한 마을 3/12');
  assert.deepEqual(cards[1].progress, { kind: 'gauge', icon: 'pin', value: 3, max: 12 });
  assert.deepEqual(cards[2].progress, { kind: 'medal', value: 37 });
  assert.equal(cards[2].isNew, false);
});
