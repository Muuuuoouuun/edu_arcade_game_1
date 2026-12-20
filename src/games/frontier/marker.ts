import { BEACON, CRYSTALS, EXIT, distance, soloExitReady, type Frontier, type Point } from './engine.ts';

export type Objective = { id: string; kind: 'beacon' | 'crystal' | 'exit'; point: Point; label: string; locked?: boolean };

/** Where the player should head next, in the order the HUD names them. Defense has no roaming goal. */
export function frontierObjectives(s: Pick<Frontier, 'mode' | 'beacon' | 'crystals' | 'kills'>): Objective[] {
  if (s.mode === 'command') return s.beacon < 1 ? [{ id: 'beacon', kind: 'beacon', point: BEACON, label: s.beacon > 0 ? `봉화 ${Math.round(s.beacon * 100)}%` : '봉화' }] : [];
  if (s.mode !== 'solo') return [];
  const list: Objective[] = CRYSTALS.flatMap((point, i) => s.crystals.includes(i) ? [] : [{ id: `crystal-${i}`, kind: 'crystal' as const, point, label: '수정' }]);
  const open = soloExitReady(s);
  list.push({ id: 'exit', kind: 'exit', point: EXIT, label: open ? '출구' : '출구 잠김', locked: !open });
  return list;
}

/** Whole metres from the hero, the unit the markers show. */
export const objectiveDistance = (hero: Point, o: Objective) => Math.round(distance(hero, o.point));

export type EdgeMarker = { x: number; y: number; onScreen: boolean; angle: number };
export type SafeBox = { top: number; right: number; bottom: number; left: number };

/**
 * Place a marker for a projected point. `ndc` is three.js normalised device coordinates (−1…1, y up, z>1 behind the camera).
 * Inside the safe box (the screen minus HUD and control strips) the marker sits on the point; otherwise it slides from
 * the screen centre along the same direction until it meets the safe box edge.
 * `angle` is the screen-space direction in degrees (0 = right, 90 = down) so an arrow can point at the target.
 */
export function edgeMarker(ndc: { x: number; y: number; z: number }, width: number, height: number, inset: number | SafeBox = 28): EdgeMarker {
  const box = typeof inset === 'number' ? { top: inset, right: inset, bottom: inset, left: inset } : inset;
  const behind = ndc.z > 1, sign = behind ? -1 : 1;
  const cx = width / 2, cy = height / 2;
  let dx = sign * ndc.x * cx, dy = -sign * ndc.y * cy;
  const minX = box.left, maxX = width - box.right, minY = box.top, maxY = height - box.bottom;
  const px = cx + dx, py = cy + dy;
  const onScreen = !behind && px >= minX && px <= maxX && py >= minY && py <= maxY;
  if (onScreen) return { x: px, y: py, onScreen, angle: Math.atan2(dy, dx) * 180 / Math.PI || 0 };
  if (dx === 0 && dy === 0) dy = -1;
  const reach = (d: number, lo: number, hi: number, c: number) => d > 0 ? (hi - c) / d : d < 0 ? (lo - c) / d : Infinity;
  const t = Math.max(0, Math.min(reach(dx, minX, maxX, cx), reach(dy, minY, maxY, cy)));
  return { x: cx + dx * t, y: cy + dy * t, onScreen, angle: Math.atan2(dy, dx) * 180 / Math.PI || 0 };
}

/** Safe box for command-mode markers: under the top ribbon, above the commander plate and order buttons. */
export const COMMAND_BOX: SafeBox = { top: 58, right: 56, bottom: 100, left: 56 };

/**
 * Command mode (design loop 427 · 428): a marker that has sunk to within `reach` px of the safe box's bottom edge sits on
 * the order buttons' tags (the gate alarm's "지금!"), so it docks onto the 봉화 order as a distance badge instead.
 */
export const dockedToOrders = (y: number, height: number, box: SafeBox = COMMAND_BOX, reach = 30) => y >= height - box.bottom - reach;

/** Distance from a chip's centre to its border along `angle`, so an arrow can sit just outside the chip. */
export function arrowReach(angle: number, halfWidth: number, halfHeight: number, gap = 3) {
  const r = angle * Math.PI / 180, c = Math.abs(Math.cos(r)), s = Math.abs(Math.sin(r));
  return Math.min(c > 1e-6 ? halfWidth / c : Infinity, s > 1e-6 ? halfHeight / s : Infinity) + gap;
}

/**
 * Nudge chips that would cover one another. Earlier entries keep their spot; a later chip moves up by one row
 * (or down if it would leave the safe box) until it is clear. Width is per chip, height is shared.
 */
export function spreadMarkers<T extends { x: number; y: number; width: number }>(list: T[], height = 24, gap = 4, minY = 0, maxY = Infinity): T[] {
  const placed: T[] = [];
  const hits = (a: T, y: number) => placed.some(b => Math.abs(a.x - b.x) < (a.width + b.width) / 2 + gap && Math.abs(y - b.y) < height + gap);
  for (const m of list) {
    let y = m.y;
    for (let step = 1; hits(m, y) && step <= 6; step++) {
      const upY = m.y - step * (height + gap), downY = m.y + step * (height + gap);
      y = upY >= minY && !hits(m, upY) ? upY : downY <= maxY && !hits(m, downY) ? downY : upY >= minY ? upY : downY;
    }
    placed.push({ ...m, y });
  }
  return placed;
}

/** Rough chip width for spacing: 11px Korean label + distance + padding. */
export const markerWidth = (label: string, metres: number) => label.length * 11 + String(metres).length * 7 + 34;
