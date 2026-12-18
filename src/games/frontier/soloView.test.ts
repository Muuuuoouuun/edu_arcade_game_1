import assert from 'node:assert/strict';
import test from 'node:test';
import { actFrontier, createFrontier, type Frontier } from './engine.ts';
import { frontierObjectives } from './marker.ts';
import { crystalPop, exitBanner, markerText, pinWidth, soloChain, soloRibbon, soloTarget, strikeReach, compassStep, trailPoints, wolfPacks, MISS_BUBBLE, bubbleSide, bubbleWidth, BUBBLE_H } from './soloView.ts';
import { HERO_ATTACK } from './heroAttack.ts';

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

test('goal chain: wolves now, then crystals, then the exit', () => {
  assert.deepEqual(soloChain(solo()).map(c => c.state), ['now', 'next', 'next']);
  assert.deepEqual(soloChain(solo({ kills: 6, crystals: [0] })).map(c => [c.state, c.value]), [['done', '6/6'], ['now', '1/3'], ['next', '출구']]);
  assert.deepEqual(soloChain(solo({ kills: 9, crystals: [0, 1, 2] })).map(c => c.state), ['done', 'done', 'now']);
});

test('target: nearest wolf first, a crystal in reach wins, then crystals, then the open exit', () => {
  const s = solo();
  const t = soloTarget(s)!;
  assert.equal(t.kind, 'wolf');
  const nearest = Math.min(...s.enemies.map(e => Math.hypot(e.x - s.hero.x, e.z - s.hero.z)));
  assert.equal(t.metres, Math.round(nearest));
  assert.equal(soloTarget(solo({ hero: { ...s.hero, x: -19, z: -12 } }))!.id, 'crystal-0');
  assert.equal(soloTarget(solo({ kills: 6, crystals: [0, 2] }))!.id, 'crystal-1');
  assert.equal(soloTarget(solo({ kills: 6, crystals: [0, 1, 2] }))!.kind, 'exit');
  assert.equal(soloTarget(solo({ enemies: [], kills: 3, crystals: [0, 1, 2] })), null);
});

test('trail dots stop short of both ends; packs group neighbours and sort by distance', () => {
  const dots = trailPoints({ x: 0, z: 0 }, { x: 10, z: 0 });
  assert.ok(dots.length >= 5 && dots[0].x >= 1.2 && dots.at(-1)!.x <= 8.8);
  assert.deepEqual(trailPoints({ x: 0, z: 0 }, { x: 2, z: 0 }), []);
  const wolf = (id: number, x: number, z: number, hp = 60) => ({ id, x, z, hp, maxHp: 60, cooldown: 0, path: 0 });
  const packs = wolfPacks(solo({ hero: { ...solo().hero, x: 0, z: 0 }, enemies: [wolf(1, 20, 0), wolf(2, 23, 0), wolf(3, 26, 0), wolf(4, -6, 0), wolf(5, 0, 30, 0)] }), 5);
  assert.deepEqual(packs.map(p => [p.count, p.metres]), [[1, 6], [3, 23]]);
  assert.equal(wolfPacks(solo(), 5, 1).length, 1);
});

test('망치 거리 고리: the nearest live wolf, and in reach exactly when the hammer would land', () => {
  const s = { ...createFrontier('solo'), phase: 'playing' as const };
  const wolf = (dx: number, hp = 40, id = 1) => ({ ...s.enemies[0] ?? {}, id, x: s.hero.x + dx, z: s.hero.z, hp, maxHp: 40, path: 1, cooldown: 0 }) as Frontier['enemies'][number];
  assert.equal(strikeReach({ ...s, enemies: [] }), null, 'nothing to hit');
  assert.deepEqual(strikeReach({ ...s, enemies: [wolf(19.4), wolf(30, 40, 2)] }), { inReach: false, metres: 19, at: { x: s.hero.x + 19.4, z: s.hero.z } });
  assert.deepEqual(strikeReach({ ...s, enemies: [wolf(19.4), wolf(HERO_ATTACK.reach - .1, 40, 2)] }), { inReach: true, metres: 3, at: { x: s.hero.x + HERO_ATTACK.reach - .1, z: s.hero.z } });
  assert.deepEqual(strikeReach({ ...s, enemies: [wolf(-8, 0), wolf(-12, 40, 2), wolf(14, 40, 3)] })!.at, { x: s.hero.x - 12, z: s.hero.z }, 'the nearest living wolf, not the dead one');
  assert.equal(strikeReach({ ...s, enemies: [wolf(HERO_ATTACK.reach + .01)] })!.inReach, false, 'just outside reach');
  assert.equal(strikeReach({ ...s, enemies: [wolf(1, 0)] }), null, 'a dead wolf does not count');
  assert.equal(strikeReach({ ...s, enemies: [wolf(.2)] })!.metres, 1, 'never 0m');
  assert.equal(strikeReach({ ...s, mode: 'command', enemies: [wolf(1)] }), null);
  assert.equal(strikeReach({ ...s, phase: 'ready', enemies: [wolf(1)] }), null);
  // The engine agrees: a strike with a wolf in reach starts an attack, out of reach it only leaves the message.
  const near = actFrontier({ ...s, enemies: [wolf(HERO_ATTACK.reach - .3)] }, { type: 'attack' });
  assert.ok(near.hero.attack, 'in reach → the hammer swings');
  const far = actFrontier({ ...s, enemies: [wolf(19)] }, { type: 'attack' });
  assert.equal(far.hero.attack, undefined);
  assert.ok(MISS_BUBBLE > 1);
});

