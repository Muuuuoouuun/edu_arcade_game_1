import assert from 'node:assert/strict';
import test from 'node:test';
import { actLegion, createLegion, retryOpening, stepLegion } from './engine.ts';
import { legionResult, legionStars, nextMove, raidFoe } from './result.ts';
import type { LegionState, UnitKind } from './types.ts';

const deploy = (s: LegionState, kind: UnitKind, x = 1050, y = 450) => actLegion(s, { type: 'deploy', kind, point: { x, y } });
function run(s: LegionState, seconds: number) { for (let i = 0; i < seconds * 60 && s.phase === 'wave'; i++) s = stepLegion(s, 1 / 60); return s; }

test('engine counts breaches per lane and records the opening only at the first raid', () => {
  let s = deploy(createLegion(), 'shield', 1250, 300);
  assert.deepEqual(s.breaches, [0, 0, 0]);
  s = actLegion(s, { type: 'start' });
  assert.equal(s.opening?.coins, 500);
  assert.deepEqual(s.opening?.units.map(u => u.kind), ['shield', 'shield', 'shield']);
  s = run(s, 240);
  assert.equal(s.phase, 'lost');
  assert.equal(s.breaches!.reduce((a, b) => a + b, 0), 20, 'one breach per village hp in wave 1 (no boss)');
  assert.equal(s.breaches![1], 0, 'the squad placed beside the middle lane holds it');
  assert.equal(s.opening?.units.length, 3, 'opening stays the first line-up');
});

test('retryOpening rebuilds the same line-up and coins in a fresh prep phase', () => {
  let s = deploy(deploy(createLegion(), 'shield', 1050, 450), 'archer', 1250, 300);
  const homes = s.units.map(u => [u.kind, u.home.x, u.home.y]);
  s = run(actLegion(s, { type: 'start' }), 240);
  const again = retryOpening(s)!;
  assert.equal(again.phase, 'prep');
  assert.equal(again.wave, 0);
  assert.equal(again.coins, 410);
  assert.deepEqual(again.units.map(u => [u.kind, u.home.x, u.home.y]), homes);
  assert.ok(again.units.every(u => u.hp === u.maxHp));
  assert.deepEqual(again.breaches, [0, 0, 0]);
  assert.equal(actLegion(again, { type: 'start' }).phase, 'wave', 'can start straight away');
  assert.equal(retryOpening(createLegion()), null);
});

test('legionResult: wave marks, record gap and hint order', () => {
  const opening = { coins: 500, units: [{ kind: 'shield' as const, x: 1, y: 1 }] };
  const lost = legionResult({ phase: 'lost', wave: 1, kills: 19, breaches: [3, 11, 6], opening }, 37);
  assert.deepEqual(lost.waves, ['fell', 'ahead', 'ahead', 'ahead']);
  assert.equal(lost.fellAt, 1);
  assert.equal(lost.toBest, 18);
  assert.equal(lost.newRecord, false);
  assert.equal(lost.hotLane, 1);
  assert.match(lost.hint, /후열 없이/);
  assert.equal(lost.canRetrySame, true);
  const mixed = { coins: 40, units: [{ kind: 'shield' as const, x: 1, y: 1 }, { kind: 'archer' as const, x: 2, y: 2 }] };
  assert.match(legionResult({ phase: 'lost', wave: 3, kills: 90, breaches: [3, 11, 6], opening: mixed }, 37).hint, /가운데 진입로가 11마리 뚫렸어요/);
  assert.match(legionResult({ phase: 'lost', wave: 2, kills: 40, breaches: [0, 0, 0], opening: { ...mixed, coins: 300 } }, 37).hint, /금화 300G가 남았어요/);
  const won = legionResult({ phase: 'won', wave: 4, kills: 282, breaches: [0, 0, 0], opening: mixed }, 37);
  assert.deepEqual(won.waves, ['cleared', 'cleared', 'cleared', 'cleared']);
  assert.equal(won.fellAt, null);
  assert.equal(won.newRecord, true);
  assert.equal(won.overBest, 245);
  assert.match(won.hint, /한 마리도/);
});

