import assert from 'node:assert/strict';
import test from 'node:test';
import { CALL_BONUS, DEFENSE_PREP, PADS, actFrontier, createFrontier, stepFrontier, type Frontier } from './engine.ts';
import { bestPad, coachPad, foesLeft, gateAlarm, gateFill, pathCover, waveBreak, waveNodes, waveSize } from './waveView.ts';

const run = (s: Frontier, seconds: number) => { for (let t = 0; t < seconds; t += .05) s = stepFrontier(s, .05, { x: 0, z: 0 }); return s; };

test('wave nodes: current on, cleared done, a won battle all done', () => {
  const s = createFrontier('defense');
  assert.deepEqual(waveNodes(s).map(n => n.state), ['on', 'next', 'next']);
  assert.deepEqual(waveNodes({ ...s, phase: 'playing', wave: 2 }).map(n => n.state), ['done', 'on', 'next']);
  assert.deepEqual(waveNodes({ ...s, phase: 'won', wave: 3 }).map(n => n.state), ['done', 'done', 'done']);
});

test('wave size matches the engine refill and the first wave', () => {
  const s = actFrontier(createFrontier('defense'), { type: 'start' });
  assert.equal(s.remaining, waveSize(1));
  assert.deepEqual([1, 2, 3].map(waveSize), [8, 10, 12]);
});

test('gate fill and foes left are clamped counts', () => {
  assert.equal(gateFill({ coreHp: 180 }), 1);
  assert.equal(gateFill({ coreHp: 45 }), .25);
  assert.equal(gateFill({ coreHp: -9 }), 0);
  assert.equal(gateFill({ coreHp: NaN }), 0);
  const s = actFrontier(createFrontier('defense'), { type: 'start' });
  assert.equal(foesLeft(s), 8);
  const later = run(s, 2);
  assert.equal(foesLeft(later), later.remaining + later.enemies.length);
  assert.equal(foesLeft(later), 8, 'spawning moves wolves from the den to the field, the total stays');
});

test('wave break: the rest before waves 2 and 3, counting down', () => {
  const s = actFrontier(createFrontier('command'), { type: 'start' });
  assert.equal(waveBreak(s), null, '지휘 wave 1 starts at once');
  const rest: Frontier = { ...s, wave: 2, remaining: waveSize(2), enemies: [], spawnIn: 3.2 };
  assert.deepEqual(waveBreak(rest), { wave: 2, count: 4, total: 4, supply: 50, bonus: 8 });
  assert.equal(waveBreak({ ...rest, remaining: waveSize(2) - 1 }), null, 'first wolf out ends the break');
  assert.equal(waveBreak({ ...rest, spawnIn: 0 }), null);
  assert.equal(waveBreak({ ...rest, phase: 'won' }), null);
  // The engine's own transition lands in the break.
  const cleared = stepFrontier({ ...s, remaining: 0, enemies: [], spawnIn: 1 }, .05, { x: 0, z: 0 });
  assert.equal(cleared.wave, 2);
  assert.deepEqual(waveBreak(cleared), { wave: 2, count: 4, total: 4, supply: 50, bonus: 8 });
});

test('coach pad: first visit in 성문 방어 only, until a pad is chosen or built', () => {
  const s = actFrontier(createFrontier('defense'), { type: 'start' });
  const pad = coachPad(s, null);
  assert.equal(typeof pad, 'number');
  assert.ok(pad! <= 3, 'one of the four defense pads');
  assert.equal(coachPad(s, 1), null);
  assert.equal(coachPad({ ...s, paused: true }, null), null);
  assert.equal(coachPad(createFrontier('defense'), null), null, 'not on the briefing');
  assert.equal(coachPad(actFrontier(s, { type: 'build', pad: pad! }), null), null);
  assert.equal(coachPad(actFrontier(createFrontier('command'), { type: 'start' }), null), null);
});

test('성문 방어 build window: wave 1 waits 8 s, calling it early pays 2 gold a second', () => {
  const s = actFrontier(createFrontier('defense'), { type: 'start' });
  assert.equal(s.spawnIn, DEFENSE_PREP);
  assert.deepEqual(waveBreak(s), { wave: 1, count: 8, total: 8, supply: 0, bonus: 16 });
  assert.equal(waveBreak(actFrontier(createFrontier('command'), { type: 'start' })), null, '지휘 keeps its quick start');
  const later = stepFrontier(s, 3.2, { x: 0, z: 0 });
  assert.equal(later.enemies.length, 0, 'no wolf before the window ends');
  const called = actFrontier(later, { type: 'call' });
  assert.equal(called.gold, later.gold + Math.ceil(later.spawnIn) * CALL_BONUS);
  assert.equal(called.spawnIn, 0);
  assert.equal(waveBreak(called), null);
  assert.equal(actFrontier(called, { type: 'call' }), called, 'only while a wave waits');
  assert.equal(stepFrontier(called, .05, { x: 0, z: 0 }).enemies.length, 1, 'the wave leaves at once');
  const solo = actFrontier(createFrontier('solo'), { type: 'start' });
  assert.equal(actFrontier(solo, { type: 'call' }), solo);
});

test('recommended pad: the empty pad covering the most wolf path, kept while a tower is affordable', () => {
  const s = actFrontier(createFrontier('defense'), { type: 'start' });
  const pad = coachPad(s, null)!;
  const covers = [0, 1, 2, 3].map(i => pathCover(PADS[i]));
  assert.equal(covers[pad], Math.max(...covers));
  assert.ok(covers[pad] > 0);
  assert.equal(bestPad(s), pad);
  const built = actFrontier(s, { type: 'build', pad });
  assert.notEqual(bestPad(built), pad, 'moves on once built');
  assert.equal(bestPad({ ...built, gold: 59 }), null, 'only while 60 gold is in hand');
  assert.equal(bestPad({ ...s, mode: 'command' }), null);
});

test('gate alarm: ring right after a bite, wolves biting, low at a third', () => {
  const s = { ...actFrontier(createFrontier('defense'), { type: 'start' }), time: 10 };
  assert.deepEqual(gateAlarm(s), { hit: false, biting: 0, low: false });
  assert.equal(gateAlarm({ ...s, coreHitAt: 9.7 })!.hit, true);
  assert.equal(gateAlarm({ ...s, coreHitAt: 9.3 })!.hit, false);
  assert.equal(gateAlarm({ ...s, coreHp: 60 })!.low, true);
  assert.equal(gateAlarm({ ...s, coreHp: 61 })!.low, false);
  assert.equal(gateAlarm({ ...s, coreHp: 0 })!.low, false);
  const wolf = { id: 1, x: 0, z: 0, hp: 40, cooldown: 0, path: 1 };
  assert.equal(gateAlarm({ ...s, enemies: [{ ...wolf, attack: { target: 'core' } as never }, { ...wolf, id: 2, attack: { target: 'hero' } as never }, { ...wolf, id: 3 }] })!.biting, 1);
  assert.equal(gateAlarm({ ...s, mode: 'solo' }), null);
  assert.equal(gateAlarm({ ...s, phase: 'won' }), null);
});
