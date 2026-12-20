import test from 'node:test';
import assert from 'node:assert/strict';
import { isEmptyRound, medalTier, medalTrack, pauseMedal, pairStars, recordGauge, resultBanner, resultPlan, resultStars, nextStar, starTick } from './resultBadge.ts';

test('stars follow accuracy thirds', () => {
  assert.equal(resultStars(0, 0), 0);
  assert.equal(resultStars(0, 5), 0);
  assert.equal(resultStars(1, 4), 0);
  assert.equal(resultStars(5, 11), 1);
  assert.equal(resultStars(2, 3), 2);
  assert.equal(resultStars(14, 17), 2);
  assert.equal(resultStars(6, 6), 3);
});

test('banner: record first, then stars, empty round', () => {
  assert.deepEqual(resultBanner(1240, 980, 2, 17), { text: '최고 기록!', tone: 'record' });
  assert.deepEqual(resultBanner(300, 0, 1, 3), { text: '첫 기록!', tone: 'record' });
  assert.deepEqual(resultBanner(0, 0, 0, 0), { text: '다음엔 팡팡!', tone: 'try' });
  assert.deepEqual(resultBanner(500, 980, 2, 9), { text: '잘했어!', tone: 'good' });
  assert.deepEqual(resultBanner(420, 980, 1, 11), { text: '아깝다!', tone: 'try' });
});

test('gauge toward previous best', () => {
  const up = recordGauge(1240, 980);
  assert.equal(up.fill, 1); assert.ok(Math.abs(up.mark! - 980 / 1240) < 1e-9);
  assert.equal(up.left, '지난 최고 980'); assert.equal(up.right, '+260'); assert.equal(up.isNew, true);
  const low = recordGauge(420, 980);
  assert.ok(Math.abs(low.fill - 420 / 980) < 1e-9); assert.equal(low.mark, 1);
  assert.equal(low.right, '560점 더!'); assert.equal(low.isNew, false);
  assert.deepEqual(recordGauge(0, 0), { fill: 0, mark: null, left: '첫 기록에 도전', right: '', isNew: false });
  assert.equal(recordGauge(50, 0).isNew, true);
  assert.equal(recordGauge(980, 980).right, '최고와 같아요');
});

test('medal track: steps, fresh medal and next', () => {
  const t = medalTrack('math', 3293, 1240)!;
  assert.equal(t.tier, 2);
  assert.equal(t.fresh, '금');
  assert.equal(t.next, '다이아');
  assert.equal(t.toNext, 1707);
  assert.deepEqual(t.nodes.map(x => x.on), [true, true, true, false]);
  assert.equal(medalTrack('math', 3100, 3050)!.fresh, null);
  assert.equal(medalTrack('memory', 0, 0)!.tier, -1);
  assert.equal(medalTrack('math', 6000, 0)!.next, null);
  assert.equal(medalTrack('race', 900, 0), null);
  assert.equal(medalTier('quiz', 1200), 1);
});

test('pair stars and empty rounds', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map(pairStars), [0, 0, 1, 1, 2, 2, 3]);
  assert.equal(isEmptyRound(0, 0), true);
  assert.equal(isEmptyRound(0, 3), false);
});

test('result plan: memory names pairs, empty round guides, new medal challenges the next', () => {
  const m = resultPlan('memory', 660, 2, 7, 900);
  assert.deepEqual(m.banner, { text: '짝꿍 2쌍!', tone: 'try' });
  assert.equal(m.stars, 1);
  assert.deepEqual(m.goal, { title: '4쌍이면 ★★', sub: '최고 900 · 241점 더!' });
  assert.equal(m.primary, '다시!');
  const e = resultPlan('memory', 0, 0, 0, 900);
  assert.equal(e.empty, true);
  assert.deepEqual(e.banner, { text: '시간 끝!', tone: 'try' });
  assert.equal(e.headline, '첫 짝꿍을 찾아요');
  assert.deepEqual(e.goal, { title: '한 쌍부터 시작!', sub: '최고 900' });
  assert.equal(e.primary, '시작!');
  assert.deepEqual(resultPlan('math', 0, 0, 0, 0).goal, { title: '1문제 = 첫 기록', sub: '' });
  const r = resultPlan('math', 3293, 9, 9, 1240);
  assert.deepEqual(r.banner, { text: '최고 기록!', tone: 'record' });
  assert.equal(r.primary, '다이아 도전!');
  assert.equal(r.goal, null);
  assert.equal(resultPlan('memory', 2500, 6, 8, 0).goal, null);
  // a memory record drops the old best from the goal
  assert.deepEqual(resultPlan('memory', 1080, 3, 5, 900).goal, { title: '4쌍이면 ★★', sub: '' });
});

