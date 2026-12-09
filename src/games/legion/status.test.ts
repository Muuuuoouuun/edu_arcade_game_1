import assert from 'node:assert/strict';
import test from 'node:test';
import { actLegion, createLegion, stepLegion } from './engine.ts';
import { WAVE_COUNT, WAVE_TOTALS } from './data.ts';
import { LEGION_TOWN_HP, cardBlock, laneForecast, legionStatus, populationFill, raidLeft, unitRow } from './status.ts';
import type { LegionState } from './types.ts';

const ready = () => actLegion(createLegion(), { type: 'deploy', kind: 'shield', point: { x: 1050, y: 450 } });

test('preparing previews the coming wave split by entry lane', () => {
  const s = createLegion();
  const st = legionStatus(s);
  assert.equal(st.preview, true);
  assert.equal(st.wave, 1);
  assert.equal(st.waves, WAVE_COUNT);
  assert.deepEqual(st.lanes, [16, 16, 16]);
  assert.equal(st.remaining, WAVE_TOTALS[0]);
  assert.equal(st.hotLane, null, 'an even split has no single dangerous lane');
  assert.equal(st.hp, LEGION_TOWN_HP);
  assert.equal(s.hp, LEGION_TOWN_HP, 'the display maximum matches the starting town health');
});

test('during a wave the count is enemies still to spawn plus alive ones, by the lane they really use', () => {
  let s = actLegion(ready(), { type: 'start' });
  assert.equal(s.phase, 'wave');
  for (let i = 0; i < 120; i++) {
    s = stepLegion(s, 1 / 30);
    const st = legionStatus(s);
    assert.equal(st.preview, false);
    assert.equal(st.remaining, WAVE_TOTALS[0] - s.spawned + s.enemies.filter(e => e.hp > 0).length);
    const alive = [0, 1, 2].map(l => s.enemies.filter(e => e.hp > 0 && e.lane === l).length);
    const waiting = [0, 1, 2].map(l => Array.from({ length: WAVE_TOTALS[0] - s.spawned }, (_, k) => (s.spawned + k) % 3).filter(x => x === l).length);
    assert.deepEqual(st.lanes, alive.map((n, l) => n + waiting[l]));
  }
});

test('the hot lane is the single lane with the most enemies', () => {
  const base = actLegion(ready(), { type: 'start' });
  const s: LegionState = {
    ...base,
    spawned: WAVE_TOTALS[0],
    enemies: [1, 1, 1, 0, 2].map((lane, i) => ({ id: 900 + i, kind: 'sprout', hp: 10, maxHp: 64, x: 100, y: 450, lane, progress: 0, cooldown: 0, hit: 0, slow: 0, facing: 1 })),
  };
  const st = legionStatus(s);
  assert.deepEqual(st.lanes, [1, 3, 1]);
  assert.equal(st.hotLane, 1);
  assert.equal(st.remaining, 5);
});

test('status is read-only and handles the finished battle', () => {
  const s = actLegion(ready(), { type: 'start' });
  const snapshot = structuredClone(s);
  legionStatus(s);
  assert.deepEqual(s, snapshot);
  const lost: LegionState = { ...s, phase: 'lost', hp: -3, enemies: [] };
  const st = legionStatus(lost);
  assert.equal(st.hp, 0);
  assert.equal(st.remaining, 0);
  assert.equal(st.preview, false);
  const won: LegionState = { ...s, phase: 'won', wave: WAVE_COUNT, enemies: [] };
  assert.equal(legionStatus(won).wave, WAVE_COUNT);
});

test('card block: shortfall in gold, a full army first', () => {
  const archer = { cost: 30, count: 2 };
  assert.equal(cardBlock(30, 0, 24, archer), null);
  assert.deepEqual(cardBlock(18, 0, 24, archer), { reason: 'gold', label: '12 G 부족' });
  assert.equal(cardBlock(99, 22, 24, archer), null, 'exactly reaching the cap is allowed');
  assert.deepEqual(cardBlock(99, 23, 24, archer), { reason: 'cap', label: '병력 가득' });
  assert.deepEqual(cardBlock(0, 24, 24, archer), { reason: 'cap', label: '병력 가득' }, 'more gold would not help');
});

test('laneForecast matches the spawn rules lane by lane', () => {
  const w1 = laneForecast(1);
  assert.equal(w1.length, 3);
  assert.deepEqual(w1[0].kinds, [{ kind: 'wood', count: 12 }, { kind: 'frostwolf', count: 4 }]);
  assert.deepEqual(w1[1].kinds, [{ kind: 'sprout', count: 13 }, { kind: 'frostwolf', count: 3 }]);
  assert.deepEqual(w1.map(l => l.total), [16, 16, 16]);
  // Wood soldiers are the toughest of wave 1, so the top lane carries the most health.
  assert.deepEqual(w1.map(l => l.heavy), [true, false, false]);
});

test('laneForecast sums to the wave size and puts the boss first in the last wave', () => {
  for (let w = 1; w <= 4; w++) assert.equal(laneForecast(w).reduce((a, l) => a + l.total, 0), [48, 60, 78, 96][w - 1]);
  const bossLane = laneForecast(4).find(l => l.kinds.some(k => k.kind === 'boss'));
  assert.ok(bossLane);
  assert.equal(bossLane.kinds[0].kind, 'boss');
  assert.deepEqual(laneForecast(0), []);
  assert.deepEqual(laneForecast(5), []);
});

test('legionStatus carries the forecast only while preparing', () => {
  const prep = legionStatus(createLegion());
  assert.equal(prep.forecast.length, 3);
  assert.equal(legionStatus({ ...createLegion(), phase: 'wave', wave: 1 }).forecast.length, 0);
});

test('unitRow sends tanks to the front and shooters to the back', () => {
  assert.equal(unitRow('shield'), 'front');
  assert.equal(unitRow('beast'), 'front');
  assert.equal(unitRow('archer'), 'back');
  assert.equal(unitRow('mage'), 'back');
});

test('populationFill is clamped and safe for a zero cap', () => {
  assert.equal(populationFill(6, 24), .25);
  assert.equal(populationFill(30, 24), 1);
  assert.equal(populationFill(-2, 24), 0);
  assert.equal(populationFill(3, 0), 0);
});

test('raid left: whole wave at the start, falls as enemies die, null outside a running wave (design loop 168)', () => {
  assert.equal(raidLeft(createLegion()), null, 'preparing keeps the plain node');
  let s = actLegion(ready(), { type: 'start' });
  assert.deepEqual(raidLeft(s), { left: WAVE_TOTALS[0], total: WAVE_TOTALS[0] });
  let low: number = WAVE_TOTALS[0];
  for (let i = 0; i < 30 * 60 && s.phase === 'wave'; i++) {
    s = stepLegion(s, 1 / 30);
    const r = raidLeft(s);
    if (s.phase !== 'wave') { assert.equal(r, null); break; }
    assert.equal(r!.total, WAVE_TOTALS[0]);
    assert.equal(r!.left, legionStatus(s).remaining);
    assert.ok(r!.left <= low, 'never climbs back up within a wave');
    low = r!.left;
  }
  assert.ok(low < WAVE_TOTALS[0], 'some enemies were beaten');
});
