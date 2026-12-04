import assert from 'node:assert/strict';
import test from 'node:test';
import { actLegion, createLegion } from './engine.ts';
import { WAVE_SUPPLY, WAVE_TOTALS } from './data.ts';
import { clearedBanner, laneLeft, legionWaveNodes, padFilled, reinforceHint } from './battleView.ts';
import type { LegionState } from './types.ts';

const PADS = [
  { point: { x: 970, y: 300 }, row: 'front' as const }, { point: { x: 970, y: 450 }, row: 'front' as const },
  { point: { x: 1210, y: 300 }, row: 'back' as const }, { point: { x: 1210, y: 450 }, row: 'back' as const },
];

function started(): LegionState {
  let s = actLegion(createLegion(), { type: 'deploy', kind: 'shield', point: { x: 970, y: 300 } });
  s = actLegion(s, { type: 'start' });
  assert.equal(s.phase, 'wave');
  return s;
}

test('wave nodes: next raid is on while preparing, cleared raids are done, the last one is the boss', () => {
  const prep = legionWaveNodes(createLegion());
  assert.deepEqual(prep.map(n => n.mark), ['on', 'next', 'next', 'next']);
  assert.deepEqual(prep.map(n => n.boss), [false, false, false, true]);
  const s = started();
  assert.deepEqual(legionWaveNodes(s).map(n => n.mark), ['on', 'next', 'next', 'next']);
  assert.deepEqual(legionWaveNodes({ ...s, phase: 'intermission' }).map(n => n.mark), ['done', 'on', 'next', 'next']);
  assert.deepEqual(legionWaveNodes({ ...s, wave: 4, phase: 'won' }).map(n => n.mark), ['done', 'done', 'done', 'done']);
  assert.deepEqual(legionWaveNodes({ ...s, wave: 3, phase: 'lost' }).map(n => n.mark), ['done', 'done', 'on', 'next']);
});

test('lane markers: full lanes before spawning, shrink as enemies spawn and fall, only in a raid', () => {
  assert.deepEqual(laneLeft(createLegion()), []);
  const s = started();
  const full = laneLeft(s);
  assert.equal(full.reduce((a, l) => a + l.count, 0), WAVE_TOTALS[0]);
  assert.ok(full.every(l => l.fill === 1 && l.kind !== null));
  const late = laneLeft({ ...s, spawned: WAVE_TOTALS[0], enemies: [] });
  assert.ok(late.every(l => l.count === 0 && l.fill === 0 && !l.hot));
});

test('reinforce hint: selected unit on an empty pad of its row, another card when the selected one cannot be bought', () => {
  const s = started();
  assert.equal(padFilled(s.units, PADS[0].point), true);
  assert.deepEqual(reinforceHint(s, 'shield', PADS, 24), { kind: 'shield', pad: 1 });
  assert.deepEqual(reinforceHint(s, 'archer', PADS, 24), { kind: 'archer', pad: 2 });
  const poor = { ...s, coins: 95 };
  assert.deepEqual(reinforceHint(poor, 'shield', PADS, 24), { kind: 'archer', pad: null });
  assert.equal(reinforceHint({ ...s, coins: 0 }, 'shield', PADS, 24), null);
  assert.equal(reinforceHint(createLegion(), 'shield', PADS, 24), null);
});

test('cleared banner only between raids, with the supply the engine grants', () => {
  const s = started();
  assert.equal(clearedBanner(s), null);
  assert.deepEqual(clearedBanner({ ...s, phase: 'intermission' }), { text: '습격 1 막음!', supply: WAVE_SUPPLY });
  assert.equal(clearedBanner(createLegion()), null);
});