test('메달 길 on the pause sheet: evenly spaced medals, the best as a post, one goal line', () => {
  const m = pauseMedal('quiz', 697, 600)!; // quiz steps 400 · 1200 · 2400 · 4000
  assert.deepEqual(m.nodes.map(x => [x.name, x.pos, !!x.on, x.next]), [['동', .25, true, false], ['은', .5, false, true], ['금', .75, false, false], ['다이아', 1, false, false]]);
  assert.ok(Math.abs(m.fill - (1 + 297 / 800) / 4) < 1e-9, 'fill runs along the segment it is in');
  assert.equal(m.best, (1 + 200 / 800) / 4);
  assert.deepEqual(m.goal, ['은까지 ', '503점']);
  assert.deepEqual(m.toBest, ['', '새 기록 중!']);
  assert.equal(m.aria, '메달 동, 은까지 503점, 새 기록 중!');
  const low = pauseMedal('math', 204, 1240)!;
  assert.equal(low.tier, -1);
  assert.equal(low.nodes[0].next, true);
  assert.deepEqual(low.goal, ['동까지 ', '296점']);
  assert.deepEqual(low.toBest, ['최고까지 ', '1,037점'], 'one past the best, like the old tip');
  assert.equal(low.aria, '메달 아직 없음, 동까지 296점, 최고까지 1,037점');
  const first = pauseMedal('memory', 0, 0)!;
  assert.equal(first.fill, 0);
  assert.equal(first.best, null, 'no best yet: no post, no best line');
  assert.equal(first.toBest, null);
  const top = pauseMedal('word', 6200, 5100)!;
  assert.equal(top.fill, 1);
  assert.deepEqual(top.goal, ['', '다이아 달성!']);
  assert.ok(top.nodes.every(x => x.on && !x.next));
  assert.equal(pauseMedal('race', 100, 0), null, 'race has its own pit stop');
  assert.equal(pauseMedal('quiz', 400, 0)!.tier, 0, 'reaching a step counts');
});

test('nextStar (design loop 261 · 262): agrees with resultStars, counts the answers to the next star', () => {
  assert.equal(nextStar(0, 0), null);
  assert.deepEqual(nextStar(10, 45), { stars: 0, next: 1, need: 5, label: '★1까지 5개', aria: '별 1개까지 5문제 더' });
  assert.equal(nextStar(16, 45)!.label, '★2까지 14개');
  assert.equal(nextStar(30, 45)!.label, '★3까지 15개');
  assert.deepEqual(nextStar(45, 45), { stars: 3, next: null, need: 0, label: '★ 모두 정답!', aria: '별 3개 모두' });
  assert.equal(nextStar(0, 1)!.label, '★1까지 1개', 'one question: the only right answer gives every star');
  for (let total = 1; total <= 50; total++) for (let c = 0; c < total; c++) {
    const n = nextStar(c, total)!;
    assert.equal(n.stars, resultStars(c, total));
    assert.ok(resultStars(c + n.need, total) > n.stars, `${c}/${total} reaches the next star`);
    assert.equal(resultStars(c + n.need - 1, total), n.stars, `${c}/${total} needs exactly ${n.need}`);
  }
});

test('starTick: the bar-end star says how many more for the next star, ✓ when all three are won (design loop 281 · 282)', () => {
  const s = nextStar(20, 25)!;
  assert.deepEqual(starTick(20, 25), { tag: `+${s.need}`, all: false });
  assert.deepEqual(starTick(25, 25), { tag: '✓', all: true });
  assert.equal(starTick(0, 0), null);
  assert.ok(Number(starTick(0, 10)!.tag.slice(1)) >= 1);
});

