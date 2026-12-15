import { BEACON, CORE, PADS, PATH, TOWER_COST, distance, travel, type Command, type Frontier, type Point } from './engine.ts';
import { COMMAND_BUILD_REACH, padInfo, padVisible } from './gate.ts';
import { WOOD_ATTACK } from './woodAttack.ts';
import { BEACON_CAPTURE } from './beacon.ts';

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

/** Design loop 311 · 312: desktop keys for the three command buttons (shown as key caps on a fine pointer). */
export const COMMAND_KEYS: Record<CommandButton['id'], string> = { rally: '1', gate: '2', skill: 'e' };

/** The order a key press gives in command mode, or null (not a command key, wrong mode, or that button is disabled). */
export function commandKey(s: Frontier, available: boolean, key: string): Command | null {
  if (s.mode !== 'command') return null;
  const id = (Object.keys(COMMAND_KEYS) as CommandButton['id'][]).find(k => COMMAND_KEYS[k] === key.toLowerCase());
  const button = id ? commandButtons(s, available).find(b => b.id === id) : undefined;
  if (!button || button.disabled) return null;
  return id === 'rally' ? { type: 'move', point: { ...RALLY } } : id === 'gate' ? { type: 'move', point: { ...CORE } } : { type: 'skill' };
}

/** Shockwave cooldown the engine sets after a cast (engine: h.skill=6). */
export const SKILL_COOLDOWN = 6;

export type CommanderPlate = { hp: number; fill: number; low: boolean; squad: number; order: string };

/** Bottom-left commander plate: hero health, squad size and what the squad is doing right now. */
export function commanderPlate(s: Frontier): CommanderPlate {
  const hp = Math.max(0, Math.ceil(s.hero.hp)), fill = Math.max(0, Math.min(1, s.hero.hp / s.hero.maxHp));
  const o = commandOrder(s);
  let order: string;
  if (o) order = `${o.kind === 'beacon' ? '봉화로 이동' : o.kind === 'gate' ? '성문으로' : '이동'} · ${o.distance}m`;
  else if (s.enemies.some(e => e.hp > 0 && distance(e, s.hero) < 8)) order = '교전 중';
  else if (distance(s.hero, BEACON) < BEACON_CAPTURE.radius) order = s.beacon < 1 ? `봉화 확보 중 ${Math.round(s.beacon * 100)}%` : '봉화 지키기';
  else if (distance(s.hero, CORE) < 8) order = '성문 지키기';
  else order = '대기';
  return { hp, fill, low: fill <= .3, squad: s.squad.length, order };
}

/** Share of the shockwave cooldown still to wait, 0 (ready) to 1 (just cast), for the button's sweep. */
export function skillSweep(s: Frontier): number {
  return Math.max(0, Math.min(1, s.hero.skill / SKILL_COOLDOWN));
}

/**
 * From wave 2 every even-numbered spawn takes the east road (engine: s.remaining%2===0 before the decrement).
 * Returns how many east wolves are still to come and the seconds to the next spawn, or null when none are left.
 */
export function eastThreat(s: Frontier): { count: number; seconds: number } | null {
  if (s.mode !== 'command' || s.phase !== 'playing' || s.wave < 2 || s.remaining <= 0) return null;
  const count = Math.floor(s.remaining / 2);
  return count > 0 ? { count, seconds: Math.max(0, Math.ceil(s.spawnIn)) } : null;
}

/** The ‘봉화 확보!’ stamp shows for a short moment after the beacon fills. */
export const BEACON_STAMP_SECONDS = 2.4;
export function beaconStamp(capturedAt: number | null, time: number): { reward: number } | null {
  return capturedAt !== null && time - capturedAt >= 0 && time - capturedAt < BEACON_STAMP_SECONDS ? { reward: BEACON_CAPTURE.reward } : null;
}

/** Wolves walk the road at 2.6 units a second (engine: amount=2.6*dt). */
export const WOLF_SPEED = 2.6;
/** The gate alarm (design loop 115 · 116): the squad is this far from the gate and the lead wolf is this many seconds out. */
export const EMPTY_GATE = { away: 10, seconds: 20 };

/** Seconds until a wolf reaches striking range of the gate along its road (straight legs, no hunting detours). */
export function gateEta(e: Point & { path: number }): number {
  let at: Point = e, left = 0;
  for (let i = Math.max(1, e.path); i < PATH.length; i++) { left += distance(at, PATH[i]); at = PATH[i]; }
  return Math.max(0, left - WOOD_ATTACK.reach) / WOLF_SPEED;
}

/**
 * ‘성문이 비었어요’ — in command mode, while the squad is away from the gate (and not already heading back)
 * and the lead wolf is close, how many wolves this wave still has and the lead wolf's seconds to the gate.
 */
export function emptyGate(s: Frontier): { count: number; seconds: number } | null {
  if (s.mode !== 'command' || s.phase !== 'playing' || s.paused) return null;
  if (distance(s.hero, CORE) <= EMPTY_GATE.away || commandOrder(s)?.kind === 'gate') return null;
  const live = s.enemies.filter(e => e.hp > 0);
  if (!live.length) return null;
  const lead = Math.min(...live.map(gateEta));
  return lead <= EMPTY_GATE.seconds ? { count: live.length + s.remaining, seconds: Math.max(1, Math.ceil(lead)) } : null;
}

