import assert from 'node:assert/strict';
import test from 'node:test';
import { actLegion, createLegion } from './engine.ts';
import { UNIT_DEFS, WAVE_COUNT, WAVE_SUPPLY, WAVE_TOTALS } from './data.ts';
import { bossForecast, bossHold, bossSpotCall, breakPad, clearedBanner, dangerPad, laneDuel, laneLeft, laneRoster, legionWaveNodes, pausePlan, rosterTone, laneCalm, laneRow, padFilled, reinforceBudget, reinforceHint, reinforceSpot, squadHealth, suggestPlacement } from './battleView.ts';
import type { LegionState } from './types.ts';

const PADS = [
  { point: { x: 970, y: 300 }, row: 'front' as const }, { point: { x: 970, y: 450 }, row: 'front' as const },
  { point: { x: 1210, y: 300 }, row: 'back' as const }, { point: { x: 1210, y: 450 }, row: 'back' as const },
];

function started(): LegionState {
  let s = actLegion(createLegion(), { type: 'deploy', kind: 'shield', point: { x: 970, y: 300 } });
  s = actLegion(s, { type: 'start' });
  assert.equal(s.phase, 'wave');
  return s;
}

test('wave nodes: next raid is on while preparing, cleared raids are done, the last one is the boss', () => {
  const prep = legionWaveNodes(createLegion());
  assert.deepEqual(prep.map(n => n.mark), ['on', 'next', 'next', 'next']);
  assert.deepEqual(prep.map(n => n.boss), [false, false, false, true]);
  const s = started();
  assert.deepEqual(legionWaveNodes(s).map(n => n.mark), ['on', 'next', 'next', 'next']);
  assert.deepEqual(legionWaveNodes({ ...s, phase: 'intermission' }).map(n => n.mark), ['done', 'on', 'next', 'next']);
  assert.deepEqual(legionWaveNodes({ ...s, wave: 4, phase: 'won' }).map(n => n.mark), ['done', 'done', 'done', 'done']);
  assert.deepEqual(legionWaveNodes({ ...s, wave: 3, phase: 'lost' }).map(n => n.mark), ['done', 'done', 'on', 'next']);
});

test('lane markers: full lanes before spawning, shrink as enemies spawn and fall, only in a raid', () => {
  assert.deepEqual(laneLeft(createLegion()), []);
  const s = started();
  const full = laneLeft(s);
  assert.equal(full.reduce((a, l) => a + l.count, 0), WAVE_TOTALS[0]);
  assert.ok(full.every(l => l.fill === 1 && l.kind !== null));
  const late = laneLeft({ ...s, spawned: WAVE_TOTALS[0], enemies: [] });
  assert.ok(late.every(l => l.count === 0 && l.fill === 0 && !l.hot));
});

test('reinforce hint: selected unit on an empty pad of its row, another card when the selected one cannot be bought', () => {
  const s = started();
  assert.equal(padFilled(s.units, PADS[0].point), true);
  assert.deepEqual(reinforceHint(s, 'shield', PADS, 24), { kind: 'shield', pad: 1 });
  assert.deepEqual(reinforceHint(s, 'archer', PADS, 24), { kind: 'archer', pad: 2 });
  const poor = { ...s, coins: 95 };
  assert.deepEqual(reinforceHint(poor, 'shield', PADS, 24), { kind: 'archer', pad: null });
  assert.equal(reinforceHint({ ...s, coins: 0 }, 'shield', PADS, 24), null);
  assert.equal(reinforceHint(createLegion(), 'shield', PADS, 24), null);
});

test('cleared banner only between raids, with the supply the engine grants', () => {
  const s = started();
  assert.equal(clearedBanner(s), null);
  assert.deepEqual(clearedBanner({ ...s, phase: 'intermission' }), { text: '습격 1 막음!', supply: WAVE_SUPPLY });
  assert.equal(clearedBanner(createLegion()), null);
});

test('pause tip: boss raid first, then reinforcement in battle, then an empty army', async () => {
  const { pauseTip } = await import('./battleView.ts');
  assert.equal(pauseTip(createLegion(), 'shield', PADS, 24), '방패병은 앞 칸, 궁수·마법사는 뒤 칸');
  const s = started();
  assert.equal(pauseTip(s, 'archer', PADS, 24), '금화가 모이면 빛나는 빈 칸을 눌러 증원');
  assert.equal(pauseTip({ ...s, coins: 0 }, 'archer', PADS, 24), '방패는 앞에서만 막아요 · 후열을 지켜 주세요');
  assert.equal(pauseTip({ ...s, phase: 'intermission', wave: 3 }, 'archer', PADS, 24), '마지막 습격엔 보스! 돌파하면 마을 −20');
  assert.equal(pauseTip({ ...s, wave: 4 }, 'archer', PADS, 24), '마지막 습격엔 보스! 돌파하면 마을 −20');
});

test('reset asks twice only when something would be lost', async () => {
  const { resetNeedsConfirm } = await import('./battleView.ts');
  assert.equal(resetNeedsConfirm(createLegion()), false);
  assert.equal(resetNeedsConfirm(started()), true);
  assert.equal(resetNeedsConfirm(actLegion(createLegion(), { type: 'deploy', kind: 'shield', point: { x: 970, y: 300 } })), true);
});

test('legion gate: raid nodes, village bar and coins; only a running raid is paused', async () => {
  const { legionGate } = await import('./battleView.ts');
  const prep = legionGate(createLegion());
  assert.equal(prep.paused, false); assert.deepEqual(prep.chips.map(c => c.text), ['습격 1', '20', '600']);
  const s = started();
  const g = legionGate({ ...s, hp: 15 });
  assert.equal(g.paused, true); assert.equal(g.chips[1].fill, 0.75);
  assert.deepEqual(g.chips[0].nodes, ['on', 'next', 'next', 'next']);
  assert.equal(legionGate({ ...s, wave: 4, phase: 'won' }).chips[0].text, '습격 4');
});

const SIX = [
  { point: { x: 970, y: 300 }, row: 'front' as const }, { point: { x: 970, y: 450 }, row: 'front' as const }, { point: { x: 970, y: 610 }, row: 'front' as const },
  { point: { x: 1210, y: 300 }, row: 'back' as const }, { point: { x: 1210, y: 450 }, row: 'back' as const }, { point: { x: 1210, y: 610 }, row: 'back' as const },
];

