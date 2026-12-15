import type { GameId } from '../games/engine';
import type { GameStats, RoundRecord } from './storage';
import { resultStars } from './resultBadge.ts';
import { MEDAL_LABEL, MEDAL_ORDER, nearestMedal, plaqueStep, type Medal } from './trophyRoom.ts';

/** Games the hub's daily challenge rotates through. 수비대 keeps its own campaign loop. */
export const DAILY_GAMES: GameId[] = ['math', 'word', 'memory', 'quiz', 'race'];

export type DailyChallenge = {
  game: GameId;
  /** Score that earns today's star; 0 when the goal is just to finish a first round. */
  goal: number;
  /** Best score in this game today (player's local calendar day). */
  today: number;
  /** 0–1 progress toward the goal. */
  fill: number;
  done: boolean;
  /** No round of this game yet: the goal is “첫 판을 끝까지!”. */
  first: boolean;
  /** No round of any game yet: the hub shows its first-visit hint. */
  newPlayer: boolean;
};

const localKey = (time: number) => { const d = new Date(time); return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; };
const dayIndex = (time: number) => { const d = new Date(time); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000); };

/** A goal a bit under the player's best, rounded to a friendly step, so the daily star is reachable but not free. */
export function dailyGoal(best: number): number {
  if (best <= 0) return 0;
  const step = best >= 1000 ? 100 : best >= 200 ? 50 : 10;
  return Math.max(step, Math.ceil((best * 0.9) / step) * step);
}

/** Today's challenge: a game picked by calendar day (stable all day), its goal and today's progress. A new player always starts with 숫자 팡팡. */
export function dailyChallenge(now: number, stats: GameStats, rounds: RoundRecord[]): DailyChallenge {
  const newPlayer = DAILY_GAMES.every(id => (stats[id]?.plays ?? 0) === 0);
  const day = dayIndex(now);
  const game = newPlayer ? 'math' : DAILY_GAMES[((day % DAILY_GAMES.length) + DAILY_GAMES.length) % DAILY_GAMES.length];
  const todayKey = localKey(now);
  const todayRounds = rounds.filter(r => r.game === game && Number.isFinite(Date.parse(r.date)) && localKey(Date.parse(r.date)) === todayKey);
  const today = todayRounds.reduce((top, r) => Math.max(top, r.score), 0);
  // “First” = no round of this game before today (a game first tried today keeps its finish-a-round goal all day).
  const first = (stats[game]?.plays ?? 0) - todayRounds.length <= 0;
  if (first) {
    const done = todayRounds.length > 0;
    return { game, goal: 0, today, fill: done ? 1 : 0, done, first, newPlayer };
  }
  // The goal comes from the best before today, so beating it today does not move the target.
  // stats.best also covers rounds older than the kept history, unless today's round is what set it.
  const before = today < stats[game].best ? stats[game].best : rounds.filter(r => r.game === game && !todayRounds.includes(r)).reduce((top, r) => Math.max(top, r.score), 0);
  const goal = dailyGoal(before);
  if (goal === 0) return { game, goal: 0, today, fill: todayRounds.length ? 1 : 0, done: todayRounds.length > 0, first: true, newPlayer };
  const fill = goal > 0 ? Math.min(1, today / goal) : 0;
  return { game, goal, today, fill, done: goal > 0 && today >= goal, first, newPlayer };
}

/** Stars across every recorded round (same rule as the result stage). 수비대 rounds have no stars. */
export function starTotal(rounds: RoundRecord[]): number {
  return rounds.reduce((sum, r) => sum + (r.game === 'defense' ? 0 : resultStars(r.correct, r.total)), 0);
}

export type HubCard = {
  game: GameId;
  played: boolean;
  best: number;
  /** Score-step medal of the best score (결과 · 내 기록과 같은 뜻); null below bronze or for games without steps. */
  medal: Medal | null;
  /** Next step to reach, how many points away and how far along (0–1); null for games without steps or when every step is done. */
  step: { next: Medal; toNext: number; nextAt: number; fill: number } | null;
  /** Every step done (다이아). */
  maxed: boolean;
  /** The played game closest (by share of its step) to its next medal — gets the hub's ‘▶ n 더!’ flag. */
  hot: boolean;
};

