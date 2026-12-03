import assert from 'node:assert/strict';
import test from 'node:test';
import { actLegion, createLegion, retryOpening, stepLegion } from './engine.ts';
import { legionResult } from './result.ts';
import type { LegionState, UnitKind } from './types.ts';

const deploy = (s: LegionState, kind: UnitKind, x = 1050, y = 450) => actLegion(s, { type: 'deploy', kind, point: { x, y } });
function run(s: LegionState, seconds: number) { for (let i = 0; i < seconds * 60 && s.phase === 'wave'; i++) s = stepLegion(s, 1 / 60); return s; }

test('engine counts breaches per lane and records the opening only at the first raid', () => {
  let s = deploy(createLegion(), 'shield', 1250, 300);
  assert.deepEqual(s.breaches, [0, 0, 0]);
  s = actLegion(s, { type: 'start' });
  assert.equal(s.opening?.coins, 500);
  assert.deepEqual(s.opening?.units.map(u => u.kind), ['shield', 'shield', 'shield']);
  s = run(s, 240);
  assert.equal(s.phase, 'lost');
  assert.equal(s.breaches!.reduce((a, b) => a + b, 0), 20, 'one breach per village hp in wave 1 (no boss)');
  assert.equal(s.breaches![1], 0, 'the squad placed beside the middle lane holds it');
  assert.equal(s.opening?.units.length, 3, 'opening stays the first line-up');
});

test('retryOpening rebuilds the same line-up and coins in a fresh prep phase', () => {
  let s = deploy(deploy(createLegion(), 'shield', 1050, 450), 'archer', 1250, 300);
  const homes = s.units.map(u => [u.kind, u.home.x, u.home.y]);
  s = run(actLegion(s, { type: 'start' }), 240);
  const again = retryOpening(s)!;
  assert.equal(again.phase, 'prep');
  assert.equal(again.wave, 0);
  assert.equal(again.coins, 410);
  assert.deepEqual(again.units.map(u => [u.kind, u.home.x, u.home.y]), homes);
  assert.ok(again.units.every(u => u.hp === u.maxHp));
  assert.deepEqual(again.breaches, [0, 0, 0]);
  assert.equal(actLegion(again, { type: 'start' }).phase, 'wave', 'can start straight away');
  assert.equal(retryOpening(createLegion()), null);
});

test('legionResult: wave marks, record gap and hint order', () => {
  const opening = { coins: 500, units: [{ kind: 'shield' as const, x: 1, y: 1 }] };
  const lost = legionResult({ phase: 'lost', wave: 1, kills: 19, breaches: [3, 11, 6], opening }, 37);
  assert.deepEqual(lost.waves, ['fell', 'ahead', 'ahead', 'ahead']);
  assert.equal(lost.fellAt, 1);
  assert.equal(lost.toBest, 18);
  assert.equal(lost.newRecord, false);
  assert.equal(lost.hotLane, 1);
  assert.match(lost.hint, /후열 없이/);
  assert.equal(lost.canRetrySame, true);
  const mixed = { coins: 40, units: [{ kind: 'shield' as const, x: 1, y: 1 }, { kind: 'archer' as const, x: 2, y: 2 }] };
  assert.match(legionResult({ phase: 'lost', wave: 3, kills: 90, breaches: [3, 11, 6], opening: mixed }, 37).hint, /가운데 진입로가 11마리 뚫렸어요/);
  assert.match(legionResult({ phase: 'lost', wave: 2, kills: 40, breaches: [0, 0, 0], opening: { ...mixed, coins: 300 } }, 37).hint, /금화 300G가 남았어요/);
  const won = legionResult({ phase: 'won', wave: 4, kills: 282, breaches: [0, 0, 0], opening: mixed }, 37);
  assert.deepEqual(won.waves, ['cleared', 'cleared', 'cleared', 'cleared']);
  assert.equal(won.fellAt, null);
  assert.equal(won.newRecord, true);
  assert.equal(won.overBest, 245);
  assert.match(won.hint, /한 마리도/);
});
