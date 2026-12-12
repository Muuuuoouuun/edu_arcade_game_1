import assert from 'node:assert/strict';
import test from 'node:test';
import { nextStarHint, pickOffer, quizPick, quizTopicStats, rouletteSteps, starCollection } from './quizTopics.ts';
import type { RoundRecord } from './storage.ts';

const q = (quizMode: RoundRecord['quizMode'], score: number, correct: number, total: number): RoundRecord => ({ game: 'quiz', quizMode, score, correct, total, combo: 1, date: '2026-12-01T09:00:00.000Z' });

test('quiz topic picker v2: per-topic stars, owl pick and roulette path', () => {
  const rounds = [q('flags', 900, 11, 14), q('flags', 400, 4, 4), q('mixed', 600, 7, 12), q('korean-history', 300, 4, 10), q(undefined, 2000, 9, 9), { ...q('flags', 5000, 9, 9), game: 'math' as const }];
  const s = quizTopicStats(rounds);
  assert.deepEqual(s.flags, { plays: 2, best: 900, stars: 3 });
  assert.deepEqual(s.mixed, { plays: 1, best: 600, stars: 1 });
  assert.deepEqual(s['korean-history'], { plays: 1, best: 300, stars: 1 });
  assert.deepEqual(s['world-history'], { plays: 0, best: 0, stars: 0 });

  assert.deepEqual(quizPick(s), { mode: 'world-history', lead: '처음 보는 ', label: '세계사', tail: ' 어때?' });
  assert.deepEqual(quizPick(quizTopicStats([])), { mode: 'mixed', lead: '처음이면 ', label: '모두 섞기', tail: '부터!' });
  const all = [...rounds, q('world-history', 500, 9, 10), q('idioms', 200, 9, 9)];
  // mixed and korean-history both have one star; the lower best (한국사 300) wins.
  assert.equal(quizPick(quizTopicStats(all))?.mode, 'korean-history');
  assert.equal(quizPick(quizTopicStats(all))?.tail, ' ★ 하나 더!');
  const perfect = (['mixed', 'flags', 'korean-history', 'world-history', 'idioms'] as const).map(m => q(m, 100, 5, 5));
  assert.equal(quizPick(quizTopicStats(perfect)), null);

  const path = rouletteSteps(2, 5);
  assert.equal(path.length, 13);
  assert.equal(path.at(-1)!.at, 2);
  assert.deepEqual(path.slice(0, 6).map(p => p.at), [0, 1, 2, 3, 4, 0]);
  assert.ok(path.every((p, i) => i === 0 || p.wait >= path[i - 1].wait), 'the light slows down');
  const total = path.reduce((t, p) => t + p.wait, 0);
  assert.ok(total > 700 && total < 1500, `about a second (${total}ms)`);
  assert.deepEqual(rouletteSteps(5, 5), []);
});

test('star shelf and next-star hint on the topic picker (design loop 174)', () => {
  const stats = quizTopicStats([q('mixed', 1450, 11, 14), q('flags', 1880, 14, 15), q('korean-history', 620, 5, 11), q('idioms', 900, 9, 9)]);
  assert.deepEqual(starCollection(stats), { got: 2 + 2 + 1 + 3, max: 15 });
  assert.deepEqual(starCollection(quizTopicStats([])), { got: 0, max: 15 });
  assert.deepEqual(nextStarHint(stats.flags), { text: '다 맞히기', done: false });
  assert.deepEqual(nextStarHint(stats['korean-history']), { text: '3개 중 2개', done: false });
  assert.deepEqual(nextStarHint(stats.idioms), { text: '★ 완성!', done: true });
  assert.equal(nextStarHint(stats['world-history']), null, 'never played: the card keeps its question count');
  assert.deepEqual(nextStarHint({ plays: 1, best: 0, stars: 0 }), { text: '3개 중 1개', done: false });
});

test('owl bubble picks (design loop 242): ‘고르기 ›’ offers the suggested topic until it is the chosen one', () => {
  const s = quizTopicStats([q('flags', 900, 11, 14), q('mixed', 600, 7, 12)]);
  const pick = quizPick(s)!;
  assert.equal(pick.mode, 'korean-history');
  const offer = pickOffer(pick, 'mixed')!;
  assert.equal(offer.mode, pick.mode, 'the button picks exactly what the bubble says');
  assert.equal(offer.action, '고르기 ›');
  assert.equal(offer.aria, '처음 보는 한국사 어때? 부엉이 추천 한국사 고르기');
  assert.equal(pickOffer(pick, 'korean-history'), null, 'already chosen: plain words');
  assert.equal(pickOffer(null, 'mixed'), null, 'no suggestion');
  assert.equal(pickOffer(quizPick(quizTopicStats([]))!, 'mixed'), null, 'first visit: 모두 섞기 is the pick and the default');
});