test('desktop result: the weak-topic drill is a gold button, other topic chips unchanged (design loop 317 · 318)', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  const block = css.slice(css.indexOf('Design loop 317 · 318'));
  assert.match(block, /@media \(min-width:1200px\) and \(min-height:720px\)/, 'same media as the 1.32× result stage');
  const rules = block.slice(0, block.indexOf('\n}\n'));
  assert.ok(rules.includes('.dialog.result-stage .at-topic.at-drill{height:46px'), 'a real button height');
  assert.ok(rules.includes('linear-gradient(#ffe48a,#f0b72c)'), 'gold like the other primary pickups');
  assert.ok(!/\.at-topic(?!\.at-drill)[^{]*\{/.test(rules), 'only the drill chip changes');
  const tsx = readFileSync(new URL('../components/AnswerTrail.tsx', import.meta.url), 'utf8');
  assert.ok(tsx.includes('className="at-topic at-drill"') && tsx.includes('onClick={() => onDrill!('), 'the drill chip is the button that starts the drill');
});

test('design loop 333 · 334: the catch-row combo chip says what it is, like the memory result', async () => {
  const { readFileSync } = await import('node:fs');
  const trail = readFileSync(new URL('../components/AnswerTrail.tsx', import.meta.url), 'utf8');
  const stage = readFileSync(new URL('../components/ResultStage.tsx', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  assert.match(trail, /<span className="at-combo" aria-hidden="true">✦\{combo\}<small>콤보<\/small><\/span>/);
  assert.match(stage, /✦\{combo\} 콤보/, 'memory result uses the same ✦n 콤보 words');
  assert.match(css, /\.at-catch \.at-combo\{[^}]*white-space:nowrap/, 'one line on phones');
});

test('design loop 337 · 338: on phones the record stamp sits above the stars, not on them', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  const phone = css.slice(css.indexOf('@media(max-width:600px){\n.dialog.result-stage'));
  const block = phone.slice(0, phone.indexOf('\n}\n'));
  const rule = block.match(/\.rs-stamp\{([^}]*)\}/)?.[1] ?? '';
  assert.match(rule, /top:-46px/, 'lifted onto the hero art, clear of the third star');
  assert.match(rule, /right:6px/);
  assert.ok(!/top:4px/.test(rule), 'no longer level with the star row');
  assert.match(css, /\.rs-stamp\{left:170px;top:2px;font-size:19px\}/, 'landscape phone unchanged');
});

test('catch bar goal is one gold capsule ‘★ +n’ with the count inline at 13px, not a floating 11px tag (design loop 361 · 362)', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  const goal = css.match(/\n\.at-goal3\{([^}]*)\}/)![1], small = css.match(/\n\.at-goal3 small\{([^}]*)\}/)![1];
  assert.match(goal, /grid-auto-flow:column/);
  assert.match(goal, /height:24px/);
  assert.match(goal, /border-radius:12px/);
  assert.doesNotMatch(goal, /width:26px/);
  assert.doesNotMatch(small, /position:absolute/);
  assert.match(small, /13px/);
  assert.match(css, /\.at-bar\[data-goal\]\{[^}]*min-width:120px;margin-right:44px/, 'a short row wraps the combo instead of squeezing the bar under the capsule');
  assert.match(css, /\.at-catch:has\(\.at-goal3\)\{flex-wrap:wrap/, 'phone rows with a capsule may wrap');
});

