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

export type MissedWord = { index: number; prompt: string; answer: string; selected: string; review: boolean };

/**
 * ‘놓친 단어’ chips on the 워드 캐치 result (design loop 157 · 158): the word offered for review first, then
 * the other misses newest first. A word missed twice shows once (at its review or latest miss);
 * `more` counts the distinct missed words left out. 숫자 팡팡 uses the same list as ‘틀린 식’ tiles (design loop 165 · 166).
 */
export function missedWords(trail: (Pick<TrailItem, 'ok' | 'prompt' | 'answer'> & { selected?: string })[], pick = -1, n = 3): { words: MissedWord[]; more: number } {
  const order = trail.map((t, index) => ({ t, index })).filter(({ t }) => !t.ok)
    .sort((a, b) => (a.index === pick ? -1 : b.index === pick ? 1 : b.index - a.index));
  const seen = new Set<string>();
  const all: MissedWord[] = [];
  for (const { t, index } of order) {
    const key = `${t.prompt}\u0000${t.answer}`;
    if (seen.has(key)) continue;
    seen.add(key);
    all.push({ index, prompt: t.prompt, answer: t.answer, selected: t.selected ?? '', review: index === pick });
  }
  return { words: all.slice(0, n), more: Math.max(0, all.length - n) };
}

/** Combo the next round starts from after a review answered right. FEVER comes at 5. */
export const REVIEW_COMBO = 3;
export function startCombo(boost: boolean): number {
  return boost ? REVIEW_COMBO : 0;
}

/**
 * Design loop 225 · 226: word catch drops the ✓✕ cells (the missed-word cards say the same thing) for one catch bar —
 * words caught out of words asked, as a 0–1 fill, plus how many distinct words were missed for the ‘오답 n 모두 ›’ card.
 */
export function catchBar(trail: Pick<TrailItem, 'ok' | 'prompt' | 'answer'>[]): { right: number; total: number; fill: number; missed: number } {
  const right = trail.filter(t => t.ok).length, total = trail.length;
  const missed = new Set(trail.filter(t => !t.ok).map(t => `${t.prompt}\u0000${t.answer}`)).size;
  return { right, total, fill: total ? right / total : 0, missed };
}
