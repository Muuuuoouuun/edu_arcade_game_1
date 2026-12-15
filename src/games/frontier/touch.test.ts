import assert from 'node:assert/strict';
import test from 'node:test';
import { actFrontier, createFrontier, CRYSTALS, EXIT, SOLO_EXIT, type Frontier } from './engine.ts';
import { frontierStatus, heldKeys, soloInteract, stickAxis } from './touch.ts';

test('stick: dead zone, clamp to the rim and screen-up is −z like the W key', () => {
  assert.deepEqual(stickAxis(5, 5, 50), { x: 0, z: 0 });
  const up = stickAxis(0, -50, 50);
  assert.ok(Math.abs(up.x) < 1e-9);
  assert.ok(Math.abs(up.z + 1) < 1e-9);
  const far = stickAxis(300, 0, 50);
  assert.ok(Math.abs(far.x - 1) < 1e-9, 'past the rim the length stays 1');
  const diag = stickAxis(30, 30, 50);
  assert.ok(Math.hypot(diag.x, diag.z) <= 1 + 1e-9);
  assert.ok(Math.abs(diag.x - diag.z) < 1e-9, 'direction is kept');
  const half = stickAxis(25, 0, 50);
  assert.ok(half.x > 0 && half.x < 1, 'partial tilt gives partial speed');
  for (const [dx, dy, r] of [[NaN, 0, 50], [0, Infinity, 50], [10, 10, 0], [10, 10, -4]]) assert.deepEqual(stickAxis(dx, dy, r), { x: 0, z: 0 });
});

const solo = (patch: Partial<Frontier> = {}) => ({ ...createFrontier('solo'), phase: 'playing' as const, ...patch });

test('interact target agrees with the engine: crystal in reach, then the open exit', () => {
  const start = solo();
  assert.equal(soloInteract(start), null);
  const atCrystal = solo({ hero: { ...start.hero, x: CRYSTALS[1].x + 1, z: CRYSTALS[1].z } });
  assert.equal(soloInteract(atCrystal), 'crystal');
  const picked = actFrontier(atCrystal, { type: 'interact' });
  assert.deepEqual(picked.crystals, [1], 'the engine really picks it up');
  assert.equal(soloInteract(picked), null, 'a claimed crystal is no longer a target');
  const atExitLocked = solo({ hero: { ...start.hero, x: EXIT.x, z: EXIT.z }, crystals: [0, 1], kills: 6 });
  assert.equal(soloInteract(atExitLocked), null);
  const atExitOpen = { ...atExitLocked, crystals: [0, 1, 2], kills: SOLO_EXIT.kills };
  assert.equal(soloInteract(atExitOpen), 'exit');
  assert.equal(actFrontier(atExitOpen, { type: 'interact' }).phase, 'won');
  assert.equal(soloInteract({ ...atCrystal, mode: 'defense' }), null);
});

test('status: expedition checklist and defense health/wave', () => {
  const s = solo({ kills: 9, crystals: [0, 2] });
  const items = frontierStatus(s);
  assert.deepEqual(items.slice(0, 2).map(i => [i.label, i.value, i.done]), [['적', '6/6', true], ['수정', '2/3', false]]);
  assert.equal(items[2].active, false);
  assert.equal(frontierStatus(solo({ kills: 6, crystals: [0, 1, 2] }))[2].active, true);
  const d = { ...createFrontier('defense'), wave: 2, coreHp: 40, gold: 75 };
  assert.deepEqual(frontierStatus(d).map(i => [i.label, i.value, !!i.low]), [['웨이브', '2/3', false], ['성문', '40', true], ['금화', '75', false]]);
  assert.equal(frontierStatus(createFrontier('defense'))[0].value, '1/3', 'before the first wave reads 1/3, not 0/3');
  assert.equal(frontierStatus({ ...createFrontier('command'), beacon: .42 }).at(-1)?.value, '42%');
});

test('held keys light the W·A·S·D card, arrows share the caps', () => {
  assert.deepEqual(heldKeys([]), { w: false, a: false, s: false, d: false });
  assert.deepEqual(heldKeys(['w', 'd']), { w: true, a: false, s: false, d: true });
  assert.deepEqual(heldKeys(['arrowup', 'arrowleft']), { w: true, a: true, s: false, d: false });
  assert.deepEqual(heldKeys(new Set(['ArrowDown', 'q'])), { w: false, a: false, s: true, d: false }, 'case-insensitive, skill keys ignored');
  assert.deepEqual(heldKeys(['a', 'd']), { w: false, a: true, s: false, d: true }, 'opposite keys both light');
});
