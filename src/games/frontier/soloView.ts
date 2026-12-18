import { CRYSTALS, EXIT, SOLO_EXIT, distance, soloExitReady, type Frontier, type Point } from './engine.ts';
import type { Objective } from './marker.ts';
import { HERO_ATTACK } from './heroAttack.ts';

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

export type ChainStep = { id: 'wolf' | 'gem' | 'exit'; value: string; state: 'done' | 'now' | 'next' };

/** The goal chain the ribbon reads left to right: wolves, then crystals, then the exit. The first unfinished step is ‘now’. */
export function soloChain(s: Pick<Frontier, 'kills' | 'crystals'>): ChainStep[] {
  const kills = Math.min(SOLO_EXIT.kills, Math.max(0, s.kills)), gems = Math.min(SOLO_EXIT.crystals, s.crystals.length);
  const done = [kills >= SOLO_EXIT.kills, gems >= SOLO_EXIT.crystals, false];
  const now = done.indexOf(false);
  const values = [`${kills}/${SOLO_EXIT.kills}`, `${gems}/${SOLO_EXIT.crystals}`, '출구'];
  return (['wolf', 'gem', 'exit'] as const).map((id, i) => ({ id, value: values[i], state: done[i] ? 'done' : i === now ? 'now' : 'next' }));
}

export type SoloTarget = { kind: 'wolf' | 'crystal' | 'exit'; point: Point; metres: number; id: string };

/**
 * Where the current chain step points: the nearest living wolf while wolves are owed, else the nearest crystal left,
 * else the exit. Crystals can be picked up early, so a crystal within reach beats a far wolf.
 */
export function soloTarget(s: Pick<Frontier, 'kills' | 'crystals' | 'hero' | 'enemies'>): SoloTarget | null {
  const near = <T extends { point: Point }>(list: T[]) => list.reduce<T | null>((best, o) => !best || distance(s.hero, o.point) < distance(s.hero, best.point) ? o : best, null);
  const gems = CRYSTALS.flatMap((point, i) => s.crystals.includes(i) ? [] : [{ kind: 'crystal' as const, point, id: `crystal-${i}` }]);
  const gem = near(gems);
  const pick = (o: { kind: SoloTarget['kind']; point: Point; id: string } | null): SoloTarget | null => o ? { ...o, metres: Math.round(distance(s.hero, o.point)) } : null;
  if (s.kills < SOLO_EXIT.kills) {
    const wolf = near(s.enemies.filter(e => e.hp > 0).map(e => ({ kind: 'wolf' as const, point: { x: e.x, z: e.z }, id: `wolf-${e.id}` })));
    if (gem && distance(s.hero, gem.point) < SOLO_REACH) return pick(gem);
    return pick(wolf ?? gem);
  }
  if (gem) return pick(gem);
  return soloExitReady(s) ? pick({ kind: 'exit', point: EXIT, id: 'exit' }) : null;
}

/**
 * Design loop 367 · 368: a crystal pin whose turn has not come — wolves are still owed and it is not the current
 * target — is drawn dim and icon-only, so the wolf pins lead. Wolves, the exit and the target itself never dim.
 */
export function pinLater(s: Pick<Frontier, 'kills' | 'crystals' | 'hero' | 'enemies'>, kind: string, id: string): boolean {
  return kind === 'crystal' && s.kills < SOLO_EXIT.kills && soloTarget(s)?.id !== id;
}

/** A crystal this close is worth the detour even while wolves are still owed. */
export const SOLO_REACH = 8;

/** Points along the straight trail from the hero to the target, so the projected dots follow the ground. */
export function trailPoints(from: Point, to: Point, step = 1.6, skip = 1.2): Point[] {
  const d = distance(from, to);
  if (d <= skip * 2) return [];
  const out: Point[] = [];
  for (let t = skip; t < d - skip; t += step) out.push({ x: from.x + (to.x - from.x) * t / d, z: from.z + (to.z - from.z) * t / d });
  return out;
}

export type WolfPack = { id: string; point: Point; count: number; metres: number };

