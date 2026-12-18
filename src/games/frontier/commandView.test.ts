import assert from 'node:assert/strict';
import test from 'node:test';
import { actFrontier, BEACON, createFrontier, CORE, distance, PADS, PATH, stepFrontier } from './engine.ts';
import { COMMAND_BUILD_REACH } from './gate.ts';
import { readFileSync } from 'node:fs';
import { BEACON_STAMP_SECONDS, RALLY, SKILL_COOLDOWN, beaconStamp, commandButtons, commandOrder, commandRoute, commanderPlate, eastThreat, emptyGate, gateEta, EMPTY_GATE, skillSweep, WOLF_SPEED, commandChain, opStep, buildTarget, firstBuildPad, COMMAND_KEYS, commandKey } from './commandView.ts';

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

test('gate alarm: an empty gate with a wolf close says how many wolves and how many seconds', () => {
  const wolf = (x: number, z: number, path: number, hp = 60) => ({ id: 90 + path, x, z, path, hp, maxHp: 60, cooldown: 0 });
  // A wolf standing on the last road corner is the last leg away, less its striking reach.
  assert.equal(gateEta(wolf(PATH[2].x, PATH[2].z, 3)), (distance(PATH[2], CORE) - 1.8) / WOLF_SPEED);
  assert.ok(gateEta(wolf(PATH[0].x, PATH[0].z, 1)) > gateEta(wolf(PATH[1].x, PATH[1].z, 2)));
  assert.equal(gateEta(wolf(CORE.x, CORE.z + 1, 3)), 0);
  const s = playing();
  assert.equal(emptyGate(s), null, 'no wolves yet');
  const away = { ...s, hero: { ...s.hero, x: RALLY.x, z: RALLY.z, target: { ...RALLY } }, enemies: [wolf(PATH[2].x, PATH[2].z, 3)], remaining: 5 };
  const near = Math.ceil((distance(PATH[2], CORE) - 1.8) / WOLF_SPEED);
  assert.deepEqual(emptyGate(away), { count: 6, seconds: near });
  assert.equal(emptyGate({ ...away, hero: { ...away.hero, x: CORE.x + 3, z: CORE.z - 3, target: { x: CORE.x + 3, z: CORE.z - 3 } } }), null, 'squad at the gate');
  assert.equal(emptyGate({ ...away, enemies: [wolf(PATH[0].x, PATH[0].z, 1)] }), null, `lead wolf more than ${EMPTY_GATE.seconds}s out`);
  assert.equal(emptyGate({ ...away, enemies: [wolf(PATH[2].x, PATH[2].z, 3, 0)] }), null, 'a dead wolf is no threat');
  assert.equal(emptyGate(actFrontier(away, { type: 'move', point: CORE })), null, 'already heading back');
  assert.equal(emptyGate({ ...away, mode: 'defense' }), null);
  // In a real run, rallying to the beacon at the start raises the alarm before the gate is hit.
  let run = actFrontier(playing(), { type: 'move', point: RALLY }), seen = false;
  for (let i = 0; i < 400 && run.phase === 'playing' && !seen; i++) { run = stepFrontier(run, .1); seen = emptyGate(run) !== null; }
  assert.ok(seen && run.coreHp === createFrontier('command').coreHp, 'the alarm comes while the gate is still whole');
});

