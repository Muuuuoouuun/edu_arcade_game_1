import test from 'node:test';
import assert from 'node:assert/strict';
import { createRace, LAP_LENGTH, RACE_LENGTH } from './engine.ts';
import { lapNodes, lapShare, raceCourse } from './raceView.ts';

test('course: rivals then me, as a share of the whole race, clamped', () => {
  const s = createRace(7);
  const dots = raceCourse({ ...s, distance: RACE_LENGTH / 2 });
  assert.deepEqual(dots.map(d => d.name), [...s.rivals.map(r => r.name), '나']);
  assert.equal(dots.at(-1)!.me, true);
  assert.equal(dots.at(-1)!.at, .5);
  assert.ok(dots.slice(0, 3).every(d => !d.me && d.at > 0 && d.at < .1), 'rivals start a little ahead');
  const wild = raceCourse({ distance: NaN, rivals: [{ ...s.rivals[0], distance: RACE_LENGTH * 2 }] });
  assert.deepEqual(wild.map(d => d.at), [1, 0]);
});

test('lap nodes follow raceLap and finish all done', () => {
  const s = createRace(7);
  assert.deepEqual(lapNodes({ ...s, distance: 0 }).map(n => n.state), ['on', 'next', 'next']);
  assert.deepEqual(lapNodes({ ...s, distance: LAP_LENGTH * 1.2 }).map(n => n.state), ['done', 'on', 'next']);
  assert.deepEqual(lapNodes({ ...s, distance: RACE_LENGTH + 5 }).map(n => n.state), ['done', 'done', 'on'], 'raceLap caps at 3 while racing');
  assert.deepEqual(lapNodes({ ...s, phase: 'finished', distance: RACE_LENGTH }).map(n => n.state), ['done', 'done', 'done']);
  assert.equal(lapShare({ distance: LAP_LENGTH * 1.25 }), .25);
  assert.equal(lapShare({ distance: -4 }), 0);
});
