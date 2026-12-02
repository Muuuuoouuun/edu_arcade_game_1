import assert from 'node:assert/strict';
import test from 'node:test';
import { bestLabel, continueGames, playedWhen } from './continue.ts';
import type { GameStats, RoundRecord } from './storage.ts';

const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h).toISOString();
const round = (game: RoundRecord['game'], date: string, score: number): RoundRecord => ({ game, date, score, correct: 0, total: 0, combo: 0 });
const now = new Date(2026, 11, 2, 9).getTime();

test('played-when follows calendar days, not 24-hour windows', () => {
  assert.equal(playedWhen(at(2026, 12, 2, 1), now), '오늘');
  assert.equal(playedWhen(at(2026, 12, 1, 23), now), '어제', 'late last night is yesterday even though < 24 h ago');
  assert.equal(playedWhen(at(2026, 11, 29), now), '3일 전');
  assert.equal(playedWhen(at(2026, 12, 3), now), '오늘', 'a clock skewed into the future never reads as negative days');
});

test('continue row: newest round of each game, newest first, without 수비대', () => {
  const rounds = [
    round('math', at(2026, 11, 28), 10),
    round('word', at(2026, 12, 1), 14),
    round('math', at(2026, 11, 30), 22),
    round('defense', at(2026, 12, 2, 8), 900),
    round('memory', at(2026, 11, 29), 8),
    round('race', at(2026, 11, 20), 3),
    { ...round('quiz', 'not a date', 5) },
  ];
  assert.deepEqual(continueGames(rounds, now), [
    { game: 'word', when: '어제', score: 14 },
    { game: 'math', when: '2일 전', score: 22 },
    { game: 'memory', when: '3일 전', score: 8 },
  ]);
  assert.deepEqual(continueGames([], now), []);
  assert.equal(continueGames(rounds, now, 5).length, 4);
});

test('card label: best score once played, an invitation before', () => {
  const stats = { math: { best: 1250, plays: 3 }, word: { best: 0, plays: 0 }, memory: { best: 0, plays: 2 } } as unknown as GameStats;
  assert.equal(bestLabel(stats, 'math'), '최고 1,250점');
  assert.equal(bestLabel(stats, 'word'), '첫 판 도전');
  assert.equal(bestLabel(stats, 'memory'), '최고 0점');
});
