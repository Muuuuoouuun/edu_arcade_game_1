import { UNIT_DEFS, WAVE_COUNT, WAVE_SUPPLY, WAVE_TOTALS } from './data.ts';
import { actLegion, deploymentIssue } from './engine.ts';
import { cardBlock, laneForecast, legionStatus, unitRow } from './status.ts';
import type { LegionState, MonsterKind, Point, Soldier, UnitKind } from './types.ts';
import { share, type GateInfo } from '../../components/gateView.ts';

/** Display-only helpers for the legion battle ribbon (cycle 44). Pure: never change the state. */

export type WaveNode = { n: number; mark: 'done' | 'on' | 'next'; boss: boolean };

/**
 * The four raid nodes: cleared raids are done, the running (or next, while preparing) raid is on.
 * The last raid brings the boss, whose breach costs the whole village, so it is flagged ahead of time.
 */
export function legionWaveNodes(s: LegionState): WaveNode[] {
  const cleared = s.phase === 'won' ? WAVE_COUNT : s.phase === 'wave' || s.phase === 'lost' ? s.wave - 1 : s.wave;
  const current = s.phase === 'won' ? 0 : s.phase === 'wave' || s.phase === 'lost' ? s.wave : s.wave + 1;
  return Array.from({ length: WAVE_COUNT }, (_, i) => {
    const n = i + 1;
    return { n, mark: n <= cleared ? 'done' : n === current ? 'on' : 'next', boss: n === WAVE_COUNT };
  });
}

export type LaneLeft = { count: number; fill: number; kind: MonsterKind | null; hot: boolean };

/**
 * Lane mouth markers during a raid: enemies still to beat per lane, as a share of what the lane
 * started with, and the lane's most common monster for the portrait. Empty outside a raid.
 */
export function laneLeft(s: LegionState): LaneLeft[] {
  if (s.phase !== 'wave') return [];
  const status = legionStatus(s), plan = laneForecast(status.wave);
  return status.lanes.map((count, lane) => {
    const f = plan[lane], total = f?.total ?? 0;
    return { count, fill: total > 0 ? Math.max(0, Math.min(1, count / total)) : 0, kind: f?.kinds[0]?.kind ?? null, hot: status.hotLane === lane };
  });
}

/** Same rule the board uses to show a pad as taken. */
export function padFilled(units: Pick<Soldier, 'home'>[], pad: Point): boolean {
  return units.some(u => Math.hypot(u.home.x - pad.x, u.home.y - pad.y) < 70);
}

export type ReinforceHint = { kind: UnitKind; pad: number | null };

const ORDER: UnitKind[] = ['shield', 'archer', 'mage', 'beast'];

/**
 * During a raid, a unit the player can still afford and an empty pad in its row.
 * The selected unit wins; then the card order. `pad` is set only when the hint is the selected
 * unit, because tapping a pad places whatever is selected. Null when nothing can be added.
 */
export function reinforceHint(s: LegionState, selected: UnitKind, pads: { point: Point; row: 'front' | 'back' }[], cap: number): ReinforceHint | null {
  if (s.phase !== 'wave') return null;
  const population = s.units.length;
  for (const kind of [selected, ...ORDER.filter(k => k !== selected)]) {
    if (cardBlock(s.coins, population, cap, UNIT_DEFS[kind])) continue;
    const row = unitRow(kind);
    const pad = pads.findIndex(p => p.row === row && !padFilled(s.units, p.point));
    if (pad < 0) continue;
    return { kind, pad: kind === selected ? pad : null };
  }
  return null;
}

export type ClearedBanner = { text: string; supply: number };

/** Shown when a raid has just been held: which one, and the supply gold the engine granted. */
export function clearedBanner(s: LegionState): ClearedBanner | null {
  if (s.phase !== 'intermission' || s.wave < 1) return null;
  return { text: `습격 ${s.wave} 막음!`, supply: WAVE_SUPPLY };
}

/**
 * One short tip for the pause screen (design loop 48), picked from the battle itself:
 * the boss raid first, then an affordable reinforcement, then an empty army, then a row reminder.
 */
