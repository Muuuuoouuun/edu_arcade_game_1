/** Stars, ribbon and record gauge for the mini-game result stage. Pure, so the result screen only renders. */
export type ResultTone = 'record' | 'good' | 'try';

/** 0–3 stars from accuracy: ⅓ → 1, ⅔ → 2, every answer → 3. */
export function resultStars(correct: number, total: number): 0 | 1 | 2 | 3 {
  if (total <= 0 || correct <= 0) return 0;
  const r = correct / total;
  if (r >= 1) return 3;
  if (r >= 2 / 3) return 2;
  if (r >= 1 / 3) return 1;
  return 0;
}

export type NextStar = { stars: number; next: number | null; need: number; label: string; aria: string };
/**
 * Design loop 261 · 262: the star rule made visible next to the answer count — how many more right answers the next
 * star needs, on resultStars' own ⅓ · ⅔ · all scale (found by stepping, so it always agrees with resultStars). Null with no questions.
 */
export function nextStar(correct: number, total: number): NextStar | null {
  if (!(total > 0)) return null;
  const right = Math.max(0, Math.min(total, Math.floor(correct))), stars = resultStars(right, total);
  if (stars >= 3) return { stars, next: null, need: 0, label: '★ 모두 정답!', aria: '별 3개 모두' };
  let c = right + 1;
  while (c < total && resultStars(c, total) <= stars) c++;
  const next = stars + 1, need = c - right;
  return { stars, next, need, label: `★${next}까지 ${need}개`, aria: `별 ${next}개까지 ${need}문제 더` };
}

/**
 * Design loop 281 · 282: the next-star goal drawn as a gold star at the end of the catch bar instead of a chip
 * before it — ‘+n’ above the star while a star is still open, ‘✓’ once all three are won.
 */
export function starTick(correct: number, total: number): { tag: string; all: boolean } | null {
  const star = nextStar(correct, total);
  if (!star) return null;
  return star.next === null ? { tag: '✓', all: true } : { tag: `+${star.need}`, all: false };
}

/** Ribbon text and tone. A first or new record wins over stars; a round with no answers gets an encouraging line. */
export function resultBanner(score: number, bestBefore: number, stars: number, total: number): { text: string; tone: ResultTone } {
  if (score > 0 && bestBefore <= 0) return { text: '첫 기록!', tone: 'record' };
  if (score > 0 && score > bestBefore) return { text: '최고 기록!', tone: 'record' };
  if (total === 0) return { text: '다음엔 팡팡!', tone: 'try' };
  if (stars >= 2) return { text: '잘했어!', tone: 'good' };
  return { text: '아깝다!', tone: 'try' };
}

export type RecordGauge = { fill: number; mark: number | null; left: string; right: string; isNew: boolean };

/** Bar toward the record held before this round. `fill` and `mark` are 0–1 along the bar. */
export function recordGauge(score: number, bestBefore: number): RecordGauge {
  const n = (v: number) => v.toLocaleString('ko-KR');
  if (bestBefore <= 0) return { fill: score > 0 ? 1 : 0, mark: null, left: score > 0 ? '다음 판의 목표 점수예요' : '첫 기록에 도전', right: '', isNew: score > 0 };
  if (score > bestBefore) return { fill: 1, mark: bestBefore / score, left: `지난 최고 ${n(bestBefore)}`, right: `+${n(score - bestBefore)}`, isNew: true };
  if (score === bestBefore) return { fill: 1, mark: 1, left: `최고 ${n(bestBefore)}`, right: '최고와 같아요', isNew: false };
  return { fill: Math.max(0, score) / bestBefore, mark: 1, left: `최고 ${n(bestBefore)}`, right: `${n(bestBefore - score)}점 더!`, isNew: false };
}

/** Medal steps per mini-game (bronze · silver · gold · diamond). Race and defense have their own results. */
export const MEDAL_NAMES = ['동', '은', '금', '다이아'] as const;
export const MEDAL_TIERS: Record<string, readonly [number, number, number, number]> = {
  math: [500, 1500, 3000, 5000],
  word: [500, 1500, 3000, 5000],
  quiz: [400, 1200, 2400, 4000],
  memory: [600, 1200, 2000, 2800],
};
export type MedalNode = { name: string; at: number; pos: number; on: boolean };
export type MedalTrack = { nodes: MedalNode[]; fill: number; tier: number; fresh: string | null; next: string | null; toNext: number };

/** Highest medal index the score has reached, -1 below bronze. */
export function medalTier(game: string, score: number): number {
  const tiers = MEDAL_TIERS[game];
  if (!tiers) return -1;
  let t = -1;
  tiers.forEach((at, i) => { if (score >= at) t = i; });
  return t;
}

/** Track along the medal steps: nodes placed by score, the step newly passed this round, and the next one. */
export function medalTrack(game: string, score: number, bestBefore: number): MedalTrack | null {
  const tiers = MEDAL_TIERS[game];
  if (!tiers) return null;
  const top = tiers[tiers.length - 1];
  const tier = medalTier(game, score), before = medalTier(game, bestBefore);
  const nodes = tiers.map((at, i) => ({ name: MEDAL_NAMES[i], at, pos: at / top, on: i <= tier }));
  const next = tier + 1 < tiers.length ? MEDAL_NAMES[tier + 1] : null;
  return { nodes, fill: Math.max(0, Math.min(1, score / top)), tier, fresh: tier > before ? MEDAL_NAMES[tier] : null, next, toNext: next ? tiers[tier + 1] - score : 0 };
}

