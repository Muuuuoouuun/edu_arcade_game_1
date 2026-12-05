import { POPULATION_CAP, UNIT_DEFS, WAVE_COUNT } from './data.ts';
import type { LegionState, UnitKind } from './types.ts';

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
export function legionResult(s: Pick<LegionState, 'phase' | 'wave' | 'kills' | 'breaches' | 'opening'> & { hp?: number }, bestBefore: number): LegionResult {
  const won = s.phase === 'won';
  const reached = Math.max(1, Math.min(WAVE_COUNT, s.wave));
  const waves: WaveMark[] = Array.from({ length: WAVE_COUNT }, (_, i) => i < reached - 1 || (won && i === reached - 1) ? 'cleared' : i === reached - 1 ? 'fell' : 'ahead');
  const breaches = s.breaches ?? [0, 0, 0];
  const top = Math.max(...breaches);
  const hotLane = top > 0 ? breaches.indexOf(top) : null;
  const opening = s.opening?.units ?? [];
  let hint: string, hintKind: HintKind = 'none', need: UnitKind | null = null, say: string;
  const lane = hotLane === null ? '' : LANE_NAMES[hotLane];
  if (!won && opening.length && !opening.some(u => BACK.has(u.kind))) { hint = '후열 없이 출전했어요. 방패병 뒤에 궁수를!'; hintKind = 'squad'; need = 'archer'; say = '방패 뒤에 궁수!'; }
  else if (!won && opening.length && !opening.some(u => FRONT.has(u.kind))) { hint = '전열 없이 출전했어요. 방패병을 앞에!'; hintKind = 'squad'; need = 'shield'; say = '궁수 앞에 방패!'; }
  else if (s.opening && s.opening.coins >= cheapest && opening.length < POPULATION_CAP) { hint = `금화 ${s.opening.coins}G가 남았어요. 부대를 더 세워요!`; hintKind = 'squad'; say = `금화 ${s.opening.coins}G 남음!`; }
  else if (hotLane !== null) { hint = `${lane} 진입로가 ${top}마리 뚫렸어요. 그쪽에 전열을!`; hintKind = 'lane'; say = `${lane} 길에 전열!`; }
  else { hint = won ? '세 진입로를 한 마리도 놓치지 않았어요!' : '다른 병종 조합도 시험해 봐요!'; say = won ? '한 마리도 안 놓쳤어요!' : '다른 조합도 시험!'; }
  const stars = legionStars(won, s.hp ?? 0);
  if (won && hintKind !== 'squad' && stars < 3) say = `★3은 마을 ${STAR_HP[1]} 이상`;
  const newRecord = s.kills > bestBefore;
  const tone = won ? 'won' : newRecord && bestBefore > 0 ? 'record' : 'lost';
  const fellAt = won ? null : reached;
  const counts = new Map<UnitKind, number>();
  for (const u of opening) counts.set(u.kind, (counts.get(u.kind) ?? 0) + 1);
  const laneCall = hotLane === null ? null : won ? (stars < 3 ? `${lane} 길을 막으면 ★${stars + 1}` : null) : `${lane} 길로 ${top}마리!`;
  return {
    won, fellAt, waves, kills: s.kills,
    newRecord, toBest: Math.max(0, bestBefore - s.kills), overBest: Math.max(0, s.kills - bestBefore),
    breaches: [...breaches] as [number, number, number], hotLane, hint, canRetrySame: opening.length > 0,
    tone, title: tone === 'won' ? '승리' : tone === 'record' ? '신기록!' : '패배',
    subtitle: won ? `습격 ${WAVE_COUNT}번을 모두 막았어요` : tone === 'record' ? `제${fellAt} 습격까지 버텼어요` : `제${fellAt} 습격에서 무너졌어요`,
    hintKind, need, squad: [...counts].map(([kind, n]) => ({ kind, n: Math.ceil(n / UNIT_DEFS[kind].count) })), say, laneCall, stars,
    primary: !won && (hintKind === 'squad' || opening.length === 0) ? 'reset' : 'retry',
  };
}