export function pauseTip(s: LegionState, selected: UnitKind, pads: { point: Point; row: 'front' | 'back' }[], cap: number): string {
  const nextRaid = s.phase === 'wave' ? s.wave : s.wave + 1;
  if (nextRaid === WAVE_COUNT && s.phase !== 'won' && s.phase !== 'lost') return '마지막 습격엔 보스! 돌파하면 마을 −20';
  if (reinforceHint(s, selected, pads, cap)) return '금화가 모이면 빛나는 빈 칸을 눌러 증원';
  if (s.units.length === 0) return '방패병은 앞 칸, 궁수·마법사는 뒤 칸';
  return '방패는 앞에서만 막아요 · 후열을 지켜 주세요';
}

/** Starting over throws away placed units or a running battle, so it asks for a second tap then. */
export function resetNeedsConfirm(s: LegionState): boolean {
  return s.phase !== 'prep' || s.units.length > 0;
}

/** Rotate gate content for the legion (design loop 52): raid nodes, village and coins; a raid counts as paused. */
export function legionGate(s: LegionState, villageMax = 20): GateInfo {
  const nodes = legionWaveNodes(s), on = nodes.find(n => n.mark === 'on');
  return { title: '군단 방어', icon: 'shield', paused: s.phase === 'wave', chips: [
    { icon: 'wave', text: on ? `습격 ${on.n}` : `습격 ${WAVE_COUNT}`, nodes: nodes.map(n => n.mark) },
    { icon: 'heart', text: String(s.hp), fill: share(s.hp, villageMax) },
    { icon: 'coin', text: String(s.coins) },
  ] };
}

export type SuggestedSquad = { pad: number; kind: UnitKind };
export type Suggestion = { squads: SuggestedSquad[]; cost: number; troops: number };

/**
 * One-tap starting army for the prep screen (design loop 63): every empty front pad gets shields,
 * then the empty back pads, most dangerous lane of the coming raid first, get archers and the last
 * one a mage. Each squad is tried with the real deploy rule, so the plan never spends gold or troops
 * the player does not have. Pads map to lanes by index (pad i sits on lane i % lanes).
 */
export function suggestPlacement(s: LegionState, pads: { point: Point; row: 'front' | 'back' }[]): Suggestion {
  const empty: Suggestion = { squads: [], cost: 0, troops: 0 };
  if (s.phase !== 'prep' && s.phase !== 'intermission') return empty;
  const forecast = laneForecast(Math.min(WAVE_COUNT, s.wave + 1));
  const danger = (pad: number) => forecast[pad % Math.max(1, forecast.length)]?.hp ?? 0;
  const order = (row: 'front' | 'back') => pads.map((p, i) => ({ p, i })).filter(x => x.p.row === row && !padFilled(s.units, x.p.point))
    .sort((a, b) => danger(b.i) - danger(a.i) || a.i - b.i);
  const plan: { pad: number; kinds: UnitKind[] }[] = [
    ...order('front').map(x => ({ pad: x.i, kinds: ['shield'] as UnitKind[] })),
    ...order('back').map((x, n, all) => ({ pad: x.i, kinds: (n === all.length - 1 && all.length > 1 ? ['mage', 'archer'] : ['archer', 'mage']) as UnitKind[] })),
  ];
  let state = s;
  const squads: SuggestedSquad[] = [];
  for (const { pad, kinds } of plan) {
    for (const kind of kinds) {
      const next = actLegion(state, { type: 'deploy', kind, point: pads[pad].point });
      if (next !== state) { state = next; squads.push({ pad, kind }); break; }
    }
  }
  return { squads, cost: s.coins - state.coins, troops: state.units.length - s.units.length };
}

/**
 * How many more times the cheapest card can be bought right now (gold and army room both count).
 * Only during a raid, where the game does not otherwise say that reinforcing is possible (cycle 80).
 */
export function reinforceBudget(s: LegionState, cap: number): number {
  if (s.phase !== 'wave') return 0;
  const cheapest = Object.values(UNIT_DEFS).reduce((a, b) => (b.cost < a.cost ? b : a));
  const room = Math.max(0, cap - s.units.length);
  return Math.max(0, Math.min(Math.floor(s.coins / cheapest.cost), Math.floor(room / cheapest.count)));
}

