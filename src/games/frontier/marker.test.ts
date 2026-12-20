import assert from 'node:assert/strict';
import test from 'node:test';
import { createFrontier, CRYSTALS, EXIT, SOLO_EXIT } from './engine.ts';
import { arrowReach, edgeMarker, spreadMarkers, frontierObjectives, objectiveDistance } from './marker.ts';

test('objectives: beacon until captured, crystals until picked, exit locked until ready, none in defense', () => {
  assert.deepEqual(frontierObjectives(createFrontier('defense')), []);
  const command = createFrontier('command');
  assert.deepEqual(frontierObjectives(command).map(o => o.label), ['봉화']);
  assert.deepEqual(frontierObjectives({ ...command, beacon: .42 }).map(o => o.label), ['봉화 42%']);
  assert.deepEqual(frontierObjectives({ ...command, beacon: 1 }), []);
  const solo = createFrontier('solo');
  const fresh = frontierObjectives(solo);
  assert.deepEqual(fresh.map(o => o.id), ['crystal-0', 'crystal-1', 'crystal-2', 'exit']);
  assert.equal(fresh.at(-1)!.locked, true);
  const two = frontierObjectives({ ...solo, crystals: [0, 2] });
  assert.deepEqual(two.map(o => o.id), ['crystal-1', 'exit']);
  assert.deepEqual(two[0].point, CRYSTALS[1]);
  const ready = frontierObjectives({ ...solo, crystals: [0, 1, 2], kills: SOLO_EXIT.kills });
  assert.deepEqual(ready.map(o => [o.label, o.locked]), [['출구', false]]);
  assert.deepEqual(ready[0].point, EXIT);
});

test('objective distance is whole metres from the hero', () => {
  const [beacon] = frontierObjectives(createFrontier('command'));
  assert.equal(objectiveDistance({ x: 19, z: -12 }, beacon), 5);
});

test('edge marker: on-screen points stay put, off-screen points clamp to the inset edge in the same direction', () => {
  const inside = edgeMarker({ x: 0, y: 0, z: .5 }, 800, 400);
  assert.deepEqual(inside, { x: 400, y: 200, onScreen: true, angle: 0 });
  const right = edgeMarker({ x: 3, y: 0, z: .5 }, 800, 400, 20);
  assert.equal(right.onScreen, false);
  assert.ok(Math.abs(right.x - 780) < 1e-9 && Math.abs(right.y - 200) < 1e-9);
  assert.equal(right.angle, 0);
  const upLeft = edgeMarker({ x: -2, y: 4, z: .5 }, 800, 400, 20);
  assert.ok(Math.abs(upLeft.y - 20) < 1e-9, 'the larger overshoot (vertical) hits the top inset');
  assert.ok(upLeft.x > 20 && upLeft.x < 400, 'still left of centre');
  assert.ok(upLeft.angle < -90 && upLeft.angle > -180, 'arrow points up-left');
});

test('edge marker: a point behind the camera is mirrored so the arrow points the way to turn', () => {
  const behind = edgeMarker({ x: .3, y: .1, z: 1.2 }, 800, 400, 20);
  assert.equal(behind.onScreen, false);
  assert.ok(behind.x < 400, 'mirrored to the left half');
  assert.ok(Math.abs(behind.x - 20) < 1e-6, "pushed to the left inset");
  assert.ok(behind.y > 200 && behind.y <= 380);
});

test('arrow reach: sideways uses the half width, up/down the half height, diagonals the nearer border', () => {
  assert.equal(arrowReach(0, 40, 12), 43);
  assert.equal(arrowReach(180, 40, 12), 43);
  assert.ok(Math.abs(arrowReach(-90, 40, 12) - 15) < 1e-9);
  assert.ok(Math.abs(arrowReach(45, 40, 12) - (12 * Math.SQRT2 + 3)) < 1e-9);
});

test('edge marker: an uneven safe box keeps markers above the control strip and below the status chip', () => {
  const box = { top: 50, right: 60, bottom: 100, left: 60 };
  const down = edgeMarker({ x: 0, y: -3, z: .5 }, 800, 400, box);
  assert.equal(down.onScreen, false);
  assert.ok(Math.abs(down.y - 300) < 1e-9 && Math.abs(down.x - 400) < 1e-9);
  assert.equal(down.angle, 90);
  const lowCorner = edgeMarker({ x: .2, y: -.9, z: .5 }, 800, 400, box);
  assert.equal(lowCorner.onScreen, false, 'inside the screen but under the controls counts as off');
  assert.ok(lowCorner.y <= 300 + 1e-9);
  const up = edgeMarker({ x: 0, y: 3, z: .5 }, 800, 400, box);
  assert.ok(Math.abs(up.y - 50) < 1e-9);
});

test('spread: overlapping chips step apart by one row, separate chips stay put', () => {
  const out = spreadMarkers([{ id: 'a', x: 590, y: 272, width: 70 }, { id: 'b', x: 608, y: 272, width: 94 }, { id: 'c', x: 200, y: 272, width: 70 }], 24, 4, 50, 300);
  assert.deepEqual(out.map(m => [m.id, m.y]), [['a', 272], ['b', 244], ['c', 272]]);
  const atTop = spreadMarkers([{ x: 400, y: 52, width: 70 }, { x: 410, y: 52, width: 70 }], 24, 4, 50, 300);
  assert.equal(atTop[1].y, 80, 'moves down when there is no room above');
});

test('command beacon marker docks onto the 봉화 order near the bottom edge (design loop 427 · 428)', async () => {
  const { readFileSync } = await import('node:fs');
  const { COMMAND_BOX, dockedToOrders } = await import('./marker.ts');
  assert.deepEqual(COMMAND_BOX, { top: 58, right: 56, bottom: 100, left: 56 });
  // 568×320: clamped bottom edge y = 220 (covers the gate's "지금!" at 218–240) → docks; mid-screen stays a floating marker.
  assert.equal(dockedToOrders(220, 320), true);
  assert.equal(dockedToOrders(190, 320), true);
  assert.equal(dockedToOrders(189, 320), false);
  assert.equal(dockedToOrders(120, 375), false);
  const tsx = readFileSync(new URL('../../frontier.tsx', import.meta.url), 'utf8');
  assert.match(tsx, /mode==='command'&&dockedToOrders\(m\.y,h\)\?\[\]/);
  assert.match(tsx, /box=mode==='command'\?COMMAND_BOX:/);
  assert.match(tsx, /b\.id==='rally'&&dock!==null\?<em className="frontier-order-dist" aria-hidden="true"><i\/>\{dock\}m<\/em>/);
  assert.match(tsx, /!dockedToOrders\(m\.y,h\)\?null:d/);
  const css = readFileSync(new URL('../../frontier.css', import.meta.url), 'utf8');
  const at = css.indexOf('\n.frontier-order-dist{') + 1;
  assert.ok(at > css.lastIndexOf('.frontier-order[data-alarm]::after{'), 'badge rule comes after the alarm tag rule');
  assert.match(css.slice(at), /^\.frontier-order-dist\{position:absolute;z-index:3;left:50%;top:-12px;[^}]*height:20px;[^}]*pointer-events:none\}/);
  assert.match(css, /\(pointer:fine\) and \(min-width:1000px\) and \(min-height:640px\)\{\.frontier\[data-mode=command\] \.frontier-order-dist\{left:calc\(50% \+ 10px\)\}\}/);
});