test('suggested army: shields in front, archers behind the heavy lane first, a mage last, within the starting gold', () => {
  const s = createLegion();
  const plan = suggestPlacement(s, SIX);
  assert.deepEqual(plan.squads.map(q => `${q.pad}:${q.kind}`), ['0:shield', '1:shield', '2:shield', '3:archer', '4:archer', '5:mage']);
  assert.equal(plan.cost, 600);
  assert.equal(plan.troops, 17);
  // applying it with the real deploy action gives the same army
  let applied = s;
  for (const q of plan.squads) applied = actLegion(applied, { type: 'deploy', kind: q.kind, point: SIX[q.pad].point });
  assert.equal(applied.coins, 0);
  assert.equal(applied.units.length, 17);
});

test('suggested army skips filled pads, stops at the gold left, and is empty during a raid', () => {
  let s = actLegion(createLegion(), { type: 'deploy', kind: 'shield', point: SIX[0].point });
  s = actLegion(s, { type: 'deploy', kind: 'mage', point: SIX[3].point });
  const plan = suggestPlacement(s, SIX);
  assert.ok(plan.squads.every(q => q.pad !== 0 && q.pad !== 3));
  assert.ok(plan.cost <= s.coins);
  assert.deepEqual(plan.squads.map(q => q.kind), ['shield', 'shield', 'archer', 'archer']);
  assert.equal(suggestPlacement(actLegion(s, { type: 'start' }), SIX).squads.length, 0);
});

test('reinforceBudget counts cheapest-card buys during a raid, limited by gold and army room', () => {
  const s = started();
  assert.equal(reinforceBudget(createLegion(), 24), 0, 'only during a raid');
  assert.equal(reinforceBudget({ ...s, coins: 300 }, 24), 3, '300 gold / 90 per archer trio');
  assert.equal(reinforceBudget({ ...s, coins: 89 }, 24), 0);
  assert.equal(reinforceBudget({ ...s, coins: 900 }, s.units.length + 4), 1, 'room for one trio only');
});

test('squadHealth groups soldiers by home pad and flags a hurt squad', () => {
  const s = started();
  const pads = [{ point: { x: 970, y: 300 } }, { point: { x: 970, y: 450 } }];
  let h = squadHealth(s.units, pads);
  assert.deepEqual(h[0], { alive: 3, total: 3, fill: 1, low: false });
  assert.equal(h[1], null);
  const hurt = s.units.slice(1).map(u => ({ ...u, hp: u.maxHp * .2 }));
  h = squadHealth(hurt, pads);
  assert.equal(h[0]!.alive, 2);
  assert.equal(h[0]!.total, 3);
  assert.equal(h[0]!.low, true);
});

test('dangerPad points at the front pad facing the busiest lane', () => {
  const s = started();
  const raid = { ...s, spawned: 1e6, enemies: [0, 0, 0, 2].map((lane, i) => ({ ...({} as LegionState['enemies'][number]), id: i, kind: 'wolf' as never, x: 0, y: 0, hp: 10, maxHp: 10, lane, progress: 0, cooldown: 0, hit: 0, slow: 0, facing: -1 as const })) };
  assert.equal(dangerPad(raid, PADS), 0, 'top lane → top front pad');
  assert.equal(dangerPad({ ...raid, enemies: raid.enemies.map(e => ({ ...e, lane: 1 })) }, PADS), 1);
  assert.equal(dangerPad(createLegion(), PADS), null);
});

test('pause plan (작전 타임): busiest lane and squads the gold can still buy', async () => {
  const { pausePlan } = await import('./battleView.ts');
  assert.equal(pausePlan(createLegion(), 'shield', PADS, 24), null);
  const s = started();
  const plan = pausePlan(s, 'archer', PADS, 24)!;
  assert.ok(plan.lane && plan.lane.count > 0, 'a lane with enemies');
  assert.equal(plan.lane!.name, ['위쪽 길', '가운데 길', '아래쪽 길'][plan.lane!.index]);
  assert.equal(plan.kind, 'archer');
  const backEmpty = PADS.filter(p => p.row === 'back' && !s.units.some(u => Math.hypot(u.home.x - p.point.x, u.home.y - p.point.y) < 70)).length;
  assert.equal(plan.squads, Math.min(Math.floor(s.coins / UNIT_DEFS.archer.cost), Math.floor((24 - s.units.length) / UNIT_DEFS.archer.count), backEmpty));
  assert.equal(plan.coins, s.coins);
  const broke = pausePlan({ ...s, coins: 0 }, 'archer', PADS, 24)!;
  assert.equal(broke.kind, null);
  assert.equal(broke.squads, 0);
  assert.equal(broke.supply, WAVE_SUPPLY, 'nothing to buy: the sheet says what holding brings (design loop 244)');
  assert.equal(broke.laneSaid, false);
  assert.equal(pausePlan({ ...s, wave: WAVE_COUNT }, 'archer', PADS, 24)!.supply, null, 'the last raid brings no supply');
  const full = pausePlan(s, 'archer', PADS, s.units.length)!;
  assert.equal(full.kind, null);
  assert.equal(plan.bossHold, plan.boss ? bossHold(s, plan.boss.lane, PADS) : null, 'boss lane state only with a boss (design loop 296)');
});