/** Living wolves grouped by chains of neighbours within `radius` (8 m keeps a spawn line as one pack), nearest pack first, at most `limit` packs. */
export function wolfPacks(s: Pick<Frontier, 'enemies' | 'hero'>, radius = 8, limit = 3): WolfPack[] {
  const alive = s.enemies.filter(e => e.hp > 0), seen = new Set<number>(), packs: WolfPack[] = [];
  for (const e of alive) {
    if (seen.has(e.id)) continue;
    const group = [e]; seen.add(e.id);
    for (let i = 0; i < group.length; i++) for (const o of alive) if (!seen.has(o.id) && distance(group[i], o) <= radius) { seen.add(o.id); group.push(o); }
    const point = { x: group.reduce((a, g) => a + g.x, 0) / group.length, z: group.reduce((a, g) => a + g.z, 0) / group.length };
    packs.push({ id: `pack-${Math.min(...group.map(g => g.id))}`, point, count: group.length, metres: Math.round(distance(s.hero, point)) });
  }
  return packs.sort((a, b) => a.metres - b.metres).slice(0, limit);
}

/* Design loop 127 · 128: 망치 거리 고리 — the hammer only lands within HERO_ATTACK.reach; show it. */

/** How long the ‘더 가까이’ bubble stays after a strike pressed with no wolf in reach (seconds). */
export const MISS_BUBBLE = 1.6;

/**
 * Solo play: the nearest live wolf and whether the hammer reaches it now (the same test `strike` uses).
 * metres is rounded for the button tag. Null outside a running solo run or when no wolf is left.
 */
export function strikeReach(s: Pick<Frontier, 'mode' | 'phase' | 'hero' | 'enemies'>): { inReach: boolean; metres: number; at: Point } | null {
  if (s.mode !== 'solo' || s.phase !== 'playing') return null;
  const live = s.enemies.filter(e => e.hp > 0);
  if (!live.length) return null;
  const nearest = live.reduce((a, e) => distance(e, s.hero) < distance(a, s.hero) ? e : a);
  const d = distance(nearest, s.hero);
  return { inReach: d < HERO_ATTACK.reach, metres: Math.max(1, Math.round(d)), at: { x: nearest.x, z: nearest.z } };
}

const COMPASS = [['오른쪽', '→'], ['오른쪽 아래', '↘'], ['아래', '↓'], ['왼쪽 아래', '↙'], ['왼쪽', '←'], ['왼쪽 위', '↖'], ['위', '↑'], ['오른쪽 위', '↗']] as const;

/**
 * 늑대 쪽 (design loop 199 · 200): a screen angle (degrees, 0 = right, 90 = down, as atan2 on screen
 * coordinates gives it) as one of eight words and arrows, so the miss bubble can say which way to walk.
 */
export function compassStep(deg: number): { word: string; glyph: string } {
  const [word, glyph] = COMPASS[Math.round((((deg % 360) + 360) % 360) / 45) % 8];
  return { word, glyph };
}

/* Design loop 247 · 248: the miss / reach bubble sat under the hammer ring and covered the wolf-pack
   tag beside the hero on short landscape screens (‘27m m’). It now hops above the hero's head when it
   would overlap a pack tag, and stays below otherwise. */

/** Bubble height on screen (px): 14px text + padding, as frontier.css draws it. */
export const BUBBLE_H = 24;
/** Pack tag height on screen (px), as .frontier-pack draws it. */
export const PACK_H = 30;

/** Rough on-screen width of the bubble text (px): Hangul ~14px, digits / Latin ~8px, plus padding and the arrow chip. */
export function bubbleWidth(text: string, glyph = false): number {
  let w = 26 + (glyph ? 26 : 0);
  for (const ch of text) w += /[ㄱ-힝]/.test(ch) ? 14 : ch === ' ' ? 4 : 8.5;
  return Math.round(w);
}

type Box = { x: number; y: number; w: number; h: number };
const hits = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/**
 * Which side of the hero the bubble goes: 'down' (under the ring, the old place) unless that box
 * overlaps a pack tag and the box above the head does not. cx is the bubble centre, downTop / upTop
 * the two candidate tops; packs are tag centres with their widths.
 */
export function bubbleSide(cx: number, width: number, downTop: number, upTop: number, packs: { x: number; y: number; width: number }[]): 'up' | 'down' {
  const box = (top: number): Box => ({ x: cx - width / 2, y: top, w: width, h: BUBBLE_H });
  const tags = packs.map(p => ({ x: p.x - p.width / 2, y: p.y - PACK_H / 2, w: p.width, h: PACK_H }));
  const down = box(downTop), up = box(upTop);
  return tags.some(t => hits(down, t)) && !tags.some(t => hits(up, t)) ? 'up' : 'down';
}