export type SquadHealth = { alive: number; total: number; fill: number; low: boolean };

/** Per pad: the soldiers whose home is that pad, their summed health and how many of the formation are left. */
export function squadHealth(units: Soldier[], pads: { point: Point }[]): (SquadHealth | null)[] {
  return pads.map(pad => {
    const squad = units.filter(u => Math.hypot(u.home.x - pad.point.x, u.home.y - pad.point.y) < 70);
    if (!squad.length) return null;
    const per = UNIT_DEFS[squad[0].kind].count, total = Math.ceil(squad.length / per) * per;
    const hp = squad.reduce((n, u) => n + Math.max(0, u.hp), 0), max = squad.reduce((n, u) => n + u.maxHp, 0);
    const fill = max > 0 ? Math.max(0, Math.min(1, hp / max)) : 0;
    return { alive: squad.length, total, fill, low: fill <= .3 };
  });
}

/** The front pad facing the busiest lane during a raid (lanes run top to bottom like the front pads), or null. */
export function dangerPad(s: LegionState, pads: { point: Point; row: 'front' | 'back' }[]): number | null {
  if (s.phase !== 'wave') return null;
  const hot = legionStatus(s).hotLane;
  if (hot === null) return null;
  const front = pads.map((p, i) => ({ i, p })).filter(x => x.p.row === 'front').sort((a, b) => a.p.point.y - b.p.point.y);
  return front[hot]?.i ?? null;
}

export type RaidBoss = { lane: number; name: string; hp: number; coming: boolean };

/**
 * The boss of the running raid (design loop 147 · 148): alive on the map (its lane and health share),
 * or still to come in the last raid (the spawn-rule lane, full health). Null once it falls or outside a raid.
 */
export function raidBoss(s: Pick<LegionState, 'phase' | 'wave' | 'spawned' | 'enemies'>): RaidBoss | null {
  if (s.phase !== 'wave') return null;
  const live = s.enemies.find(e => e.kind === 'boss' && Number.isFinite(e.progress));
  const name = (lane: number) => LANE_NAMES[lane] ?? `${lane + 1}번 길`;
  if (live) return { lane: live.lane, name: name(live.lane), hp: Math.max(0, Math.min(1, live.hp / live.maxHp)), coming: false };
  if (s.wave !== WAVE_COUNT || s.spawned >= WAVE_TOTALS[WAVE_COUNT - 1]) return null;
  const lane = laneForecast(s.wave).findIndex(l => l.kinds.some(k => k.kind === 'boss'));
  return lane < 0 ? null : { lane, name: name(lane), hp: 1, coming: true };
}

export type BossHold = 'held' | 'thin' | 'open';
/**
 * The boss lane's defence during a raid (design loop 295 · 296): no living soldier there is open, a front squad with
 * at least five soldiers holds, anything less is thin. The pause sheet shows it beside the boss, so an action card
 * pointing at another lane no longer leaves the child wondering about the boss.
 */
export function bossHold(s: Pick<LegionState, 'units'>, lane: number, pads: { point: Point; row: 'front' | 'back' }[], lanes = 3): BossHold {
  const roster = laneRoster({ units: s.units.filter(u => u.hp > 0) }, pads, lanes)[lane] ?? [];
  const n = roster.reduce((a, r) => a + r.count, 0);
  if (!n) return 'open';
  return roster.some(r => unitRow(r.kind) === 'front') && n >= 5 ? 'held' : 'thin';
}

export type PausePlan = {
  lane: { index: number; name: string; count: number; hot: boolean } | null;
  /** The boss still in this raid: the sheet points at its lane first (design loop 147 · 148). */
  boss: RaidBoss | null;
  kind: UnitKind | null;
  squads: number;
  coins: number;
  /** Every pad of the row is taken, so the squads go to the map's '+' 증원 spot on this lane (design loop 191 · 192). */
  spot: { lane: number; name: string } | null;
  /** Gold the end of this raid brings (design loop 243 · 244): ‘이 습격 막으면 +120G 보급’. Null in the last raid. */
  supply: number | null;
  /** The lane row only repeats the action when the action already names that lane — the sheet then hides it (243 · 244). */
  laneSaid: boolean;
  /** How the boss lane holds right now (design loop 295 · 296): 막는 중 ✓ / 얇아요 / 비었어요! — null without a boss. */
  bossHold: BossHold | null;
};

