import assert from 'node:assert/strict';
import test from 'node:test';
import { DAILY_GAMES, dailyChallenge, dailyGoal, dailyLadder, dailyReach, dailyRotation, hubCards, medalShelf, starTotal, stepText } from './hubLobby.ts';
import type { GameStats, RoundRecord } from './storage.ts';

const empty = (): GameStats => ({ math: { best: 0, plays: 0 }, word: { best: 0, plays: 0 }, memory: { best: 0, plays: 0 }, quiz: { best: 0, plays: 0 }, race: { best: 0, plays: 0 }, defense: { best: 0, plays: 0 } });
const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h).getTime();
const round = (game: RoundRecord['game'], score: number, time: number, correct = 5, total = 10): RoundRecord => ({ game, score, correct, total, combo: 1, date: new Date(time).toISOString() });

test('dailyGoal sits a little under the best on a friendly step', () => {
  assert.equal(dailyGoal(0), 0);
  assert.equal(dailyGoal(37), 40);
  assert.equal(dailyGoal(780), 750);
  assert.equal(dailyGoal(1240), 1200);
  assert.equal(dailyGoal(5), 10);
});

test('a new player always gets 숫자 팡팡 with a finish-the-round goal', () => {
  const c = dailyChallenge(at(2026, 12, 3), empty(), []);
  assert.deepEqual(c, { game: 'math', goal: 0, today: 0, fill: 0, done: false, first: true, newPlayer: true });
});

test('the game is stable through the day and rotates through every daily game', () => {
  const stats = empty(); stats.math = { best: 100, plays: 1 };
  const old = [round('math', 100, at(2026, 11, 1))];
  assert.equal(dailyChallenge(at(2026, 12, 3, 0), stats, old).game, dailyChallenge(at(2026, 12, 3, 23), stats, old).game);
  const seen = new Set(Array.from({ length: DAILY_GAMES.length }, (_, i) => dailyChallenge(at(2026, 12, 3 + i), stats, old).game));
  assert.equal(seen.size, DAILY_GAMES.length);
  assert.ok(!seen.has('defense'));
});

test('progress uses today’s best and the goal comes from the best before today', () => {
  const stats = empty();
  for (const id of DAILY_GAMES) stats[id] = { best: 800, plays: 3 };
  const now = at(2026, 12, 3);
  const game = dailyChallenge(now, stats, []).game;
  const rounds = [round(game, 800, at(2026, 11, 20)), round(game, 300, now - 3_600_000), round(game, 500, now - 60_000), round(game, 700, at(2026, 12, 2))];
  const c = dailyChallenge(now, stats, rounds);
  assert.equal(c.goal, 750);
  assert.equal(c.today, 500);
  assert.equal(c.done, false);
  assert.ok(Math.abs(c.fill - 500 / 750) < 1e-9);
  // Beating the record today keeps the same goal and marks it done.
  const beat = [...rounds, round(game, 1000, now)];
  const after = { ...stats, [game]: { best: 1000, plays: 4 } };
  const d = dailyChallenge(now, after, beat);
  assert.equal(d.goal, 750);
  assert.equal(d.done, true);
  assert.equal(d.fill, 1);
});

test('a game tried for the first time today keeps the finish goal, already done', () => {
  const stats = empty(); stats.math = { best: 50, plays: 1 };
  const now = at(2026, 12, 3);
  const game = dailyChallenge(now, stats, [round('math', 50, at(2026, 11, 1))]).game;
  const s2 = { ...stats, [game]: { best: 120, plays: 1 } };
  const rs = [round('math', 50, at(2026, 11, 1)), round(game, 120, now)];
  const c = dailyChallenge(now, game === 'math' ? { ...s2, math: { best: 120, plays: 2 } } : s2, rs);
  if (game !== 'math') assert.deepEqual([c.first, c.done, c.goal], [true, true, 0]);
});

test('starTotal adds result-stage stars and skips 수비대', () => {
  const t = at(2026, 12, 3);
  assert.equal(starTotal([round('math', 1, t, 10, 10), round('quiz', 1, t, 7, 10), round('word', 1, t, 0, 10), round('defense', 1, t, 10, 10)]), 5);
  assert.equal(starTotal([]), 0);
});

test('hub cards show the score-step medal, the next step and flag the nearest played medal', () => {
  const st = empty();
  st.math = { best: 3293, plays: 2 }; st.word = { best: 1620, plays: 1 }; st.memory = { best: 900, plays: 1 }; st.race = { best: 4200, plays: 3 };
  const cards = hubCards(st, ['math', 'word', 'memory', 'quiz', 'race', 'defense']);
  const by = Object.fromEntries(cards.map(c => [c.game, c]));
  assert.equal(by.math.medal, 'gold'); assert.equal(by.math.step?.next, 'diamond'); assert.equal(by.math.step?.toNext, 1707);
  assert.equal(by.word.medal, 'silver'); assert.equal(by.word.step?.toNext, 1380);
  assert.equal(by.memory.medal, 'bronze'); assert.equal(by.memory.step?.next, 'silver'); assert.equal(by.memory.step?.fill, 0.5);
  assert.deepEqual(cards.filter(c => c.hot).map(c => c.game), ['memory']);
  // never played: no medal, first step is the goal, never flagged
  assert.equal(by.quiz.played, false); assert.equal(by.quiz.medal, null); assert.equal(by.quiz.step?.next, 'bronze'); assert.equal(by.quiz.step?.nextAt, 400); assert.equal(by.quiz.hot, false);
  // games without steps keep only their best
  assert.equal(by.race.medal, null); assert.equal(by.race.step, null); assert.equal(by.race.maxed, false); assert.equal(by.defense.step, null);
});

