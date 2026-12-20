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

test('title cards v6 (design loop 260): big screens scale the picker in steps, phones stay at 1, the wordmark gets a backdrop', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../arcana-shell.css', import.meta.url), 'utf8');
  const block = (q: string) => { const i = css.indexOf(q); assert.ok(i >= 0, q); return css.slice(i, css.indexOf('}', css.indexOf('{', i + q.length) + 1) + 1); };
  assert.match(block('@media(min-width:1400px) and (min-height:860px)'), /--z:1\.2/);
  assert.match(block('@media(min-width:1800px) and (min-height:1000px)'), /--z:1\.4/);
  const desk = css.slice(css.indexOf('@media(min-width:1000px) and (min-height:600px){'), css.indexOf('@media(min-width:1400px) and (min-height:860px)'));
  assert.match(desk, /\.arcana-mode-picker\{zoom:var\(--z\)\}/);
  assert.match(desk, /minmax\(380px,calc\(540px \* var\(--z\)\)\)/, 'the column grows with the cards');
  assert.match(desk, /grid-template-columns:1fr minmax/, 'plain 1fr keeps the brand column at least as wide as the ARCANA wordmark (minmax(0,1fr) let it run into the cards at 1024)');
  assert.match(desk, /\.arcana-title-brand::before\{[^}]*radial-gradient/);
  // phone blocks never set --z, so landscape / portrait phones keep 1
  for (const q of ['@media(max-width:700px) and (orientation:portrait)', '@media(max-height:540px) and (orientation:landscape)'])
    for (let i = css.indexOf(q); i >= 0; i = css.indexOf(q, i + 1)) { const end = css.indexOf('\n@media', i + 1); assert.doesNotMatch(css.slice(i, end < 0 ? undefined : end), /--z:/, q); }
});

test('title cards v7 (design loop 375 · 376): small landscape phones let both columns shrink so the 4th card and the gear stay on screen', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../arcana-shell.css', import.meta.url), 'utf8');
  const q = '@media(max-height:540px) and (orientation:landscape) and (max-width:760px){';
  const at = css.indexOf(q);
  assert.ok(at > 0, 'narrow short-landscape rule exists');
  const line = css.slice(at, css.indexOf('\n', at));
  assert.match(line, /grid-template-columns:minmax\(0,1fr\) minmax\(0,1\.6fr\)/, 'no 220px + 360px floor (that summed to 652px and pushed cards off a 568 screen)');
  assert.match(line, /\.arcana-wordmark\{font-size:clamp\(36px,7vw,52px\)\}/);
  assert.match(line, /\.ah-plate,\.is-first \.ah-plate\{font-size:15px;padding-inline:3px\}/, 'plate names fit at 667 · 740');
  assert.ok(at > css.indexOf('.ah-plate{height:34px;font-size:17px}'), 'comes after the short-landscape plate size so it wins');
  assert.ok(at > css.indexOf('@media(max-height:540px) and (orientation:landscape){.arcana-title-content:has(.arcana-mode-picker){grid-template-columns:minmax(220px,1fr)'), 'and after the wider landscape columns');
  assert.ok(css.includes('@media(max-height:540px) and (orientation:landscape) and (max-width:620px){.ah-plate,.is-first .ah-plate{font-size:13px;letter-spacing:-.5px;padding-inline:1px}}'), '568 wide: 13px');
  assert.doesNotMatch(line, /--z/, 'phones keep zoom 1');
});

test('title settings dialog v2 (design loop 415 · 416): short landscape phones lay it out in two columns so 돌아가기 never clips', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../arcana-shell.css', import.meta.url), 'utf8');
  const q = '@media (orientation:landscape) and (max-height:400px){.arcana-settings-dialog{';
  const at = css.indexOf(q);
  assert.ok(at > 0, 'short-landscape settings rule exists');
  const line = css.slice(at, css.indexOf('\n', at));
  assert.match(line, /grid-template-columns:minmax\(0,1fr\) 150px/);
  assert.match(line, /grid-template-areas:"eye eye" "h h" "row row" "note done"/, 'note left, done right under the sound switch');
  assert.match(line, /\.arcana-settings-done\{grid-area:done;align-self:end;margin-top:0;min-height:52px;font-size:20px\}/);
  assert.match(line, /\.arcana-settings-dialog h2\{grid-area:h;font-size:26px\}/);
  assert.ok(at > css.indexOf('.arcana-settings-dialog{padding:22px}.arcana-settings-world{display:none}'), 'comes after the ≤540 landscape rule (that one still hides the world card)');
  assert.ok(at > css.indexOf('.arcana-settings-done{margin-top:25px;min-height:52px'), 'and after the base done button');
});