const LANE_NAMES = ['위쪽 길', '가운데 길', '아래쪽 길'];

/**
 * The pause card during a raid (design loop 99 · 100, 작전 타임): the lane with the most enemies left
 * and what the gold can still buy, as squads of one kind that fit the gold, the army cap and the
 * empty pads of that kind's row. The kind follows `reinforceHint` (selected card first). Null outside a raid.
 */
export function pausePlan(s: LegionState, selected: UnitKind, pads: { point: Point; row: 'front' | 'back' }[], cap: number): PausePlan | null {
  if (s.phase !== 'wave') return null;
  const status = legionStatus(s), most = Math.max(0, ...status.lanes);
  const index = status.hotLane ?? (most > 0 ? status.lanes.indexOf(most) : -1);
  const lane = index >= 0 ? { index, name: LANE_NAMES[index] ?? `${index + 1}번 길`, count: status.lanes[index], hot: status.hotLane !== null } : null;
  const kind = reinforceHint(s, selected, pads, cap)?.kind ?? null;
  let squads = 0;
  if (kind) {
    const d = UNIT_DEFS[kind], row = unitRow(kind);
    const empty = pads.filter(p => p.row === row && !padFilled(s.units, p.point)).length;
    squads = Math.max(0, Math.min(Math.floor(s.coins / d.cost), Math.floor(Math.max(0, cap - s.units.length) / d.count), empty));
  }
  // design loop 191 · 192: with the pads full the raid still takes squads off the pads — the same '+' spot the map shows
  const free = squads > 0 ? null : reinforceSpot(s, selected, pads, cap);
  const supply = s.wave < WAVE_COUNT ? WAVE_SUPPLY : null;
  const boss = raidBoss(s), hold = boss ? bossHold(s, boss.lane, pads) : null;
  if (free) {
    const d = UNIT_DEFS[free.kind];
    const more = Math.min(Math.floor(s.coins / d.cost), Math.floor(Math.max(0, cap - s.units.length) / d.count));
    return { lane, boss, bossHold: hold, kind: free.kind, squads: more, coins: s.coins, spot: { lane: free.lane, name: LANE_NAMES[free.lane] ?? `${free.lane + 1}번 길` }, supply, laneSaid: !!more && lane?.index === free.lane };
  }
  return { lane, boss, bossHold: hold, kind: squads > 0 ? kind : null, squads, coins: s.coins, spot: null, supply, laneSaid: false };
}

export type DuelState = 'open' | 'thin' | 'safe';
export type RosterEntry = { kind: UnitKind; count: number };
export type LaneDuel = { ally: number; enemy: number; share: number; state: DuelState; roster: RosterEntry[]; /** The coming raid's boss walks this lane (design loop 143 · 144). */ boss: boolean; /** A squad stands on this lane's 증원 spot, between its pads (design loop 363 · 364). */ spot?: boolean };
export type DuelView = { lanes: LaneDuel[]; heavy: number | null; next: { lane: number; name: string; pad: number; first: boolean } | null };

/**
 * Hint strength of one soldier for the prep lane gauge (design loop 103 · 104): about eight seconds of
 * its attacks plus a third of its health. Display only; the battle never reads it.
 */
export function soldierPower(kind: UnitKind): number {
  const d = UNIT_DEFS[kind];
  return (d.damage / d.cooldown) * 8 + d.hp * 0.3;
}

/**
 * The prep lane duel (design loop 103 · 104, 길 대결 게이지): per lane, the placed army's strength
 * (soldiers grouped by home pad, pad i on lane i % lanes) against the coming raid's monster health,
 * as a tug-of-war share (0.5 = even). A lane is open with nothing placed, thin while weaker, safe at
 * even or better. `next` is the weakest lane that still has an empty pad, preferring the given row.
 * Empty outside prep and the rest between raids.
 */
