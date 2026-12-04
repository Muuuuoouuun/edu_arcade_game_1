import assert from 'node:assert/strict';
import test from 'node:test';
import { createFrontier } from './engine.ts';
import { frontierGate } from './rotateGate.ts';
import { gateLine, share } from '../../components/gateView.ts';

test('frontier gate: goals before the battle, live progress once it runs', () => {
  const ready = frontierGate(createFrontier('solo'));
  assert.equal(ready.title, '수정 원정'); assert.equal(ready.icon, 'gem'); assert.equal(ready.paused, false);
  assert.deepEqual(ready.chips.map(c => c.text), ['수정 ×3', '×6']);
  assert.equal(gateLine(ready), '가로로 돌려요');
  const solo = frontierGate({ ...createFrontier('solo'), phase: 'playing', kills: 9, crystals: [0] });
  assert.deepEqual(solo.chips.map(c => c.text).slice(0, 2), ['수정 1/3', '6/6']);
  assert.equal(gateLine(solo), '돌리면 이어서!');
  const def = frontierGate({ ...createFrontier('defense'), phase: 'playing', wave: 2, coreHp: 90, gold: 240 });
  assert.deepEqual(def.chips.map(c => c.text), ['웨이브 2/3', '90', '240']);
  assert.equal(def.chips[1].fill, 0.5);
  const cmd = frontierGate({ ...createFrontier('command'), phase: 'playing', beacon: 0.42 });
  assert.equal(cmd.chips[0].text, '봉화 42%'); assert.equal(cmd.icon, 'flag');
  assert.equal(frontierGate({ ...createFrontier('defense'), phase: 'won' }).paused, false);
});

test('gate helpers: no info reads as a plain turn request, bar shares clamp', () => {
  assert.equal(gateLine(null), '가로로 돌려요');
  assert.equal(share(30, 20), 1); assert.equal(share(-1, 20), 0); assert.equal(share(5, 0), 0); assert.equal(share(Number.NaN, 4), 0);
});
