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

/* Design loop 50: memory card faces, pair tray and the shared pause sheet. */

export const MEMORY_PAIRS = 6;

/** Memory cards are dealt as [word, meaning] per pair (makeMemoryCards): even ids are English. */
export function cardSide(id: number): 'en' | 'ko' {
  return id % 2 === 0 ? 'en' : 'ko';
}

export type CardLook = 'back' | 'up' | 'hit' | 'no' | 'done';

/**
 * How one memory card looks: face down, face up, glowing as a fresh pair (`fresh` is the pair
 * just matched, or two matching cards about to resolve), red when two face-up cards differ,
 * pressed in once matched earlier.
 */
export function memoryCardLook(card: { id: number; pair: number }, flipped: { id: number; pair: number }[], matched: number[], fresh: number | null): CardLook {
  if (matched.includes(card.pair)) return card.pair === fresh ? 'hit' : 'done';
  if (!flipped.some(c => c.id === card.id)) return 'back';
  if (flipped.length < 2) return 'up';
  return flipped[0].pair === flipped[1].pair ? 'hit' : 'no';
}

/** Six tray sockets, filled one per matched pair. */
export function pairTray(matched: number, total = MEMORY_PAIRS): boolean[] {
  const n = Math.max(0, Math.min(total, Math.trunc(matched) || 0));
  return Array.from({ length: total }, (_, i) => i < n);
}

/** Points the round adds for a pair matched at this combo (useRound: 300 + combo × 30). */
export function pairPoints(combo: number): number {
  return 300 + Math.max(0, Math.trunc(combo) || 0) * 30;
}

/**
 * One line for the pause sheet, from the round itself. Memory counts the pairs left;
 * the others point at fever first, then the record.
 */
export function playPauseTip(game: string, score: number, best: number, combo: number, matched = 0): string {
  const toBest = best > 0 && score <= best ? `최고까지 ${(best - score + 1).toLocaleString('ko-KR')}점` : null;
  if (game === 'memory') {
    const left = `남은 짝 ${Math.max(0, MEMORY_PAIRS - matched)}개!`;
    return toBest ? `${toBest} · ${left}` : left;
  }
  const flame = comboFlame(combo);
  if (flame.fever) return 'FEVER 중! 점수 ×2 이어 가요';
  if (flame.combo > 0) return `${FEVER_COMBO - flame.combo}콤보 더 → FEVER 점수 ×2`;
  if (toBest) return toBest;
  if (best > 0) return '새 기록 중! 이대로 끝까지';
  return '연속으로 맞히면 콤보 불꽃이 커져요';
}
