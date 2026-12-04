import { LAPS, LAP_LENGTH, RACE_LENGTH, raceLap, type RaceState } from './engine.ts';

export type CourseDot = { id: string; name: string; at: number; me: boolean };

const share = (distance: number) => Number.isFinite(distance) ? Math.min(1, Math.max(0, distance / RACE_LENGTH)) : 0;

/**
 * The mini course strip: every kart as a 0–1 share of the whole race (three laps), rivals first
 * so the player's dot paints on top. Rivals keep the engine's order, which also fixes their colour.
 */
export function raceCourse(s: Pick<RaceState, 'distance' | 'rivals'>): CourseDot[] {
  return [
    ...s.rivals.map((r, i) => ({ id: `rival-${i}`, name: r.name, at: share(r.distance), me: false })),
    { id: 'me', name: '나', at: share(s.distance), me: true },
  ];
}

export type LapNode = { n: number; state: 'done' | 'on' | 'next' };

/** Three lap nodes; a finished race shows them all done. */
export function lapNodes(s: Pick<RaceState, 'distance' | 'phase'>): LapNode[] {
  const finished = s.phase === 'finished' && s.distance >= RACE_LENGTH;
  const current = finished ? LAPS + 1 : raceLap(s as RaceState);
  return Array.from({ length: LAPS }, (_, i) => ({ n: i + 1, state: i + 1 < current ? 'done' : i + 1 === current ? 'on' : 'next' }));
}

/** Share of the current lap already driven, for the fill behind the lit node. */
export const lapShare = (s: Pick<RaceState, 'distance'>) => Number.isFinite(s.distance) ? Math.min(1, Math.max(0, (s.distance % LAP_LENGTH) / LAP_LENGTH)) : 0;
