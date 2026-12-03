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
