import assert from 'node:assert/strict';
import test from 'node:test';
import { actFrontier, createFrontier, PADS, TOWER_COST } from './engine.ts';
import { affordableBuilds, nextGoal, padInfo, padSaving, padVisible, quietPad, readyGoal, tapPad } from './gate.ts';

test('two taps build: the first only selects, the second spends exactly what the engine charges', () => {
  let s = createFrontier('defense');
  const first = tapPad(s, null, 1);
  assert.deepEqual(first, { armed: 1 });
  assert.equal(padInfo(s, 1).confirm, '노포 건설 60');
  const second = tapPad(s, first.armed, 1);
  assert.deepEqual(second, { armed: null, command: { type: 'build', pad: 1 } });
  s = actFrontier(s, second.command!);
  assert.equal(s.gold, 180 - TOWER_COST.build);
  assert.equal(padInfo(s, 1).tag, `Lv1 ↑${TOWER_COST.upgrade}`);
  assert.equal(padInfo(s, 1).confirm, '강화 Lv2 · 90');
  assert.deepEqual(tapPad(s, 1, 2), { armed: 2 }, 'tapping another pad moves the selection, no spending');
});

test('short of gold: the label says how much, a second tap does not send a build', () => {
  const s = { ...createFrontier('defense'), gold: 50 };
  const info = padInfo(s, 0);
  assert.equal(info.short, 10);
  assert.equal(info.confirm, '금화 10 부족');
  assert.deepEqual(tapPad(s, 0, 0), { armed: 0 });
});

test('max level and far pads', () => {
  let s = { ...createFrontier('defense'), gold: 999 };
  for (let i = 0; i < TOWER_COST.maxLevel; i++) s = actFrontier(s, { type: 'build', pad: 0 });
  assert.equal(s.towers[0].level, TOWER_COST.maxLevel);
  assert.equal(padInfo(s, 0).kind, 'max');
  assert.deepEqual(tapPad(s, 0, 0), { armed: 0 }, 'a maxed pad never sends a build');
  const c = createFrontier('command');
  const far = PADS.findIndex(p => Math.hypot(p.x - c.hero.x, p.z - c.hero.z) > 8);
  assert.ok(far >= 0);
  assert.equal(padInfo(c, far).kind, 'far');
  assert.deepEqual(tapPad(c, null, far), { armed: null, command: { type: 'move', point: PADS[far] } });
  const near = PADS.findIndex(p => Math.hypot(p.x - c.hero.x, p.z - c.hero.z) <= 8);
  assert.ok(near >= 0);
  assert.equal(actFrontier(c, tapPad(c, near, near).command!).towers.length, 1, 'a near pad builds in 변경 지휘 too');
  assert.equal(padVisible('defense', 4), false);
  assert.equal(padVisible('command', 5), true);
  assert.equal(padVisible('solo', 0), false);
});

test('저금 고리: the ring fills with gold toward the next build or upgrade, then says 짓기! / 업!', () => {
  let s = { ...createFrontier('defense'), gold: 40 };
  assert.deepEqual(padSaving(s, 0), { level: 0, fill: 40 / TOWER_COST.build, need: 20, ready: false, tag: '20 더' });
  s = { ...s, gold: TOWER_COST.build };
  assert.deepEqual(padSaving(s, 0), { level: 0, fill: 1, need: 0, ready: true, tag: '짓기!' });
  s = { ...actFrontier(s, { type: 'build', pad: 0 }), gold: 72 };
  assert.deepEqual(padSaving(s, 0), { level: 1, fill: 72 / TOWER_COST.upgrade, need: 18, ready: false, tag: '18 더' });
  assert.equal(padSaving({ ...s, gold: 500 }, 0)?.tag, '업!');
  assert.equal(padSaving({ ...s, gold: 500 }, 0)?.fill, 1, 'never more than full');
  assert.equal(padSaving({ ...s, gold: -5 }, 1)?.fill, 0);
  assert.equal(padSaving({ ...s, gold: 72 }, 0)?.need, padInfo({ ...s, gold: 72 }, 0).short, 'need is what the confirm label calls 부족');
  let max = { ...createFrontier('defense'), gold: 999 };
  for (let i = 0; i < TOWER_COST.maxLevel; i++) max = actFrontier(max, { type: 'build', pad: 2 });
  assert.equal(padSaving(max, 2), null, 'nothing left to buy');
  assert.equal(padSaving({ ...createFrontier('command'), gold: 40 }, 0), null, 'only 성문 방어');
});

