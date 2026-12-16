import { LANES, MONSTER_DEFS, POPULATION_CAP, UNIT_DEFS, WAVE_COUNT, WAVE_TOTALS } from './data.ts';
import { kindFor } from './engine.ts';
import type { LegionState, MonsterKind, Point, UnitKind } from './types.ts';

export const LANE_NAMES = ['위', '가운데', '아래'] as const;
export type WaveMark = 'cleared' | 'fell' | 'ahead';
/** squad = the line-up itself was the problem (row missing or coins unspent); lane = one entrance gave way; none = nothing to fix. */
export type HintKind = 'squad' | 'lane' | 'none';
/** n counts squads (one card each), not soldiers. */
export type SquadCount = { kind: UnitKind; n: number };
export type LegionResult = {
  won: boolean; fellAt: number | null; waves: WaveMark[]; kills: number;
  newRecord: boolean; toBest: number; overBest: number;
  breaches: [number, number, number]; hotLane: number | null; hint: string; canRetrySame: boolean;
  /** Ribbon tone: a loss that still beat a real earlier record is shown as a record, not a plain defeat. */
  tone: 'won' | 'record' | 'lost'; title: string; subtitle: string;
  hintKind: HintKind; /** Unit kind the squad strip offers as the missing slot. */ need: UnitKind | null;
  squad: SquadCount[]; /** Short line beside the squad tokens. */ say: string;
  /** Callout pinned to the hot lane on the map. */ laneCall: string | null;
  /** Lane the boss broke through on a loss, else null. */ bossLane: number | null;
  /** Map tab after a boss breach: what one boss and one plain monster cost the village. */ heartRule: [string, string] | null;
  /** Raids left to a win on a loss (1 = fell on the last raid), null on a win. */ toWin: number | null;
  /** Small line under the retry button: the lane plan the retry should carry out, else null. */ promise: string | null;
  /** Design loop 231 · 232: on a lane loss, the squad strip's gold ‘+’ slot — which lane gets one more front squad. */
  laneNeed: { lane: number; kind: UnitKind; text: string; /** Design loop 283 · 284: the plan said on the map, at the broken lane; 327 · 328: the same words as the retry button. */ call: string } | null;
  /** 1-3 on a win by village hp left (18+ / 10+ / else), 0 on a loss. */ stars: 0 | 1 | 2 | 3;
  primary: 'retry' | 'reset';
};
export const STAR_HP = [10, 18] as const;
export function legionStars(won: boolean, hp: number): 0 | 1 | 2 | 3 {
  if (!won) return 0;
  return hp >= STAR_HP[1] ? 3 : hp >= STAR_HP[0] ? 2 : 1;
}

const FRONT = new Set(['shield', 'beast']), BACK = new Set(['archer', 'mage']);
const cheapest = Math.min(...Object.values(UNIT_DEFS).map(d => d.cost));

