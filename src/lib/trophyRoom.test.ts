import assert from 'node:assert/strict';
import test from 'node:test';
import { gameMedal, nearestMedal, nearestMedals, questRanks, pipProgress, plaqueStep, recentTrend, recordTickets, stepMedal, trophySummary } from './trophyRoom.ts';
import { starTotal } from './hubLobby.ts';
import type { RoundRecord } from './storage.ts';

const r = (game: RoundRecord['game'], score: number, correct: number, day: number, combo = 2, total = 9): RoundRecord => ({ game, score, correct, total, combo, date: new Date(Date.UTC(2026, 10, day, 12)).toISOString() });

test('the medal is the score step of the best round, the same steps the result stage shows', () => {
  const rounds = [r('math', 1600, 9, 1), r('math', 400, 3, 2), r('word', 300, 3, 3), r('quiz', 0, 0, 4), r('defense', 5000, 9, 5)];
  assert.equal(gameMedal(rounds, 'math'), 'silver');
  assert.equal(gameMedal(rounds, 'word'), null);
  assert.equal(gameMedal(rounds, 'quiz'), null);
  assert.equal(gameMedal(rounds, 'defense'), null);
  assert.equal(gameMedal([r('race', 9000, 6, 2)], 'race'), null);
  assert.deepEqual([499, 500, 1500, 3000, 5000].map(n => stepMedal('math', n)), [null, 'bronze', 'silver', 'gold', 'diamond']);
  assert.equal(stepMedal('memory', 900), 'bronze');
});

test('plaque: next step, points to go and progress inside the step', () => {
  assert.deepEqual(plaqueStep('math', 3293), { medal: 'gold', next: 'diamond', nextAt: 5000, toNext: 1707, fill: 293 / 2000 });
  assert.deepEqual(plaqueStep('quiz', 0), { medal: null, next: 'bronze', nextAt: 400, toNext: 400, fill: 0 });
  assert.deepEqual(plaqueStep('math', 5210), { medal: 'diamond', next: null, nextAt: 0, toNext: 0, fill: 1 });
  assert.equal(plaqueStep('race', 900), null);
});

test('nearest medal: smallest share of its step left, played games first, none when all done', () => {
  const games = ['math', 'word', 'memory', 'quiz', 'race'] as const;
  const stats = { math: { best: 3293, plays: 6 }, word: { best: 1620, plays: 4 }, memory: { best: 900, plays: 2 }, quiz: { best: 0, plays: 0 }, race: { best: 9000, plays: 1 } };
  assert.deepEqual(nearestMedal(stats, [...games]), { game: 'memory', next: 'silver', toNext: 300 });
  const fresh = { math: { best: 0, plays: 0 }, word: { best: 0, plays: 0 } };
  assert.deepEqual(nearestMedal(fresh, ['math', 'word']), { game: 'math', next: 'bronze', toNext: 500 });
  assert.equal(nearestMedal({ math: { best: 6000, plays: 1 } }, ['math', 'race']), null);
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
  assert.deepEqual(s, { stars: 6, plays: 3, bestCombo: 7, games: 3, medals: { bronze: 2, silver: 0, gold: 0, diamond: 0 } });
  assert.deepEqual(trophySummary([]), { stars: 0, plays: 0, bestCombo: 0, games: 0, medals: { bronze: 0, silver: 0, gold: 0, diamond: 0 } });
  // saved bests win over the (capped) round list
  assert.deepEqual(trophySummary(rounds, { math: { best: 3293 }, word: { best: 1620 }, memory: { best: 900 }, defense: { best: 99999 } }).medals, { bronze: 1, silver: 1, gold: 1, diamond: 0 });
});

test('medal quests (도전 보드): up to three goals, closest share first, played first on ties; pip progress', () => {
  const games = ['math', 'word', 'memory', 'quiz', 'race'] as const;
  const stats = { math: { best: 3293, plays: 6 }, word: { best: 1620, plays: 4 }, memory: { best: 900, plays: 2 }, quiz: { best: 1450, plays: 3 }, race: { best: 2210, plays: 2 } };
  const q = nearestMedals(stats, [...games]);
  assert.deepEqual(q.map(x => [x.game, x.next, x.toNext]), [['memory', 'silver', 300], ['quiz', 'gold', 950], ['math', 'diamond', 1707]]);
  assert.deepEqual(q[0], { game: 'memory', next: 'silver', toNext: 300, best: 900, nextAt: 1200, fill: 0.5 });
  assert.deepEqual(nearestMedal(stats, [...games]), { game: 'memory', next: 'silver', toNext: 300 }, 'the single nearest medal is the first quest');
  assert.equal(nearestMedals(stats, [...games], 10).length, 4, 'race has no steps');
  assert.deepEqual(nearestMedals({ math: { best: 6000, plays: 1 } }, ['math', 'race']), []);

  assert.equal(pipProgress(plaqueStep('math', 0)!), 0);
  assert.equal(pipProgress(plaqueStep('math', 500)!), 0, 'bronze sits on the first pip');
  assert.equal(pipProgress(plaqueStep('math', 2250)!), 1.5 / 3);
  assert.equal(pipProgress(plaqueStep('math', 9000)!), 1);
});

