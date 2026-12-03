import assert from 'node:assert/strict';
import test from 'node:test';
import { gameMedal, recentTrend, recordTickets, trophySummary } from './trophyRoom.ts';
import { starTotal } from './hubLobby.ts';
import type { RoundRecord } from './storage.ts';

const r = (game: RoundRecord['game'], score: number, correct: number, day: number, combo = 2, total = 9): RoundRecord => ({ game, score, correct, total, combo, date: new Date(Date.UTC(2026, 10, day, 12)).toISOString() });

test('the medal follows the best-scoring round, not the latest', () => {
  const rounds = [r('math', 900, 9, 1), r('math', 400, 3, 2), r('word', 300, 3, 3), r('quiz', 0, 0, 4), r('defense', 5000, 9, 5)];
  assert.equal(gameMedal(rounds, 'math'), 'gold');
  assert.equal(gameMedal(rounds, 'word'), 'bronze');
  assert.equal(gameMedal(rounds, 'quiz'), null);
  assert.equal(gameMedal(rounds, 'memory'), null);
  assert.equal(gameMedal(rounds, 'defense'), null);
  // equal best scores: the round with more stars wins
  assert.equal(gameMedal([r('race', 500, 3, 1), r('race', 500, 6, 2)], 'race'), 'silver');
});

test('recentTrend keeps the last five in time order, scaled to their top', () => {
  const rounds = [7, 1, 3, 2, 6, 4, 5].map(d => r('math', d * 100, 5, d));
  assert.deepEqual(recentTrend(rounds, 'math'), [3, 4, 5, 6, 7].map(n => n / 7));
  assert.deepEqual(recentTrend(rounds, 'word'), []);
  assert.deepEqual(recentTrend([r('math', 0, 0, 1)], 'math'), [0]);
});

test('tickets are newest first and mark rounds that set a record at the time', () => {
  const rounds = [r('math', 300, 3, 1), r('math', 200, 6, 2), r('math', 500, 9, 3), r('defense', 1, 1, 4), r('word', 100, 0, 5)];
  const t = recordTickets(rounds, 4);
  assert.deepEqual(t.map(x => [x.game, x.score, x.stars, x.record]), [['word', 100, 0, true], ['math', 500, 3, true], ['math', 200, 2, false], ['math', 300, 1, true]]);
});

test('summary matches the hub star total and counts medals per game', () => {
  const rounds = [r('math', 900, 9, 1, 7), r('word', 300, 3, 2), r('memory', 800, 6, 3, 4), r('defense', 10, 9, 4, 30)];
  const s = trophySummary(rounds);
  assert.equal(s.stars, starTotal(rounds));
  assert.deepEqual(s, { stars: 6, plays: 3, bestCombo: 7, games: 3, medals: { gold: 1, silver: 1, bronze: 1 } });
  assert.deepEqual(trophySummary([]), { stars: 0, plays: 0, bestCombo: 0, games: 0, medals: { gold: 0, silver: 0, bronze: 0 } });
});