export type PauseMedal = { nodes: (MedalNode & { next: boolean })[]; fill: number; best: number | null; tier: number; goal: [string, string]; toBest: [string, string] | null; aria: string };

/**
 * 메달 길 for the pause sheet (design loop 201 · 202): the same medal steps as the result, spaced evenly
 * (0 → 동 → 은 → 금 → 다이아) so the early medals do not bunch at the left, the player's best as a mark on
 * the road, and one line saying what to aim for next.
 */
export function pauseMedal(game: string, score: number, best: number): PauseMedal | null {
  const tiers = MEDAL_TIERS[game];
  if (!tiers) return null;
  const n = (v: number) => v.toLocaleString('ko-KR');
  const stops = [0, ...tiers];
  const at = (v: number) => {
    const x = Math.max(0, v);
    for (let i = 0; i < tiers.length; i++) if (x <= stops[i + 1]) return (i + (x - stops[i]) / (stops[i + 1] - stops[i])) / tiers.length;
    return 1;
  };
  const tier = medalTier(game, score), next = tier + 1 < tiers.length ? tier + 1 : -1;
  // [label, highlighted part]: the number (or the whole cheer) is the part drawn in gold.
  const goal: [string, string] = next >= 0 ? [`${MEDAL_NAMES[next]}까지 `, `${n(tiers[next] - score)}점`] : ['', '다이아 달성!'];
  const toBest: [string, string] | null = best <= 0 ? null : score > best ? ['', '새 기록 중!'] : ['최고까지 ', `${n(best - score + 1)}점`];
  return {
    nodes: tiers.map((v, i) => ({ name: MEDAL_NAMES[i], at: v, pos: (i + 1) / tiers.length, on: i <= tier, next: i === next })),
    fill: at(score), best: best > 0 ? at(best) : null, tier, goal, toBest,
    aria: `메달 ${tier >= 0 ? MEDAL_NAMES[tier] : '아직 없음'}, ${goal.join('')}${toBest ? `, ${toBest.join('')}` : ''}`,
  };
}

/** Nothing answered or flipped: the result shows how to play instead of empty numbers. */
export function isEmptyRound(score: number, total: number): boolean {
  return total <= 0 && score <= 0;
}

/** Memory stars count pairs found: 2 · 4 · 6 pairs → ★ · ★★ · ★★★. */
export const PAIR_STARS = [2, 4, 6] as const;
export function pairStars(pairs: number): 0 | 1 | 2 | 3 {
  return PAIR_STARS.filter(n => pairs >= n).length as 0 | 1 | 2 | 3;
}

export type ResultGoal = { title: string; sub: string };
export type ResultPlan = {
  empty: boolean; stars: 0 | 1 | 2 | 3; banner: { text: string; tone: ResultTone };
  headline: string | null; goal: ResultGoal | null; primary: string;
};

/**
 * What the mini-game result stage leads with. Records keep their ribbon; memory names the pairs found;
 * an empty round says the time is up and points at the first answer; a new medal turns the main button
 * into the next medal's challenge.
 */
export function resultPlan(game: string, score: number, correct: number, total: number, bestBefore: number): ResultPlan {
  const n = (v: number) => v.toLocaleString('ko-KR');
  const memory = game === 'memory';
  const empty = isEmptyRound(score, total);
  const stars = memory ? pairStars(correct) : resultStars(correct, total);
  const track = medalTrack(game, score, bestBefore);
  if (empty) return {
    empty, stars: 0, banner: { text: '시간 끝!', tone: 'try' },
    headline: memory ? '첫 짝꿍을 찾아요' : '첫 정답을 맞혀요',
    goal: bestBefore > 0 ? { title: memory ? '한 쌍부터 시작!' : '한 문제부터 시작!', sub: `최고 ${n(bestBefore)}` } : { title: memory ? '1쌍 = 첫 기록' : '1문제 = 첫 기록', sub: '' },
    primary: '시작!',
  };
  let banner = resultBanner(score, bestBefore, stars, total);
  if (memory && banner.tone !== 'record') banner = { text: `짝꿍 ${correct}쌍!`, tone: stars >= 2 ? 'good' : 'try' };
  let goal: ResultGoal | null = null;
  if (memory && stars < 3) {
    const need = PAIR_STARS[stars as 0 | 1 | 2];
    const toBest = ` · ${n(bestBefore - score + 1)}점 더!`;
    goal = { title: `${need}쌍이면 ${'★'.repeat(stars + 1)}`, sub: bestBefore > 0 && score <= bestBefore ? `최고 ${n(bestBefore)}${toBest}` : '' };
  }
  const primary = track?.fresh && track.next ? `${track.next} 도전!` : '다시!';
  return { empty, stars, banner, headline: null, goal, primary };
}