test('tickets carry the medal step a round reached for the first time', () => {
  const rounds = [r('math', 300, 3, 1), r('math', 600, 6, 2), r('math', 550, 9, 3), r('math', 1600, 9, 4), r('race', 2000, 9, 5), r('word', 700, 5, 6)];
  const t = recordTickets(rounds, 6);
  assert.deepEqual(t.map(x => [x.game, x.score, x.record, x.medal]), [['word', 700, true, 'bronze'], ['race', 2000, true, null], ['math', 1600, true, 'silver'], ['math', 550, false, null], ['math', 600, true, 'bronze'], ['math', 300, true, null]]);
});

test('questRanks numbers the 도전 board in order and skips games off it (213 · 214)', () => {
  const games = ['math', 'word', 'memory', 'quiz', 'race'] as const;
  const stats = { math: { best: 3293, plays: 3 }, word: { best: 1620, plays: 1 }, memory: { best: 900, plays: 1 }, quiz: { best: 1450, plays: 1 }, race: { best: 2210, plays: 1 } };
  const q = nearestMedals(stats, [...games], 3);
  const r = questRanks(q);
  assert.deepEqual(q.map(x => r[x.game]), [1, 2, 3]);
  assert.equal(Object.keys(r).length, 3);
  assert.equal(r.race, undefined, 'kart has no medal steps, so no badge');
  assert.deepEqual(questRanks([]), {});
});

test('records cards name the next medal in the hub\'s words on a wide screen (design loop 313 · 314)', async () => {
  const { stepText } = await import('./hubLobby.ts');
  const { readFileSync } = await import('node:fs');
  assert.equal(stepText('diamond', 1707), '다이아까지 1,707');
  assert.equal(stepText('silver', 299.2), '은까지 300', 'rounds up like the hub');
  const tsx = readFileSync(new URL('../components/Records.tsx', import.meta.url), 'utf8');
  const lobby = readFileSync(new URL('../components/Lobby.tsx', import.meta.url), 'utf8');
  assert.ok(tsx.includes('stepText(plaque.next, plaque.toNext)'), 'records use the same words');
  assert.ok(lobby.includes('stepText(st.next, st.toNext)'), 'as the hub cards');
  assert.ok(tsx.includes("{plaque.next ? <em className=\"tr-step-pill\">"), 'no pill at the top step');
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  const block = css.slice(css.indexOf('Design loop 313 · 314'));
  assert.ok(block.includes('.tr-step-pill{display:none}'), 'phones keep the short line');
  assert.match(block, /@media \(min-width:900px\) and \(min-height:620px\)/);
  assert.ok(block.includes('.tr-plaque.has-step:not(.is-max) .tr-plaque-row small{display:none}'), 'the top step keeps 최고 단계!');
  const big = block.slice(block.indexOf('@media (min-width:1200px) and (min-height:760px)'));
  assert.ok(big.includes('.tr-pip{width:22px;height:22px') && big.includes('.tr-plaque.has-step{height:58px}'), 'the bigger ladder waits for a tall desktop');
});

test('design loop 357 · 358: phone records plaques are two lines with a next-medal mark pill; wide screens keep the worded pill', async () => {
  const { readFileSync } = await import('node:fs');
  const tsx = readFileSync(new URL('../components/Records.tsx', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  assert.match(tsx, /<span className="tr-step-mini"><i className=\{`tr-medal tr-\$\{plaque\.next\}`\}>\{MEDAL_MARK\[plaque\.next\]\}<\/i>\{n\(plaque\.toNext\)\}<\/span>/);
  const block = css.slice(css.indexOf('Design loop 357 · 358'));
  assert.match(block, /^[^]*?\.tr-step-mini\{display:none\}/);
  const media = block.slice(block.indexOf('@media not ((min-width:900px) and (min-height:620px)){'), block.indexOf('\n}\n'));
  assert.match(media, /\.tr-plaque\.has-step:not\(\.is-max\)\{height:58px;bottom:40px/);
  assert.match(media, /\.tr-plaque\.has-step:not\(\.is-max\) \.tr-plaque-row small\{display:none\}/);
  assert.match(media, /\.tr-step-mini\{align-self:center;display:inline-flex/);
  // the top medal plaque ('최고 단계!') keeps its one line
  assert.ok(!/\.tr-plaque\.is-max[^{]*\{[^}]*height:58px/.test(media));
});

test('records fit short landscape phones (design loop 409 · 410): quests shrink inside the trophy stage, 568 shelf cards drop the 180px floor', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  const land = css.indexOf('@media (orientation:landscape) and (max-height:400px){main .tr-stage .tr-big{font-size:26px}');
  assert.ok(land > 0, 'short-landscape quest rule exists');
  const block = css.slice(land, css.indexOf('\n', land));
  for (const r of ['main .tr-stage .tr-quest{height:35px}', 'main .tr-stage .tr-quest .tr-quest-art{width:26px;height:26px}', 'main .tr-stage .tr-quest-text b{letter-spacing:-.4px;line-height:1}', 'main .tr-stage .tr-quest-bar{height:4px;margin-top:2px}']) assert.ok(block.includes(r), r);
  const shelf = css.indexOf('@media (orientation:landscape) and (max-height:340px){main .tr-shelf .tr-ped{min-height:0}}');
  assert.ok(shelf > land, '568 shelf rule follows');
  for (const base of ['.tr-ped{position:relative;display:block;width:100%;height:100%;min-height:180px', '.tr-quest{height:40px;gap:5px', '.tr-quest-bar{display:block;height:6px;margin-top:3px']) {
    const b = css.indexOf(base); assert.ok(b >= 0 && b < land, `base rule before the 409 block: ${base.slice(0, 30)}`);
  }
});