export function laneDuel(s: LegionState, pads: { point: Point; row: 'front' | 'back' }[], prefer: 'front' | 'back' = 'front'): DuelView {
  if (s.phase !== 'prep' && s.phase !== 'intermission') return { lanes: [], heavy: null, next: null };
  const forecast = laneForecast(Math.min(WAVE_COUNT, s.wave + 1)), n = Math.max(1, forecast.length);
  const ally = forecast.map(() => 0), spot = forecast.map(() => false);
  for (const u of s.units) {
    const lane = unitLane(u.home, pads, n);
    if (lane < 0) continue;
    ally[lane] += soldierPower(u.kind);
    if (!pads.some(p => Math.hypot(u.home.x - p.point.x, u.home.y - p.point.y) < 70)) spot[lane] = true;
  }
  const rosters = laneRoster(s, pads, n);
  const lanes = forecast.map((f, i) => {
    const a = Math.round(ally[i]), e = f.hp, ratio = e > 0 ? a / e : a > 0 ? Infinity : 1;
    return { boss: f.kinds.some(k => k.kind === 'boss'), spot: spot[i], roster: rosters[i] ?? [], ally: a, enemy: e, share: a <= 0 ? 0 : ratio === Infinity ? 1 : ratio / (1 + ratio), state: (a <= 0 ? 'open' : ratio >= 1 ? 'safe' : 'thin') as DuelState };
  });
  const heavy = forecast.findIndex(f => f.heavy);
  let next: DuelView['next'] = null;
  const order = lanes.map((l, i) => ({ l, i })).filter(x => x.l.state !== 'safe')
    .sort((a, b) => a.l.share - b.l.share || b.l.enemy - a.l.enemy || a.i - b.i);
  for (const { i } of order) {
    const empty = pads.map((p, k) => ({ p, k })).filter(x => x.k % n === i && !padFilled(s.units, x.p.point));
    const pick = empty.find(x => x.p.row === prefer) ?? empty[0];
    if (pick) { next = { lane: i, name: LANE_NAMES[i] ?? `${i + 1}번 길`, pad: pick.k, first: s.units.length === 0 }; break; }
  }
  return { lanes, heavy: heavy >= 0 ? heavy : null, next };
}

export type ReinforceSpot = { point: Point; kind: UnitKind; lane: number; text: string; second?: Point };

/**
 * 몇 부대 더 (design loop 239 · 240): how many more squads the gold and army room still buy, cheapest card first —
 * the line under 출전 between raids instead of a bare gold number.
 */
export function squadsBuyable(coins: number, population: number, cap: number): number {
  let n = 0;
  for (;;) {
    const kind = [...ORDER].filter(k => !cardBlock(coins, population, cap, UNIT_DEFS[k])).sort((a, b) => UNIT_DEFS[a].cost - UNIT_DEFS[b].cost)[0];
    if (!kind) return n;
    coins -= UNIT_DEFS[kind].cost; population += UNIT_DEFS[kind].count; n++;
  }
}

/**
 * Between raids (design loop 187 · 188): the front pad of the lane the next raid tests hardest — the boss lane when
 * the boss comes next, else the lane the duel gauge rates weakest (not ‘safe’). Null when every lane holds.
 */
export function breakPad(s: LegionState, pads: { point: Point; row: 'front' | 'back' }[]): number | null {
  if (s.phase !== 'intermission') return null;
  const front = pads.map((p, i) => ({ i, p })).filter(x => x.p.row === 'front').sort((a, b) => a.p.point.y - b.p.point.y);
  const boss = bossForecast(s);
  if (boss) return front[boss.lane]?.i ?? null;
  const weak = laneDuel(s, pads).lanes.map((l, i) => ({ l, i })).filter(x => x.l.state !== 'safe')
    .sort((a, b) => a.l.share - b.l.share || b.l.enemy - a.l.enemy || a.i - b.i)[0];
  return weak ? front[weak.i]?.i ?? null : null;
}

/**
 * 증원 빈자리 (design loop 119 · 120): during a raid, when the front pad facing the busiest lane is already taken,
 * a free spot between that row's front and back pads where a squad can still be summoned — the engine accepts any
 * clear point in the deployment zone, the board just never showed one. The selected card if it can be bought,
 * otherwise the cheapest one that can. Null outside a raid, when that pad is still empty, or when nothing fits.
 */