test('bossHold (design loop 295 · 296): open with nobody alive, held with a front squad of five or more, thin otherwise', () => {
  const s = started();
  const lanes = [0, 1, 2].map(l => bossHold(s, l, PADS));
  assert.ok(lanes.every(h => ['held', 'thin', 'open'].includes(h)));
  const at = (pad: number) => PADS[pad].point;
  const soldier = (kind: 'shield' | 'archer', pad: number, hp = 100) => ({ ...s.units[0], kind, home: at(pad), hp });
  const frontPad = PADS.findIndex(p => p.row === 'front'), backPad = PADS.findIndex((p, i) => p.row === 'back' && i % 3 === frontPad % 3);
  const lane = frontPad % 3;
  assert.equal(bossHold({ units: [] }, lane, PADS), 'open');
  assert.equal(bossHold({ units: [soldier('shield', frontPad, 0)] }, lane, PADS), 'open', 'fallen soldiers do not hold');
  assert.equal(bossHold({ units: [1, 2, 3].map(() => soldier('shield', frontPad)) }, lane, PADS), 'thin', 'one squad of three is thin');
  assert.equal(bossHold({ units: [...[1, 2, 3].map(() => soldier('shield', frontPad)), ...[1, 2, 3].map(() => soldier('archer', backPad))] }, lane, PADS), 'held');
  assert.equal(bossHold({ units: [1, 2, 3, 4, 5, 6].map(() => soldier('archer', backPad)) }, lane, PADS), 'thin', 'no front row: thin however many archers');
});

test('lane duel (길 대결): open lanes first, heavy lane leads, a shield alone is thin, shield + archer is safe', () => {
  const s = createLegion();
  const v = laneDuel(s, SIX);
  assert.equal(v.lanes.length, 3);
  assert.ok(v.lanes.every(l => l.state === 'open' && l.share === 0 && l.ally === 0 && l.enemy > 0));
  if (v.heavy !== null) assert.equal(v.next!.lane, v.heavy, 'the heavy lane is offered first');
  assert.equal(v.next!.first, true);
  assert.equal(SIX[v.next!.pad].row, 'front');
  assert.equal(laneDuel(s, SIX, 'back').next!.pad % 3, v.next!.lane, 'same lane, back row when the selected card is a back unit');
  assert.equal(SIX[laneDuel(s, SIX, 'back').next!.pad].row, 'back');

  const lane = v.next!.lane;
  const one = actLegion(s, { type: 'deploy', kind: 'shield', point: SIX[lane].point });
  const v1 = laneDuel(one, SIX);
  assert.equal(v1.lanes[lane].state, 'thin');
  assert.ok(v1.lanes[lane].share > 0 && v1.lanes[lane].share < 0.5);
  assert.notEqual(v1.next!.lane, lane, 'the next open lane is offered');
  assert.equal(v1.next!.first, false);

  const two = actLegion(one, { type: 'deploy', kind: 'archer', point: SIX[lane + 3].point });
  const v2 = laneDuel(two, SIX);
  assert.equal(v2.lanes[lane].state, 'safe');
  assert.ok(v2.lanes[lane].share >= 0.5);

  const full = suggestPlacement(s, SIX).squads.reduce((st, q) => actLegion(st, { type: 'deploy', kind: q.kind, point: SIX[q.pad].point }), s);
  const vf = laneDuel(full, SIX);
  assert.ok(vf.lanes.every(l => l.state === 'safe'), 'the suggested army covers the first raid');
  assert.equal(vf.next, null);

  assert.deepEqual(laneDuel({ ...s, phase: 'wave' }, SIX), { lanes: [], heavy: null, next: null });
});

test('reinforceSpot: with the danger pad taken, a free spot between its front and back pads that the engine accepts', () => {
  const SIX = [
    { point: { x: 970, y: 300 }, row: 'front' as const }, { point: { x: 970, y: 450 }, row: 'front' as const }, { point: { x: 970, y: 610 }, row: 'front' as const },
    { point: { x: 1210, y: 300 }, row: 'back' as const }, { point: { x: 1210, y: 450 }, row: 'back' as const }, { point: { x: 1210, y: 610 }, row: 'back' as const },
  ];
  let s: LegionState = { ...createLegion(), coins: 5000 };
  SIX.forEach((p, i) => { s = actLegion(s, { type: 'deploy', kind: i < 3 ? 'shield' : 'archer', point: p.point }); });
  assert.equal(s.units.length, 18);
  s = actLegion(s, { type: 'start' });
  const raid = (lane: number, coins: number): LegionState => ({ ...s, coins, spawned: 1e6, enemies: [lane, lane, (lane + 1) % 3].map((l, i) => ({ ...({} as LegionState['enemies'][number]), id: 900 + i, kind: 'wolf' as never, x: 0, y: 0, hp: 10, maxHp: 10, lane: l, progress: 0, cooldown: 0, hit: 0, slow: 0, facing: -1 as const })) });
  const spot = reinforceSpot(raid(0, 300), 'shield', SIX, 24)!;
  assert.equal(spot.lane, 0);
  assert.equal(spot.kind, 'shield', 'the selected card when it can be bought');
  assert.equal(spot.point.x, 1090, 'halfway between the front and back pads');
  assert.ok(Math.abs(spot.point.y - 300) <= 64, 'stays in the lane band');
  assert.match(spot.text, /^위쪽 길이 밀려요 · /);
  const placed = actLegion(raid(0, 300), { type: 'deploy', kind: spot.kind, point: spot.point });
  assert.equal(placed.units.length, 21, 'the engine takes the squad there');
  assert.equal(reinforceSpot(raid(2, 300), 'shield', SIX, 24)?.lane, 2);
  assert.equal(reinforceSpot(raid(0, 95), 'shield', SIX, 24)?.kind, 'archer', 'falls back to the cheapest card that can be bought');
  assert.equal(reinforceSpot(raid(0, 80), 'shield', SIX, 24), null, 'no card can be bought');
  assert.equal(reinforceSpot(raid(0, 300), 'shield', SIX, 18), null, 'no army room');
  assert.equal(reinforceSpot(createLegion(), 'shield', SIX, 24), null, 'only during a raid');
  // design loop 191 · 192: the pause sheet follows the same spot instead of '버텨요' when the pads are full
  const plan = pausePlan(raid(0, 300), 'shield', SIX, 24)!;
  assert.equal(plan.kind, 'shield');
  assert.deepEqual(plan.spot, { lane: 0, name: '위쪽 길' });
  assert.equal(plan.lane?.index, 0);
  assert.equal(plan.laneSaid, true, 'the action names the busiest lane: the lane row would say it twice (design loop 244)');
  assert.equal(plan.squads, Math.min(Math.floor(300 / UNIT_DEFS.shield.cost), Math.floor(6 / UNIT_DEFS.shield.count)), 'gold and army room, like the 증원 count');
  assert.equal(pausePlan(raid(0, 80), 'shield', SIX, 24)!.kind, null, 'nothing to buy: hold on');
  assert.equal(pausePlan(raid(0, 300), 'shield', SIX, 18)!.spot, null, 'no army room');
  const open = started();
  assert.equal(reinforceSpot({ ...open, coins: 300, spawned: 1e6, enemies: raid(1, 300).enemies }, 'shield', SIX, 24), null, 'the danger pad is still empty: the pad itself is the place');
});

