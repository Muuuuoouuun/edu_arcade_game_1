import { QUIZ_MODES, quizModeLabel } from '../games/quizData.ts';
import type { QuizMode } from '../games/quizData.ts';
import { resultStars } from './resultBadge.ts';
import type { RoundRecord } from './storage.ts';

/**
 * Per-topic numbers for the 상식 팡팡 topic picker (design loop 97 · 98). Pure.
 * Rounds saved before topics were recorded carry no quizMode and count for no topic.
 */
export type TopicStat = { plays: number; best: number; stars: 0 | 1 | 2 | 3 };

/** Plays, best score and best accuracy stars (as on the result stage) for every mode. */
export function quizTopicStats(rounds: RoundRecord[]): Record<QuizMode, TopicStat> {
  const out = Object.fromEntries(QUIZ_MODES.map(m => [m, { plays: 0, best: 0, stars: 0 }])) as Record<QuizMode, TopicStat>;
  for (const r of rounds) {
    if (r.game !== 'quiz' || !r.quizMode || !out[r.quizMode]) continue;
    const t = out[r.quizMode];
    t.plays += 1;
    t.best = Math.max(t.best, r.score);
    t.stars = Math.max(t.stars, resultStars(r.correct, r.total)) as TopicStat['stars'];
  }
  return out;
}

export type QuizPick = { mode: QuizMode; lead: string; label: string; tail: string };

/**
 * The owl's suggestion. Nothing played: start with 모두 섞기. Otherwise the first topic never played,
 * then the topic with the fewest stars (lower best breaks ties). Null once every topic has three stars.
 */
export function quizPick(stats: Record<QuizMode, TopicStat>): QuizPick | null {
  const played = QUIZ_MODES.filter(m => stats[m].plays > 0);
  if (!played.length) return { mode: 'mixed', lead: '처음이면 ', label: quizModeLabel('mixed'), tail: '부터!' };
  const fresh = QUIZ_MODES.find(m => stats[m].plays === 0);
  if (fresh) return { mode: fresh, lead: '처음 보는 ', label: quizModeLabel(fresh), tail: ' 어때?' };
  let pick: QuizMode | null = null;
  for (const m of QUIZ_MODES) {
    const s = stats[m];
    if (s.stars >= 3) continue;
    if (!pick || s.stars < stats[pick].stars || (s.stars === stats[pick].stars && s.best < stats[pick].best)) pick = m;
  }
  return pick ? { mode: pick, lead: '', label: quizModeLabel(pick), tail: ' ★ 하나 더!' } : null;
}

/**
 * The owl's bubble as a button (design loop 241 · 242): ‘고르기 ›’ picks the suggested topic in one tap. Null when
 * there is no suggestion or it is already the chosen topic — then the bubble is plain words again.
 */
export function pickOffer(pick: QuizPick | null, chosen: QuizMode): { mode: QuizMode; action: string; aria: string } | null {
  if (!pick || pick.mode === chosen) return null;
  return { mode: pick.mode, action: '고르기 ›', aria: `${pick.lead}${pick.label}${pick.tail} 부엉이 추천 ${pick.label} 고르기`.replace(/\s+/g, ' ').trim() };
}

/**
 * Roulette path for 🎲 골라 줘: indices the light visits, ending on `target`, after `laps` full turns,
 * with a delay before each step that grows so the light slows down. Total stays near one second.
 */
export function rouletteSteps(target: number, n: number, laps = 2): { at: number; wait: number }[] {
  if (n <= 0 || target < 0 || target >= n) return [];
  const count = laps * n + target + 1;
  return Array.from({ length: count }, (_, i) => ({ at: i % n, wait: Math.round(40 + 120 * (i / Math.max(1, count - 1)) ** 2) }));
}

/** ‘★ 5/15’ on the topic picker (design loop 173 · 174): best stars summed over every mode, out of three per mode. */
export function starCollection(stats: Record<QuizMode, TopicStat>): { got: number; max: number } {
  return { got: QUIZ_MODES.reduce((n, m) => n + stats[m].stars, 0), max: QUIZ_MODES.length * 3 };
}

/**
 * What the next star asks for, in the result stage's terms (resultStars: ⅓ · ⅔ · all right).
 * Null for a topic never played (it shows its question count instead); ‘완성!’ once it has three stars.
 */
export function nextStarHint(stat: TopicStat): { text: string; done: boolean } | null {
  if (!stat.plays) return null;
  if (stat.stars >= 3) return { text: '★ 완성!', done: true };
  return { text: stat.stars === 2 ? '다 맞히기' : stat.stars === 1 ? '3개 중 2개' : '3개 중 1개', done: false };
}
