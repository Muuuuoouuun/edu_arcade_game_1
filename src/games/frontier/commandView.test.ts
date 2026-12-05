import assert from 'node:assert/strict';
import test from 'node:test';
import { actFrontier, BEACON, createFrontier, CORE, distance } from './engine.ts';
import { BEACON_STAMP_SECONDS, RALLY, SKILL_COOLDOWN, beaconStamp, commandButtons, commandOrder, commandRoute, commanderPlate, eastThreat, skillSweep } from './commandView.ts';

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

test('commanderPlate reports health, squad and the current order', () => {
  const s = playing();
  let p = commanderPlate(s);
  assert.equal(p.squad, 3);
  assert.equal(p.fill, 1);
  assert.equal(p.low, false);
  assert.equal(p.order, '성문 지키기', 'starts beside the gate');
  const moving = actFrontier(s, { type: 'move', point: RALLY });
  p = commanderPlate(moving);
  assert.match(p.order, /^봉화로 이동 · \d+m$/);
  const hurt = { ...moving, hero: { ...moving.hero, hp: 40 } };
  assert.equal(commanderPlate(hurt).low, true);
  const atBeacon = { ...s, hero: { ...s.hero, x: BEACON.x - 1, z: BEACON.z, target: { x: BEACON.x - 1, z: BEACON.z } }, beacon: .5 };
  assert.equal(commanderPlate(atBeacon).order, '봉화 확보 중 50%');
  assert.equal(commanderPlate({ ...atBeacon, beacon: 1 }).order, '봉화 지키기');
});

test('skillSweep runs from 1 after a cast down to 0', () => {
  const s = playing();
  assert.equal(skillSweep(s), 0);
  assert.equal(skillSweep({ ...s, hero: { ...s.hero, skill: SKILL_COOLDOWN } }), 1);
  assert.equal(skillSweep({ ...s, hero: { ...s.hero, skill: 3 } }), .5);
});

test('eastThreat counts the east-road wolves still to come from wave 2', () => {
  const s = playing();
  assert.equal(eastThreat({ ...s, wave: 1, remaining: 8 }), null, 'wave 1 has no east road');
  assert.deepEqual(eastThreat({ ...s, wave: 2, remaining: 10, spawnIn: 3.2 }), { count: 5, seconds: 4 });
  assert.deepEqual(eastThreat({ ...s, wave: 3, remaining: 3, spawnIn: 1 }), { count: 1, seconds: 1 });
  assert.equal(eastThreat({ ...s, wave: 3, remaining: 1 }), null, 'the last one comes from the west');
});

test('beaconStamp shows briefly after capture with the real reward', () => {
  assert.equal(beaconStamp(null, 5), null);
  assert.deepEqual(beaconStamp(10, 11), { reward: 120 });
  assert.equal(beaconStamp(10, 10 + BEACON_STAMP_SECONDS), null);
});
