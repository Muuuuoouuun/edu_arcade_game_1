/** Display-only helpers for the mini-game ribbon (design loop 46). Pure: never change a round. */

export const ROUND_MS = 60_000;
export const LOW_MS = 10_000;
/** Combo at which fever (score ×2) starts; the same rule Game uses for its fever look. */
export const FEVER_COMBO = 5;

export type Dial = { sec: number; fill: number; low: boolean };

/** Round clock as whole seconds left, a 0..1 ring fill and the last-ten-seconds warning. */
export function timeDial(remainingMs: number, totalMs = ROUND_MS): Dial {
  const left = Math.max(0, Math.min(totalMs, Number.isFinite(remainingMs) ? remainingMs : 0));
  return { sec: Math.ceil(left / 1000), fill: totalMs > 0 ? left / totalMs : 0, low: left < LOW_MS };
}

export type RecordGauge = { fill: number; beaten: boolean; label: string };

/**
 * Progress toward the best score held before this round. A first round has no record to chase,
 * so the gauge reads '첫 기록' and fills with the score only once there is one.
 */
export function recordGauge(score: number, best: number): RecordGauge {
  const s = Math.max(0, score);
  if (!(best > 0)) return { fill: s > 0 ? 1 : 0, beaten: false, label: '첫 기록' };
  if (s > best) return { fill: 1, beaten: true, label: 'NEW!' };
  return { fill: s / best, beaten: false, label: `최고 ${best.toLocaleString('ko-KR')}` };
}

export type ComboFlame = { combo: number; fever: boolean; pips: number };

/** Combo chip: fever from FEVER_COMBO in a row; pips count toward it (full while in fever). */
export function comboFlame(combo: number): ComboFlame {
  const n = Math.max(0, Math.trunc(combo) || 0);
  return { combo: n, fever: n >= FEVER_COMBO, pips: Math.min(FEVER_COMBO, n) };
}

export type AnswerMark = 'ok' | 'no' | 'dim' | null;

/**
 * How one choice looks while the last answer is shown: the right answer is marked ok,
 * a wrong pick no, the rest dim. Null while waiting for an answer.
 */
export function answerMark(choice: string, feedback: { selected: string; answer: string; correct: boolean } | null | undefined): AnswerMark {
  if (!feedback) return null;
  if (choice === feedback.answer) return 'ok';
  if (choice === feedback.selected) return 'no';
  return 'dim';
}

/** Shape badges for the four quiz choices, so they differ by shape as well as colour. */
export const CHOICE_SHAPES = ['●', '▲', '■', '◆'] as const;
