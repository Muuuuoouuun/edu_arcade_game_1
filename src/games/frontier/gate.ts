import { PADS, TOWER_COST, distance, type Command, type Frontier } from './engine.ts';

/** How far the squad may stand from a pad and still build there (mirrors `actFrontier`). */
export const COMMAND_BUILD_REACH = 8;

export type PadInfo = {
  pad: number;
  kind: 'build' | 'upgrade' | 'max' | 'far';
  level: number;
  cost: number;
  short: number;
  tag: string;
  confirm: string;
};

export function padVisible(mode: Frontier['mode'], pad: number): boolean {
  return mode !== 'solo' && pad >= 0 && pad < PADS.length && !(mode === 'defense' && pad > 3);
}

/** What a build pad offers right now, with the words for its tag and its confirm label. */
export function padInfo(s: Pick<Frontier, 'mode' | 'hero' | 'towers' | 'gold'>, pad: number): PadInfo {
  const level = s.towers.find(t => t.pad === pad)?.level ?? 0;
  if (s.mode === 'command' && distance(s.hero, PADS[pad]) > COMMAND_BUILD_REACH) {
    return { pad, kind: 'far', level, cost: 0, short: 0, tag: level ? `Lv${level}` : '가서 건설', confirm: '이 지점으로 이동' };
  }
  if (level >= TOWER_COST.maxLevel) return { pad, kind: 'max', level, cost: 0, short: 0, tag: `Lv${level} 최대`, confirm: '최대 단계' };
  const kind = level ? 'upgrade' : 'build';
  const cost = level ? TOWER_COST.upgrade : TOWER_COST.build;
  const short = Math.max(0, cost - s.gold);
  const tag = level ? `Lv${level} ↑${cost}` : `${cost}`;
  const confirm = short ? `금화 ${short} 부족` : level ? `강화 Lv${level + 1} · ${cost}` : `노포 건설 ${cost}`;
  return { pad, kind, level, cost, short, tag, confirm };
}

/**
 * A tap on a pad. The first tap only selects it (range and price on screen); a second tap
 * on the same pad builds or upgrades. A far pad in 변경 지휘 still sends the squad at once,
 * and a maxed pad does nothing.
 */
export function tapPad(s: Pick<Frontier, 'mode' | 'hero' | 'towers' | 'gold'>, armed: number | null, pad: number): { armed: number | null; command?: Command } {
  const info = padInfo(s, pad);
  if (info.kind === 'far') return { armed: null, command: { type: 'move', point: PADS[pad] } };
  if (info.kind === 'max') return { armed: pad };
  if (armed === pad) return info.short ? { armed: pad } : { armed: null, command: { type: 'build', pad } };
  return { armed: pad };
}

export type PadSaving = { level: number; fill: number; need: number; ready: boolean; tag: string };

/**
 * 저금 고리 (design loop 123 · 124): in 성문 방어, how far the gold has come toward this pad's next build or upgrade.
 * fill 0–1 for the ring, need = gold still missing, and the small tag under the coin: ‘n 더’, then ‘짓기!’ or ‘업!’.
 * Null for other modes and for pads with nothing to buy (max level).
 */
export function padSaving(s: Pick<Frontier, 'mode' | 'hero' | 'towers' | 'gold'>, pad: number): PadSaving | null {
  if (s.mode !== 'defense') return null;
  const info = padInfo(s, pad);
  if (info.kind !== 'build' && info.kind !== 'upgrade') return null;
  const ready = info.short === 0;
  return { level: info.level, fill: Math.min(1, Math.max(0, s.gold) / info.cost), need: info.short, ready, tag: ready ? (info.level ? '업!' : '짓기!') : `${info.short} 더` };
}

export type PadGoal = { pad: number; need: number; cost: number; verb: '짓기' | '업' };

/**
 * 다음 목표 (design loop 159 · 160): in 성문 방어, when no pad can be bought right now, the one pad the gold is
 * being saved for — `prefer` (the widest empty pad) when it is short, else the pad with the least gold
 * missing (ties to the lower number). Null when something is already affordable, nothing is left to
 * buy, or outside 성문 방어 play.
 */
export function nextGoal(s: Pick<Frontier, 'mode' | 'phase' | 'hero' | 'towers' | 'gold'>, prefer: number | null = null): PadGoal | null {
  if (s.mode !== 'defense' || s.phase !== 'playing') return null;
  const short: PadGoal[] = [];
  for (let pad = 0; pad < PADS.length; pad++) {
    if (!padVisible(s.mode, pad)) continue;
    const sv = padSaving(s, pad);
    if (!sv) continue;
    if (sv.ready) return null;
    short.push({ pad, need: sv.need, cost: padInfo(s, pad).cost, verb: sv.level ? '업' : '짓기' });
  }
  return short.find(g => g.pad === prefer) ?? short.reduce<PadGoal | null>((a, g) => (!a || g.need < a.need ? g : a), null);
}

/**
 * 목표는 언제나 하나 (design loop 211 · 212): while a new tower is affordable, the recommended empty pad
 * (`prefer`, the widest one) is the goal with the same gold tag the 다음 목표 uses — ‘여기 짓기!’. Null when that
 * pad cannot be built right now, nothing is recommended, or outside 성문 방어 play.
 */
export function readyGoal(s: Pick<Frontier, 'mode' | 'phase' | 'hero' | 'towers' | 'gold'>, prefer: number | null): number | null {
  if (s.mode !== 'defense' || s.phase !== 'playing' || prefer === null || !padVisible(s.mode, prefer)) return null;
  const info = padInfo(s, prefer);
  return info.kind === 'build' && info.short === 0 ? prefer : null;
}

/** How many new towers the gold buys right now, capped by the empty pads left (the gold chip's ‘노포 ×N’). */
export function affordableBuilds(s: Pick<Frontier, 'mode' | 'phase' | 'towers' | 'gold'>): number {
  if (s.mode !== 'defense' || s.phase !== 'playing') return 0;
  const empty = PADS.filter((_, i) => padVisible(s.mode, i) && !s.towers.some(t => t.pad === i)).length;
  return Math.max(0, Math.min(empty, Math.floor(Math.max(0, s.gold) / TOWER_COST.build)));
}

/** How many upgrades the gold buys right now, capped by the towers not yet at the top level (the gold chip's ‘업 ×N’). */
export function affordableUpgrades(s: Pick<Frontier, 'mode' | 'phase' | 'towers' | 'gold'>): number {
  if (s.mode !== 'defense' || s.phase !== 'playing') return 0;
  const open = s.towers.filter(t => padVisible(s.mode, t.pad) && t.level < TOWER_COST.maxLevel).length;
  return Math.max(0, Math.min(open, Math.floor(Math.max(0, s.gold) / TOWER_COST.upgrade)));
}

/**
 * Other pads that could be bought while a goal pad is showing: drawn small and without a tag (still tappable).
 * Empty pads go quiet beside any goal; towers that could be upgraded only beside an upgrade goal (design loop 264),
 * so while a build is the goal the towers keep their ‘업!’.
 */
export function quietPad(s: Pick<Frontier, 'mode' | 'phase' | 'hero' | 'towers' | 'gold'>, pad: number, goal: number | null): boolean {
  if (s.mode !== 'defense' || s.phase !== 'playing' || goal === null || pad === goal) return false;
  const info = padInfo(s, pad);
  if (info.short !== 0) return false;
  return info.kind === 'build' || (info.kind === 'upgrade' && s.towers.some(t => t.pad === goal));
}
