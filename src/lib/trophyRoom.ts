import type { GameId } from '../games/engine';
import type { RoundRecord } from './storage';
import { resultStars } from './resultBadge.ts';

/** Trophy-room numbers for 내 기록. Pure, from the saved rounds only. 수비대 rounds have no stars or medals. */
export type Medal = 'gold' | 'silver' | 'bronze';
const MEDAL: Record<number, Medal | null> = { 0: null, 1: 'bronze', 2: 'silver', 3: 'gold' };

const sorted = (rounds: RoundRecord[]) => rounds.filter(r => Number.isFinite(Date.parse(r.date))).sort((a, b) => Date.parse(a.date) - Date.parse(b.date));

/** Medal for a game: the stars of its best-scoring round (ties go to the round with more stars). */
export function gameMedal(rounds: RoundRecord[], game: GameId): Medal | null {
  if (game === 'defense') return null;
  let best: RoundRecord | null = null;
  for (const r of rounds) {
    if (r.game !== game) continue;
    if (!best || r.score > best.score || (r.score === best.score && resultStars(r.correct, r.total) > resultStars(best.correct, best.total))) best = r;
  }
  return best && best.score > 0 ? MEDAL[resultStars(best.correct, best.total)] : null;
}

/** The last `n` scores of a game, oldest first, scaled to the highest of them (0–1). Empty when never played. */
export function recentTrend(rounds: RoundRecord[], game: GameId, n = 5): number[] {
  const scores = sorted(rounds).filter(r => r.game === game).slice(-n).map(r => r.score);
  const top = Math.max(0, ...scores);
  return scores.map(s => (top > 0 ? s / top : 0));
}

export type Ticket = { game: GameId; score: number; stars: 0 | 1 | 2 | 3; record: boolean; date: string };

/** Newest-first recent rounds; `record` marks a round that beat every earlier round of its game. */
export function recordTickets(rounds: RoundRecord[], n = 6): Ticket[] {
  const best = new Map<GameId, number>();
  const all: Ticket[] = [];
  for (const r of sorted(rounds)) {
    if (r.game === 'defense') continue;
    const before = best.get(r.game) ?? 0;
    all.push({ game: r.game, score: r.score, stars: resultStars(r.correct, r.total), record: r.score > before, date: r.date });
    best.set(r.game, Math.max(before, r.score));
  }
  return all.slice(-n).reverse();
}

export type TrophySummary = { stars: number; plays: number; bestCombo: number; games: number; medals: Record<Medal, number> };

export function trophySummary(rounds: RoundRecord[]): TrophySummary {
  const mini = rounds.filter(r => r.game !== 'defense');
  const games = [...new Set(mini.map(r => r.game))];
  const medals: Record<Medal, number> = { gold: 0, silver: 0, bronze: 0 };
  for (const g of games) { const m = gameMedal(rounds, g); if (m) medals[m]++; }
  return {
    stars: mini.reduce((s, r) => s + resultStars(r.correct, r.total), 0),
    plays: mini.length,
    bestCombo: mini.reduce((m, r) => Math.max(m, r.combo), 0),
    games: games.length,
    medals,
  };
}
