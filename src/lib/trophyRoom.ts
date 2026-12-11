import type { GameId } from '../games/engine';
import type { RoundRecord } from './storage';
import { MEDAL_TIERS, medalTier, resultStars } from './resultBadge.ts';

/**
 * Trophy-room numbers for 내 기록. Pure. Medals are the score steps the result stage shows
 * (design loop 66: one meaning of 금 everywhere); games without steps (race, defense) have none.
 */
export type Medal = 'bronze' | 'silver' | 'gold' | 'diamond';
export const MEDAL_ORDER: Medal[] = ['bronze', 'silver', 'gold', 'diamond'];
export const MEDAL_LABEL: Record<Medal, string> = { bronze: '동', silver: '은', gold: '금', diamond: '다이아' };

/** Step medal for a best score, null below bronze or for games without steps. */
export function stepMedal(game: GameId, best: number): Medal | null {
  const t = medalTier(game, best);
  return t < 0 ? null : MEDAL_ORDER[t];
}

export type Plaque = { medal: Medal | null; next: Medal | null; nextAt: number; toNext: number; fill: number };

/** The pedestal plaque: current step, the next one and how far along the way to it the best score is (0–1). */
export function plaqueStep(game: GameId, best: number): Plaque | null {
  const tiers = MEDAL_TIERS[game];
  if (!tiers) return null;
  const t = medalTier(game, best), medal = t < 0 ? null : MEDAL_ORDER[t];
  if (t >= tiers.length - 1) return { medal, next: null, nextAt: 0, toNext: 0, fill: 1 };
  const from = t < 0 ? 0 : tiers[t], to = tiers[t + 1];
  return { medal, next: MEDAL_ORDER[t + 1], nextAt: to, toNext: to - Math.max(0, best), fill: Math.max(0, Math.min(1, (Math.max(0, best) - from) / (to - from))) };
}

export type NearestMedal = { game: GameId; next: Medal; toNext: number };
export type MedalQuest = NearestMedal & { best: number; nextAt: number; fill: number };

/**
 * The medal goals for 내 기록's 도전 board (design loop 105 · 106): every game's next step, the smallest
 * share of its step left first, played games before unplayed ones on a tie, then shelf order.
 */
export function nearestMedals(stats: Partial<Record<GameId, { best: number; plays: number }>>, games: GameId[], n = 3): MedalQuest[] {
  const all: (MedalQuest & { share: number; played: boolean; at: number })[] = [];
  games.forEach((game, at) => {
    const st = stats[game], best = st?.best ?? 0, p = plaqueStep(game, best);
    if (!p || !p.next) return;
    const tiers = MEDAL_TIERS[game]!, t = MEDAL_ORDER.indexOf(p.next);
    const span = p.nextAt - (t > 0 ? tiers[t - 1] : 0);
    all.push({ game, next: p.next, toNext: p.toNext, best, nextAt: p.nextAt, fill: p.fill, share: p.toNext / span, played: (st?.plays ?? 0) > 0, at });
  });
  all.sort((a, b) => (Math.abs(a.share - b.share) < 1e-9 ? 0 : a.share - b.share) || Number(b.played) - Number(a.played) || a.at - b.at);
  return all.slice(0, Math.max(0, n)).map(({ game, next, toNext, best, nextAt, fill }) => ({ game, next, toNext, best, nextAt, fill }));
}

/** 도전 number per game (design loop 213 · 214): quest i → badge ‘i+1 도전’ on that game's pedestal, so the list and the shelf point at each other. */
export function questRanks(quests: { game: GameId }[]): Partial<Record<GameId, number>> {
  const out: Partial<Record<GameId, number>> = {};
  quests.forEach((q, i) => { if (out[q.game] === undefined) out[q.game] = i + 1; });
  return out;
}

/** The game whose next medal is the smallest share of its step away; played games win ties. Null when every step is done. */
export function nearestMedal(stats: Partial<Record<GameId, { best: number; plays: number }>>, games: GameId[]): NearestMedal | null {
  const q = nearestMedals(stats, games, 1)[0];
  return q ? { game: q.game, next: q.next, toNext: q.toNext } : null;
}

/** Where the best score sits on the four-pip medal path, 0 (nothing yet) to 1 (diamond). */
export function pipProgress(plaque: Plaque): number {
  const t = plaque.medal ? MEDAL_ORDER.indexOf(plaque.medal) : -1;
  if (t < 0) return 0;
  return Math.min(1, (t + (plaque.next ? plaque.fill : 0)) / (MEDAL_ORDER.length - 1));
}

const sorted = (rounds: RoundRecord[]) => rounds.filter(r => Number.isFinite(Date.parse(r.date))).sort((a, b) => Date.parse(a.date) - Date.parse(b.date));

/** Medal for a game from its best-scoring saved round. */
export function gameMedal(rounds: RoundRecord[], game: GameId): Medal | null {
  let best = 0;
  for (const r of rounds) if (r.game === game) best = Math.max(best, r.score);
  return best > 0 ? stepMedal(game, best) : null;
}

/** The last `n` scores of a game, oldest first, scaled to the highest of them (0–1). Empty when never played. */
export function recentTrend(rounds: RoundRecord[], game: GameId, n = 5): number[] {
  const scores = sorted(rounds).filter(r => r.game === game).slice(-n).map(r => r.score);
  const top = Math.max(0, ...scores);
  return scores.map(s => (top > 0 ? s / top : 0));
}

export type Ticket = { game: GameId; score: number; stars: 0 | 1 | 2 | 3; record: boolean; medal: Medal | null; date: string };

/** Newest-first recent rounds; `record` marks a round that beat every earlier round of its game, `medal` a new score step. */
export function recordTickets(rounds: RoundRecord[], n = 6): Ticket[] {
  const best = new Map<GameId, number>();
  const all: Ticket[] = [];
  for (const r of sorted(rounds)) {
    if (r.game === 'defense') continue;
    const before = best.get(r.game) ?? 0;
    // design loop 106: the medal step this round reached for the first time (a first round below bronze earns none)
    const was = before > 0 ? stepMedal(r.game, before) : null, now = stepMedal(r.game, r.score);
    const medal = now && (!was || MEDAL_ORDER.indexOf(now) > MEDAL_ORDER.indexOf(was)) ? now : null;
    all.push({ game: r.game, score: r.score, stars: resultStars(r.correct, r.total), record: r.score > before, medal, date: r.date });
    best.set(r.game, Math.max(before, r.score));
  }
  return all.slice(-n).reverse();
}

export type TrophySummary = { stars: number; plays: number; bestCombo: number; games: number; medals: Record<Medal, number> };

export function trophySummary(rounds: RoundRecord[], stats?: Partial<Record<GameId, { best: number }>>): TrophySummary {
  const mini = rounds.filter(r => r.game !== 'defense');
  const games = [...new Set(mini.map(r => r.game))];
  const medals: Record<Medal, number> = { bronze: 0, silver: 0, gold: 0, diamond: 0 };
  // saved bests outlive the last 100 rounds, so they win when given
  const counted = stats ? (Object.keys(stats) as GameId[]) : games;
  for (const g of counted) { const m = stats ? stepMedal(g, stats[g]?.best ?? 0) : gameMedal(rounds, g); if (m) medals[m]++; }
  return {
    stars: mini.reduce((s, r) => s + resultStars(r.correct, r.total), 0),
    plays: mini.length,
    bestCombo: mini.reduce((m, r) => Math.max(m, r.combo), 0),
    games: games.length,
    medals,
  };
}