test('lane roster (길마다 우리): soldiers per kind on each lane in card order, empty lanes empty', () => {
  let s = createLegion();
  assert.deepEqual(laneRoster(s, SIX), [[], [], []]);
  s = actLegion(s, { type: 'deploy', kind: 'archer', point: SIX[3].point });
  s = actLegion(s, { type: 'deploy', kind: 'shield', point: SIX[0].point });
  s = actLegion(s, { type: 'deploy', kind: 'shield', point: SIX[1].point });
  const r = laneRoster(s, SIX);
  assert.deepEqual(r[0], [{ kind: 'shield', count: 3 }, { kind: 'archer', count: 3 }], 'card order, soldiers counted');
  assert.deepEqual(r[1], [{ kind: 'shield', count: 3 }]);
  assert.deepEqual(r[2], [], 'the open lane says so');
  assert.deepEqual(laneDuel(s, SIX).lanes.map(l => l.roster), r, 'the duel carries the same roster');
});

test('boss forecast (보스 예고): only before the boss raid, on the lane the spawn rule gives it', () => {
  assert.equal(bossForecast(createLegion()), null, 'prep before raid 1 has no boss');
  assert.equal(bossForecast({ phase: 'intermission', wave: 1 }), null);
  const f = bossForecast({ phase: 'intermission', wave: 3 })!;
  assert.equal(f.wave, 4);
  assert.equal(f.lane, (WAVE_TOTALS[3] - 1) % 3);
  assert.equal(f.name, ['위', '가운데', '아래'][f.lane]);
  assert.equal(bossForecast({ phase: 'wave', wave: 4 }), null, 'not during the raid');
  assert.equal(bossForecast({ phase: 'lost', wave: 4 }), null);
  const s = { ...createLegion(), phase: 'intermission' as const, wave: 3 };
  const duel = laneDuel(s, SIX);
  assert.deepEqual(duel.lanes.map(l => l.boss), [0, 1, 2].map(i => i === f.lane));
  assert.ok(laneDuel(createLegion(), SIX).lanes.every(l => !l.boss));
});

test('raid boss (보스 길): coming in the last raid, alive with its health share, gone once it falls', async () => {
  const { pausePlan, raidBoss } = await import('./battleView.ts');
  let s = started();
  assert.equal(raidBoss(s), null, 'no boss in the first raid');
  assert.equal(pausePlan(s, 'archer', PADS, 24)!.boss, null);
  s = { ...s, wave: 4, spawned: 10, enemies: [] };
  const coming = raidBoss(s)!;
  assert.equal(coming.coming, true);
  assert.equal(coming.lane, bossForecast({ phase: 'intermission', wave: 3 })!.lane);
  assert.equal(coming.hp, 1);
  const boss = { x: 0, y: 0, id: 99, kind: 'boss' as const, hp: 300, maxHp: 400, lane: 1, progress: 200, cooldown: 0, hit: 0, slow: 0, facing: 1 as const };
  s = { ...s, spawned: WAVE_TOTALS[3], enemies: [boss] };
  assert.deepEqual(raidBoss(s), { lane: 1, name: '가운데 길', hp: 0.75, coming: false });
  assert.equal(pausePlan(s, 'archer', PADS, 24)!.boss!.lane, 1);
  assert.equal(raidBoss({ ...s, enemies: [] }), null, 'fallen boss');
  assert.equal(raidBoss({ ...s, phase: 'intermission' }), null);
});

test('roster badge tone: one gold empty lane to fill first, quiet empty lanes, green lanes with troops (design loop 176)', () => {
  const s = createLegion();
  const v = laneDuel(s, SIX);
  const lane = v.next!.lane;
  assert.deepEqual([0, 1, 2].map(i => rosterTone(v, i)), [0, 1, 2].map(i => i === lane ? 'next' : 'empty'));
  const one = actLegion(s, { type: 'deploy', kind: 'shield', point: SIX[lane].point });
  const v1 = laneDuel(one, SIX);
  assert.equal(rosterTone(v1, lane), 'full');
  assert.equal(rosterTone(v1, v1.next!.lane), 'next', 'the gold badge moves to the next open lane');
  assert.equal([0, 1, 2].filter(i => rosterTone(v1, i) === 'next').length, 1);
  assert.equal(rosterTone({ lanes: [], heavy: null, next: null }, 0), 'empty', 'no duel view (raid running): nothing to point at');
});