test('legionResult v2: record defeat, primary button, squad strip, lane callout and win stars', () => {
  const shields = { coins: 20, units: [1, 2, 3, 4].map(i => ({ kind: 'shield' as const, x: i, y: i })) };
  const record = legionResult({ phase: 'lost', wave: 4, kills: 217, breaches: [17, 0, 13], opening: shields }, 37);
  assert.equal(record.tone, 'record');
  assert.equal(record.title, '신기록!');
  assert.equal(record.subtitle, '제4 습격까지 버텼어요');
  assert.equal(record.hintKind, 'squad');
  assert.equal(record.need, 'archer');
  assert.equal(record.primary, 'reset', 'a line-up problem leads with a new line-up');
  assert.deepEqual(record.squad, [{ kind: 'shield', n: 2 }], 'four shield soldiers are two 3-man squads');
  assert.equal(record.laneCall, '위 길로 17마리!');
  assert.equal(record.stars, 0);
  const first = legionResult({ phase: 'lost', wave: 1, kills: 12, breaches: [0, 0, 20], opening: shields }, 0);
  assert.equal(first.tone, 'lost', 'beating an empty record is not a record defeat');
  assert.equal(first.subtitle, '제1 습격에서 무너졌어요');
  const mixed = { coins: 40, units: [{ kind: 'shield' as const, x: 1, y: 1 }, { kind: 'archer' as const, x: 2, y: 2 }, { kind: 'shield' as const, x: 3, y: 3 }] };
  const lane = legionResult({ phase: 'lost', wave: 1, kills: 18, breaches: [7, 0, 13], opening: mixed }, 37);
  assert.equal(lane.hintKind, 'lane');
  assert.equal(lane.primary, 'retry');
  assert.equal(lane.need, null);
  assert.equal(lane.say, '아래 길에 전열!');
  assert.deepEqual(lane.squad, [{ kind: 'shield', n: 1 }, { kind: 'archer', n: 1 }]);
  assert.equal(legionResult({ phase: 'lost', wave: 1, kills: 0, breaches: [20, 0, 0], opening: undefined }, 37).primary, 'reset', 'nothing to retry');
  const won = legionResult({ phase: 'won', wave: 4, kills: 264, breaches: [4, 0, 2], opening: mixed, hp: 14 }, 300);
  assert.equal(won.tone, 'won');
  assert.equal(won.stars, 2);
  assert.equal(won.primary, 'retry');
  assert.equal(won.laneCall, '위 길을 막으면 ★3');
  assert.equal(won.say, '★3은 마을 18 이상');
  assert.equal(won.toWin, null);
  assert.equal(won.promise, null, 'a win promises no fix');
  const perfect = legionResult({ phase: 'won', wave: 4, kills: 300, breaches: [0, 0, 0], opening: mixed, hp: 20 }, 37);
  assert.equal(perfect.stars, 3);
  assert.equal(perfect.laneCall, null);
  assert.equal(perfect.say, '한 마리도 안 놓쳤어요!');
  assert.deepEqual([legionStars(true, 18), legionStars(true, 17), legionStars(true, 10), legionStars(true, 9), legionStars(false, 20)], [3, 2, 2, 1, 0]);
});

test('result v3: next move on the map and the raid foe chip', () => {
  const pads = [
    { point: { x: 970, y: 300 }, row: 'front' as const }, { point: { x: 970, y: 450 }, row: 'front' as const }, { point: { x: 970, y: 610 }, row: 'front' as const },
    { point: { x: 1210, y: 300 }, row: 'back' as const }, { point: { x: 1210, y: 450 }, row: 'back' as const }, { point: { x: 1210, y: 610 }, row: 'back' as const },
  ];
  const squad = (kind: UnitKind, x: number, y: number) => [0, 1, 2].map(k => ({ kind, x: x + k * 8, y: y + k * 8 }));
  // shields only, bottom lane broke: an archer behind, on the back pad nearest the bottom lane's line
  const shields = { phase: 'lost' as const, breaches: [0, 0, 13] as [number, number, number], opening: { coins: 100, units: squad('shield', 970, 450) } };
  const a = nextMove(shields, 'archer', pads)!;
  assert.equal(a.kind, 'archer');
  assert.equal(pads[a.pad].row, 'back');
  assert.equal(a.pad, 4);
  assert.deepEqual(a.plan, ['가운데 뒤 칸에 궁수 90G', '남은 10G는 습격 사이 증원']);
  // shields + archers with gold left, middle lane broke: next archer on an empty back pad, not the taken one
  const mixed = { phase: 'lost' as const, breaches: [7, 12, 2] as [number, number, number], opening: { coins: 230, units: [...squad('shield', 970, 450), ...squad('archer', 1210, 450)] } };
  const b = nextMove(mixed, null, pads)!;
  assert.equal(b.kind, 'archer');
  assert.ok([3, 5].includes(b.pad));
  assert.match(b.plan[0], /^(위|아래) 뒤 칸에 궁수 90G$/);
  assert.equal(b.plan[1], '남은 140G로 한 부대 더');
  // only the bottom back pad is free: the plan names it, whatever lane broke
  const full = { ...mixed, opening: { ...mixed.opening, units: [...mixed.opening.units, ...squad('archer', 1210, 300)] } };
  assert.equal(nextMove(full, null, pads)!.plan[0], '아래 뒤 칸에 궁수 90G');
  assert.equal(nextMove({ ...mixed, opening: { ...mixed.opening, coins: 50 } }, null, pads), null, 'no gold for a squad');
  assert.equal(nextMove({ ...mixed, phase: 'won' as const }, null, pads), null);
  assert.equal(nextMove({ ...mixed, opening: { coins: 200, units: [] } }, null, pads), null);
  assert.deepEqual(raidFoe(4), { kind: 'boss', n: 1, text: '4습격 보스 등장!' });
  assert.equal(raidFoe(2)!.text, '2습격 돌거인 ×6');
  assert.equal(raidFoe(1)!.text, '1습격 나무 정령 ×12');
  assert.equal(raidFoe(0), null);
});