export function reinforceSpot(s: LegionState, selected: UnitKind, pads: { point: Point; row: 'front' | 'back' }[], cap: number): ReinforceSpot | null {
  const danger = s.phase === 'intermission' ? breakPad(s, pads) : dangerPad(s, pads);
  if (danger === null || !padFilled(s.units, pads[danger].point)) return null;
  const buyable = (k: UnitKind) => !cardBlock(s.coins, s.units.length, cap, UNIT_DEFS[k]);
  const kind = buyable(selected) ? selected : [...ORDER].filter(buyable).sort((a, b) => UNIT_DEFS[a].cost - UNIT_DEFS[b].cost)[0];
  if (!kind) return null;
  const byY = (row: 'front' | 'back') => pads.filter(p => p.row === row).sort((a, b) => a.point.y - b.point.y);
  const front = byY('front'), lane = front.indexOf(pads[danger]), back = byY('back')[lane] ?? pads[danger];
  const mid = { x: Math.round((pads[danger].point.x + back.point.x) / 2), y: pads[danger].point.y };
  // stay in the lane's band; in a raid also step one squad sideways (design loop 271 · 272), so the quick button
  // finds the next free place after a reinforcement instead of vanishing while gold and room remain.
  const steps = s.phase === 'wave' ? [0, 48, -48].flatMap(dx => [0, 32, -32, 64, -64].map(dy => [dx, dy])) : [0, 32, -32, 64, -64].map(dy => [0, dy]);
  for (const [dx, dy] of steps) {
    const point = { x: mid.x + dx, y: mid.y + dy };
    if (!deploymentIssue(s, kind, point)) {
      const d = UNIT_DEFS[kind];
      const boss = s.phase === 'intermission' && bossForecast(s)?.lane === lane;
      // 보스 길 2겹 (239 · 240): the boss call asks for two layers, so one tap places two squads when both fit.
      const second = boss && !cardBlock(s.coins - d.cost, s.units.length + d.count, cap, d) ? secondSpot(actLegion(s, { type: 'deploy', kind, point }), kind, point) : null;
      if (second) return { point, kind, lane, second, text: `보스 길 · ${d.name} 2겹 ${d.cost * 2}G` };
      return { point, kind, lane, text: s.phase === 'intermission' ? `${boss ? '보스 길' : LANE_NAMES[lane] ?? '길'} · ${d.name} ${d.cost}G` : `${LANE_NAMES[lane] ?? '길'}이 밀려요 · ${d.name} ${d.cost}G → 빈자리` };
    }
  }
  return null;
}

/** The second squad of the boss-lane pair: right behind the first, else just above or below it, where the engine takes it. */
function secondSpot(after: LegionState, kind: UnitKind, first: Point): Point | null {
  for (const [dx, dy] of [[48, 0], [-48, 0], [0, 40], [0, -40], [48, 40], [48, -40]]) {
    const point = { x: first.x + dx, y: first.y + dy };
    if (!deploymentIssue(after, kind, point)) return point;
  }
  return null;
}

/**
 * Which lane a soldier stands on (design loop 363 · 364): the pad it was placed on (pad index modulo the lane count),
 * else the band between two pads of one lane — where 증원 spots put squads — else -1.
 */
export function unitLane(home: Point, pads: { point: Point }[], lanes = 3): number {
  const pad = pads.findIndex(p => Math.hypot(home.x - p.point.x, home.y - p.point.y) < 70);
  if (pad >= 0) return pad % lanes;
  for (let i = 0; i < pads.length; i++) for (let j = i + 1; j < pads.length; j++) {
    if (i % lanes !== j % lanes) continue;
    const a = pads[i].point, b = pads[j].point;
    if (home.x >= Math.min(a.x, b.x) && home.x <= Math.max(a.x, b.x) && Math.abs(home.y - (a.y + b.y) / 2) < 70) return i % lanes;
  }
  return -1;
}

/**
 * 길마다 '우리' (design loop 131 · 132): who stands on each lane, soldiers counted per unit kind in card order.
 * A soldier belongs to the lane of the pad its squad was placed on (pad index modulo the lane count), the same
 * mapping the lane duel uses. Soldiers on a 증원 spot between a lane's pads count for that lane too (design loop
 * 363 · 364 — the boss-lane +2 used to leave the row at ‘우리 5 · 보스!’); others off the pads are not counted.
 */