test('reinforceSpot between raids: the boss lane before the boss raid, else the weakest lane; tagged for the board', () => {
  const SIX = [
    { point: { x: 970, y: 300 }, row: 'front' as const }, { point: { x: 970, y: 450 }, row: 'front' as const }, { point: { x: 970, y: 610 }, row: 'front' as const },
    { point: { x: 1210, y: 300 }, row: 'back' as const }, { point: { x: 1210, y: 450 }, row: 'back' as const }, { point: { x: 1210, y: 610 }, row: 'back' as const },
  ];
  let s: LegionState = { ...createLegion(), coins: 5000 };
  SIX.forEach((p, i) => { s = actLegion(s, { type: 'deploy', kind: i < 3 ? 'shield' : 'archer', point: p.point }); });
  const brk = (wave: number, coins: number): LegionState => ({ ...s, phase: 'intermission', wave, coins });
  const boss = bossForecast(brk(3, 1067))!;
  assert.equal(breakPad(brk(3, 1067), SIX), boss.lane, 'front pad of the boss lane (front pads are 0..2 top to bottom)');
  const spot = reinforceSpot(brk(3, 1067), 'shield', SIX, 24)!;
  assert.equal(spot.lane, boss.lane);
  assert.equal(spot.point.x, 1090, 'between the front and back pads, as during a raid');
  assert.equal(spot.text, `보스 길 · ${UNIT_DEFS.shield.name} 2겹 ${UNIT_DEFS.shield.cost * 2}G`, 'the boss call asks for two layers (design loop 240)');
  const one = actLegion(brk(3, 1067), { type: 'deploy', kind: spot.kind, point: spot.point });
  assert.equal(one.units.length, s.units.length + UNIT_DEFS.shield.count, 'the engine takes the squad there between raids');
  assert.ok(spot.second, 'a second spot for the pair');
  const two = actLegion(one, { type: 'deploy', kind: spot.kind, point: spot.second! });
  assert.equal(two.units.length, s.units.length + UNIT_DEFS.shield.count * 2, 'and the second squad right after');
  assert.equal(two.coins, 1067 - UNIT_DEFS.shield.cost * 2);
  const lone = reinforceSpot(brk(3, 150), 'shield', SIX, 24)!;
  assert.equal(lone.second, undefined, 'gold for one squad only: a single spot');
  assert.equal(lone.text, `보스 길 · ${UNIT_DEFS.shield.name} ${UNIT_DEFS.shield.cost}G`);
  assert.equal(reinforceSpot(brk(3, 1067), 'shield', SIX, s.units.length + UNIT_DEFS.shield.count)!.second, undefined, 'room for one squad only');
  const early = brk(1, 300), weak = breakPad(early, SIX);
  const duel = laneDuel(early, SIX).lanes;
  if (weak === null) assert.ok(duel.every(l => l.state === 'safe'), 'no spot when every lane holds');
  else {
    assert.notEqual(duel[weak].state, 'safe');
    assert.match(reinforceSpot(early, 'shield', SIX, 24)!.text, /^(위쪽|가운데|아래쪽) 길 · 방패병 100G$/);
  }
  assert.equal(reinforceSpot(brk(3, 80), 'shield', SIX, 24), null, 'no card can be bought');
  assert.equal(reinforceSpot(brk(3, 1067), 'shield', SIX, s.units.length), null, 'no army room');
  assert.equal(breakPad({ ...s, phase: 'prep' }, SIX), null, 'not before the first raid');
});

test('squadsBuyable (몇 부대 더, design loop 240): cheapest card first until gold or army room runs out', async () => {
  const { squadsBuyable } = await import('./battleView.ts');
  const cheap = Math.min(...Object.values(UNIT_DEFS).map(d => d.cost));
  assert.equal(squadsBuyable(0, 0, 24), 0);
  assert.equal(squadsBuyable(cheap - 1, 0, 24), 0, 'not even the cheapest card');
  assert.equal(squadsBuyable(cheap, 0, 24), 1);
  assert.equal(squadsBuyable(1067, 16, 24), 3, '1067 gold but 8 places: archer ×3, archer ×3, then mage ×2 fills the room');
  assert.equal(squadsBuyable(286, 17, 24), 2, '286 gold: two cheap squads');
  assert.equal(squadsBuyable(5000, 24, 24), 0, 'army full');
});

test('quickReinforce: the reinforceSpot squad in one tap, with how many the gold and room buy (design loop 220)', async () => {
  const { quickReinforce, squadQuiet } = await import('./battleView.ts');
  const SIX = [
    { point: { x: 970, y: 300 }, row: 'front' as const }, { point: { x: 970, y: 450 }, row: 'front' as const }, { point: { x: 970, y: 610 }, row: 'front' as const },
    { point: { x: 1210, y: 300 }, row: 'back' as const }, { point: { x: 1210, y: 450 }, row: 'back' as const }, { point: { x: 1210, y: 610 }, row: 'back' as const },
  ];
  let s: LegionState = { ...createLegion(), coins: 5000 };
  SIX.forEach((p, i) => { s = actLegion(s, { type: 'deploy', kind: i < 3 ? 'shield' : 'archer', point: p.point }); });
  s = actLegion(s, { type: 'start' });
  const raid = (coins: number): LegionState => ({ ...s, coins, spawned: 1e6, enemies: [0, 0, 1].map((l, i) => ({ ...({} as LegionState['enemies'][number]), id: 900 + i, kind: 'wolf' as never, x: 0, y: 0, hp: 10, maxHp: 10, lane: l, progress: 0, cooldown: 0, hit: 0, slow: 0, facing: -1 as const })) });
  const q = quickReinforce(raid(473), 'shield', SIX, 24)!;
  assert.equal(q.kind, 'shield');
  assert.equal(q.text, `위쪽 길 · 방패병 ${UNIT_DEFS.shield.cost}G`);
  assert.equal(q.count, Math.min(Math.floor(473 / UNIT_DEFS.shield.cost), Math.floor(6 / UNIT_DEFS.shield.count)));
  assert.match(q.aria, /^위쪽 길 빈자리에 방패병 증원/);
  const after = actLegion(raid(473), { type: 'deploy', kind: q.kind, point: q.point });
  assert.equal(after.units.length, 21, 'one tap = one squad on the spot');
  assert.equal(after.coins, 473 - UNIT_DEFS.shield.cost);
  const again = quickReinforce(after, 'shield', SIX, 24);
  assert.ok(again, 'design loop 271 · 272: the button stays after one reinforcement while gold and room remain');
  assert.equal(again!.count, 1);
  assert.notDeepEqual(again!.point, q.point, 'a new place beside the first squad');
  assert.equal(Math.abs(again!.point.x - q.point.x), 48, 'one squad sideways, same lane band');
  const twice = actLegion(after, { type: 'deploy', kind: again!.kind, point: again!.point });
  assert.equal(twice.units.length, 24, 'the second tap deploys too');
  assert.equal(quickReinforce(twice, 'shield', SIX, 24), null, 'army full: the button goes');
  assert.equal(quickReinforce(raid(80), 'shield', SIX, 24), null, 'nothing to buy');
  assert.equal(quickReinforce(createLegion(), 'shield', SIX, 24), null, 'only during a raid');
  assert.equal(squadQuiet({ alive: 3, total: 3, fill: .95, low: false }), true);
  assert.equal(squadQuiet({ alive: 2, total: 3, fill: .95, low: false }), false, 'a lost soldier keeps the bar');
  assert.equal(squadQuiet({ alive: 3, total: 3, fill: .5, low: false }), false);
  assert.equal(squadQuiet(null), false);
});

