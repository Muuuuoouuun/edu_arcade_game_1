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

/** Frontier lobby save (same key as games/frontier/progress — read here without pulling in the 3D engine). */
export const FRONTIER_SAVE_KEY = 'arcana.frontier.progress.v1';
export type FrontierTally = { cleared: number; total: number; played: boolean };
const FRONTIER_MAPS = ['forest', 'frost'], FRONTIER_MODES = ['defense', 'command', 'solo'];
/** Cleared map × mode pairs out of six, as the frontier lobby's ‘★ n/6’ counts them (design loop 72). */
export function frontierTitleTally(raw: string | null): FrontierTally {
  let data: unknown = null;
  try { data = raw ? JSON.parse(raw) : null; } catch { data = null; }
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0);
  let cleared = 0, played = false;
  for (const t of FRONTIER_MAPS) for (const m of FRONTIER_MODES) {
    const e = data && typeof data === 'object' ? (data as Record<string, Record<string, { plays?: unknown; clears?: unknown }> | undefined>)[t]?.[m] : undefined;
    if (num(e?.clears) > 0) cleared++;
    if (num(e?.plays) > 0 || num(e?.clears) > 0) played = true;
  }
  return { cleared, total: FRONTIER_MAPS.length * FRONTIER_MODES.length, played };
}
/** Legion's next round goal above the best kill count: the next multiple of 10, and how far along the current ten (0–1). */
export function legionNextGoal(best: number): { next: number; fill: number } | null {
  if (!(best > 0)) return null;
  const b = Math.floor(best);
  return { next: (Math.floor(b / 10) + 1) * 10, fill: (b % 10) / 10 };
}

export type ModeId = 'rush' | 'camp' | 'legion' | 'frontier';
export type ModeProgress =
  | { kind: 'gauge'; icon: 'star' | 'pin'; value: number; max: number }
  | { kind: 'medal'; value: number; next: number; fill: number }
  | { kind: 'tag'; text: string }
  | null;
export type ModeCard = { id: ModeId; name: string; progress: ModeProgress; isNew: boolean; label: string; tag?: string };

/**
 * The four title mode cards (design-loop cycle 20, TitleC): progress is drawn, not written,
 * so each card carries one visual progress mark and a spoken label that says the same thing.
 */
export function modeCards(input: { rush: RushProgress | null; cleared: number; stageCount: number; journey: boolean; legion: number; frontier?: FrontierTally }): ModeCard[] {
  const { rush, cleared, stageCount, journey, legion, frontier } = input;
  const goal = legionNextGoal(legion), fr = frontier?.played ? frontier : null;
  return [
    { id: 'rush', name: '마을 수비', isNew: false,
      progress: rush ? { kind: 'gauge', icon: 'star', value: rush.stars, max: rush.maxStars } : null,
      label: rush ? `마을 수비, 별 ${rush.stars}/${rush.maxStars}` : '마을 수비, 처음이라면 여기부터' },
    { id: 'camp', name: '원정', isNew: false,
      progress: journey ? { kind: 'gauge', icon: 'pin', value: cleared, max: stageCount } : null,
      label: journey ? `원정 이어가기, 구한 마을 ${cleared}/${stageCount}` : '원정' },
    { id: 'legion', name: '군단 방어', isNew: legion <= 0,
      progress: goal ? { kind: 'medal', value: legion, next: goal.next, fill: goal.fill } : null,
      label: goal ? `군단 방어, 최고 격퇴 ${legion}, 다음 목표 ${goal.next}` : '군단 방어, 새 모드' },
    fr ? { id: 'frontier', name: '전술 훈련', isNew: false, tag: '연습', progress: { kind: 'gauge', icon: 'star', value: fr.cleared, max: fr.total },
      label: `전술 훈련, 연습 모드 보상 없음, 돌파 ${fr.cleared}/${fr.total}` }
      : { id: 'frontier', name: '전술 훈련', isNew: false, progress: { kind: 'tag', text: '연습' }, label: '전술 훈련, 연습 모드 보상 없음' },
  ];
}

export type Sortie = { mode: 'legion' | 'frontier'; text: string; short: string };

/**
 * Title ‘다음 출격’ (design loop 111 · 112): of legion and frontier modes already played, the one closest to its
 * next goal — legion by its share of the current ten, frontier by cleared / 6. Ties go to legion. Null when there is no goal left.
 */
export function nextSortie(legion: number, frontier: FrontierTally): Sortie | null {
  const goal = legionNextGoal(legion);
  const options: (Sortie & { fill: number })[] = [];
  if (goal) {
    const left = goal.next - Math.floor(legion);
    options.push({ mode: 'legion', fill: goal.fill, text: `군단 ${goal.next}까지 ${left}!`, short: `${goal.next}까지 ${left}!` });
  }
  if (frontier.played && frontier.cleared < frontier.total) {
    const step = `★ ${frontier.cleared + 1}/${frontier.total} 도전!`;
    options.push({ mode: 'frontier', fill: frontier.cleared / frontier.total, text: `전장 ${step}`, short: step });
  }
  if (!options.length) return null;
  const { mode, text, short } = options.reduce((a, b) => (b.fill > a.fill ? b : a));
  return { mode, text, short };
}

/**
 * Title card order (design loop 155 · 156): the recommended sortie card leads, so it takes the wide first slot
 * and is read first. Other cards keep their order; no lead (or an unknown one) leaves the list as it is.
 */
export function titleCardOrder<T extends { id: ModeId }>(cards: T[], lead: ModeId | null | undefined): T[] {
  const i = lead ? cards.findIndex(card => card.id === lead) : -1;
  return i <= 0 ? cards : [cards[i], ...cards.slice(0, i), ...cards.slice(i + 1)];
}
