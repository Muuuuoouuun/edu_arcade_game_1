import { LANES, MONSTER_DEFS, WAVE_COUNT, WAVE_TOTALS } from './data.ts';
import { kindFor } from './engine.ts';
import type { LegionState, MonsterKind } from './types.ts';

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
  /** While preparing: the coming wave per lane, most numerous kind first. Empty otherwise. */
  forecast: LaneForecast[];
};

export type LaneForecast = { kinds: { kind: MonsterKind; count: number }[]; total: number; hp: number; heavy: boolean };

/**
 * Who will come down each lane in `wave` (1-based), using the same spawn rules as the battle
 * (kind = kindFor(wave, i), lane = i % lanes). `heavy` marks the one lane with strictly the most
 * total enemy health, so a single lane can be flagged for extra defenders.
 */
export function laneForecast(wave: number): LaneForecast[] {
  if (!Number.isInteger(wave) || wave < 1 || wave > WAVE_COUNT) return [];
  const tallies = LANES.map(() => new Map<MonsterKind, number>());
  const hp = LANES.map(() => 0);
  for (let i = 0; i < WAVE_TOTALS[wave - 1]; i++) {
    const kind = kindFor(wave, i), lane = i % LANES.length;
    tallies[lane].set(kind, (tallies[lane].get(kind) ?? 0) + 1);
    hp[lane] += MONSTER_DEFS[kind].hp;
  }
  const most = Math.max(...hp), unique = hp.filter(n => n === most).length === 1;
  return tallies.map((map, lane) => {
    const kinds = [...map].map(([kind, count]) => ({ kind, count }))
      .sort((a, b) => (b.kind === 'boss' ? 1 : 0) - (a.kind === 'boss' ? 1 : 0) || b.count - a.count || a.kind.localeCompare(b.kind));
    return { kinds, total: kinds.reduce((a, k) => a + k.count, 0), hp: hp[lane], heavy: unique && hp[lane] === most };
  });
}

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
  const preview = preparing && s.wave < WAVE_COUNT;
  return { wave, waves: WAVE_COUNT, preview, remaining, lanes, hotLane, hp: Math.max(0, s.hp), maxHp: LEGION_TOWN_HP, forecast: preview ? laneForecast(wave) : [] };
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

/** Where a unit belongs: shields and the beast hold the front row, archers and mages shoot from the back. */
export function unitRow(kind: 'shield' | 'archer' | 'mage' | 'beast'): 'front' | 'back' {
  return kind === 'shield' || kind === 'beast' ? 'front' : 'back';
}

/** Army size as a 0..1 fill for the population gauge, clamped. */
export function populationFill(population: number, cap: number): number {
  if (!(cap > 0)) return 0;
  return Math.max(0, Math.min(1, population / cap));
}

export type RaidLeft = { left: number; total: number };
/**
 * ‘남은 적’ meter on the running wave's node (design loop 167 · 168): enemies still to beat (to spawn + alive)
 * out of the whole wave. Null outside a running wave, so preparing and the end screens keep the plain node.
 */
export function raidLeft(s: LegionState): RaidLeft | null {
  if (s.phase !== 'wave' || s.wave < 1 || s.wave > WAVE_COUNT) return null;
  const total = WAVE_TOTALS[s.wave - 1];
  return { left: Math.min(total, legionStatus(s).remaining), total };
}
