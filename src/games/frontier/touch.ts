import { CRYSTALS, EXIT, SOLO_EXIT, distance, soloExitReady, type Frontier, type Point } from './engine.ts';
import { RELIC_PICKUP } from './relic.ts';

/**
 * Analog stick: finger offset from the stick centre (screen px, +y down) → movement axis.
 * Inside the dead zone the hero stands still; past the rim the length is clamped to 1.
 * Screen up maps to −z, matching the old up-arrow button and the W key.
 */
export function stickAxis(dx: number, dy: number, radius: number, dead = 0.18): Point {
  if (!Number.isFinite(dx) || !Number.isFinite(dy) || !(radius > 0)) return { x: 0, z: 0 };
  const length = Math.hypot(dx, dy) / radius;
  if (length <= dead) return { x: 0, z: 0 };
  const scaled = Math.min(1, (length - dead) / (1 - dead));
  return { x: (dx / (length * radius)) * scaled, z: (dy / (length * radius)) * scaled };
}

export type HeldKeys = { w: boolean; a: boolean; s: boolean; d: boolean };

/**
 * Which caps of the desktop W·A·S·D card light up for the keys held now.
 * Arrow keys light the same caps; opposite keys both light (they cancel in movement, not on the card).
 */
export function heldKeys(keys: Iterable<string>): HeldKeys {
  const k = new Set([...keys].map(x => x.toLowerCase()));
  return { w: k.has('w') || k.has('arrowup'), a: k.has('a') || k.has('arrowleft'), s: k.has('s') || k.has('arrowdown'), d: k.has('d') || k.has('arrowright') };
}

/** What the interact command would do right now. Mirrors `actFrontier`'s interact branch. */
export function soloInteract(s: Pick<Frontier, 'mode' | 'hero' | 'crystals' | 'kills'>): 'crystal' | 'exit' | null {
  if (s.mode !== 'solo') return null;
  if (CRYSTALS.some((p, i) => !s.crystals.includes(i) && distance(p, s.hero) < RELIC_PICKUP.radius)) return 'crystal';
  if (distance(s.hero, EXIT) < SOLO_EXIT.radius && soloExitReady(s)) return 'exit';
  return null;
}

export type StatusItem = { label: string; value?: string; done?: boolean; low?: boolean; active?: boolean };

/** The few facts the battle needs on screen: health and wave (defense modes) or the expedition checklist. */
export function frontierStatus(s: Frontier): StatusItem[] {
  if (s.mode === 'solo') {
    const kills = Math.min(s.kills, SOLO_EXIT.kills);
    const open = soloExitReady(s);
    return [
      { label: '적', value: `${kills}/${SOLO_EXIT.kills}`, done: kills >= SOLO_EXIT.kills },
      { label: '수정', value: `${s.crystals.length}/${SOLO_EXIT.crystals}`, done: s.crystals.length >= SOLO_EXIT.crystals },
      { label: open ? '동쪽 출구로' : '출구 잠김', active: open },
      { label: '영웅', value: `${Math.max(0, Math.ceil(s.hero.hp))}`, low: s.hero.hp <= s.hero.maxHp / 4 },
    ];
  }
  const items: StatusItem[] = [
    { label: '웨이브', value: `${Math.max(1, s.wave)}/3` },
    { label: '성문', value: `${Math.max(0, Math.ceil(s.coreHp))}`, low: s.coreHp <= 45 },
    { label: '금화', value: `${s.gold}` },
  ];
  if (s.mode === 'command') items.push({ label: '봉화', value: `${Math.round(s.beacon * 100)}%`, done: s.beacon >= 1 });
  return items;
}
