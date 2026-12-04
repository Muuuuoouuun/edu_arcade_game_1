import { SOLO_EXIT, soloExitReady, type Frontier } from './engine.ts';
import type { Objective } from './marker.ts';

export type SoloRibbon = { kills: number; killsDone: boolean; gems: boolean[]; open: boolean; hp: number; hpFill: number; low: boolean; level: number };

/** The 수정 원정 ribbon: wolf pips, crystal slots, the exit lock and the hero's health — the same shape as the gate ribbon. */
export function soloRibbon(s: Pick<Frontier, 'kills' | 'crystals' | 'hero' | 'level'>): SoloRibbon {
  const kills = Math.min(SOLO_EXIT.kills, Math.max(0, s.kills));
  const hp = Math.max(0, Math.ceil(s.hero.hp));
  const fill = s.hero.maxHp > 0 && Number.isFinite(s.hero.hp) ? Math.min(1, Math.max(0, s.hero.hp / s.hero.maxHp)) : 0;
  return {
    kills, killsDone: kills >= SOLO_EXIT.kills,
    gems: Array.from({ length: SOLO_EXIT.crystals }, (_, i) => i < s.crystals.length),
    open: soloExitReady(s), hp, hpFill: fill, low: fill <= .25, level: s.level,
  };
}

/** Marker text: crystals show only the distance, a locked exit shows nothing (it is not a place to go yet). */
export function markerText(o: Pick<Objective, 'kind' | 'locked'>, metres: number): { label: string; metres: number | null } {
  if (o.kind === 'exit') return o.locked ? { label: '', metres: null } : { label: '출구', metres };
  if (o.kind === 'crystal') return { label: '', metres };
  return { label: o.kind === 'beacon' ? '봉화' : '', metres };
}

/** Width the marker spreader reserves: icon disc plus the optional words and digits. */
export const pinWidth = (t: { label: string; metres: number | null }) => 34 + t.label.length * 13 + (t.metres === null ? 0 : String(t.metres).length * 8 + 12);

/** Seconds a just-picked crystal keeps its ‘n/3’ chip. */
export const CRYSTAL_POP = 1.6;

/** The crystal count to pop over the hero right after a pickup, or null. */
export function crystalPop(s: Pick<Frontier, 'crystals' | 'crystalClaimedAt' | 'time'>): number | null {
  const times = Object.values(s.crystalClaimedAt ?? {});
  if (!times.length) return null;
  const last = Math.max(...times);
  return s.time >= last && s.time - last < CRYSTAL_POP ? s.crystals.length : null;
}

/** Seconds the ‘출구 열림!’ ribbon stays after the exit unlocks. */
export const EXIT_BANNER = 3;
export const exitBanner = (openedAt: number | null, time: number) => openedAt !== null && time >= openedAt && time - openedAt < EXIT_BANNER;
