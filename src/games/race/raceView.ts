import { LAPS, LAP_LENGTH, PREVIEW_DISTANCE, RACE_LENGTH, METERS_PER_UNIT, activeGate, raceLap, type RaceState } from './engine.ts';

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

export type PodiumEntry = { name: string; me: boolean; time: number | null; rival: number | null };

/**
 * Final order for the result podium: finishers by time, then the rest by distance driven.
 * Mirrors `racePlace` (a rival ahead or already finished is above the player).
 */
export function racePodium(s: Pick<RaceState, 'distance' | 'rivals' | 'finishTime'>): PodiumEntry[] {
  const karts = [
    { name: '나', me: true, time: s.finishTime, distance: s.distance, rival: null as number | null },
    ...s.rivals.map((r, i) => ({ name: r.name, me: false, time: r.finishTime, distance: r.distance, rival: i as number | null })),
  ];
  karts.sort((a, b) => a.time !== null && b.time !== null ? a.time - b.time : a.time !== null ? -1 : b.time !== null ? 1 : b.distance - a.distance);
  return karts.map(({ name, me, time, rival }) => ({ name, me, time, rival }));
}

export type RaceTone = 'record' | 'good' | 'try';

/** Ribbon for the race result: place words as before, tone from the record first, then the place. */
export function raceBanner(place: number, finished: boolean, score: number, bestBefore: number): { text: string; tone: RaceTone } {
  const text = !finished ? '다음엔 완주까지!' : place === 1 ? '짜릿한 우승!' : `${place}위 완주!`;
  const tone: RaceTone = score > 0 && score > bestBefore ? 'record' : finished && place <= 2 ? 'good' : 'try';
  return { text, tone };
}

/* Design loop 54: the race clock dial and the pit-stop (pause) sheet. */

export type RaceClock = { sec: number; fill: number; low: boolean; label: string };

/** Time left of the race limit, for the HUD dial: whole seconds, a 0..1 ring and the last 20 s warning. */
export function raceClock(elapsed: number, limit: number): RaceClock {
  const left = Math.max(0, Math.min(limit, limit - (Number.isFinite(elapsed) ? elapsed : 0)));
  const sec = Math.ceil(left);
  return { sec, fill: limit > 0 ? left / limit : 0, low: left < 20, label: `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}` };
}

/**
 * One line for the pit stop: the open question first, then the distance to the next box,
 * then the final sprint once every box is behind.
 */
export function racePauseTip(inGate: boolean, metersToBox: number | null): string {
  if (inGate) return '문제를 읽고 정답 차선으로!';
  if (metersToBox !== null && Number.isFinite(metersToBox)) return `다음 상자까지 ${Math.max(0, Math.ceil(metersToBox))} m · 정답 차선으로!`;
  return '마지막 스퍼트! 결승선까지 달려요';
}

/** Answer buttons wear the colour of the box in their lane (the renderer tints lane 2 red and lane 3 blue). */
export const LANE_TONES = ['violet', 'red', 'blue'] as const;

/** The road sign's distance ring: metres to the box and how much of the preview stretch is left (1 → 0). */
export function gateRing(s: Pick<RaceState, 'gates' | 'gateIndex' | 'distance'>): { metres: number; fill: number } | null {
  const gate = activeGate(s as RaceState);
  if (!gate) return null;
  const left = Math.max(0, gate.at - s.distance);
  return { metres: Math.ceil(left * METERS_PER_UNIT), fill: Math.min(1, left / PREVIEW_DISTANCE) };
}

export type StreakCell = 'ok' | 'bad' | 'now' | 'next';

/** One cell per box in the race: answered boxes show right or wrong, the box on screen is ‘now’. */
export function answerStreak(s: Pick<RaceState, 'gates' | 'gateIndex' | 'distance' | 'reviews'>): StreakCell[] {
  const on = activeGate(s as RaceState) ? s.gateIndex : -1;
  return s.gates.map((_, i) => i < s.reviews.length ? (s.reviews[i].correct ? 'ok' : 'bad') : i === on ? 'now' : 'next');
}

/** The aha card for the box just missed: which lane held the answer, the answer and its one-line explanation. */
export function missCard(s: Pick<RaceState, 'notice' | 'reviews'>): { lane: number; answer: string; explanation: string } | null {
  if (s.notice?.kind !== 'wrong') return null;
  const review = s.reviews.at(-1);
  if (!review || review.correct) return null;
  return { lane: review.question.choices.indexOf(review.question.answer), answer: review.question.answer, explanation: review.question.explanation };
}