export function laneRoster(s: Pick<LegionState, 'units'>, pads: { point: Point }[], lanes = 3): RosterEntry[][] {
  const out: RosterEntry[][] = Array.from({ length: lanes }, () => []);
  for (const u of s.units) {
    const lane = unitLane(u.home, pads, lanes);
    if (lane < 0) continue;
    const row = out[lane], hit = row.find(r => r.kind === u.kind);
    if (hit) hit.count++; else row.push({ kind: u.kind, count: 1 });
  }
  for (const row of out) row.sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind));
  return out;
}

/**
 * 보스 예고 (design loop 143 · 144): before a raid whose spawns include the boss — only the last one — the lane it
 * will walk (the spawn rule fixes it: lane = spawn index % lanes) and that raid's number. A boss that reaches the
 * village takes all of its hp, so the intermission says so before the start button. Null in a raid, after the
 * round, and before raids without a boss.
 */
export function bossForecast(s: Pick<LegionState, 'phase' | 'wave'>): { lane: number; wave: number; name: string } | null {
  if (s.phase !== 'prep' && s.phase !== 'intermission') return null;
  const wave = s.wave + 1;
  if (wave > WAVE_COUNT) return null;
  const lane = laneForecast(wave).findIndex(l => l.kinds.some(k => k.kind === 'boss'));
  return lane < 0 ? null : { lane, wave, name: (['위', '가운데', '아래'] as const)[lane] ?? `${lane + 1}번` };
}

/**
 * The boss call that lands on the ‘+2’ spot (design loop 291 · 292): when the next raid's boss lane is the one the
 * two-squad reinforcement points at, the centre banner and the spot tag say the same thing twice, away from where to
 * tap — one bubble over the spot says where, what and how much instead. Null keeps the old banner.
 */
export function bossSpotCall(boss: { lane: number; wave: number } | null, spot: Pick<ReinforceSpot, 'lane' | 'kind' | 'second'> | null): { title: string; sub: string } | null {
  if (!boss || !spot?.second || spot.lane !== boss.lane) return null;
  const d = UNIT_DEFS[spot.kind];
  return { title: `${boss.wave}습격 보스 → 여기!`, sub: `${d.name} 2겹 · ${d.cost * 2}G 한 번에` };
}

/**
 * The small line under the gold ‘출전!’ button between raids (design loop 331 · 332): while the boss +2 bubble is up,
 * it points at the same spot (‘보스 전에 +2 먼저’) instead of a squad count that reads like a different next step.
 */
export function startSub(more: number, coins: number, spotCall: { title: string } | null): { text: string; boss: boolean } {
  if (spotCall) return { text: '보스 전에 +2 먼저', boss: true };
  return { text: more > 0 ? `${more}부대 더 부를 수 있어요` : `금화 ${coins} 남음`, boss: false };
}

export type RosterTone = 'full' | 'next' | 'empty';
/**
 * How the ‘우리’ badge beside a lane's duel gauge is drawn (design loop 175 · 176): green with faces when the lane
 * has troops, gold ‘＋ 여기 먼저!’ on the empty lane the prep hint points at, a quiet dashed ‘우리 0’ otherwise —
 * so an empty lane says ‘무방비’ once (the gauge), not twice in red.
 */
export function rosterTone(view: DuelView, lane: number): RosterTone {
  const d = view.lanes[lane];
  if (d && d.roster.length) return 'full';
  return view.next?.lane === lane ? 'next' : 'empty';
}

/**
 * Design loop 227 · 228: only the lane to fill first stays red. Another empty, unguarded lane with no boss coming is
 * drawn calm (grey ‘비었음’) and gets no badge, so a fresh prep shows one red ‘무방비 · 먼저!’ instead of three.
 * With no lane to point at (nothing affordable, or no duel view) every lane keeps its plain colours.
 */
export function laneCalm(view: DuelView, lane: number): boolean {
  const d = view.lanes[lane];
  if (!d || !view.next || view.next.lane === lane) return false;
  return d.state === 'open' && d.roster.length === 0 && !d.boss;
}