test('hub cards: a new player has no flag, a maxed game has no next step', () => {
  assert.equal(hubCards(empty(), ['math', 'word']).some(c => c.hot), false);
  const st = empty(); st.math = { best: 5200, plays: 4 }; st.word = { best: 100, plays: 1 };
  const [math, word] = hubCards(st, ['math', 'word']);
  assert.equal(math.medal, 'diamond'); assert.equal(math.step, null); assert.equal(math.maxed, true); assert.equal(math.hot, false);
  assert.equal(word.medal, null); assert.equal(word.step?.next, 'bronze'); assert.equal(word.step?.toNext, 400); assert.equal(word.hot, true);
});

test('medal shelf: one coin per stepped game, steps reached out of 4 each', () => {
  const st = empty();
  st.math = { best: 3293, plays: 7 }; st.word = { best: 1620, plays: 4 }; st.memory = { best: 900, plays: 2 }; st.race = { best: 2210, plays: 2 };
  const shelf = medalShelf(hubCards(st, ['math', 'word', 'memory', 'quiz', 'race', 'defense']));
  assert.deepEqual(shelf, { medals: ['gold', 'silver', 'bronze', null], earned: 6, total: 16 });
  assert.deepEqual(medalShelf(hubCards(empty(), ['math', 'race'])), { medals: [null], earned: 0, total: 4 });
});

test('daily rotation: tomorrow is the game the next day\'s challenge will pick, today passes through', () => {
  const stats = empty(); stats.math = { best: 100, plays: 1 };
  const old = [round('math', 100, at(2026, 11, 1))];
  for (let i = 0; i < DAILY_GAMES.length + 1; i++) {
    const now = at(2026, 12, 3 + i), today = dailyChallenge(now, stats, old).game;
    const r = dailyRotation(now, today);
    assert.equal(r.today, today);
    assert.equal(r.tomorrow, dailyChallenge(at(2026, 12, 4 + i), stats, old).game, 'same calendar as the challenge');
    assert.notEqual(r.tomorrow, r.today);
    assert.deepEqual(r.order, DAILY_GAMES);
  }
  assert.ok(!dailyRotation(at(2026, 12, 3), 'math').order.includes('defense'));
});

test('daily ladder: the bar runs on to the next medal above the star goal (design loop 178)', () => {
  const day = { game: 'memory' as const, goal: 850, today: 0, fill: 0, done: false, first: false, newPlayer: false };
  const l = dailyLadder(day, 900)!;
  assert.equal(l.medal, 'silver');
  assert.equal(l.at, 1200);
  assert.ok(Math.abs(l.star - 850 / 1200) < 1e-9);
  assert.equal(l.fill, 0);
  assert.equal(dailyLadder({ ...day, today: 600, fill: 600 / 850 }, 900)!.fill, 0.5, "today's best fills toward the medal");
  assert.equal(dailyLadder({ ...day, today: 1300, fill: 1, done: true }, 1300)!.medal, 'gold', 'a medal won today moves the end to the next one');
  assert.equal(dailyLadder({ ...day, game: 'math', goal: 3000 }, 3293)!.medal, 'diamond');
  assert.equal(dailyLadder({ ...day, game: 'math', goal: 4700 }, 5200), null, 'every medal won: the bar ends at the ★');
  assert.equal(dailyLadder({ ...day, game: 'race', goal: 2000 }, 2210), null, 'science kart has no medals');
  assert.equal(dailyLadder({ ...day, goal: 0, first: true }, 0), null, 'first round: no bar at all');
});

test('daily reach (design loop 246): with no ladder and a best past the goal, the bar ends at the best', () => {
  const kart = { game: 'race' as const, goal: 2000, today: 0, fill: 0, done: false, first: false, newPlayer: false };
  assert.equal(dailyLadder(kart, 2210), null, 'kart: no medal ladder');
  const r = dailyReach(kart, 2210)!;
  assert.equal(r.best, 2210);
  assert.equal(r.star, 0.8, '★ at goal/best (0.905), kept clear of the 🏆 coin');
  assert.ok(Math.abs(dailyReach({ ...kart, goal: 1000 }, 2210)!.star - 1000 / 2210) < 1e-9, 'far below the best: at goal/best');
  assert.equal(r.fill, 0);
  assert.ok(Math.abs(dailyReach({ ...kart, today: 1105 }, 2210)!.fill - 0.5) < 1e-9, "today's best fills toward the best");
  assert.equal(dailyReach({ ...kart, today: 2300, done: true }, 2300)!.fill, 1);
  assert.equal(dailyReach(kart, 2000), null, 'a best only at the goal: the bar ends at the ★ as before');
  assert.equal(dailyReach(kart, 1500), null);
  assert.equal(dailyReach({ ...kart, goal: 0, first: true }, 2210), null, 'first round');
});

test('hub card step line names the next medal in words', () => {
  assert.equal(stepText('diamond', 1707), '다이아까지 1,707');
  assert.equal(stepText('gold', 520), '금까지 520');
  assert.equal(stepText('silver', 300.2), '은까지 301', 'rounds up so the line never promises less than needed');
  assert.equal(stepText('bronze', -5), '동까지 0');
});