test('legionResult: a boss breach points at the boss lane and explains the ❤20', () => {
  const mixed = { coins: 40, units: [{ kind: 'shield' as const, x: 1, y: 1 }, { kind: 'archer' as const, x: 2, y: 2 }] };
  const r = legionResult({ phase: 'lost', wave: 4, kills: 279, breaches: [1, 3, 0], opening: mixed, bossLane: 0 }, 37);
  assert.equal(r.bossLane, 0);
  assert.equal(r.hotLane, 0, 'the boss lane wins over the busier middle lane');
  assert.equal(r.laneCall, '보스가 위 길로!');
  assert.equal(r.say, '위 길 방패 2겹!');
  assert.match(r.hint, /❤20/);
  assert.deepEqual(r.heartRule, ['보스 ❤20', '일반 ❤1']);
  assert.equal(r.toWin, 1, 'fell on the last raid');
  assert.equal(r.promise, '위 길 방패 2겹!', 'the retry button carries the lane plan');
  assert.deepEqual(r.laneNeed, { lane: 0, kind: 'shield', text: '위 길 방패 2겹', call: '위 길 방패 2겹!' }, 'the plan sits on the map at the broken lane (design loop 283 · 284)');
  assert.equal(r.laneNeed!.call, r.promise, 'map bubble and retry button say the same words (design loop 327 · 328)');
  assert.ok(r.say.includes('2겹') && r.laneNeed!.text.includes('2겹'), 'strip, map and button agree on the count');
  const plain = legionResult({ phase: 'lost', wave: 3, kills: 90, breaches: [1, 3, 0], opening: mixed }, 37);
  assert.equal(plain.bossLane, null);
  assert.equal(plain.heartRule, null);
  assert.equal(plain.toWin, 2);
  assert.equal(plain.promise, '가운데 길에 전열!');
  assert.equal(plain.laneCall, '가운데 길로 3마리!');
  assert.deepEqual(plain.laneNeed, { lane: 1, kind: 'shield', text: '가운데 길 전열 +1', call: '가운데 길에 전열!' });
  assert.equal(plain.laneNeed!.call, plain.promise);
  const squad = legionResult({ phase: 'lost', wave: 4, kills: 200, breaches: [1, 0, 0], opening: { ...mixed, coins: 300 }, bossLane: 0 }, 37);
  assert.equal(squad.hintKind, 'squad', 'unspent gold still comes first');
  assert.equal(squad.laneCall, '보스가 위 길로!');
  assert.ok(squad.heartRule);
  assert.equal(squad.promise, null, 'a squad fix is not a lane plan');
  assert.equal(squad.laneNeed, null, 'a squad fix keeps its own need slot');
  assert.equal(legionResult({ phase: 'won', wave: 4, kills: 300, breaches: [0, 2, 0], opening: mixed, hp: 12 }, 37).laneNeed, null, 'a win has no lane plan');
});

test('engine records the boss lane on a boss breach', () => {
  let s = actLegion(createLegion(), { type: 'start' });
  s = { ...s, phase: 'wave', wave: 4, enemies: [{ id: 999, kind: 'boss', lane: 2, progress: 1e6, hp: 5000, maxHp: 5000, x: 0, y: 0, cooldown: 0, slow: 0, hit: 0, facing: 1 }], spawned: 999 };
  s = stepLegion(s, 1 / 60);
  assert.equal(s.bossLane, 2);
  assert.equal(s.hp, 0);
});

test('design loop 327 · 328: Korean record stamp and squad tab', async () => {
  const { recordStamp } = await import('./result.ts');
  assert.deepEqual(recordStamp(279, 37), { big: '7.5배!', small: '신기록' });
  assert.deepEqual(recordStamp(50, 37), { big: '신기록!', small: null });
  assert.equal(recordStamp(30, 37), null, 'no stamp below the old best');
  assert.equal(recordStamp(279, 0), null, 'no stamp on the first run');
  const fs = await import('node:fs');
  const tsx = fs.readFileSync(new URL('../../components/LegionGame.tsx', import.meta.url), 'utf8');
  assert.ok(!/BEST ×|NEW RECORD/.test(tsx), 'no English stamp left');
  assert.ok(tsx.includes('>출전 군단</span>'));
  const css = fs.readFileSync(new URL('../../legion.css', import.meta.url), 'utf8');
  assert.match(css, /\.lr-squad-t\{position:absolute[^}]*writing-mode:horizontal-tb/, 'the squad label is a tab, not vertical text');
});
