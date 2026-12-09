/**
 * The answer trail on the mini-game result (design loop 101 · 102): every answer of the round in
 * order, the misses as buttons, and one miss to answer again for a combo head start. Pure.
 */
export type TrailItem = { ok: boolean; prompt: string; choices: string[]; answer: string; selected: string; explanation: string; flag?: string; flagDescription?: string };

export type TrailCell = { n: number; ok: boolean; gap: boolean };
export type TrailView = { cells: TrailCell[]; hidden: number; right: number; total: number };

/**
 * The last `max` answers as cells (1-based numbers), a gap before every fifth one counted from the
 * start of the round, and how many earlier answers are folded into the "앞 n개" pill.
 */
export function trailView(trail: Pick<TrailItem, 'ok'>[], max = 20): TrailView {
  const hidden = Math.max(0, trail.length - max);
  const cells = trail.slice(hidden).map((t, i) => {
    const n = hidden + i + 1;
    return { n, ok: t.ok, gap: i > 0 && (n - 1) % 5 === 0 };
  });
  return { cells, hidden, right: trail.filter(t => t.ok).length, total: trail.length };
}

/**
 * The miss offered for one more try: the first one from `from` on (the first cell on screen), or -1 when
 * there is none there. Misses folded into the "앞 n개" pill are not offered (design loop 150).
 */
export function reviewPick(trail: Pick<TrailItem, 'ok'>[], from = 0): number {
  return trail.findIndex((t, i) => i >= from && !t.ok);
}

/** Combo the next round starts from after a review answered right. FEVER comes at 5. */
export const REVIEW_COMBO = 3;
export function startCombo(boost: boolean): number {
  return boost ? REVIEW_COMBO : 0;
}
