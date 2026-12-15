import { CALL_BONUS, CORE, DEFENSE_PREP, PADS, PATH, TOWER_COST, TOWER_RANGE, distance, type Frontier, type Point } from './engine.ts';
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

/** Rest before waves 2 and 3 (mirrors `stepFrontier`). */
export const WAVE_REST = 4;

/**
 * A wave waiting to leave the den: nothing on the field, the whole wave still waiting and the timer
 * running. That is the 4-second rest before waves 2 and 3, and in 성문 방어 also the build window
 * before wave 1. Gives the banner its wave number, countdown, ring size, the supply just paid and the
 * gold for calling the wave now.
 */
export function waveBreak(s: Pick<Frontier, 'phase' | 'paused' | 'wave' | 'remaining' | 'enemies' | 'spawnIn'> & { mode?: Frontier['mode'] }): { wave: number; count: number; total: number; supply: number; bonus: number } | null {
  const prep = s.wave === 1 && s.mode === 'defense';
  if (s.phase !== 'playing' || (s.wave < 2 && !prep) || s.enemies.length || s.remaining !== waveSize(s.wave) || !(s.spawnIn > 0)) return null;
  const count = Math.ceil(s.spawnIn);
  return { wave: s.wave, count, total: prep ? DEFENSE_PREP : WAVE_REST, supply: prep ? 0 : WAVE_SUPPLY, bonus: count * CALL_BONUS };
}

/** Where the wolves come out, for the incoming-count sign. */
export const DEN = PATH[0];

/** Length of the wolf path (PATH) that a tower on this pad can reach, sampled every 0.25. */
export function pathCover(pad: Point, range = TOWER_RANGE): number {
  let covered = 0;
  for (let i = 1; i < PATH.length; i++) {
    const a = PATH[i - 1], b = PATH[i], len = distance(a, b), steps = Math.max(1, Math.ceil(len / .25));
    for (let k = 0; k < steps; k++) {
      const t = (k + .5) / steps;
      if (distance({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }, pad) <= range) covered += len / steps;
    }
  }
  return covered;
}

/** The empty, visible 성문 방어 pad that covers the most path: where the next tower helps most. */
export function widestPad(s: Pick<Frontier, 'mode' | 'towers'>): number | null {
  let best: number | null = null, bestCover = -1;
  PADS.forEach((p, i) => {
    if (!padVisible(s.mode, i) || s.towers.some(t => t.pad === i)) return;
    const c = pathCover(p);
    if (c > bestCover + 1e-6 || (Math.abs(c - bestCover) <= 1e-6 && best !== null && distance(p, CORE) < distance(PADS[best], CORE))) { best = i; bestCover = c; }
  });
  return best;
}

/** The n best empty pads in widestPad order (design loop 275 · 276): where the 1 · 2 · 3 towers of a retry go. */
export function widestPads(s: Pick<Frontier, 'mode' | 'towers'>, n: number): number[] {
  const out: number[] = [];
  let towers = s.towers;
  while (out.length < n) {
    const pad = widestPad({ mode: s.mode, towers });
    if (pad === null) break;
    out.push(pad);
    towers = [...towers, { pad } as Frontier['towers'][number]];
  }
  return out;
}

/**
 * First-visit coach for 성문 방어: until the first tower stands, point at the pad that covers the most
 * path (ties go to the one nearer the gate). Gone once anything is built or a pad is already selected.
 */
export function coachPad(s: Pick<Frontier, 'mode' | 'phase' | 'paused' | 'towers'>, armed: number | null): number | null {
  if (s.mode !== 'defense' || s.phase !== 'playing' || s.paused || s.towers.length || armed !== null) return null;
  return widestPad(s);
}

/** After the coach: keep a small 추천 badge on the best empty pad while a new tower is affordable. */
export function bestPad(s: Pick<Frontier, 'mode' | 'phase' | 'towers' | 'gold'>): number | null {
  if (s.mode !== 'defense' || s.phase !== 'playing' || s.gold < TOWER_COST.build) return null;
  return widestPad(s);
}

/**
 * 업그레이드도 목표는 하나 (design loop 263 · 264): once every 성문 방어 pad has a tower and an upgrade is
 * affordable, the one tower to raise — lowest level first, then the most path covered, then the one nearer
 * the gate. Null while an empty pad is left, nothing is affordable or upgradable, or outside 성문 방어 play.
 */
/**
 * Design loop 307 · 308: 성문 방어 on a mouse-and-keyboard desktop uses the same scale as 수정 원정 (300) — status bar,
 * pause, pads (the gold goal pad a step bigger, like the 1.22 it gets on a phone) and the break bar.
 * frontier.css carries these numbers; the test keeps the two in step.
 */
export const GATE_DESK_SCALE = { status: 1.28, pause: 1.3, pad: 1.3, padGoal: 1.55, break: 1.3 } as const;

export function upgradeGoal(s: Pick<Frontier, 'mode' | 'phase' | 'towers' | 'gold'>): number | null {
  return s.gold >= TOWER_COST.upgrade ? upgradeTarget(s) : null;
}

/** The tower `upgradeGoal` picks, whatever the gold — also what the 다음 목표 saves toward, so the goal never jumps. */
export function upgradeTarget(s: Pick<Frontier, 'mode' | 'phase' | 'towers'>): number | null {
  if (s.mode !== 'defense' || s.phase !== 'playing') return null;
  if (PADS.some((_, i) => padVisible(s.mode, i) && !s.towers.some(t => t.pad === i))) return null;
  let best: { pad: number; level: number; cover: number } | null = null;
  for (const t of s.towers) {
    if (!padVisible(s.mode, t.pad) || t.level >= TOWER_COST.maxLevel) continue;
    const cover = pathCover(PADS[t.pad]);
    if (!best || t.level < best.level || (t.level === best.level && (cover > best.cover + 1e-6
      || (Math.abs(cover - best.cover) <= 1e-6 && distance(PADS[t.pad], CORE) < distance(PADS[best.pad], CORE))))) best = { pad: t.pad, level: t.level, cover };
  }
  return best?.pad ?? null;
}

/** Gate health a biting wolf takes per hit (mirrors `stepFrontier`). */
export const GATE_BITE = 10;

/** How long the gate keeps its hit ring after a bite (seconds). */
export const GATE_ALARM_SECONDS = .6;

/**
 * Gate alarm for 성문 방어 and 지휘: `hit` right after the gate lost health, how many wolves are
 * biting it, and `low` once a third or less is left (red screen edge + 성문 위험!).
 */
export function gateAlarm(s: Pick<Frontier, 'phase' | 'mode' | 'time' | 'coreHp' | 'coreHitAt' | 'enemies'>): { hit: boolean; biting: number; low: boolean } | null {
  if (s.phase !== 'playing' || s.mode === 'solo') return null;
  const age = s.coreHitAt === undefined ? Infinity : s.time - s.coreHitAt;
  const biting = s.enemies.filter(e => e.hp > 0 && e.attack && e.attack.target !== 'hero').length;
  return { hit: age >= 0 && age < GATE_ALARM_SECONDS, biting, low: s.coreHp > 0 && s.coreHp <= GATE_MAX_HP / 3 };
}