export type LaneTone = 'next' | 'boss' | 'calm' | 'safe' | 'thin' | 'open';
export type LaneRow = { tone: LaneTone; word: string; ours: number };

/**
 * Design loop 279 · 280: the prep forecast, duel gauge and ‘우리’ badge merge into one row per lane —
 * `[적 ×n] vs 우리 N [상태]`. One word and one colour per lane: a boss lane not yet held says ‘보스!’ (363 · 364: once
 * the +2 stands on its 증원 spot, a thin boss lane says ‘막는 중’ — the row answers the call), the lane the
 * hint points at says ‘먼저!’, other empty lanes stay calm ‘비었음’, then 든든 / 막는 중 / 무방비 from the duel.
 */
export function laneRow(view: DuelView, lane: number): LaneRow | null {
  const d = view.lanes[lane];
  if (!d) return null;
  const ours = d.roster.reduce((sum, r) => sum + r.count, 0);
  const tone: LaneTone = d.boss && d.state !== 'safe' && !(d.state === 'thin' && d.spot) ? 'boss'
    : view.next?.lane === lane ? 'next'
    : laneCalm(view, lane) ? 'calm'
    : d.state;
  const word = { boss: '보스!', next: '먼저!', calm: '비었음', safe: '든든', thin: '막는 중', open: '무방비' }[tone];
  return { tone, word, ours };
}

export type PlanRow = { from: number; row: LaneRow };
/**
 * Design loop 323 · 324: while the ✦추천 plan is shown, each lane row says what applying it does — `우리 0 → 6 · 든든`
 * — instead of the empty board's ‘우리 0 · 먼저!’. Applies the plan with the real deploy rule (as applying it does),
 * then reads laneDuel / laneRow. Null for an empty plan.
 */
export function planRows(s: LegionState, pads: { point: Point; row: 'front' | 'back' }[], plan: Suggestion): PlanRow[] | null {
  if (!plan.squads.length) return null;
  const before = laneDuel(s, pads);
  let state = s;
  for (const q of plan.squads) state = actLegion(state, { type: 'deploy', kind: q.kind, point: pads[q.pad].point });
  const after = laneDuel(state, pads);
  return after.lanes.map((_, lane) => ({ from: laneRow(before, lane)?.ours ?? 0, row: laneRow(after, lane)! }));
}

export type QuickReinforce = { kind: UnitKind; point: Point; lane: number; count: number; text: string; aria: string };

/**
 * The one-tap ‘＋ 증원 ×n’ button (design loop 219 · 220): during a raid, the reinforceSpot squad and place, with how many
 * squads of that kind the gold and the army room still buy. One tap deploys exactly what the old card → ‘+’ path would.
 */
export function quickReinforce(s: LegionState, selected: UnitKind, pads: { point: Point; row: 'front' | 'back' }[], cap: number): QuickReinforce | null {
  if (s.phase !== 'wave') return null;
  const spot = reinforceSpot(s, selected, pads, cap);
  if (!spot) return null;
  const d = UNIT_DEFS[spot.kind], lane = LANE_NAMES[spot.lane] ?? `${spot.lane + 1}번 길`;
  const count = Math.max(1, Math.min(Math.floor(s.coins / d.cost), Math.floor(Math.max(0, cap - s.units.length) / d.count)));
  return { kind: spot.kind, point: spot.point, lane: spot.lane, count, text: `${lane} · ${d.name} ${d.cost}G`, aria: `${lane} 빈자리에 ${d.name} 증원, ${d.cost}골드, ${count}번 가능` };
}

/** A squad label hides when the squad is whole and near full health — only hurt squads keep their bar (219 · 220). */
export function squadQuiet(h: SquadHealth | null): boolean {
  return !!h && h.alive >= h.total && h.fill >= .9;
}

/**
 * Design loop 315 · 316: desktop battle frame (≥1200 wide, ≥601 tall). `chrome` px of the viewport height stay outside the
 * board (padding + command tray, no header row any more); the top ribbon is zoomed by `ribbon`.
 */
export const LEGION_DESK = { chrome: 165, ribbon: 1.25 } as const;