test('작전 사슬: build two, take the beacon, hold the gate (design loop 164)', () => {
  const s = playing();
  const states = (c: ReturnType<typeof commandChain>) => c!.map(k => `${k.id}:${k.state}:${k.text}`);
  assert.deepEqual(states(commandChain(s)), ['build:now:노포 0/2', 'beacon:todo:봉화', 'gate:todo:성문'], 'start: build first');
  const left = actFrontier(s, { type: 'move', point: RALLY });
  const c = commandChain(left)!;
  assert.equal(c[0].state, 'skip', 'leaving with no towers strikes the build link');
  assert.equal(c[0].text, '노포 0');
  assert.equal(c[1].state, 'now');
  assert.match(c[1].text, /^봉화 \d+m$/);
  const built = { ...s, towers: [{ pad: 0 }, { pad: 1 }] as typeof s.towers };
  assert.deepEqual(commandChain(built)!.slice(0, 2).map(k => k.state), ['done', 'now']);
  const capturing = { ...built, hero: { ...built.hero, x: BEACON.x - 1, z: BEACON.z, target: { x: BEACON.x - 1, z: BEACON.z } }, beacon: .4 };
  assert.equal(commandChain(capturing)![1].text, '봉화 40%');
  const taken = { ...capturing, beacon: 1 };
  assert.deepEqual(commandChain(taken)!.map(k => k.state), ['done', 'done', 'now']);
  const home = actFrontier(taken, { type: 'move', point: CORE });
  assert.match(commandChain(home)![2].text, /^성문 \d+m$/);
  let run = left;
  for (let i = 0; i < 400 && !emptyGate(run); i++) run = stepFrontier(run, .1);
  const warn = commandChain(run)![2];
  assert.equal(warn.state, 'warn');
  assert.equal(warn.text, `성문 ${emptyGate(run)!.seconds}초!`, 'same seconds as the empty-gate ribbon');
  assert.equal(commandChain(createFrontier('defense')), null);
});

test('작전 칩: one big live step, the rest as numbered dots; first-build tag (design loop 216)', () => {
  const s = playing();
  const start = opStep(commandChain(s))!;
  assert.deepEqual([start.n, start.verb, start.value], [1, '노포 짓기', '0/2']);
  assert.deepEqual(start.rest.map(r => `${r.n}:${r.state}`), ['2:todo', '3:todo']);
  const pad = firstBuildPad(s);
  assert.notEqual(pad, null, 'a buildable pad is tagged at the start');
  const left = actFrontier(s, { type: 'move', point: RALLY });
  const go = opStep(commandChain(left))!;
  assert.equal(go.n, 2); assert.equal(go.verb, '봉화로'); assert.match(go.value, /^\d+m$/);
  assert.deepEqual(go.rest.map(r => `${r.n}:${r.state}`), ['1:skip', '3:todo']);
  assert.equal(firstBuildPad(left), null, 'no tag once the squad has left');
  assert.equal(firstBuildPad({ ...s, towers: [{ pad: pad! }] as typeof s.towers }), null, 'no tag after the first tower');
  let run = left;
  for (let i = 0; i < 400 && !emptyGate(run); i++) run = stepFrontier(run, .1);
  const warn = opStep(commandChain(run))!;
  assert.deepEqual([warn.n, warn.state, warn.verb, warn.value], [3, 'warn', '성문으로!', `${emptyGate(run)!.seconds}초!`]);
  const done = opStep([{ id: 'build', state: 'done', text: '노포 2/2' }, { id: 'beacon', state: 'done', text: '봉화 ✓' }, { id: 'gate', state: 'done', text: '성문' }])!;
  assert.equal(done.n, 3);
  assert.equal(opStep(null), null);
});

