import { LANES, WAVE_COUNT, WAVE_TOTALS } from './data.ts';
import type { LegionState } from './types.ts';

export const LEGION_TOWN_HP = 20;

export type LegionStatus = {
  /** Wave shown to the player: the running one, or the one about to start while preparing. */
  wave: number;
  waves: number;
  /** True while preparing: counts describe the coming wave, not enemies on the field. */
  preview: boolean;
  /** Enemies still to beat in this wave: waiting to spawn plus alive on the field. */
  remaining: number;
  /** Same count split by entry lane (top, middle, bottom). */
  lanes: number[];
  /** Lane with strictly the most enemies, or null when empty or tied. */
  hotLane: number | null;
  hp: number;
  maxHp: number;
};

/** Enemies of `total` with spawn index >= `from`, by lane. Spawning assigns lane = index % lane count. */
function pendingByLane(from: number, total: number): number[] {
  const lanes = LANES.map(() => 0);
  for (let i = Math.max(0, from); i < total; i++) lanes[i % lanes.length]++;
  return lanes;
}

/** Display-only summary of a legion battle. Pure: never changes the state or the battle rules. */
export function legionStatus(s: LegionState): LegionStatus {
  const preparing = s.phase === 'prep' || s.phase === 'intermission';
  let wave: number;
  let lanes: number[];
  if (preparing && s.wave < WAVE_COUNT) {
    wave = s.wave + 1;
    lanes = pendingByLane(0, WAVE_TOTALS[wave - 1]);
  } else {
    wave = Math.max(1, Math.min(s.wave, WAVE_COUNT));
    lanes = s.phase === 'wave' ? pendingByLane(s.spawned, WAVE_TOTALS[wave - 1]) : LANES.map(() => 0);
    for (const e of s.enemies) if (e.hp > 0 && e.lane >= 0 && e.lane < lanes.length) lanes[e.lane]++;
  }
  const remaining = lanes.reduce((a, b) => a + b, 0);
  const most = Math.max(...lanes);
  const hotLane = most > 0 && lanes.filter(n => n === most).length === 1 ? lanes.indexOf(most) : null;
  return { wave, waves: WAVE_COUNT, preview: preparing && s.wave < WAVE_COUNT, remaining, lanes, hotLane, hp: Math.max(0, s.hp), maxHp: LEGION_TOWN_HP };
}

export type CardBlock = { reason: 'gold' | 'cap'; label: string };

/**
 * Why a unit card cannot be bought right now, or null when it can.
 * A full army wins over missing gold: saving up would not help.
 */
export function cardBlock(coins: number, population: number, cap: number, unit: { cost: number; count: number }): CardBlock | null {
  if (population + unit.count > cap) return { reason: 'cap', label: '병력 가득' };
  if (coins < unit.cost) return { reason: 'gold', label: `${unit.cost - coins} G 부족` };
  return null;
}