/** Towers the 작전 사슬 asks for before the squad leaves the gate (the two pads beside it at the start). */
export const CHAIN_TOWERS = 2;

export type ChainStep = { id: 'build' | 'beacon' | 'gate'; state: 'done' | 'now' | 'skip' | 'todo' | 'warn'; text: string };

/**
 * 작전 사슬 (design loop 163 · 164): the command plan as three links — build two towers, take the beacon, hold
 * the gate — with the link to do now lit. Leaving before two towers stand strikes the build link out; an empty
 * gate turns the gate link into its countdown (the same seconds as ‘성문이 비었어요’). Null outside command play.
 */
export function commandChain(s: Frontier): ChainStep[] | null {
  if (s.mode !== 'command' || s.phase !== 'playing') return null;
  const o = commandOrder(s), towers = s.towers.length, built = towers >= CHAIN_TOWERS;
  const left = distance(s.hero, CORE) > EMPTY_GATE.away || s.beacon > 0 || o?.kind === 'beacon';
  const build: ChainStep = built ? { id: 'build', state: 'done', text: `노포 ${CHAIN_TOWERS}/${CHAIN_TOWERS}` }
    : left ? { id: 'build', state: 'skip', text: `노포 ${towers}` } : { id: 'build', state: 'now', text: `노포 ${towers}/${CHAIN_TOWERS}` };
  const pct = Math.round(s.beacon * 100), atBeacon = distance(s.hero, BEACON) < BEACON_CAPTURE.radius;
  const beaconText = s.beacon >= 1 ? '봉화 ✓' : atBeacon || s.beacon > 0 ? `봉화 ${pct}%` : o?.kind === 'beacon' ? `봉화 ${o.distance}m` : '봉화';
  const beacon: ChainStep = { id: 'beacon', text: beaconText,
    state: s.beacon >= 1 ? 'done' : build.state === 'now' || o?.kind === 'gate' ? 'todo' : 'now' };
  const alarm = emptyGate(s);
  const gate: ChainStep = { id: 'gate', text: alarm ? `성문 ${alarm.seconds}초!` : o?.kind === 'gate' ? `성문 ${o.distance}m` : '성문',
    state: alarm ? 'warn' : beacon.state === 'done' || o?.kind === 'gate' ? 'now' : 'todo' };
  return [build, beacon, gate];
}

export type OpStep = { n: number; id: ChainStep['id']; state: ChainStep['state']; verb: string; value: string; rest: { n: number; id: ChainStep['id']; state: ChainStep['state'] }[] };

/**
 * The commander card's 작전 칩 (design loop 215 · 216): the chain's live link as one big chip — a warning first, then the
 * current step, else the first one still to do — with its number, a verb and the link's value; the other links shrink to numbered dots.
 */
export function opStep(chain: ChainStep[] | null): OpStep | null {
  if (!chain?.length) return null;
  const at = [chain.findIndex(k => k.state === 'warn'), chain.findIndex(k => k.state === 'now'), chain.findIndex(k => k.state === 'todo')].find(i => i >= 0) ?? chain.length - 1;
  const k = chain[at];
  const verb = k.state === 'warn' ? '성문으로!' : k.id === 'build' ? '노포 짓기' : k.id === 'beacon' ? (/%$/.test(k.text) ? '봉화 확보' : '봉화로') : '성문 지키기';
  const value = k.text.replace(/^(노포|봉화|성문)\s*/, '');
  return { n: at + 1, id: k.id, state: k.state, verb, value, rest: chain.flatMap((c, i) => i === at ? [] : [{ n: i + 1, id: c.id, state: c.state }]) };
}

/** While the 작전 is still ‘노포 짓기’ with no tower up, the buildable pad nearest the hero gets the ‘＋ 여기 짓기!’ tag (215 · 216). */
export function firstBuildPad(s: Frontier): number | null {
  const t = buildTarget(s);
  return t && !t.far ? t.pad : null;
}

export type BuildTarget = { pad: number; far: boolean; metres: number };

/**
 * 칩이 가리키는 곳은 언제나 지도에 하나 (design loop 267 · 268): while ① 노포 짓기 is the step and no tower
 * stands, the empty pad nearest the squad that the gold can pay for — even when it is out of build reach.
 * `far` then means the tag reads ‘➜ 가서 짓기 · Nm’ (a tap still sends the squad, as any far pad does) until
 * the squad is within reach and it becomes ‘＋ 여기 짓기!’. A pad the squad is already walking to keeps the tag,
 * so it never hops to another pad passed on the way. Null otherwise.
 */
export function buildTarget(s: Frontier): BuildTarget | null {
  if (s.mode !== 'command' || s.phase !== 'playing' || s.towers.length || s.gold < TOWER_COST.build || commandChain(s)?.[0].state !== 'now') return null;
  const aim = PADS.findIndex((p, i) => padVisible(s.mode, i) && distance(s.hero.target, p) < 1);
  if (aim >= 0) { const d = distance(s.hero, PADS[aim]); return { pad: aim, far: d > COMMAND_BUILD_REACH, metres: Math.round(d) }; }
  let best: BuildTarget | null = null, bestD = Infinity;
  PADS.forEach((p, i) => {
    if (!padVisible(s.mode, i)) return;
    const d = distance(s.hero, p);
    if (d < bestD) { bestD = d; best = { pad: i, far: d > COMMAND_BUILD_REACH, metres: Math.round(d) }; }
  });
  return best;
}
