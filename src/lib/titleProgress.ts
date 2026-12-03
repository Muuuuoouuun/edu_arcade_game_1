import { STAGE_COUNT } from '../rush/stages.ts';

export const RUSH_SAVE_KEY = 'arcana-rush:kingdom:v1';

export type RushProgress = { stage: number; stars: number; maxStars: number; castle: number };

/**
 * What the title needs from a 마을 수비 save, read without loading the rush engine.
 * Mirrors `latestStage`: stage n+1 opens once stage n has a star. Null when there is no usable save.
 */
export function rushProgress(raw: string | null): RushProgress | null {
  if (!raw) return null;
  let data: unknown;
  try { data = JSON.parse(raw); } catch { return null; }
  if (!data || typeof data !== 'object') return null;
  const save = data as { version?: unknown; stars?: unknown; castle?: unknown; battles?: { won?: unknown; lost?: unknown } };
  if (save.version !== 1 || !Array.isArray(save.stars)) return null;
  const stars = Array.from({ length: STAGE_COUNT }, (_, i) => {
    const value = (save.stars as unknown[])[i];
    return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.min(3, Math.floor(value))) : 0;
  });
  const played = stars.some(s => s > 0) || [save.battles?.won, save.battles?.lost].some(n => typeof n === 'number' && n > 0);
  if (!played) return null;
  let stage = 1;
  while (stage < STAGE_COUNT && stars[stage - 1] > 0) stage++;
  const castle = typeof save.castle === 'number' && Number.isFinite(save.castle) ? Math.max(1, Math.floor(save.castle)) : 1;
  return { stage, stars: stars.reduce((a, b) => a + b, 0), maxStars: STAGE_COUNT * 3, castle };
}

export const LEGION_BEST_KEY = 'arcana.legion.best.v1';
/** Best legion kill count as LegionGame stores it; 0 when absent or unreadable. */
export function legionBest(raw: string | null): number {
  const n = Number(raw);
  return raw !== null && Number.isFinite(n) ? Math.max(0, Math.min(100000, Math.trunc(n))) : 0;
}

export type ModeId = 'rush' | 'camp' | 'legion' | 'frontier';
export type ModeProgress =
  | { kind: 'gauge'; icon: 'star' | 'pin'; value: number; max: number }
  | { kind: 'medal'; value: number }
  | { kind: 'tag'; text: string }
  | null;
export type ModeCard = { id: ModeId; name: string; progress: ModeProgress; isNew: boolean; label: string };

/**
 * The four title mode cards (design-loop cycle 20, TitleC): progress is drawn, not written,
 * so each card carries one visual progress mark and a spoken label that says the same thing.
 */
export function modeCards(input: { rush: RushProgress | null; cleared: number; stageCount: number; journey: boolean; legion: number }): ModeCard[] {
  const { rush, cleared, stageCount, journey, legion } = input;
  return [
    { id: 'rush', name: '마을 수비', isNew: false,
      progress: rush ? { kind: 'gauge', icon: 'star', value: rush.stars, max: rush.maxStars } : null,
      label: rush ? `마을 수비, 별 ${rush.stars}/${rush.maxStars}` : '마을 수비, 처음이라면 여기부터' },
    { id: 'camp', name: '원정', isNew: false,
      progress: journey ? { kind: 'gauge', icon: 'pin', value: cleared, max: stageCount } : null,
      label: journey ? `원정 이어가기, 구한 마을 ${cleared}/${stageCount}` : '원정' },
    { id: 'legion', name: '군단 방어', isNew: legion <= 0,
      progress: legion > 0 ? { kind: 'medal', value: legion } : null,
      label: legion > 0 ? `군단 방어, 최고 격퇴 ${legion}` : '군단 방어, 새 모드' },
    { id: 'frontier', name: '전술 훈련', isNew: false, progress: { kind: 'tag', text: '연습' }, label: '전술 훈련, 연습 모드 보상 없음' },
  ];
}
