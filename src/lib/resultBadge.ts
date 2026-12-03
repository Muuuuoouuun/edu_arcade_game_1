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