test('다음 목표: one pad to save for when nothing is affordable (design loop 160)', () => {
  const s = createFrontier('defense');
  s.phase = 'playing';
  s.gold = TOWER_COST.build;
  assert.equal(nextGoal(s), null, 'a build is affordable: no goal');
  s.towers = [0, 1, 2].map(pad => ({ pad, level: 1 })) as typeof s.towers;
  s.gold = 28;
  const g = nextGoal(s)!;
  assert.deepEqual([g.pad, g.need, g.cost, g.verb], [3, TOWER_COST.build - 28, TOWER_COST.build, '짓기'], 'the empty pad needs least');
  assert.equal(nextGoal(s, 1)!.pad, 1, 'a preferred short pad wins');
  assert.equal(nextGoal(s, 1)!.verb, '업');
  assert.equal(nextGoal(s, 7)!.pad, 3, 'a hidden or unknown preference falls back');
  s.towers = [0, 1, 2, 3].map(pad => ({ pad, level: 1 })) as typeof s.towers;
  assert.equal(nextGoal(s)!.pad, 0, 'ties go to the lower pad');
  s.phase = 'won';
  assert.equal(nextGoal(s), null);
  const c = createFrontier('command');
  c.phase = 'playing'; c.gold = 0;
  assert.equal(nextGoal(c), null, 'only 성문 방어');
});

test('목표는 언제나 하나 (design loop 211 · 212): the recommended pad while affordable, quiet others, towers the gold buys', () => {
  const s = createFrontier('defense');
  s.phase = 'playing';
  s.towers = [{ pad: 0, level: 1 }] as typeof s.towers;
  s.gold = TOWER_COST.build * 2 + 14;
  assert.equal(readyGoal(s, 2), 2, 'an affordable empty pad is the goal');
  assert.equal(readyGoal(s, 0), null, 'a built pad is not a build goal');
  assert.equal(readyGoal(s, null), null);
  assert.equal(affordableBuilds(s), 2);
  assert.deepEqual([1, 2, 3].map(i => quietPad(s, i, 2)), [true, false, true], 'other affordable empty pads go quiet');
  assert.equal(quietPad(s, 0, 2), false, 'built pads keep their tags');
  assert.equal(quietPad(s, 1, null), false, 'no goal, nothing quiet');
  s.gold = TOWER_COST.build - 1;
  assert.equal(readyGoal(s, 2), null, 'short: the 다음 목표 takes over');
  assert.equal(nextGoal(s, 2)!.pad, 2, '…on the same pad');
  assert.equal(affordableBuilds(s), 0);
  assert.equal(quietPad(s, 1, 2), false);
  s.gold = TOWER_COST.build;
  assert.equal(affordableBuilds(s), 1);
  s.gold = TOWER_COST.build * 9;
  s.towers = [0, 1, 2].map(pad => ({ pad, level: 1 })) as typeof s.towers;
  assert.equal(affordableBuilds(s), 1, 'capped by the empty pads left');
  s.towers = [0, 1, 2, 3].map(pad => ({ pad, level: 1 })) as typeof s.towers;
  assert.equal(affordableBuilds(s), 0);
  s.phase = 'won';
  assert.equal(affordableBuilds({ ...s, towers: [] }), 0);
  const c = createFrontier('command');
  c.phase = 'playing'; c.gold = 999;
  assert.equal(affordableBuilds(c), 0, 'only 성문 방어');
  assert.equal(readyGoal(c, 0), null);
});
