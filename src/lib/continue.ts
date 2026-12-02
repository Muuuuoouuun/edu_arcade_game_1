import type { GameId } from '../games/engine';
import type { GameStats, RoundRecord } from './storage';

export type ContinueItem = { game: GameId; when: string; score: number };

const DAY = 24 * 60 * 60 * 1000;
const localDay = (time: number) => { const d = new Date(time); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()); };

/** ‘오늘’, ‘어제’, ‘n일 전’ by the player's calendar day, not by 24-hour windows. */
export function playedWhen(date: string, now: number): string {
  const days = Math.round((localDay(now) - localDay(Date.parse(date))) / DAY);
  if (days <= 0) return '오늘';
  if (days === 1) return '어제';
  return `${days}일 전`;
}

/** The latest round of each recently played game, newest first. 수비대 is out of the hub loop's scope. */
export function continueGames(rounds: RoundRecord[], now: number, limit = 3): ContinueItem[] {
  const latest = new Map<GameId, RoundRecord>();
  for (const round of rounds) {
    if (round.game === 'defense' || !Number.isFinite(Date.parse(round.date))) continue;
    const seen = latest.get(round.game);
    if (!seen || Date.parse(round.date) >= Date.parse(seen.date)) latest.set(round.game, round);
  }
  return [...latest.values()]
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
    .slice(0, limit)
    .map(round => ({ game: round.game, when: playedWhen(round.date, now), score: round.score }));
}

/** The best-record tag on a game card. */
export function bestLabel(stats: GameStats, game: GameId): string {
  const entry = stats[game];
  return entry && entry.plays > 0 ? `최고 ${entry.best.toLocaleString('ko-KR')}점` : '첫 판 도전';
}