test('laneCalm: one red lane to fill first, other empty lanes calm, boss and filled lanes never calm (design loop 227 · 228)', () => {
  const s = createLegion();
  const v = laneDuel(s, SIX), lane = v.next!.lane;
  const calm = [0, 1, 2].map(i => laneCalm(v, i));
  assert.equal(calm[lane], false, 'the lane to fill first stays red');
  assert.deepEqual(calm, [0, 1, 2].map(i => i !== lane && !v.lanes[i].boss));
  const one = actLegion(s, { type: 'deploy', kind: 'shield', point: SIX[lane].point });
  const v1 = laneDuel(one, SIX);
  assert.equal(laneCalm(v1, lane), false, 'a filled lane is not calm');
  assert.equal(laneCalm(v1, v1.next!.lane), false, 'red moves on to the next open lane');
  assert.equal([0, 1, 2].filter(i => !laneCalm(v1, i) && v1.lanes[i].roster.length === 0).length, 1 + [0, 1, 2].filter(i => v1.lanes[i].roster.length === 0 && v1.lanes[i].boss && i !== v1.next!.lane).length);
  const boss = { ...v, lanes: v.lanes.map((d, i) => i === lane ? d : { ...d, boss: true }) };
  assert.deepEqual([0, 1, 2].map(i => laneCalm(boss, i)), [false, false, false], 'a boss lane stays red');
  assert.deepEqual([0, 1, 2].map(i => laneCalm({ ...v, next: null }, i)), [false, false, false], 'nothing to point at: plain colours');
  assert.equal(laneCalm({ lanes: [], heavy: null, next: null }, 0), false);
});

test('laneRow: one word and tone per lane — 먼저! / 비었음 / 든든 / 막는 중 / 보스! (design loop 279 · 280)', () => {
  const s = createLegion();
  const v = laneDuel(s, SIX), lane = v.next!.lane;
  const rows = [0, 1, 2].map(i => laneRow(v, i)!);
  assert.equal(rows[lane].tone, 'next');
  assert.equal(rows[lane].word, '먼저!');
  assert.equal(rows[lane].ours, 0);
  for (const i of [0, 1, 2]) if (i !== lane && !v.lanes[i].boss) assert.deepEqual(rows[i], { tone: 'calm', word: '비었음', ours: 0 });
  const one = actLegion(s, { type: 'deploy', kind: 'shield', point: SIX[lane].point });
  const v1 = laneDuel(one, SIX), r1 = laneRow(v1, lane)!;
  assert.ok(r1.ours > 0, 'placed soldiers are counted');
  assert.ok(['safe', 'thin', 'next'].includes(r1.tone));
  assert.equal(r1.word, { safe: '든든', thin: '막는 중', next: '먼저!' }[r1.tone as 'safe']);
  const forced = (state: 'safe' | 'thin' | 'open', boss = false) => laneRow({ ...v, next: null, lanes: v.lanes.map(d => ({ ...d, state, boss })) }, lane)!;
  assert.equal(forced('safe').word, '든든');
  assert.equal(forced('thin').word, '막는 중');
  assert.equal(forced('open').word, '무방비', 'with no lane to point at, empty lanes keep the plain word');
  assert.equal(forced('open', true).word, '보스!');
  assert.equal(forced('thin', true).word, '보스!', 'held thin without the +2: still the boss warning');
  assert.equal(laneRow({ ...v, next: null, lanes: v.lanes.map(d => ({ ...d, state: 'thin' as const, boss: true, spot: true })) }, lane)!.word, '막는 중', 'the +2 on the boss lane\'s spot answers the call (design loop 363 · 364)');
  assert.equal(forced('safe', true).word, '든든', 'a held boss lane is calm green');
  assert.equal(laneRow(v, 9), null);
  assert.equal(laneRow(laneDuel({ ...s, phase: 'wave' }, SIX), 0), null, 'no rows during a raid');
});

test('bossSpotCall (design loop 291 · 292): the boss call sits on the +2 spot only when that spot is the boss lane pair', () => {
  const pair = { lane: 2, kind: 'shield' as const, second: { x: 1, y: 1 } };
  assert.deepEqual(bossSpotCall({ lane: 2, wave: 4 }, pair), { title: '4습격 보스 → 여기!', sub: `${UNIT_DEFS.shield.name} 2겹 · ${UNIT_DEFS.shield.cost * 2}G 한 번에` });
  assert.equal(bossSpotCall({ lane: 1, wave: 4 }, pair), null, 'another lane: keep the centre banner');
  assert.equal(bossSpotCall({ lane: 2, wave: 4 }, { lane: 2, kind: 'shield' }), null, 'a single squad spot keeps its own tag');
  assert.equal(bossSpotCall(null, pair), null);
  assert.equal(bossSpotCall({ lane: 2, wave: 4 }, null), null);
});

test('desktop battle frame: header inside the board, board takes its row, ribbon grows (design loop 315 · 316)', async () => {
  const { LEGION_DESK } = await import('./battleView.ts');
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../../legion.css', import.meta.url), 'utf8');
  const block = css.slice(css.indexOf('Design loop 315 · 316'));
  assert.match(block, /@media \(min-width:1200px\) and \(min-height:601px\)/, 'landscape phones (≤600 tall) keep their overlay header');
  const W = `min(100%,calc((100dvh - ${LEGION_DESK.chrome}px)*16/9))`;
  assert.ok(block.includes(`.legion-battlefield{width:${W};max-height:calc(100dvh - ${LEGION_DESK.chrome}px)}`));
  assert.equal(block.split(`(100% - ${W})/2 + 10px`).length - 1, 2, 'header spans the board, inset 10px both sides');
  assert.ok(block.includes('pointer-events:none') && block.includes('.legion-header button{pointer-events:auto'), 'the header strip does not block taps on the board');
  assert.ok(block.includes(`.legion-ribbon{zoom:${LEGION_DESK.ribbon}}`));
  // 1280×800: the board grows from 1002 to ~1129 px wide
  const width = (h: number, chrome: number) => Math.min(1256, (h - chrome) * 16 / 9);
  assert.ok(width(800, LEGION_DESK.chrome) / width(800, 235) > 1.12);
});

