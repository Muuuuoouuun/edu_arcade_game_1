import assert from 'node:assert/strict';
import test from 'node:test';
import { createKingdom, latestStage, serializeKingdom } from '../rush/kingdom.ts';
import { frontierTitleTally, legionBest, legionNextGoal, modeCards, nextSortie, rushProgress, titleCardOrder } from './titleProgress.ts';
import { frontierTally, parseProgress } from '../games/frontier/progress.ts';

test('no save, a broken save or an untouched kingdom shows no continue card', () => {
  assert.equal(rushProgress(null), null);
  assert.equal(rushProgress('{oops'), null);
  assert.equal(rushProgress('{"version":2,"stars":[3]}'), null);
  assert.equal(rushProgress(serializeKingdom(createKingdom(0))), null);
});

test('reads the real save format and agrees with the engine on the furthest stage', () => {
  for (const stars of [[1], [3, 2], [3, 3, 1, 0, 2], [3, 3, 3, 3, 3, 3, 3, 3, 3, 3]]) {
    const k = { ...createKingdom(0), castle: 2, stars: [...stars, ...Array(10).fill(0)].slice(0, 10) };
    const p = rushProgress(serializeKingdom(k));
    assert.ok(p);
    assert.equal(p.stage, latestStage(k), `stars ${stars}`);
    assert.equal(p.stars, stars.reduce((a, b) => a + b, 0));
    assert.equal(p.castle, 2);
    assert.equal(p.maxStars, 30);
  }
});

test('legionBest mirrors the legion save clamp', () => {
  assert.equal(legionBest(null), 0);
  assert.equal(legionBest('abc'), 0);
  assert.equal(legionBest('42.9'), 42);
  assert.equal(legionBest('-5'), 0);
  assert.equal(legionBest('999999'), 100000);
});

test('mode cards: first visit shows no progress and marks legion new', () => {
  const cards = modeCards({ rush: null, cleared: 0, stageCount: 12, journey: false, legion: 0 });
  assert.deepEqual(cards.map(c => c.id), ['rush', 'camp', 'legion', 'frontier']);
  assert.equal(cards[0].progress, null);
  assert.equal(cards[1].name, '원정');
  assert.equal(cards[2].isNew, true);
  assert.equal(cards[2].label, '군단 방어, 새 모드');
  assert.deepEqual(cards[3].progress, { kind: 'tag', text: '연습' });
});

test('mode cards: saved progress becomes gauges and a medal with matching labels', () => {
  const cards = modeCards({ rush: { stage: 4, stars: 8, maxStars: 30, castle: 2 }, cleared: 3, stageCount: 12, journey: true, legion: 37 });
  assert.deepEqual(cards[0].progress, { kind: 'gauge', icon: 'star', value: 8, max: 30 });
  assert.equal(cards[0].label, '마을 수비, 별 8/30');
  assert.equal(cards[1].name, '원정');
  assert.equal(cards[1].label, '원정 이어가기, 구한 마을 3/12');
  assert.deepEqual(cards[1].progress, { kind: 'gauge', icon: 'pin', value: 3, max: 12 });
  assert.deepEqual(cards[2].progress, { kind: 'medal', value: 37, next: 40, fill: 0.7 });
  assert.equal(cards[2].label, '군단 방어, 최고 격퇴 37, 다음 목표 40');
  assert.equal(cards[2].isNew, false);
});

test('legion next goal is the next ten above the best', () => {
  assert.equal(legionNextGoal(0), null);
  assert.deepEqual(legionNextGoal(24), { next: 30, fill: 0.4 });
  assert.deepEqual(legionNextGoal(30), { next: 40, fill: 0 });
  assert.deepEqual(legionNextGoal(9.8), { next: 10, fill: 0.9 });
});

test('title frontier tally matches the frontier lobby count and turns the card into a ★ gauge once played', () => {
  const raw = JSON.stringify({ forest: { defense: { plays: 2, clears: 1 }, command: { plays: 3, clears: 0 } }, frost: { solo: { plays: 1, clears: 2 } }, bogus: { defense: { clears: 9 } } });
  const t = frontierTitleTally(raw);
  assert.deepEqual(t, { cleared: 2, total: 6, played: true });
  assert.equal(t.cleared, frontierTally(parseProgress(raw)).cleared);
  for (const bad of [null, '', '{', '[]', '{"forest":3}']) assert.deepEqual(frontierTitleTally(bad), { cleared: 0, total: 6, played: false });
  const played = modeCards({ rush: null, cleared: 0, stageCount: 12, journey: false, legion: 0, frontier: t })[3];
  assert.deepEqual(played.progress, { kind: 'gauge', icon: 'star', value: 2, max: 6 });
  assert.equal(played.tag, '연습');
  assert.equal(played.label, '전술 훈련, 연습 모드 보상 없음, 돌파 2/6');
  const fresh = modeCards({ rush: null, cleared: 0, stageCount: 12, journey: false, legion: 0, frontier: frontierTitleTally(null) })[3];
  assert.deepEqual(fresh.progress, { kind: 'tag', text: '연습' });
});

test('next sortie: the played mode closest to its goal gets the bubble and 출격', () => {
  const fr = (cleared: number, played = true) => ({ cleared, total: 6, played });
  assert.deepEqual(nextSortie(24, fr(1)), { mode: 'legion', text: '군단 30까지 6!', short: '30까지 6!' });
  assert.deepEqual(nextSortie(20, fr(3)), { mode: 'frontier', text: '전장 ★ 4/6 도전!', short: '★ 4/6 도전!' });
  assert.equal(nextSortie(25, fr(3))?.mode, 'legion', 'a tie goes to legion');
  assert.equal(nextSortie(0, fr(0))?.text, '전장 ★ 1/6 도전!');
  assert.equal(nextSortie(37, fr(6))?.text, '군단 40까지 3!', 'an all-cleared frontier has no goal left');
  assert.equal(nextSortie(0, fr(0, false)), null);
  assert.equal(nextSortie(0, fr(6)), null);
});

test('title card order: the sortie card leads, the rest keep their order', () => {
  const cards = modeCards({ rush: null, cleared: 0, stageCount: 12, journey: false, legion: 24 });
  assert.deepEqual(titleCardOrder(cards, 'legion').map(c => c.id), ['legion', 'rush', 'camp', 'frontier']);
  assert.deepEqual(titleCardOrder(cards, 'frontier').map(c => c.id), ['frontier', 'rush', 'camp', 'legion']);
  assert.deepEqual(titleCardOrder(cards, 'rush').map(c => c.id), ['rush', 'camp', 'legion', 'frontier']);
  assert.deepEqual(titleCardOrder(cards, null).map(c => c.id), ['rush', 'camp', 'legion', 'frontier']);
  assert.equal(titleCardOrder(cards, null), cards);
  assert.equal(titleCardOrder(cards, 'legion').length, 4);
});

test('title cards v5 (design loop 196): in portrait 출격! sits at the nameplate end on every featured card', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../arcana-shell.css', import.meta.url), 'utf8');
  const portrait = css.slice(css.indexOf('@media(max-width:700px) and (orientation:portrait){\n  .has-sortie'));
  const block = portrait.slice(0, portrait.indexOf('\n}'));
  assert.match(block, /\.is-sortie \.ah-start\{left:auto;right:10px;bottom:10px;/, 'right end of the plate');
  assert.match(block, /\.is-sortie \.ah-plate\{justify-content:flex-start;height:46px;padding:0 124px 0 16px\}/, 'the plate leaves room for it');
  assert.doesNotMatch(block, /ah-card-frontier\.is-sortie \.ah-start/, 'no per-card exception');
});