test('가서 짓기 (design loop 267 · 268): the chip build step always has one pad on the map', () => {
  const s = playing();
  const near = buildTarget(s)!;
  assert.equal(near.far, false, 'at the start a pad is in reach');
  assert.equal(firstBuildPad(s), near.pad, 'the 216 tag is unchanged');
  const home = { ...s, hero: { ...s.hero, x: CORE.x, z: CORE.z } };
  assert.equal(commandChain(home)![0].state, 'now', 'back at the gate the step is still ① 노포 짓기');
  assert.equal(firstBuildPad(home), null, 'nothing in build reach from the gate');
  const far = buildTarget(home)!;
  assert.equal(far.far, true);
  const nearest = PADS.map((p, i) => ({ i, d: distance(CORE, p) })).sort((a, b) => a.d - b.d)[0];
  assert.equal(far.pad, nearest.i, 'the pad nearest the squad');
  assert.equal(far.metres, Math.round(nearest.d));
  assert.ok(far.metres > COMMAND_BUILD_REACH);
  const close = { ...home, hero: { ...home.hero, x: PADS[far.pad].x + 3, z: PADS[far.pad].z } };
  assert.deepEqual(buildTarget(close), { pad: far.pad, far: false, metres: 3 }, 'within reach it turns into 여기 짓기');
  const other = PADS.findIndex((_, i) => i !== far.pad);
  const walking = actFrontier(home, { type: 'move', point: PADS[other] });
  assert.equal(buildTarget(walking)!.pad, other, 'the pad the squad walks to keeps the tag');
  assert.ok(distance(walking.hero, PADS[far.pad]) < distance(walking.hero, PADS[other]), '…even while another pad is nearer');
  assert.equal(buildTarget({ ...home, gold: 59 }), null, 'no gold, no tag');
  assert.equal(buildTarget({ ...home, towers: [{ pad: far.pad, level: 1 }] as typeof home.towers }), null, 'after the first tower');
  assert.equal(buildTarget(actFrontier(s, { type: 'move', point: RALLY })), null, 'not while the squad heads for the beacon');
  assert.equal(buildTarget(createFrontier('command')), null, 'not before the start');
  const tsx = readFileSync(new URL('../../frontier.tsx', import.meta.url), 'utf8');
  assert.match(tsx, /go=mode==='command'\?buildTarget\(state\):null/);
  assert.match(tsx, /가서 짓기 · \{go\.metres\}m/);
  assert.match(tsx, /\(추천, 가서 짓기 \$\{go\.metres\}m\)/);
});

test('desktop command keys: 1 봉화 · 2 성문 · E 충격파, only when that button works (design loop 311 · 312)', () => {
  const s = playing();
  assert.deepEqual(COMMAND_KEYS, { rally: '1', gate: '2', skill: 'e' });
  assert.deepEqual(commandKey(s, true, '1'), { type: 'move', point: RALLY });
  assert.deepEqual(commandKey(s, true, '2'), { type: 'move', point: CORE });
  assert.deepEqual(commandKey(s, true, 'E'), { type: 'skill' }, 'case-insensitive');
  assert.equal(commandKey(s, true, '3'), null);
  assert.equal(commandKey(s, true, 'w'), null, 'movement keys stay movement keys');
  assert.equal(commandKey(s, false, '1'), null, 'paused: the buttons are disabled, so are the keys');
  assert.equal(commandKey({ ...s, hero: { ...s.hero, skill: 3 } }, true, 'e'), null, 'shockwave cooling down');
  assert.equal(commandKey(actFrontier(createFrontier('solo'), { type: 'start' }), true, '1'), null, 'solo has no command keys');
  // pressing 1 sends the squad the same way as the 봉화 button
  const moved = actFrontier(s, commandKey(s, true, '1')!);
  assert.equal(commandOrder(moved)?.kind, 'beacon');
  // the tsx wires the key and shows the caps only on a fine pointer desktop
  const tsx = readFileSync(new URL('../../frontier.tsx', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../../frontier.css', import.meta.url), 'utf8');
  assert.ok(tsx.includes('commandKey(live.current,!live.current.paused,k)'));
  assert.ok(tsx.includes('aria-keyshortcuts={COMMAND_KEYS[b.id]}'));
  assert.ok(css.includes('.frontier-order-key,.frontier-order-hint{display:none}'));
  const block = css.slice(css.indexOf('Design loop 311 · 312'));
  assert.match(block, /@media \(pointer:fine\) and \(min-width:1000px\) and \(min-height:640px\)/);
});

test('command orders gather right on small landscape phones (design loop 387 · 388)', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../../frontier.css', import.meta.url), 'utf8');
  const rule = '@media (orientation:landscape) and (max-width:650px){.frontier[data-mode=command] .frontier-controls .frontier-orders{justify-content:flex-end;gap:10px}}';
  const at = css.indexOf(rule);
  assert.ok(at > 0, 'the ≤650 landscape orders rule exists');
  const spread = css.indexOf('.frontier-actions{justify-content:space-between;gap:5px}');
  assert.ok(spread >= 0 && spread < at, 'comes after the max-width:650 space-between rule');
  const base = css.indexOf('.frontier .frontier-orders{display:flex;gap:12px');
  assert.ok(base >= 0 && base < at, 'comes after the base orders rule');
});
