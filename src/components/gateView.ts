/** Shared shape of what the rotate gate shows (design loop 52). Pure data, built by each game. */

export type GateIcon = 'shield' | 'gate' | 'flag' | 'gem';
export type GateChipIcon = 'wave' | 'heart' | 'coin' | 'gem' | 'skull' | 'fire';
export type GateChip = { icon: GateChipIcon; text: string; fill?: number; nodes?: ('done' | 'on' | 'next')[] };
export type GateInfo = { title: string; icon: GateIcon; paused: boolean; chips: GateChip[]; loading?: boolean };

/** The one big line: a paused battle waits for the turn, anything else just asks for it. */
export function gateLine(info?: GateInfo | null): string {
  return info?.paused ? '돌리면 이어서!' : '가로로 돌려요';
}

/**
 * The small line under the chips (design loop 203 · 204). A paused battle has none (the big line says it);
 * before the battle there is nothing to continue yet, so it promises the briefing instead.
 */
export function gateHint(info?: GateInfo | null): string | null {
  if (!info) return '넓은 전장은 가로 화면에서';
  if (info.loading) return '전장 싣는 중… 돌리면 바로 출격 준비';
  return info.paused ? null : '돌리면 바로 출격 준비';
}

/** Seconds on the gate before the rotation-lock help shows: long enough for a normal turn to land first. */
export const GATE_HELP_AFTER = 4;

/** Clamp a bar share to 0..1 (missing or broken values read as empty). */
export function share(value: number, max: number): number {
  return max > 0 && Number.isFinite(value) ? Math.max(0, Math.min(1, value / max)) : 0;
}

/* Design loop 251 · 252: a game that loads lazily (legion) has no state to show in its first seconds.
   The gate names the mode at once and keeps empty chip places, so nothing jumps when the real chips land. */

/** How many empty chip places the loading gate keeps (legion shows raid · village · coins). */
export const LOADING_CHIPS = 3;

/** Gate info for a mode that is still loading: its name and emblem now, chips once the game reports. */
export function loadingGate(title: string, icon: GateIcon): GateInfo {
  return { title, icon, paused: false, chips: [], loading: true };
}