test('quiz weak-topic drill is the gold button on phones too, rim drawn inset so the chip row keeps its width (design loop 365 · 366)', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  const base = css.match(/\n\.at-topic\.at-drill\{([^}]*)\}/)![1];
  assert.match(base, /linear-gradient\(#ffe48a,#f0b72c\)/, 'gold like the desktop button');
  assert.doesNotMatch(base, /#ff7484|#e0404f/, 'no pink left');
  assert.match(base, /inset 0 0 0 2px #fff/);
  assert.match(base, /border:0/, 'no border: the rim must not widen the button');
  assert.match(base, /color:#4a2600/);
});

test('result card on short screens (design loop 381 · 382): scrolls instead of clipping, smaller mascot on short portrait phones', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  const scroll = '@media (max-height:700px){.dialog.result-stage{overflow-y:auto;overscroll-behavior:contain}}';
  const hero = '@media (max-width:600px) and (orientation:portrait) and (max-height:700px){.rs-hero{height:min(13dvh,110px)}.rs-art{width:min(13dvh,110px);height:min(13dvh,110px)}.rs-actions{margin-top:12px}}';
  assert.ok(css.includes(scroll), 'the card scrolls when it is taller than a short screen');
  assert.ok(css.includes(hero));
  const base = css.indexOf('.dialog.result-stage{position:relative;isolation:isolate;overflow:hidden;');
  assert.ok(base > 0 && css.indexOf(scroll) > base, 'after the base overflow:hidden so it wins');
  const phone = css.indexOf('.rs-hero{min-height:0;height:min(30dvh,230px)}');
  assert.ok(phone > 0 && css.indexOf(hero) > phone, 'after the 30dvh phone mascot so it wins');
});

test('memory top bar and result card on small phones (design loop 385 · 386)', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  const bar = '@media (orientation:landscape) and (max-width:660px){.app-shell main.game-memory .game-bar{gap:5px}';
  const sum = '.result-stage .rs-pair-sum{flex-wrap:wrap;justify-content:center;row-gap:4px;white-space:normal}';
  const stamp = '.result-stage .rs-stamp{top:-76px;scale:.8;transform-origin:100% 100%}';
  for (const rule of [bar, sum, stamp]) assert.ok(css.includes(rule), `has ${rule.slice(0, 50)}`);
  const at = css.indexOf(bar);
  for (const base of ['.ribbon-tray{flex:none;display:flex', 'main.game-memory .ribbon-tray>i{width:16px', '.ribbon-plaque{position:relative;flex:0 1 230px;min-width:118px', '.rs-pair-sum{display:flex', '.rs-stamp{left:auto;right:6px;top:-46px}', '.rs-pair-clean > span{display:flex']) {
    const b = css.indexOf(base); assert.ok(b >= 0 && b < at, `base rule before the 385 block: ${base.slice(0, 30)}`);
  }
  assert.ok(css.slice(at).includes('.app-shell main.game-memory .ribbon-tray>i{width:10px;height:18px;border-radius:4px}'), 'tray slots shrink to 10px');
});

test('countdown two columns under 600 landscape and tray skip icon (design loop 393 · 394)', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  const narrow = '@media (orientation:landscape) and (max-height:450px) and (max-width:599px){.cd-v2 .cd-dots{display:none}';
  const demo = '.cd-v2 .cd-demo{position:absolute;left:calc(50% - 4px);top:50%;transform:translateY(-50%);margin:0}';
  const skip = '.app-shell main.game-memory .cd-skip.cd-skip-tray{width:40px;height:36px;padding:0;justify-content:center}';
  const portrait = '@media (max-width:340px) and (orientation:portrait){.cd-v2 .cd-demo-bs{gap:5px}';
  for (const rule of [narrow, demo, skip, portrait]) assert.ok(css.includes(rule), `has ${rule.slice(0, 50)}`);
  const at = css.indexOf(narrow);
  assert.ok(at > 0 && css.indexOf(demo, at) > at && css.indexOf(skip, at) > at, 'demo and skip live in the narrow landscape block');
  for (const base of ['@media(max-height:450px) and (min-width:600px){.cd-v2 .cd-dots{display:none}', '.cd-skip.cd-skip-tray{position:relative;right:auto', '@media(max-width:600px) and (orientation:portrait){.cd-v2 .cd-demo{width:calc(100% - 24px)', '@media (orientation:landscape) and (max-width:660px){.app-shell main.game-memory .game-bar{gap:5px}']) {
    const b = css.indexOf(base); assert.ok(b >= 0 && b < at, `base rule before the 393 block: ${base.slice(0, 40)}`);
  }
  assert.ok(css.indexOf(portrait) > at, 'portrait demo buttons after the base portrait demo rule');
});

test('hub fits 568–700 short landscape and the 320 header (design loop 397 · 398)', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  const land = '@media (orientation:landscape) and (max-height:400px) and (max-width:700px){.hub{grid-template-columns:196px minmax(0,1fr);gap:10px;min-height:0}';
  const plate = '.hub-rail .hub-card .hub-plate b{font-size:10.5px;letter-spacing:-.6px;white-space:nowrap}';
  const shelf = '.hub-rail .hub-shelf .hub-shelf-count{top:16px;font-size:24px}';
  const bubble = '.hub-daily .hub-bubble{display:none}';
  const port = '@media (orientation:portrait) and (max-width:340px){.hub-bar{gap:4px;padding-right:8px}.hub-logo{font-size:14px;gap:5px}}';
  for (const rule of [land, plate, shelf, bubble, port]) assert.ok(css.includes(rule), `has ${rule.slice(0, 50)}`);
  const at = css.indexOf(land);
  for (const r of [plate, shelf, bubble]) assert.ok(css.indexOf(r) > at, 'inside the 397 landscape block');
  for (const base of ['.hub{--hub-h:calc(100dvh - 20px);display:grid;grid-template-columns:minmax(250px,31%)', '.hub-plate b{font:inherit;overflow:hidden;text-overflow:ellipsis}', '.hub-shelf-count{position:absolute;left:0;right:0;top:calc(12% + 32px)', '@media (orientation:portrait) and (max-width:380px){.hub-logo{font-size:17px', '.hub-rail ul{grid-auto-flow:row;grid-template-columns:repeat(4,minmax(0,1fr));grid-template-rows:repeat(2,minmax(0,1fr));grid-auto-columns:auto;overflow:visible;gap:10px']) {
    const b = css.indexOf(base); assert.ok(b >= 0 && b < at, `base rule before the 397 block: ${base.slice(0, 40)}`);
  }
  assert.ok(css.indexOf(port) > at, 'portrait header rule after the 380 portrait rule');
});