/** Everything the result dialog shows, derived only from the finished state and the record held before the round. */
export function legionResult(s: Pick<LegionState, 'phase' | 'wave' | 'kills' | 'breaches' | 'opening'> & { bossLane?: number } & { hp?: number }, bestBefore: number): LegionResult {
  const won = s.phase === 'won';
  const reached = Math.max(1, Math.min(WAVE_COUNT, s.wave));
  const waves: WaveMark[] = Array.from({ length: WAVE_COUNT }, (_, i) => i < reached - 1 || (won && i === reached - 1) ? 'cleared' : i === reached - 1 ? 'fell' : 'ahead');
  const breaches = s.breaches ?? [0, 0, 0];
  const top = Math.max(...breaches);
  const bossLane = !won && s.bossLane !== undefined && s.bossLane >= 0 && s.bossLane < 3 ? s.bossLane : null;
  /* A boss breach decides the round on its own, so its lane is the one the map points at. */
  const hotLane = bossLane ?? (top > 0 ? breaches.indexOf(top) : null);
  const opening = s.opening?.units ?? [];
  let hint: string, hintKind: HintKind = 'none', need: UnitKind | null = null, say: string;
  const lane = hotLane === null ? '' : LANE_NAMES[hotLane];
  if (!won && opening.length && !opening.some(u => BACK.has(u.kind))) { hint = '후열 없이 출전했어요. 방패병 뒤에 궁수를!'; hintKind = 'squad'; need = 'archer'; say = '방패 뒤에 궁수!'; }
  else if (!won && opening.length && !opening.some(u => FRONT.has(u.kind))) { hint = '전열 없이 출전했어요. 방패병을 앞에!'; hintKind = 'squad'; need = 'shield'; say = '궁수 앞에 방패!'; }
  else if (s.opening && s.opening.coins >= cheapest && opening.length < POPULATION_CAP) { hint = `금화 ${s.opening.coins}G가 남았어요. 부대를 더 세워요!`; hintKind = 'squad'; say = `금화 ${s.opening.coins}G 남음!`; }
  else if (bossLane !== null) { hint = `보스가 ${lane} 길을 뚫고 마을 ❤20을 한 번에 깎았어요. 그 길에 방패병 2겹!`; hintKind = 'lane'; say = `${lane} 길 방패 2겹!`; }
  else if (hotLane !== null) { hint = `${lane} 진입로가 ${top}마리 뚫렸어요. 그쪽에 전열을!`; hintKind = 'lane'; say = `${lane} 길에 전열!`; }
  else { hint = won ? '세 진입로를 한 마리도 놓치지 않았어요!' : '다른 병종 조합도 시험해 봐요!'; say = won ? '한 마리도 안 놓쳤어요!' : '다른 조합도 시험!'; }
  const stars = legionStars(won, s.hp ?? 0);
  if (won && hintKind !== 'squad' && stars < 3) say = `★3은 마을 ${STAR_HP[1]} 이상`;
  const newRecord = s.kills > bestBefore;
  const tone = won ? 'won' : newRecord && bestBefore > 0 ? 'record' : 'lost';
  const fellAt = won ? null : reached;
  const counts = new Map<UnitKind, number>();
  for (const u of opening) counts.set(u.kind, (counts.get(u.kind) ?? 0) + 1);
  const laneCall = hotLane === null ? null : bossLane !== null ? `보스가 ${lane} 길로!` : won ? (stars < 3 ? `${lane} 길을 막으면 ★${stars + 1}` : null) : `${lane} 길로 ${top}마리!`;
  return {
    won, fellAt, waves, kills: s.kills,
    newRecord, toBest: Math.max(0, bestBefore - s.kills), overBest: Math.max(0, s.kills - bestBefore),
    breaches: [...breaches] as [number, number, number], hotLane, hint, canRetrySame: opening.length > 0,
    tone, title: tone === 'won' ? '승리' : tone === 'record' ? '신기록!' : '패배',
    subtitle: won ? `습격 ${WAVE_COUNT}번을 모두 막았어요` : tone === 'record' ? `제${fellAt} 습격까지 버텼어요` : `제${fellAt} 습격에서 무너졌어요`,
    hintKind, need, bossLane, heartRule: bossLane === null ? null : ['보스 ❤20', '일반 ❤1'],
    toWin: fellAt === null ? null : WAVE_COUNT - fellAt + 1, promise: !won && hintKind === 'lane' ? say : null,
    laneNeed: !won && hintKind === 'lane' && hotLane !== null ? (bossLane !== null ? { lane: hotLane, kind: 'shield', text: `${lane} 길 방패 2겹`, call: say } : { lane: hotLane, kind: 'shield', text: `${lane} 길 전열 +1`, call: say }) : null,
    squad: [...counts].map(([kind, n]) => ({ kind, n: Math.ceil(n / UNIT_DEFS[kind].count) })), say, laneCall, stars,
    primary: !won && (hintKind === 'squad' || opening.length === 0) ? 'reset' : 'retry',
  };
}

/** Design loop 327 · 328: the new-record stamp in Korean — ‘7.5배!’ over ‘신기록’ when the run beat the old best by half again, else ‘신기록!’. */
export function recordStamp(kills: number, prevBest: number): { big: string; small: string | null } | null {
  if (prevBest <= 0 || kills <= prevBest) return null;
  return kills >= prevBest * 1.5 ? { big: `${(kills / prevBest).toFixed(1)}배!`, small: '신기록' } : { big: '신기록!', small: null };
}

