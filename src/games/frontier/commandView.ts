import { BEACON, CORE, distance, travel, type Frontier, type Point } from './engine.ts';

/** Where the squad is heading in command mode, for the destination ring and dotted route. */
export type CommandOrder = { target: Point; kind: 'beacon' | 'gate' | 'ground'; route: Point[]; distance: number };

/** Rally spot used by the beacon button: just west of the beacon so the squad stands inside its circle. */
export const RALLY: Point = { x: BEACON.x - 3, z: BEACON.z };

/**
 * The route the hero will walk, using the engine's own step (bridge routing included).
 * Points are spaced about `spacing` apart and always end on the last reachable spot.
 */
export function commandRoute(from: Point, target: Point, spacing = 2, maxSteps = 600): Point[] {
  const route: Point[] = [{ ...from }];
  let p = { ...from }, walked = 0;
  for (let i = 0; i < maxSteps; i++) {
    const q = travel(p, target, .5), step = distance(p, q);
    if (step < 1e-6) break;
    walked += step; p = q;
    if (walked >= spacing) { route.push({ ...p }); walked = 0; }
  }
  const last = route[route.length - 1];
  if (distance(last, p) > 1e-6) route.push({ ...p });
  return route;
}

/** The current move order, or null when the hero is already there (or not in command mode). */
export function commandOrder(s: Frontier): CommandOrder | null {
  if (s.mode !== 'command' || s.phase !== 'playing') return null;
  const target = s.hero.target, d = distance(s.hero, target);
  if (d < 1) return null;
  const kind = distance(target, RALLY) < 2 ? 'beacon' : distance(target, CORE) < 2 ? 'gate' : 'ground';
  return { target: { ...target }, kind, route: commandRoute(s.hero, target), distance: Math.round(d) };
}

export type CommandButton = { id: 'rally' | 'gate' | 'skill'; label: string; aria: string; active: boolean; disabled: boolean; cooldown: number; done?: boolean };

/** The three round command buttons: rally at the beacon, return to the gate, shockwave. */
export function commandButtons(s: Frontier, available: boolean): CommandButton[] {
  const order = commandOrder(s), cooldown = s.hero.skill > 0 ? Math.ceil(s.hero.skill) : 0, done = s.beacon >= 1;
  return [
    { id: 'rally', label: '봉화', aria: done ? '봉화로 이동 (확보 완료)' : `동쪽 봉화로 집결, 확보 ${Math.round(s.beacon * 100)}%`, active: order?.kind === 'beacon', disabled: !available, cooldown: 0, done },
    { id: 'gate', label: '성문', aria: '성문으로 복귀', active: order?.kind === 'gate', disabled: !available, cooldown: 0 },
    { id: 'skill', label: '충격파', aria: cooldown ? `충격파, ${cooldown}초 후` : '충격파', active: false, disabled: !available || cooldown > 0 || !!s.hero.attack, cooldown },
  ];
}
