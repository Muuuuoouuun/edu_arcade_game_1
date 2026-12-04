import assert from 'node:assert/strict';
import test from 'node:test';
import { actFrontier, createFrontier, type Frontier } from './engine.ts';
import { frontierObjectives } from './marker.ts';
import { crystalPop, exitBanner, markerText, pinWidth, soloRibbon } from './soloView.ts';

const solo = (patch: Partial<Frontier> = {}): Frontier => ({ ...actFrontier(createFrontier('solo'), { type: 'start' }), ...patch });

test('ribbon: pips, gems, lock and health from the state', () => {
  const r = soloRibbon(solo({ kills: 2, crystals: [1] }));
  assert.equal(r.kills, 2);
  assert.equal(r.killsDone, false);
  assert.deepEqual(r.gems, [true, false, false]);
  assert.equal(r.open, false);
  assert.equal(r.hp, 100);
  assert.equal(r.hpFill, 1);
  const done = soloRibbon(solo({ kills: 9, crystals: [0, 1, 2], hero: { ...solo().hero, hp: 20, maxHp: 100 } }));
  assert.equal(done.kills, 6, 'pips cap at six');
  assert.ok(done.killsDone && done.open && done.low);
  assert.equal(soloRibbon(solo({ hero: { ...solo().hero, hp: NaN } })).hpFill, 0);
});

test('marker text: crystals show distance, a locked exit shows nothing, an open exit is named', () => {
  const locked = frontierObjectives(solo()).find(o => o.kind === 'exit')!;
  assert.deepEqual(markerText(locked, 52), { label: '', metres: null });
  const open = frontierObjectives(solo({ kills: 6, crystals: [0, 1, 2] })).find(o => o.kind === 'exit')!;
  assert.deepEqual(markerText(open, 23), { label: '출구', metres: 23 });
  assert.deepEqual(markerText({ kind: 'crystal' }, 31), { label: '', metres: 31 });
  assert.ok(pinWidth({ label: '', metres: null }) < pinWidth({ label: '', metres: 31 }));
  assert.ok(pinWidth({ label: '', metres: 31 }) < pinWidth({ label: '출구', metres: 31 }));
});

test('crystal pop lasts a moment after the latest pickup', () => {
  assert.equal(crystalPop(solo()), null);
  const s = solo({ crystals: [2, 0], crystalClaimedAt: { 2: 4, 0: 10 }, time: 10.5 });
  assert.equal(crystalPop(s), 2);
  assert.equal(crystalPop({ ...s, time: 12 }), null);
  assert.equal(crystalPop({ ...s, time: 9 }), null, 'clock before the pickup never pops');
});

test('exit banner shows for three seconds from the unlock', () => {
  assert.equal(exitBanner(null, 5), false);
  assert.equal(exitBanner(5, 5), true);
  assert.equal(exitBanner(5, 7.9), true);
  assert.equal(exitBanner(5, 8), false);
  assert.equal(exitBanner(5, 4), false);
});
