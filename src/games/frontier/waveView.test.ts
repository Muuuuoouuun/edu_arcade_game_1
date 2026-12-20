import assert from 'node:assert/strict';
import test from 'node:test';
import { CALL_BONUS, DEFENSE_PREP, PADS, TOWER_COST, actFrontier, createFrontier, stepFrontier, type Frontier } from './engine.ts';
import { affordableUpgrades, nextGoal, quietPad } from './gate.ts';
import { readFileSync } from 'node:fs';
import { GATE_DESK_SCALE, bestPad, coachPad, foesLeft, gateAlarm, gateFill, pathCover, waveBreak, upgradeGoal, upgradeTarget, waveNodes, waveSize } from './waveView.ts';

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

test('업그레이드도 목표는 하나 (design loop 263 · 264): one tower to raise once every pad is built', () => {
  const s = createFrontier('defense');
  s.phase = 'playing';
  const cover = [0, 1, 2, 3].map(i => pathCover(PADS[i]));
  const byCover = [0, 1, 2, 3].sort((a, b) => cover[b] - cover[a]);
  s.towers = [0, 1, 2].map(pad => ({ pad, level: 1 })) as typeof s.towers;
  s.gold = TOWER_COST.upgrade * 3;
  assert.equal(upgradeGoal(s), null, 'an empty pad is still left: the build goal leads');
  assert.equal(quietPad(s, 1, 3), false, 'beside a build goal the towers keep their 업!');
  s.towers = [0, 1, 2, 3].map(pad => ({ pad, level: 1 })) as typeof s.towers;
  assert.equal(upgradeGoal(s), byCover[0], 'same level: the tower that covers the most path');
  s.towers[byCover[0]].level = 2;
  assert.equal(upgradeGoal(s), byCover[1], 'a lower level comes first');
  s.towers = [0, 1, 2, 3].map(pad => ({ pad, level: 2 })) as typeof s.towers;
  s.towers[byCover[0]].level = TOWER_COST.maxLevel;
  assert.equal(upgradeGoal(s), byCover[1], 'a tower at the top level is skipped');
  const goal = upgradeGoal(s)!;
  assert.deepEqual([0, 1, 2, 3].map(i => quietPad(s, i, goal)), [0, 1, 2, 3].map(i => i !== goal && i !== byCover[0]), 'other affordable towers go quiet; the maxed one keeps its tag');
  s.gold = TOWER_COST.upgrade - 1;
  assert.equal(upgradeGoal(s), null, '89 gold: nothing affordable (the 다음 목표 takes over)');
  assert.equal(upgradeTarget(s), goal, 'the target holds while saving');
  assert.equal(nextGoal(s, upgradeTarget(s))!.pad, goal, '…and the 다음 목표 saves toward the same tower, so it never jumps');
  assert.equal(affordableUpgrades(s), 0);
  s.gold = TOWER_COST.upgrade;
  assert.equal(affordableUpgrades(s), 1);
  s.gold = TOWER_COST.upgrade * 2;
  assert.equal(affordableUpgrades(s), 2);
  s.gold = TOWER_COST.upgrade * 9;
  assert.equal(affordableUpgrades(s), 3, 'capped by the towers below the top level');
  s.towers.forEach(t => { t.level = TOWER_COST.maxLevel; });
  assert.equal(upgradeGoal(s), null, 'all at the top level');
  assert.equal(affordableUpgrades(s), 0);
  const c = createFrontier('command');
  c.phase = 'playing'; c.gold = 999; c.towers = [0, 1, 2, 3].map(pad => ({ pad, level: 1 })) as typeof c.towers;
  assert.equal(upgradeGoal(c), null, 'only 성문 방어');
  assert.equal(affordableUpgrades(c), 0);
  const tsx = readFileSync(new URL('../../frontier.tsx', import.meta.url), 'utf8'), css = readFileSync(new URL('../../frontier.css', import.meta.url), 'utf8');
  assert.match(tsx, /readyGoal\(state,bp\)\?\?upgradeGoal\(state\)/, 'the upgrade goal shares the gold 여기 tag');
  assert.match(tsx, /여기 업!/);
  assert.equal(tsx.split('nextGoal(state,widestPad(state)??upgradeTarget(state))').length, 3, 'chip and pads save toward the same tower');
  assert.match(tsx, /\(추천, 여기 업\)/);
  assert.match(tsx, /업 ×\{u\}/);
  assert.match(css, /button\[data-quiet\]\[data-ring\]\[data-ready\]:not\(\[data-armed\]\)\{animation:none/);
  assert.match(css, /\.frontier-break em\{white-space:nowrap\}/);
});

test('성문 방어 desktop scale matches 수정 원정 and lives in frontier.css (design loop 307 · 308)', () => {
  const css = readFileSync(new URL('../../frontier.css', import.meta.url), 'utf8');
  const block = css.slice(css.indexOf('Design loop 307·308'));
  const S = GATE_DESK_SCALE;
  assert.match(block, /@media \(pointer:fine\) and \(min-width:1000px\) and \(min-height:640px\)/, 'same media as the 300 solo block');
  assert.ok(block.includes(`[data-mode=defense] .frontier-status{zoom:${S.status}}`));
  assert.ok(block.includes(`[data-mode=defense] .frontier-pause{zoom:${S.pause}}`));
  assert.ok(block.includes(`[data-mode=defense] .frontier-pads button{scale:${S.pad}}`));
  assert.ok(block.includes(`:not([data-armed]){scale:${S.padGoal}}`));
  assert.ok(block.includes(`.frontier-break{scale:${S.break};transform-origin:100% 50%;`), 'the break bar grows from its right edge (design loop 343 · 344)');
  assert.ok(css.includes(`.frontier:has(.frontier-solo) .frontier-status{zoom:${S.status}}`), 'solo uses the same status scale');
  assert.ok(Math.abs(S.padGoal / S.pad - 1.22) < 0.05, 'the goal pad keeps its phone ratio');
});

test('design loop 343 · 344: on desktop the 성문 방어 break bar is a right-side column, clear of the gate', () => {
  const css = readFileSync(new URL('../../frontier.css', import.meta.url), 'utf8');
  const at = css.indexOf('Design loop 307·308');
  const block = css.slice(at, css.indexOf('\n}', at));
  const rule = block.match(/\[data-mode=defense\] \.frontier-break\{([^}]*)\}/)?.[1] ?? '';
  for (const d of ['top:calc(50% - 20px)', 'right:64px', 'left:auto', 'bottom:auto', 'transform:translateY(-50%)', 'flex-direction:column', 'gap:14px']) assert.ok(rule.includes(d), d);
  assert.ok(block.includes('[data-mode=defense] .frontier-break .frontier-call{margin-left:0}'), 'the call button sits under the column, not beside it');
  assert.match(css, /\.frontier-break\{position:absolute;z-index:4;left:50%;bottom:calc\(env\(safe-area-inset-bottom\) \+ 14px\)/, 'phones keep the bottom bar');
});

test('break bar on landscape phones (design loop 379 · 380): bottom-right corner at 0.72 so built pads stay clear', () => {
  const css = readFileSync(new URL('../../frontier.css', import.meta.url), 'utf8');
  const rule = '@media (orientation:landscape) and (max-height:400px){.frontier[data-mode=defense] .frontier-break{left:auto;right:8px;bottom:6px;transform:none;scale:.72;transform-origin:100% 100%}}';
  assert.ok(css.includes(rule), 'phone landscape rule');
  assert.ok(css.indexOf(rule) > css.indexOf('.frontier-break{position:absolute;z-index:4;left:50%'), 'after the base bottom-centre rule so it wins');
  const desk = css.indexOf('@media (pointer:fine) and (min-width:1000px) and (min-height:640px)');
  assert.ok(desk > 0 && css.indexOf(rule) > desk, 'separate from the desktop column (343 · 344): their media never both match');
  assert.doesNotMatch(rule, /pointer/, 'touch and mouse phones alike');
});

test('break bar v12 on landscape phones (design loop 419 · 420): no .72 scale, 바로 부르기 is a one-line pill with readable text', () => {
  const css = readFileSync(new URL('../../frontier.css', import.meta.url), 'utf8');
  const q = '@media (orientation:landscape) and (max-height:400px){.frontier[data-mode=defense] .frontier-break{scale:1;';
  const at = css.indexOf(q);
  assert.ok(at > 0, 'v12 rule exists');
  const line = css.slice(at, css.indexOf('\n', at));
  assert.ok(at > css.indexOf('scale:.72;transform-origin:100% 100%'), 'after the 380 corner rule, so scale 1 wins and the corner position stays');
  assert.match(line, /\.frontier-call\{flex-direction:row;gap:8px;width:auto;height:48px;padding:0 10px 0 16px;border-radius:24px;border-width:2px;font-size:16px;/, 'one-line 48px pill, 16px text');
  assert.match(line, /\.frontier-call b\{width:auto;white-space:nowrap\}/, '바로 부르기 stays on one line');
  assert.match(line, /\.frontier-call em\{font-size:13px;padding:2px 7px\}/, 'bonus chip 13px (was 8.6px)');
  assert.match(line, /\.frontier-break>em\{padding:3px 8px;font-size:12px;/, 'supply chip 12px (was 10px)');
  assert.doesNotMatch(line, /scale:\.7/);
  assert.match(line, /^@media \(orientation:landscape\) and \(max-height:400px\)\{(\.frontier\[data-mode=defense\] [^{]+\{[^}]*\})+\}$/, 'every selector stays inside gate defense');
});