/** Hub game cards (design loop 70): medal, next-step plaque and the nearest-medal flag, from saved best scores only. */
/** The hub card's next-medal line, spelled out (design loop 301): '다이아까지 1,707', never a bare '까지 1,707'. */
export function stepText(next: Medal, toNext: number): string {
  return `${MEDAL_LABEL[next]}까지 ${Math.max(0, Math.ceil(toNext)).toLocaleString('ko-KR')}`;
}

export function hubCards(stats: GameStats, games: GameId[]): HubCard[] {
  const played = games.filter(g => stats[g].plays > 0);
  const near = nearestMedal(stats, played);
  return games.map(game => {
    const st = stats[game], p = plaqueStep(game, st.best);
    return {
      game, played: st.plays > 0, best: st.best,
      medal: p?.medal ?? null,
      step: p && p.next ? { next: p.next, toNext: p.toNext, nextAt: p.nextAt, fill: p.fill } : null,
      maxed: !!p && !p.next,
      hot: near?.game === game,
    };
  });
}

export type MedalShelf = { medals: (Medal | null)[]; earned: number; total: number };

/** Hub ‘내 메달장’ tile (design loop 109 · 110): the medal of every game with score steps, and steps reached (동 1 … 다이아 4) out of 4 per game. */
export function medalShelf(cards: HubCard[]): MedalShelf {
  const stepped = cards.filter(c => c.step || c.maxed);
  return {
    medals: stepped.map(c => c.medal),
    earned: stepped.reduce((sum, c) => sum + (c.medal ? MEDAL_ORDER.indexOf(c.medal) + 1 : 0), 0),
    total: stepped.length * MEDAL_ORDER.length,
  };
}

export type DailyRotation = { order: GameId[]; today: GameId; tomorrow: GameId };

/**
 * 5일 도전표 (design loop 133 · 134): the daily games in their calendar order, today's game (as the challenge
 * picked it — a new player's 숫자 팡팡 included) and tomorrow's, so the hub can say what comes next.
 */
export function dailyRotation(now: number, today: GameId): DailyRotation {
  const n = DAILY_GAMES.length, day = dayIndex(now) + 1;
  return { order: DAILY_GAMES, today, tomorrow: DAILY_GAMES[((day % n) + n) % n] };
}

export type DailyReach = { star: number; fill: number; best: number };
/**
 * The bar up to the player's own best (design loop 245 · 246): with no medal ladder (사이언스 카트, or the next medal no
 * higher than the goal) and a best already past today's goal, the bar ends at the best — 🏆 at the end, ★ at goal/best —
 * and the numbers say the best is enough. Null for a first round or a best not past the goal.
 */
export const REACH_STAR_MAX = 0.8;
export function dailyReach(daily: DailyChallenge, best: number): DailyReach | null {
  if (daily.first || daily.goal <= 0 || best <= daily.goal) return null;
  // ★ stays clear of the 🏆 coin at the end: a goal close to the best still reads as ‘just before it’ (246).
  return { star: Math.min(REACH_STAR_MAX, daily.goal / best), fill: Math.min(1, daily.today / best), best };
}

export type DailyLadder = { medal: Medal; at: number; star: number; fill: number };
/**
 * The daily bar as a ladder (design loop 177 · 178): when the game's next medal sits above today's star goal, the bar
 * runs on to that medal — ★ at goal/at, today's best filling toward the medal — so the panel says what comes after the
 * star. Null (the bar ends at the ★ as before) for a first round, a game without medals or a medal no higher than the goal.
 */
export function dailyLadder(daily: DailyChallenge, best: number): DailyLadder | null {
  if (daily.first || daily.goal <= 0) return null;
  const step = plaqueStep(daily.game, Math.max(best, daily.today));
  if (!step || !step.next || step.nextAt <= daily.goal) return null;
  return { medal: step.next, at: step.nextAt, star: daily.goal / step.nextAt, fill: Math.min(1, daily.today / step.nextAt) };
}
