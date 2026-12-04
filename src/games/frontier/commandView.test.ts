import assert from 'node:assert/strict';
import test from 'node:test';
import { actFrontier, createFrontier, CORE, distance } from './engine.ts';
import { RALLY, commandButtons, commandOrder, commandRoute } from './commandView.ts';

const playing = () => actFrontier(createFrontier('command'), { type: 'start' });

test('commandRoute crosses the bridge instead of a straight line', () => {
  const route = commandRoute({ x: -14, z: 14 }, RALLY);
  const last = route[route.length - 1];
  assert.ok(distance(last, RALLY) < .6, 'ends at the rally spot');
  // While on the bridge span (x between 3 and 9) the path stays on z = 0.
  for (const p of route) if (p.x > 3.2 && p.x < 8.8) assert.ok(Math.abs(p.z) < .3, `off the bridge at ${p.x},${p.z}`);
  for (let i = 1; i < route.length - 1; i++) assert.ok(distance(route[i - 1], route[i]) <= 2.6);
});

test('commandOrder names the destination and is empty once arrived', () => {
  assert.equal(commandOrder(createFrontier('command')), null, 'not playing yet');
  const s = playing();
  assert.equal(commandOrder(s), null, 'standing still');
  const rally = actFrontier(s, { type: 'move', point: RALLY });
  assert.equal(commandOrder(rally)?.kind, 'beacon');
  assert.ok((commandOrder(rally)?.distance ?? 0) > 20);
  const home = actFrontier({ ...rally, hero: { ...rally.hero, x: 0, z: 5 } }, { type: 'move', point: CORE });
  assert.equal(commandOrder(home)?.kind, 'gate');
  const ground = actFrontier(s, { type: 'move', point: { x: -6, z: 10 } });
  assert.equal(commandOrder(ground)?.kind, 'ground');
  assert.equal(commandOrder(actFrontier(createFrontier('solo'), { type: 'start' })), null, 'solo has no orders');
});

test('commandButtons light the current order and count down the shockwave', () => {
  const s = actFrontier(playing(), { type: 'move', point: RALLY });
  const [rally, gate, skill] = commandButtons(s, true);
  assert.equal(rally.active, true);
  assert.equal(gate.active, false);
  assert.equal(skill.disabled, false);
  const cooling = commandButtons({ ...s, hero: { ...s.hero, skill: 4.2 } }, true)[2];
  assert.equal(cooling.cooldown, 5);
  assert.equal(cooling.disabled, true);
  assert.ok(commandButtons(s, false).every(b => b.disabled));
  assert.equal(commandButtons({ ...s, beacon: 1 }, true)[0].done, true);
});
