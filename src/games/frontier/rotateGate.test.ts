import assert from 'node:assert/strict';
import test from 'node:test';
import { createFrontier } from './engine.ts';
import { frontierGate } from './rotateGate.ts';
import { readFileSync } from 'node:fs';
import { gateHint, gateLine, share, GATE_HELP_AFTER, loadingGate, LOADING_CHIPS } from '../../components/gateView.ts';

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

test('gate hint (design loop 204): before the battle it promises the briefing, a paused battle needs none', () => {
  const ready = frontierGate(createFrontier('solo'));
  assert.equal(gateHint(ready), '돌리면 바로 출격 준비', 'nothing to continue yet');
  assert.equal(gateHint(frontierGate({ ...createFrontier('command'), phase: 'playing' })), null, 'the big line already says 돌리면 이어서');
  assert.equal(gateHint(null), '넓은 전장은 가로 화면에서');
  assert.ok(GATE_HELP_AFTER >= 3 && GATE_HELP_AFTER <= 6, 'lock help waits for a normal turn first');
  // The legion prep tray is wider than a phone held upright; behind the gate it must not widen the page
  // (mobile browsers zoom out to fit, shrinking the gate and pushing its bottom off-screen).
  const css = readFileSync(new URL('../../defense.css', import.meta.url), 'utf8');
  assert.match(css, /\.defense-root:has\(>\.landscape-gate\)\{[^}]*overflow:clip/);
});

test('loading gate: names the mode at once, keeps chip places, one gate font (design loop 251 · 252)', () => {
  const g = loadingGate('군단 방어', 'shield');
  assert.equal(g.title, '군단 방어'); assert.equal(g.icon, 'shield'); assert.equal(g.paused, false); assert.equal(g.loading, true);
  assert.deepEqual(g.chips, []);
  assert.equal(gateLine(g), '가로로 돌려요');
  assert.equal(gateHint(g), '전장 싣는 중… 돌리면 바로 출격 준비');
  assert.equal(LOADING_CHIPS, 3);
  // Legion starts with the loading gate instead of none, and goes back to it on leaving.
  const defense = readFileSync(new URL('../../components/DefenseGame.tsx', import.meta.url), 'utf8');
  assert.match(defense, /useState<GateInfo\|null>\(\(\)=>loadingGate\('군단 방어','shield'\)\)/);
  // Every page draws the gate in the same font (frontier.html never loaded Pretendard on its own).
  const css = readFileSync(new URL('../../components/landscapeGate.css', import.meta.url), 'utf8');
  assert.match(css, /@font-face\{font-family:GatePretendard;src:url\('\/fonts\/Pretendard-Bold\.woff2'\)/);
  assert.match(css, /\.landscape-gate,\.landscape-gate \*\{font-family:GatePretendard/);
});
