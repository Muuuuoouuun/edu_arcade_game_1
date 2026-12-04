import { CORE, PADS, PATH, distance, type Frontier } from './engine.ts';
import { padVisible } from './gate.ts';

/** Gate health at the start of every defense or command battle (`createFrontier`). */
export const GATE_MAX_HP = 180;
/** Gold handed out between waves (mirrors `stepFrontier`). */
export const WAVE_SUPPLY = 50;
export const WAVES = 3;

/** Wolves in a wave: 8, 10, 12 (`actFrontier` start and `stepFrontier` refill). */
export const waveSize = (wave: number) => 6 + Math.max(1, wave) * 2;

export type WaveNode = { n: number; state: 'done' | 'on' | 'next' };

/** Three wave nodes: cleared ones are done, the current one is on. A won battle shows all done. */
export function waveNodes(s: Pick<Frontier, 'wave' | 'phase'>): WaveNode[] {
  const current = s.phase === 'won' ? WAVES + 1 : Math.max(1, s.wave);
  return Array.from({ length: WAVES }, (_, i) => ({ n: i + 1, state: i + 1 < current ? 'done' : i + 1 === current ? 'on' : 'next' }));
}

/** 0–1 share of the gate still standing, for the shield bar. */
export function gateFill(s: Pick<Frontier, 'coreHp'>): number {
  return Number.isFinite(s.coreHp) ? Math.min(1, Math.max(0, s.coreHp / GATE_MAX_HP)) : 0;
}

/** Wolves still to beat this wave: those on the field plus those not yet out of the den. */
export const foesLeft = (s: Pick<Frontier, 'remaining' | 'enemies'>) => Math.max(0, s.remaining) + s.enemies.length;

/**
 * The 4-second rest before waves 2 and 3: nothing on the field, the whole next wave still waiting
 * and the timer running. Gives the banner its wave number, countdown and the supply just paid.
 */
export function waveBreak(s: Pick<Frontier, 'phase' | 'paused' | 'wave' | 'remaining' | 'enemies' | 'spawnIn'>): { wave: number; count: number; supply: number } | null {
  if (s.phase !== 'playing' || s.wave < 2 || s.enemies.length || s.remaining !== waveSize(s.wave) || !(s.spawnIn > 0)) return null;
  return { wave: s.wave, count: Math.ceil(s.spawnIn), supply: WAVE_SUPPLY };
}

/** Where the wolves come out, for the incoming-count sign. */
export const DEN = PATH[0];

/**
 * First-visit coach for 성문 방어: until the first tower stands, point at the visible pad
 * closest to the gate. Gone once anything is built or a pad is already selected.
 */
export function coachPad(s: Pick<Frontier, 'mode' | 'phase' | 'paused' | 'towers'>, armed: number | null): number | null {
  if (s.mode !== 'defense' || s.phase !== 'playing' || s.paused || s.towers.length || armed !== null) return null;
  let best: number | null = null;
  PADS.forEach((p, i) => { if (padVisible(s.mode, i) && (best === null || distance(p, CORE) < distance(PADS[best], CORE))) best = i; });
  return best;
}
