import { POPULATION_CAP, UNIT_DEFS, WAVE_COUNT } from './data.ts';
import type { LegionState } from './types.ts';

export const LANE_NAMES = ['위', '가운데', '아래'] as const;
export type WaveMark = 'cleared' | 'fell' | 'ahead';
export type LegionResult = {
  won: boolean; fellAt: number | null; waves: WaveMark[]; kills: number;
  newRecord: boolean; toBest: number; overBest: number;
  breaches: [number, number, number]; hotLane: number | null; hint: string; canRetrySame: boolean;
};

const FRONT = new Set(['shield', 'beast']), BACK = new Set(['archer', 'mage']);
const cheapest = Math.min(...Object.values(UNIT_DEFS).map(d => d.cost));

/** Everything the result dialog shows, derived only from the finished state and the record held before the round. */
export function legionResult(s: Pick<LegionState, 'phase' | 'wave' | 'kills' | 'breaches' | 'opening'>, bestBefore: number): LegionResult {
  const won = s.phase === 'won';
  const reached = Math.max(1, Math.min(WAVE_COUNT, s.wave));
  const waves: WaveMark[] = Array.from({ length: WAVE_COUNT }, (_, i) => i < reached - 1 || (won && i === reached - 1) ? 'cleared' : i === reached - 1 ? 'fell' : 'ahead');
  const breaches = s.breaches ?? [0, 0, 0];
  const top = Math.max(...breaches);
  const hotLane = top > 0 ? breaches.indexOf(top) : null;
  const opening = s.opening?.units ?? [];
  let hint: string;
  if (!won && opening.length && !opening.some(u => BACK.has(u.kind))) hint = '후열 없이 시작했어요. 방패병 뒤에 궁수나 마법사를 세워 보세요.';
  else if (!won && opening.length && !opening.some(u => FRONT.has(u.kind))) hint = '전열 없이 시작했어요. 방패병이나 영물을 앞에 세워 적을 붙잡아요.';
  else if (s.opening && s.opening.coins >= cheapest && opening.length < POPULATION_CAP) hint = `금화 ${s.opening.coins}G를 남기고 시작했어요. 첫 습격 전에 부대를 더 세울 수 있어요.`;
  else if (hotLane !== null) hint = `${LANE_NAMES[hotLane]} 진입로가 ${top}마리로 가장 많이 뚫렸어요. 그쪽 앞에 전열을 두세요.`;
  else hint = won ? '세 진입로를 한 마리도 놓치지 않았어요.' : '다른 병종 조합도 시험해 보세요.';
  return {
    won, fellAt: won ? null : reached, waves, kills: s.kills,
    newRecord: s.kills > bestBefore, toBest: Math.max(0, bestBefore - s.kills), overBest: Math.max(0, s.kills - bestBefore),
    breaches: [...breaches] as [number, number, number], hotLane, hint, canRetrySame: opening.length > 0,
  };
}
