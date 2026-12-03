/** One line under the result score comparing this round with the record held before it. */
export function recordDelta(score: number, bestBefore: number): string {
  if (bestBefore <= 0) return score > 0 ? '첫 기록!' : '다음 판에 첫 기록을 만들어요';
  if (score > bestBefore) return `지난 최고 ${bestBefore.toLocaleString('ko-KR')}점 → +${(score - bestBefore).toLocaleString('ko-KR')}`;
  if (score === bestBefore) return `최고 기록 ${bestBefore.toLocaleString('ko-KR')}점과 같아요`;
  return `최고 기록까지 ${(bestBefore - score).toLocaleString('ko-KR')}점`;
}