test('planRows: while ✦추천 is shown each lane row previews the applied plan (design loop 323 · 324)', async () => {
  const { planRows, suggestPlacement } = await import('./battleView.ts');
  const P6 = [970, 1210].flatMap(x => [300, 450, 610].map(y => ({ point: { x, y }, row: x === 970 ? 'front' as const : 'back' as const })));
  const s = createLegion(), plan = suggestPlacement(s, P6);
  const rows = planRows(s, P6, plan)!;
  assert.equal(rows.length, 3);
  assert.deepEqual(rows.map(r => [r.from, r.row.ours, r.row.word]), [[0, 6, '든든'], [0, 6, '든든'], [0, 5, '든든']]);
  let applied = s; for (const q of plan.squads) applied = actLegion(applied, { type: 'deploy', kind: q.kind, point: P6[q.pad].point });
  const real = laneDuel(applied, P6);
  assert.deepEqual(rows.map(r => r.row), [0, 1, 2].map(i => laneRow(real, i)), 'same rows the board shows once the plan is applied');
  assert.equal(planRows(s, P6, { squads: [], cost: 0, troops: 0 }), null);
  const { readFileSync } = await import('node:fs');
  const board = readFileSync(new URL('../../components/LegionBoard.tsx', import.meta.url), 'utf8'), game = readFileSync(new URL('../../components/LegionGame.tsx', import.meta.url), 'utf8'), css = readFileSync(new URL('../../legion.css', import.meta.url), 'utf8');
  assert.match(board, /`우리 \$\{planned\.from\} → \$\{planned\.row\.ours\}`/);
  assert.match(board, /if\(planned\)ctx\.setLineDash/);
  assert.match(board, /laneBadges\(ctx,state,reducedMotion,pads,planPreview\)/);
  assert.match(game, /const planPreview=showPlan\?planRows\(state,PADS,plan!\):null/);
  assert.match(game, /className="legion-plan-tag"/);
  assert.match(css, /\.legion-plan-tag\{position:absolute/);
});

test('design loop 331 · 332: the start button sub points at the boss +2 spot while its bubble is up', async () => {
  const { startSub, bossSpotCall } = await import('./battleView.ts');
  const call = bossSpotCall({ lane: 2, wave: 4 }, { lane: 2, kind: 'shield', second: { x: 0, y: 0 } });
  assert.ok(call);
  assert.deepEqual(startSub(3, 1067, call), { text: '보스 전에 +2 먼저', boss: true });
  assert.deepEqual(startSub(3, 1067, null), { text: '3부대 더 부를 수 있어요', boss: false }, 'after +2 (no bubble) the old line comes back');
  assert.deepEqual(startSub(0, 40, null), { text: '금화 40 남음', boss: false });
  assert.equal(bossSpotCall({ lane: 2, wave: 4 }, { lane: 0, kind: 'shield', second: { x: 0, y: 0 } }), null, 'another lane keeps the old line');
  const { readFileSync } = await import('node:fs');
  const tsx = readFileSync(new URL('../../components/LegionGame.tsx', import.meta.url), 'utf8');
  assert.match(tsx, /const sub=startSub\(more,state\.coins,spotCall\)/);
  assert.match(tsx, /data-boss=\{sub\.boss\|\|undefined\}/);
  const css = readFileSync(new URL('../../legion.css', import.meta.url), 'utf8');
  assert.match(css, /\.legion-start-left\[data-boss\]\{[^}]*background:#6a1818/);
});

test('design loop 347 · 348: the danger ring says only 위험!, big, in its middle', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../../legion.css', import.meta.url), 'utf8');
  const rule = css.match(/\.legion-pad\[data-danger\]::after\{([^}]*)\}/)?.[1] ?? '';
  assert.match(rule, /content:'위험!'/);
  assert.doesNotMatch(css, /위험 길 · 증원/, 'the long tag is gone');
  assert.match(rule, /top:50%;translate:-50% -50%/, 'centred in the ring, clear of the lane bars above and below');
  assert.match(rule, /font:900 13px/);
  assert.match(rule, /border:2px solid #fff/);
  assert.match(css, /@media \(min-width:1200px\) and \(min-height:601px\)\{\.legion-pad\[data-danger\]::after\{font-size:15px;/);
});

test('design loop 355 · 356: on short landscape the card tip docks 60px into the card row instead of riding its card over the pads', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../../legion.css', import.meta.url), 'utf8');
  const tsx = readFileSync(new URL('../../components/LegionGame.tsx', import.meta.url), 'utf8');
  assert.match(tsx, /className="lc-tip lc-tip-dock" aria-hidden="true"><b>\{selectedDef\.name\}<\/b>\{selectedDef\.tagline\}/);
  assert.match(css, /\.legion-game \.legion-cards>\.lc-tip-dock\{display:none\}/);
  const block = css.slice(css.indexOf('355 · 356'));
  const media = block.slice(block.indexOf('@media(orientation:landscape) and (max-height:600px){'), block.indexOf('\n}\n'));
  assert.ok(media.includes('.legion-game .lc .lc-tip{display:none}'));
  assert.match(media, /\.legion-cards>\.lc-tip-dock\{display:flex;left:60px;bottom:calc\(100% - 4px\)\}/);
  assert.match(css, /\.legion-game \.lc \.lc-tip,\.legion-game \.legion-cards>\.lc-tip-dock\{position:absolute/);
});

test('unitLane / laneRoster: soldiers on a 증원 spot between a lane\'s pads count for that lane (design loop 363 · 364)', async () => {
  const { unitLane } = await import('./battleView.ts');
  assert.equal(unitLane({ x: 970, y: 610 }, SIX), 2, 'on the 하단 전열 pad');
  assert.equal(unitLane({ x: 1090, y: 610 }, SIX), 2, 'the boss +2 spot midway between 하단 전열 and 후열');
  assert.equal(unitLane({ x: 1090, y: 642 }, SIX), 2, 'stepped 32 down');
  assert.equal(unitLane({ x: 1090, y: 450 }, SIX), 1);
  assert.equal(unitLane({ x: 600, y: 610 }, SIX), -1, 'in front of the line: not a lane post');
  assert.equal(unitLane({ x: 1090, y: 530 }, SIX), -1, 'between two lanes: not counted');
  let s = createLegion();
  s = actLegion(s, { type: 'deploy', kind: 'shield', point: { x: 970, y: 610 } });
  const before = laneRoster(s, SIX)[2].reduce((n, r) => n + r.count, 0);
  s = actLegion(s, { type: 'deploy', kind: 'shield', point: { x: 1090, y: 610 } });
  const after = laneRoster(s, SIX)[2].reduce((n, r) => n + r.count, 0);
  assert.ok(after > before, `spot squad counted: ${before} → ${after}`);
  assert.ok(laneDuel(s, SIX).lanes[2].ally > 0);
  assert.equal(laneDuel(s, SIX).lanes[2].spot, true, 'the lane knows a squad stands on its spot');
  assert.equal(laneDuel(s, SIX).lanes[0].spot, false);
});

test('status ribbon clears the speed button on small landscape phones (design loop 383 · 384)', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../../legion.css', import.meta.url), 'utf8');
  const rule = '@media (orientation:landscape) and (max-height:600px) and (max-width:700px){.legion-game .legion-status{left:12px;transform:none;gap:8px;padding:0 10px}';
  const at = css.indexOf(rule);
  assert.ok(at > 0, 'the ≤700 landscape ribbon rule exists');
  for (const base of ['.legion-status{position:absolute;z-index:4;top:8px;left:50%;transform:translateX(-50%)', '.legion-ribbon{height:40px;gap:12px', '.legion-raid-bar{position:relative;display:block;width:58px']) {
    const b = css.indexOf(base); assert.ok(b >= 0 && b < at, `comes after ${base.slice(0, 24)}`);
  }
  assert.ok(css.slice(at).includes('.legion-game .legion-ribbon i.legion-hp-bar,.legion-game .legion-ribbon .legion-raid-bar{width:44px}'), 'hp and raid bars shrink to 44');
});

test('legion prep bar keeps the start button on 568–660 landscape (design loop 395 · 396)', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../../legion.css', import.meta.url), 'utf8');
  const media = '@media (orientation:landscape) and (max-height:600px) and (max-width:660px){.legion-game .legion-command{gap:6px;padding-left:8px;padding-right:8px}';
  const card = '.legion-game .legion-command .legion-cards .lc{width:76px;min-width:0;flex:none}';
  const start = '.legion-game .legion-primary-actions .legion-start{flex:none;width:66px;min-width:0;padding:0 6px;font-size:17px}';
  const chip = '.legion-game .legion-cards .lc .lc-row{left:4px;padding:0 3px;font-size:9px}';
  for (const rule of [media, card, start, chip]) assert.ok(css.includes(rule), `has ${rule.slice(0, 50)}`);
  const at = css.indexOf(media);
  for (const r of [card, start, chip]) assert.ok(css.indexOf(r) > at, 'inside the 395 block');
  for (const base of ['.legion-game .legion-cards .lc{width:92px;height:58px;min-height:58px}', '.legion-game .legion-card{min-width:88px', '.legion-game .legion-start{display:flex;justify-content:space-between;align-items:center;gap:18px;width:100%', '.legion-game .lc .lc-row{position:absolute;left:8px', '@media(orientation:landscape) and (max-height:600px){.legion-game .legion-suggest{width:48px;height:48px}']) {
    const b = css.indexOf(base); assert.ok(b >= 0 && b < at, `base rule before the 395 block: ${base.slice(0, 40)}`);
  }
});

test('legion result keeps the next-move buttons on a 320-tall landscape (design loop 403 · 404)', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../../legion.css', import.meta.url), 'utf8');
  const media = '@media (orientation:landscape) and (max-height:340px){.legion-result .lr-crest{display:none}';
  const map = '.legion-result .lr-map{height:132px;align-self:start}';
  const kills = '.legion-result .lr-kills{font-size:50px}';
  for (const rule of [media, map, kills]) assert.ok(css.includes(rule), `has ${rule.slice(0, 50)}`);
  const at = css.indexOf(media);
  for (const r of [map, kills]) assert.ok(css.indexOf(r) > at, 'inside the 403 block');
  for (const base of ['.lr-crest{width:58px;height:66px', '.lr-kills{font-size:76px', '.lr-map{grid-column:2;grid-row:1/3', '.lr-btn-main{min-width:168px;height:66px']) {
    const b = css.indexOf(base); assert.ok(b >= 0 && b < at, `base rule before the 403 block: ${base.slice(0, 30)}`);
  }
});

