import assert from 'node:assert/strict';
import test from 'node:test';
import { actFrontier, createFrontier, stepFrontier, type Frontier } from './engine.ts';
import { coachPad, foesLeft, gateFill, waveBreak, waveNodes, waveSize } from './waveView.ts';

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

test('wave break: only in the rest before waves 2 and 3, counting down', () => {
  const s = actFrontier(createFrontier('defense'), { type: 'start' });
  assert.equal(waveBreak(s), null, 'wave 1 starts at once');
  const rest: Frontier = { ...s, wave: 2, remaining: waveSize(2), enemies: [], spawnIn: 3.2 };
  assert.deepEqual(waveBreak(rest), { wave: 2, count: 4, supply: 50 });
  assert.equal(waveBreak({ ...rest, remaining: waveSize(2) - 1 }), null, 'first wolf out ends the break');
  assert.equal(waveBreak({ ...rest, spawnIn: 0 }), null);
  assert.equal(waveBreak({ ...rest, phase: 'won' }), null);
  // The engine's own transition lands in the break.
  const cleared = stepFrontier({ ...s, remaining: 0, enemies: [], spawnIn: 1 }, .05, { x: 0, z: 0 });
  assert.equal(cleared.wave, 2);
  assert.deepEqual(waveBreak(cleared), { wave: 2, count: 4, supply: 50 });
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