test('word catch long answers fit the bubble (design loop 401 · 402)', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  const box = '.app-shell main.game-word .answer-bubble{container-type:inline-size}';
  const mid = '.app-shell main.game-word .answer-bubble span{font-size:min(1em,30cqi)}';
  const fit = '.app-shell main.game-word .answer-bubble.long-answer span{font-size:min(.82em,22cqi);letter-spacing:-.3px}';
  for (const rule of [box, mid, fit]) assert.ok(css.includes(rule), `has ${rule.slice(0, 50)}`);
  assert.ok(css.indexOf(mid) < css.indexOf(fit), 'long answers override the general cap');
  const base = css.indexOf(':is(.game-word,.game-math) .answer-bubble.long-answer span{font-size:.82em}');
  assert.ok(base >= 0 && base < css.indexOf(fit), 'after the .82em long-answer rule');
  assert.ok(css.indexOf(box) < css.indexOf(fit), 'container declared before the cqi size');
});

test('mini-game results fit short landscape phones (design loop 413 · 414): weak-spot pill stays on screen, 568 keeps two columns', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  const row = css.indexOf('@media (orientation:landscape) and (max-height:400px){.result-stage .at-catch{gap:6px}.result-stage .at-catch .at-bar{min-width:48px}');
  assert.ok(row > 0, 'record-row rule exists');
  assert.ok(row > css.indexOf('.at-catch{flex-wrap:nowrap;gap:10px}'), 'after the nowrap record row');
  const two = css.indexOf('@media (orientation:landscape) and (max-height:340px) and (max-width:600px){.dialog.result-stage{padding:10px 14px;column-gap:12px;grid-template-columns:150px minmax(0,1fr)');
  assert.ok(two > row, '568 two-column rule exists');
  const block = css.slice(two, css.indexOf('\n', two));
  assert.ok(block.includes('grid-template-areas:"ribbon main" "hero main" "hero actions"'));
  assert.ok(block.includes('.result-stage .rs-go{height:46px;min-width:150px;font-size:22px;margin-bottom:0}'));
  assert.ok(two > css.indexOf('grid-template-areas:"ribbon" "hero" "main" "actions"'), 'after the max-width:600 stacked rule so it wins on 568 landscape');
});

test('quiz result fits the smallest phones (design loop 417 · 418): 568 topic chips stay one line above the actions, 320 portrait keeps 다시! on screen', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  const lq = '@media (orientation:landscape) and (max-height:340px) and (max-width:600px){';
  const two = css.indexOf(lq), at = css.lastIndexOf(lq);
  assert.ok(two > 0 && at > two, 'quiz block comes after the 414 two-column block');
  const line = css.slice(at, css.indexOf('\n', at));
  assert.match(line, /\.result-stage \.rs-main>\.rs-stars\{position:absolute;right:0;top:0;width:auto;margin:0\}/, 'stars sit beside the score');
  assert.match(line, /\.result-stage \.at-topics\{flex-wrap:nowrap;gap:4px\}\.result-stage \.at-topic>i\{display:none\}\.result-stage \.at-topic\{padding-right:7px\}/, 'one line of topic chips');
  assert.match(line, /\.result-stage \.at-hint\{display:none\}/);
  const pq = '@media (orientation:portrait) and (max-width:340px) and (max-height:600px){';
  const p = css.lastIndexOf(pq);
  assert.ok(p > at, 'portrait 320 block exists');
  const pl = css.slice(p, css.indexOf('\n', p));
  assert.match(pl, /\.result-stage:has\(\.rs-topic\) \.rs-square\{font-size:0;gap:0;min-width:48px\}/, 'beats the quiz-only 56px square');
  assert.match(pl, /\.dialog\.result-stage \.rs-go\{height:56px;flex:1 1 auto;width:auto;min-width:0\}/, '다시! takes the free width');
  assert.match(pl, /\.result-stage \.rs-score\{font-size:50px;margin:0 0 4px\}/);
  assert.ok(p > css.indexOf('.result-stage:has(.rs-topic) .rs-square{min-width:56px}'));
  // the hint stays in the markup (aria-hidden decoration), only the two smallest layouts hide it
  const tsx = readFileSync(new URL('../components/AnswerTrail.tsx', import.meta.url), 'utf8');
  assert.match(tsx, /<p className="at-hint" aria-hidden="true">/);
});