test('unit cards v12 on short landscape phones (design loop 423 · 424): the gold-short chip stops covering the 전열/후열 chip', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../../legion.css', import.meta.url), 'utf8');
  const q = '@media (orientation:landscape) and (max-height:400px){.legion-game .legion-cards .lc[data-block] .lc-row{';
  const at = css.indexOf(q);
  assert.ok(at > 0, 'v12 rule exists');
  const line = css.slice(at, css.indexOf('\n', at));
  assert.match(line, /\.lc\[data-block\] \.lc-row\{left:3px;padding:0 2px;letter-spacing:-\.5px\}/, 'blocked cards tuck the row chip left');
  assert.match(line, /\.lc\[data-block=gold\] em\.lc-block\{right:2px;padding:0 3px;font-size:9px;letter-spacing:-\.6px;background:#3a2422;color:#ffb3a0;/, 'quiet dark short chip');
  assert.doesNotMatch(line, /data-block=cap/, '병력 가득 chip keeps its own look');
  assert.ok(at > css.indexOf('.legion-game .lc em.lc-block{position:absolute;right:6px;bottom:5px;'), 'after the base chip');
  assert.ok(at > css.indexOf('.legion-game .legion-cards .lc .lc-row{left:4px;padding:0 3px;font-size:9px}'), 'after the compact row chip');
  // the label itself still comes from cardBlock, so screen readers hear the same words
  const game = readFileSync(new URL('../../components/LegionGame.tsx', import.meta.url), 'utf8');
  assert.match(game, /<em className="legion-card-block lc-block" aria-hidden="true">\{block\.label\}<\/em>/);
});
