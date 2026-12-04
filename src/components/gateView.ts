/** Shared shape of what the rotate gate shows (design loop 52). Pure data, built by each game. */

export type GateIcon = 'shield' | 'gate' | 'flag' | 'gem';
export type GateChipIcon = 'wave' | 'heart' | 'coin' | 'gem' | 'skull' | 'fire';
export type GateChip = { icon: GateChipIcon; text: string; fill?: number; nodes?: ('done' | 'on' | 'next')[] };
export type GateInfo = { title: string; icon: GateIcon; paused: boolean; chips: GateChip[] };

/** The one big line: a paused battle waits for the turn, anything else just asks for it. */
export function gateLine(info?: GateInfo | null): string {
  return info?.paused ? '돌리면 이어서!' : '가로로 돌려요';
}

/** Clamp a bar share to 0..1 (missing or broken values read as empty). */
export function share(value: number, max: number): number {
  return max > 0 && Number.isFinite(value) ? Math.max(0, Math.min(1, value / max)) : 0;
}