/* Design loop 96: result v3 — the next move on the map, the raid's big foe, and ‘fix this formation’. */

export const FOE_NAMES: Record<MonsterKind, string> = { sprout: '새싹', wood: '나무 정령', frostwolf: '서리늑대', stone: '돌거인', metal: '강철 병정', boss: '보스' };

/** The toughest kind of foe in a raid and how many came: the chip next to the ✕ of the raid that broke the village. */
export function raidFoe(wave: number): { kind: MonsterKind; n: number; text: string } | null {
  if (!(wave >= 1 && wave <= WAVE_COUNT)) return null;
  const counts = new Map<MonsterKind, number>();
  for (let i = 0; i < WAVE_TOTALS[wave - 1]; i++) { const k = kindFor(wave, i); counts.set(k, (counts.get(k) ?? 0) + 1); }
  const [kind, n] = [...counts].sort((a, b) => MONSTER_DEFS[b[0]].hp - MONSTER_DEFS[a[0]].hp)[0];
  return { kind, n, text: n > 1 ? `${wave}습격 ${FOE_NAMES[kind]} ×${n}` : `${wave}습격 ${FOE_NAMES[kind]} 등장!` };
}

/** Lane height at a given x (the lane polyline, clamped to its ends). */
function laneY(lane: number, x: number): number {
  const pts = LANES[lane];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i].x) { const a = pts[i - 1], b = pts[i], t = (x - a.x) / Math.max(1, b.x - a.x); return a.y + (b.y - a.y) * Math.max(0, t); }
  return pts[pts.length - 1].y;
}

export type NextMove = { kind: UnitKind; pad: number; cost: number; left: number; lane: number | null; plan: [string, string] };

/**
 * After a loss with an opening line-up: one squad to add to that line-up and where.
 * Kind: the missing row first, then an archer while the gold allows, else a shield.
 * Pad: an empty pad of that row (no opening soldier within 90), closest to the most-breached lane;
 * the plan names that pad by where it is on the board (위 · 가운데 · 아래, 앞 · 뒤 칸).
 */
export function nextMove(s: Pick<LegionState, 'phase' | 'breaches' | 'opening'>, need: UnitKind | null, pads: { point: Point; row: 'front' | 'back' }[]): NextMove | null {
  if (s.phase !== 'lost' || !s.opening?.units.length) return null;
  const coins = s.opening.coins, units = s.opening.units;
  if (units.length >= POPULATION_CAP) return null;
  const kind: UnitKind = need ?? (coins >= UNIT_DEFS.archer.cost ? 'archer' : 'shield');
  const cost = UNIT_DEFS[kind].cost;
  if (cost > coins) return null;
  const row = BACK.has(kind) ? 'back' : 'front';
  const breaches = s.breaches ?? [0, 0, 0], top = Math.max(...breaches), lane = top > 0 ? breaches.indexOf(top) : null;
  const empty = pads.map((p, i) => ({ p, i })).filter(({ p }) => !units.some(u => Math.hypot(u.x - p.point.x, u.y - p.point.y) < 90));
  const pool = empty.filter(({ p }) => p.row === row).length ? empty.filter(({ p }) => p.row === row) : empty;
  if (!pool.length) return null;
  const pick = lane === null ? pool[0] : pool.reduce((a, b) => Math.abs(laneY(lane, b.p.point.x) - b.p.point.y) < Math.abs(laneY(lane, a.p.point.x) - a.p.point.y) ? b : a);
  const left = coins - cost, name = UNIT_DEFS[kind].name;
  const y = pads[pick.i].point.y, where = `${y < 375 ? '위' : y < 530 ? '가운데' : '아래'} ${pads[pick.i].row === 'back' ? '뒤' : '앞'} 칸에`;
  return { kind, pad: pick.i, cost, left, lane, plan: [`${where} ${name} ${cost}G`, left >= cheapest ? `남은 ${left}G로 한 부대 더` : `남은 ${left}G는 습격 사이 증원`] };
}