test('늑대 쪽: a screen angle becomes one of eight words and arrows', () => {
  const at = (deg: number) => { const c = compassStep(deg); return `${c.glyph}${c.word}`; };
  assert.deepEqual([0, 45, 90, 135, 180, 225, 270, 315].map(at), ['→오른쪽', '↘오른쪽 아래', '↓아래', '↙왼쪽 아래', '←왼쪽', '↖왼쪽 위', '↑위', '↗오른쪽 위']);
  assert.equal(at(-90), '↑위', 'atan2 gives negative angles for up');
  assert.equal(at(-180), '←왼쪽');
  assert.equal(at(22), '→오른쪽', 'under half a step rounds back');
  assert.equal(at(23), '↘오른쪽 아래');
  assert.equal(at(-23), '↗오른쪽 위');
  assert.equal(at(359), '→오른쪽');
  assert.equal(at(720 + 90), '↓아래');
});

test('bubble side: hops above the head only when it would cover a pack tag (design loop 247 · 248)', () => {
  // 844×390 capture: bubble under the ring at y≈222, pack tag ×2 32m centred just under it.
  const w = bubbleWidth('오른쪽 늑대 27m', true);
  assert.ok(w > 120 && w < 200, `width ${w}`);
  assert.equal(bubbleSide(420, w, 222, 140, [{ x: 456, y: 232, width: 88 }]), 'up');
  // Tag far away (desktop): stay under the ring.
  assert.equal(bubbleSide(600, w, 520, 430, [{ x: 1100, y: 240, width: 88 }]), 'down');
  assert.equal(bubbleSide(600, w, 520, 430, []), 'down');
  // Tags both above and below: keep the old place rather than jump onto another tag.
  assert.equal(bubbleSide(420, w, 222, 140, [{ x: 456, y: 232, width: 88 }, { x: 430, y: 150, width: 88 }]), 'down');
  // Edges just touching do not count.
  assert.equal(bubbleSide(420, 100, 222, 140, [{ x: 420, y: 222 + BUBBLE_H + 15, width: 88 }]), 'down');
});

test('pinLater: crystal pins wait while wolves are owed, unless one is the current target (design loop 367 · 368)', async () => {
  const { pinLater } = await import('./soloView.ts');
  const { SOLO_EXIT } = await import('./engine.ts');
  const s = createFrontier('solo');
  const target = soloTarget(s);
  const crystals = frontierObjectives(s).filter(o => o.kind === 'crystal');
  assert.ok(crystals.length > 0);
  for (const c of crystals) assert.equal(pinLater(s, 'crystal', c.id), c.id !== target?.id, c.id);
  assert.equal(pinLater(s, 'wolf', 'wolf-1'), false, 'wolves never dim');
  assert.equal(pinLater(s, 'exit', 'exit'), false);
  const done = { ...s, kills: SOLO_EXIT.kills };
  for (const c of crystals) assert.equal(pinLater(done, 'crystal', c.id), false, 'crystal stage: all crystal pins bright');
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../../frontier.css', import.meta.url), 'utf8');
  assert.match(css, /\.frontier-marker\[data-pin\]\[data-later\]\{opacity:\.6;scale:\.8/);
  assert.match(css, /\.frontier-marker\[data-pin\]\[data-later\] b\{display:none\}/);
  const tsx = readFileSync(new URL('../../frontier.tsx', import.meta.url), 'utf8');
  assert.ok(tsx.includes("data-later={mode==='solo'&&pinLater(state,m.kind,m.id)||undefined}"));
});
