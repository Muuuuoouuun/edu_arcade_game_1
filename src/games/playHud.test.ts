import assert from 'node:assert/strict';
import test from 'node:test';
import { MATH_DESK, columnDrift, fitWord, railLabel, wordComboHint, comboAria, caughtPairs, answerMark, comboFlame, recordGauge, timeDial, wordChip, wordTone, mathChip, mathOp, mathPicture, mathSlot, mathLevelSteps, MATH_LEVEL_SIZE, pairRope, ROPE_MIN, feedbackDelay, holdsClock, quizWheel, quizNext, QUIZ_GLYPH, QUIZ_AHA_MS, QUIZ_AHA_MAX_MS, quizAhaMs, ahaMark, CHOICE_SHAPES, WORD_AHA_MS, MATH_AHA_MS, comboHint, cardTilt, pairWords, pairNumber, matchedShelf, MEMORY_PAIRS, stampCard, markSeen, memorySeen, seenCue, quizBeads, quizTopicScore, quizDrill, pairDominoes, pairReview, weakOp, weakPill } from './playHud.ts';
import { makeMemoryCards, makeQuestion } from './engine.ts';
import { makeQuizDeck } from './quiz.ts';

test('time dial: whole seconds left, ring fill, red under ten seconds, clamped', () => {
  assert.deepEqual(timeDial(60_000), { sec: 60, fill: 1, low: false });
  assert.deepEqual(timeDial(49_200), { sec: 50, fill: 0.82, low: false });
  assert.equal(timeDial(9_999).low, true);
  assert.deepEqual(timeDial(-5), { sec: 0, fill: 0, low: true });
  assert.deepEqual(timeDial(Number.NaN), { sec: 0, fill: 0, low: true });
  assert.equal(timeDial(90_000).sec, 60);
});

test('record gauge: share of the best, NEW! once beaten, first round has no record', () => {
  assert.deepEqual(recordGauge(1070, 2140), { fill: 0.5, beaten: false, label: '최고 2,140' });
  assert.deepEqual(recordGauge(2140, 2140), { fill: 1, beaten: false, label: '최고 2,140' });
  assert.deepEqual(recordGauge(2141, 2140), { fill: 1, beaten: true, label: 'NEW!' });
  assert.deepEqual(recordGauge(0, 0), { fill: 0, beaten: false, label: '첫 기록' });
  assert.deepEqual(recordGauge(120, 0), { fill: 1, beaten: false, label: '첫 기록' });
});

test('combo flame: fever from five in a row, pips cap at five', () => {
  assert.deepEqual(comboFlame(0), { combo: 0, fever: false, pips: 0 });
  assert.deepEqual(comboFlame(4), { combo: 4, fever: false, pips: 4 });
  assert.deepEqual(comboFlame(5), { combo: 5, fever: true, pips: 5 });
  assert.deepEqual(comboFlame(12), { combo: 12, fever: true, pips: 5 });
  assert.deepEqual(comboFlame(-1), { combo: 0, fever: false, pips: 0 });
});

test('answer marks: right answer ok, wrong pick no, others dim, nothing while waiting', () => {
  const wrong = { selected: '김수로', answer: '온조', correct: false };
  assert.deepEqual(['김수로', '온조', '주몽'].map(c => answerMark(c, wrong)), ['no', 'ok', 'dim']);
  const right = { selected: '7', answer: '7', correct: true };
  assert.deepEqual(['7', '5'].map(c => answerMark(c, right)), ['ok', 'dim']);
  assert.equal(answerMark('7', null), null);
});

test('memory faces: even ids are English, looks follow flipped and matched cards', async () => {
  const { cardSide, memoryCardLook } = await import('./playHud.ts');
  assert.equal(cardSide(0), 'en'); assert.equal(cardSide(7), 'ko');
  const a = { id: 0, pair: 0 }, b = { id: 1, pair: 0 }, c = { id: 2, pair: 1 };
  assert.equal(memoryCardLook(a, [], [], null), 'back');
  assert.equal(memoryCardLook(a, [a], [], null), 'up');
  assert.equal(memoryCardLook(a, [a, b], [], null), 'hit');
  assert.equal(memoryCardLook(c, [a, c], [], null), 'no');
  assert.equal(memoryCardLook(a, [], [0], 0), 'hit');
  assert.equal(memoryCardLook(a, [], [0], null), 'done');
  assert.equal(memoryCardLook(c, [], [0], 0), 'back');
});

test('pair tray and pair points', async () => {
  const { pairTray, pairPoints } = await import('./playHud.ts');
  assert.deepEqual(pairTray(3), [true, true, true, false, false, false]);
  assert.deepEqual(pairTray(9), Array(6).fill(true));
  assert.deepEqual(pairTray(-1), Array(6).fill(false));
  assert.equal(pairPoints(1), 330); assert.equal(pairPoints(4), 420);
});

test('pause tip: pairs left for memory, fever then record for the others', async () => {
  const { playPauseTip } = await import('./playHud.ts');
  assert.equal(playPauseTip('memory', 360, 520, 2, 3), '최고까지 161점 · 남은 짝 3개!');
  assert.equal(playPauseTip('memory', 0, 0, 0, 0), '남은 짝 6개!');
  assert.equal(playPauseTip('memory', 600, 520, 1, 4), '남은 짝 2개!');
  assert.equal(playPauseTip('quiz', 640, 0, 4), '1콤보 더 → FEVER 점수 ×2');
  assert.equal(playPauseTip('math', 900, 0, 6), 'FEVER 중! 점수 ×2 이어 가요');
  assert.equal(playPauseTip('math', 100, 500, 0), '최고까지 401점');
  assert.equal(playPauseTip('word', 600, 500, 0), '새 기록 중! 이대로 끝까지');
  assert.equal(playPauseTip('word', 0, 0, 0), '연속으로 맞히면 콤보 불꽃이 커져요');
});

test('countdown brief v3 (design loop 209 · 210): one goal banner, a worked example per game and the start word', async () => {
  const { countdownBrief, countRing, memoryPeek, wordChip } = await import('./playHud.ts');
  const math = countdownBrief('math', 0);
  assert.equal(math.verb, '팡팡!');
  assert.equal(math.rule, '정답 버블을 팡!');
  assert.deepEqual(math.goal, { text: '첫 기록 만들기', sub: null });
  assert.equal(math.keys, true);
  assert.deepEqual(countdownBrief('quiz', 1240).goal, { text: '1,240점 넘기기', sub: '내 최고' });
  for (const game of ['math', 'word', 'quiz']) {
    const demo = countdownBrief(game, 0).demo!;
    assert.equal(demo.choices.length, 4);
    assert.equal(new Set(demo.choices).size, 4, `${game}: four different bubbles`);
    assert.ok(demo.answer >= 0 && demo.answer < 4);
  }
  assert.equal(countdownBrief('math', 0).demo!.choices[countdownBrief('math', 0).demo!.answer], '8', '3 + 5');
  const word = countdownBrief('word', 0);
  assert.equal(word.verb, '캐치!');
  assert.match(wordChip(0), /^뜻 → 영어/, 'word catch asks for the English word from the meaning…');
  assert.match(word.demo!.question, /^[가-힣]+$/, '…so the example question is Korean');
  assert.equal(word.demo!.choices[word.demo!.answer], 'apple');
  assert.notEqual(countdownBrief('quiz', 0).demo!.question, math.demo!.question);
  const memory = countdownBrief('memory', 900);
  assert.equal(memory.verb, '찾아라!');
  assert.equal(memory.keys, false, 'memory has no number keys');
  assert.equal(memory.demo, null, 'memory shows its cards face up instead');
  assert.equal(memory.goal.text, '900점 넘기기');
  assert.deepEqual([3, 2, 1].map(n => countRing(n)), [{ fill: 1 / 3, lit: 1 }, { fill: 2 / 3, lit: 2 }, { fill: 1, lit: 3 }]);
  assert.deepEqual(countRing(9), { fill: 0, lit: 0 });
  assert.equal(memoryPeek('memory', 'countdown'), true);
  assert.equal(memoryPeek('memory', 'playing'), false);
  assert.equal(memoryPeek('math', 'countdown'), false);
});

test('word catch: four choices get four different bubble tones, and the chip counts questions from 1', () => {
  assert.deepEqual([0, 1, 2, 3].map(wordTone), ['pink', 'gold', 'sky', 'leaf']);
  assert.equal(new Set([0, 1, 2, 3].map(wordTone)).size, 4);
  assert.equal(wordTone(5), 'gold'); assert.equal(wordTone(-1), 'leaf');
  assert.equal(wordChip(0), '뜻 → 영어 · 1번째');
  assert.equal(wordChip(2), '뜻 → 영어 · 3번째');
  assert.equal(wordChip(-3), '뜻 → 영어 · 1번째');
});

test('mathOp names the operation and mathChip builds the equation chip', () => {
  assert.deepEqual(mathOp('9 + 2'), { sign: '＋', name: '덧셈' });
  assert.deepEqual(mathOp('12 - 5'), { sign: '－', name: '뺄셈' });
  assert.equal(mathOp('6 × 7').name, '곱셈');
  assert.equal(mathOp('42 ÷ 6').name, '나눗셈');
  assert.deepEqual(mathOp('(3 × 4) - (2 × 5)'), { sign: '×－', name: '혼합 계산' });
  assert.equal(mathOp('8 + 3 - 2').name, '혼합 계산');
  assert.equal(mathChip('9 + 2', 1), '＋ 덧셈 · 레벨 1');
  assert.equal(mathChip('6 × 7', 4.6), '× 곱셈 · 레벨 4');
});

test('mathSlot shows ? while asking, the answer once caught, and the answer with the picked number after a miss', () => {
  assert.deepEqual(mathSlot('11', null), { text: '?', solved: false, missed: false });
  assert.deepEqual(mathSlot('11', { correct: false, selected: '9' }), { text: '11', solved: false, missed: true, picked: '9' });
  assert.deepEqual(mathSlot('11', { correct: false }), { text: '11', solved: false, missed: true }, 'a timeout has no picked number');
  assert.deepEqual(mathSlot('11', { correct: true, selected: '11' }), { text: '11', solved: true, missed: false });
});

test('quiz feedback: quick on a hit, aha pause on a quiz miss, clock holds only then', () => {
  assert.equal(feedbackDelay('quiz', true), 280);
  assert.equal(feedbackDelay('quiz', false), QUIZ_AHA_MS);
  assert.equal(feedbackDelay('math', false), MATH_AHA_MS);
  assert.equal(feedbackDelay('memory', false), 850);
  assert.equal(holdsClock(true, false), true);
  assert.equal(holdsClock(true, true), false);
  assert.equal(holdsClock(false, false), false);
});

test('quiz wheel: mixed deck shows its block of four topics, single topic shows none', () => {
  const mixed = makeQuizDeck('mixed', 7).map(q => q.topic);
  const wheel = quizWheel(mixed, 5)!;
  assert.equal(wheel.length, 4);
  assert.deepEqual(wheel.map(s => s.state), ['done', 'on', 'next', 'next']);
  assert.equal(new Set(wheel.map(s => s.glyph)).size, 4);
  assert.equal(wheel[1].topic, mixed[5]);
  assert.equal(quizWheel(makeQuizDeck('flags', 7).map(q => q.topic), 2), null);
  assert.equal(quizWheel(mixed, mixed.length), null);
  assert.equal(quizWheel(['flags', 'idioms'], 1), null);
});

test('memory table: fixed tilts, both words for a matched pair, stamp on the later card', () => {
  const cards = makeMemoryCards(11);
  const tilts = cards.map(c => cardTilt(c.id));
  assert.deepEqual(tilts, cards.map(c => cardTilt(c.id)), 'same tilt every render');
  assert.ok(tilts.every(t => Math.abs(t) >= 0.8 && Math.abs(t) <= 2.5));
  assert.ok(new Set(tilts).size > 2, 'neighbours differ');
  assert.equal(typeof cardTilt(NaN), 'number');
  const pair = cards[0].pair;
  const words = pairWords(cards, pair)!;
  const two = cards.filter(c => c.pair === pair);
  assert.deepEqual(new Set([words.en, words.ko]), new Set(two.map(c => c.label)));
  assert.equal(words.en, two.find(c => c.id % 2 === 0)!.label);
  assert.equal(pairWords(cards, 99), null);
  const later = cards.filter(c => c.pair === pair).at(-1)!.id;
  assert.equal(stampCard(cards, pair), later);
  assert.equal(stampCard(cards, null), null);
});

test('word catch miss holds the aha pair a little longer; combo caption says when fever is one away', () => {
  assert.equal(feedbackDelay('word', false), WORD_AHA_MS);
  assert.equal(feedbackDelay('word', true), 280);
  assert.ok(WORD_AHA_MS > feedbackDelay('memory', false) && WORD_AHA_MS < QUIZ_AHA_MS);
  assert.equal(MATH_AHA_MS, WORD_AHA_MS, 'math and word misses hold the aha card the same time');
  assert.equal(comboHint(0), '콤보 0/5');
  assert.equal(comboHint(3), '콤보 3/5');
  assert.equal(comboHint(4), '콤보 4/5 · 하나 더면 피버!');
  assert.equal(comboHint(5), 'FEVER! 점수 ×2');
  assert.equal(comboHint(9), 'FEVER! 점수 ×2');
});

test('memory 봤어요: turned cards keep a mark once face down; the tray counts cards never turned', async () => {
  const { makeMemoryCards } = await import('./engine.ts');
  const cards = makeMemoryCards(7);
  assert.equal(cards.length, 12);
  assert.deepEqual(memorySeen(cards, [], [], []), { ids: [], fresh: 12 });
  let seen = markSeen([], cards[0].id);
  seen = markSeen(seen, cards[0].id);
  assert.deepEqual(seen, [cards[0].id], 'once only');
  assert.deepEqual(memorySeen(cards, seen, [cards[0].id], []), { ids: [], fresh: 11 }, 'face up right now: not marked');
  const other = cards.find(c => c.pair !== cards[0].pair)!;
  seen = markSeen(seen, other.id);
  assert.deepEqual(memorySeen(cards, seen, [], []), { ids: [cards[0].id, other.id].sort((a, b) => cards.findIndex(c => c.id === a) - cards.findIndex(c => c.id === b)), fresh: 10 });
  const r = memorySeen(cards, seen, [], [cards[0].pair]);
  assert.deepEqual(r.ids, [other.id], 'a matched pair is no longer a seen card');
  assert.equal(r.fresh, 9, 'its partner, never turned, is not counted either');
});

test('quiz 정답 구슬: one bead per answer with its topic glyph, the latest seven, and the running score', () => {
  const deck = makeQuizDeck('mixed', 7);
  assert.equal(quizBeads([]), null, 'the first question has no beads');
  const reviews = deck.slice(0, 10).map((question, i) => ({ question, correct: i % 3 !== 1 }));
  const one = quizBeads(reviews.slice(0, 1))!;
  assert.deepEqual(one, { beads: [{ glyph: { flags: '국', 'korean-history': '한', 'world-history': '세', idioms: '사' }[deck[0].topic]!, ok: true }], correct: 1, total: 1 });
  const all = quizBeads(reviews)!;
  assert.equal(all.beads.length, 7, 'room for the ? bead of the question being asked');
  assert.deepEqual(all.beads.map(b => b.ok), reviews.slice(-7).map(r => r.correct));
  assert.equal(all.correct, reviews.filter(r => r.correct).length);
  assert.equal(all.total, 10);
  assert.equal(quizBeads(reviews, 4)!.beads.length, 3);
  assert.equal(quizBeads([{ question: { topic: 'space' }, correct: false }])!.beads[0].glyph, '?');
});

test('caught pairs: count and the last three caught words, misses left out, fresh only right after a catch', () => {
  const t = (ok: boolean, prompt: string, answer: string) => ({ ok, prompt, answer });
  assert.equal(caughtPairs([]), null);
  assert.equal(caughtPairs([t(false, '숲', 'forest')]), null, 'a miss alone shows nothing');
  const trail = [t(true, '숲', 'forest'), t(true, '별', 'star'), t(false, '로켓', 'rocket'), t(true, '미래', 'future'), t(true, '밝은', 'bright')];
  const v = caughtPairs(trail)!;
  assert.equal(v.count, 4);
  assert.deepEqual(v.recent.map(p => `${p.ko}=${p.en}`), ['밝은=bright', '미래=future', '별=star'], 'newest first, the miss is skipped');
  assert.deepEqual(v.recent.map(p => p.fresh), [true, false, false]);
  const after = caughtPairs([...trail, t(false, '의자', 'chair')])!;
  assert.equal(after.count, 4);
  assert.ok(after.recent.every(p => !p.fresh), 'after a miss nothing is fresh');
  assert.equal(caughtPairs(trail, 1)!.recent.length, 1);
  assert.deepEqual(caughtPairs(trail, 2)!.recent.map(p => p.en), ['bright', 'future'], 'a two-pair strip (short landscape) keeps the newest two');
  assert.equal(caughtPairs(trail, 2)!.recent[0].fresh, true);
});

test('mathLevelSteps follows the engine levels and previews only new operations', () => {
  for (const i of [0, 5, 6, 11, 23, 24, 53, 54, 80]) assert.equal(mathLevelSteps(i).level, makeQuestion('math', 7, i).level, `level at ${i}`);
  assert.deepEqual(mathLevelSteps(0), { level: 1, done: 0, total: MATH_LEVEL_SIZE, last: false, next: { sign: '－', name: '뺄셈' }, label: '레벨 1, 6문제 중 1번째, 다음 레벨 뺄셈' });
  assert.equal(mathLevelSteps(3).done, 3);
  assert.equal(mathLevelSteps(6).done, 0, 'a new level starts empty');
  assert.equal(mathLevelSteps(6).next, null, 'level 3 brings no new sign');
  assert.equal(mathLevelSteps(18).next?.name, '곱셈');
  assert.equal(mathLevelSteps(24).next?.name, '나눗셈');
  assert.equal(mathLevelSteps(30).next?.name, '혼합 계산');
  const last = mathLevelSteps(54);
  assert.equal(last.level, 10); assert.equal(last.last, true); assert.equal(last.next, null); assert.equal(last.label, '레벨 10, 마지막 레벨');
  assert.equal(mathLevelSteps(-3).level, 1);
});

test('pairRope joins two matched cards edge to edge and bows upward', () => {
  const a = { left: 0, top: 0, width: 100, height: 140 }, b = { left: 300, top: 0, width: 100, height: 140 };
  const r = pairRope(a, b);
  assert.equal(r.x1, 94, 'leaves the right edge of the left card, 6 px in');
  assert.equal(r.x2, 306, 'enters the left edge of the right card');
  assert.equal(r.y1, 70); assert.equal(r.y2, 70);
  assert.ok(r.cy < 70 - 24 + 0.01, 'bows upward');
  assert.equal(r.mx, 200);
  assert.equal(r.len, 212);
  assert.ok(pairRope(a, { left: 110, top: 0, width: 100, height: 140 }).len < ROPE_MIN, 'neighbours: too short for a rope');
  assert.ok(r.my < 70 && r.my > r.cy, 'the middle sits on the curve, between the ends and the control point');
  const below = pairRope(a, { left: 0, top: 400, width: 100, height: 140 });
  assert.equal(below.x1, 50); assert.equal(below.y1, 134, 'bottom edge of the upper card');
  assert.equal(below.y2, 406, 'top edge of the lower card');
  const diag = pairRope(a, { left: 300, top: 300, width: 100, height: 140 });
  assert.ok(diag.x1 <= 100 && diag.y1 <= 140 && diag.x1 >= 0, 'stays inside the first card');
  assert.ok(diag.x2 >= 300 && diag.y2 >= 300, 'stays inside the second card');
});

test('quiz topic score (주제별 성적): wheel order, right/asked, one weak topic', () => {
  const r = (topic: string, correct: boolean) => ({ question: { topic }, correct });
  assert.equal(quizTopicScore([r('flags', true), r('flags', false)]), null, 'one topic only');
  const rows = quizTopicScore([
    r('idioms', true), r('idioms', true), r('idioms', false),
    r('flags', true), r('flags', true), r('flags', true), r('flags', false),
    r('world-history', false), r('world-history', false), r('world-history', true),
    r('korean-history', false),
  ])!;
  assert.deepEqual(rows.map(x => `${x.glyph}${x.right}/${x.total}`), ['국3/4', '한0/1', '세1/3', '사2/3']);
  assert.deepEqual(rows.filter(x => x.weak).map(x => x.glyph), ['세'], 'korean-history asked once is not ranked');
  const tie = quizTopicScore([r('flags', false), r('flags', true), r('flags', true), r('idioms', true), r('idioms', false), r('idioms', true)])!;
  assert.equal(tie.some(x => x.weak), false, 'a tie marks nothing');
  const perfect = quizTopicScore([r('flags', true), r('flags', true), r('flags', true), r('idioms', true), r('idioms', true), r('idioms', true)])!;
  assert.equal(perfect.some(x => x.weak), false);
});

test('약점 연습 (design loop 194): the weak topic leads as the drill, a valid quiz mode; none without a weak topic', async () => {
  const { isQuizMode } = await import('./quizData.ts');
  const r = (topic: string, correct: boolean) => ({ question: { topic }, correct });
  const rows = quizTopicScore([r('flags', true), r('flags', false), r('flags', false), r('idioms', true), r('idioms', true), r('idioms', false), r('korean-history', true)]);
  const { drill, rows: order } = quizDrill(rows);
  assert.equal(drill?.topic, 'flags');
  assert.ok(isQuizMode(drill!.topic), 'starts a round of that topic');
  assert.deepEqual(order.map(x => x.glyph), ['국', '한', '사']);
  const tie = quizDrill(quizTopicScore([r('flags', false), r('flags', true), r('flags', true), r('idioms', true), r('idioms', false), r('idioms', true)]));
  assert.equal(tie.drill, null);
  assert.deepEqual(tie.rows.map(x => x.glyph), ['국', '사'], 'wheel order kept');
  assert.deepEqual(quizDrill(null), { drill: null, rows: [] });
});

test('짝 도미노: mixed-up pairs first with their count, the rest in found order (design loop 162)', () => {
  const found = [{ pair: 4, en: 'star', ko: '별' }, { pair: 1, en: 'book', ko: '책' }, { pair: 2, en: 'apple', ko: '사과' }, { pair: 0, en: 'chair', ko: '의자' }];
  const d = pairDominoes(found, [2, 5, 0, 2, 3, 2]);
  assert.deepEqual(d.map(x => [x.en, x.miss]), [['apple', 3], ['chair', 1], ['star', 0], ['book', 0]]);
  assert.deepEqual(d[0], { en: 'apple', ko: '사과', miss: 3 });
  assert.deepEqual(pairDominoes(found, []).map(x => x.en), ['star', 'book', 'apple', 'chair']);
  assert.deepEqual(pairDominoes([], [1, 2]), []);
});

test('weak op: worst share right, ties by more misses then later; null with no miss (design loop 166)', () => {
  const t = (prompt: string, ok: boolean) => ({ prompt, ok });
  assert.deepEqual(weakOp([t('3 + 4', true), t('5 + 2', false), t('9 - 3', true), t('2 × 3', false), t('4 × 2', true), t('8 - 6', true)]), { sign: '×', name: '곱셈', right: 1, total: 2 });
  assert.deepEqual(weakOp([t('3 + 4', false), t('5 + 2', true), t('9 - 3', false), t('7 - 1', true), t('2 + 2', false), t('1 + 1', true), t('6 - 2', false), t('5 - 3', true)])?.sign, '－', 'same share and misses: the one met later');
  assert.deepEqual(weakOp([t('3 + 4', false), t('1 + 1', false), t('9 - 3', false)])?.sign, '＋', 'more misses wins a tie on share');
  assert.equal(weakOp([t('3 + 4', true), t('2 × 3', true)]), null);
  assert.equal(weakOp([]), null);
});

test('mathPicture draws why the answer is right, and steps aside for big or mixed sums', () => {
  const add = mathPicture('8 + 4');
  assert.equal(add?.kind, 'add');
  assert.deepEqual(add?.groups.map(g => [g.n, g.cols, g.tone]), [[8, 5, 'a'], [4, 4, 'b']]);
  assert.equal(add?.sep, '+');
  assert.equal(add?.label, '= 12개');
  assert.equal(mathPicture('3 + 0')?.groups.length, 1, 'an empty group is not drawn');
  const sub = mathPicture('7 - 3');
  assert.deepEqual(sub?.groups, [{ n: 7, cols: 5, tone: 'a', cross: 3 }]);
  assert.equal(sub?.label, '7개에서 3개 빼면 4');
  const mul = mathPicture('3 × 6');
  assert.deepEqual(mul?.groups, [{ n: 18, cols: 6, tone: 'a', cross: 0 }], 'three rows of six');
  assert.equal(mul?.label, '3줄 × 6개 = 18');
  const div = mathPicture('12 ÷ 3');
  assert.deepEqual(div?.groups, [{ n: 12, cols: 4, tone: 'a', cross: 0 }], 'three rows of four');
  assert.equal(div?.label, '3줄로 나누면 한 줄에 4');
  assert.equal(mathPicture('6 × 7'), null, '42 dots is too many');
  assert.equal(mathPicture('25 + 9'), null);
  assert.equal(mathPicture('3 + 4 × 2'), null, 'mixed prompts keep the line');
  assert.equal(mathPicture('7 ÷ 2'), null);
  assert.equal(mathPicture('0 × 5'), null);
  for (let i = 0; i < 60; i += 1) {
    const q = makeQuestion('math', 7, i), pic = mathPicture(q.prompt);
    if (!pic) continue;
    const drawn = pic.groups.reduce((s, g) => s + g.n - g.cross, 0);
    assert.equal(String(pic.kind === 'mul' || pic.kind === 'div' ? Number(pic.label.match(/(\d+)$/)?.[1]) : drawn), q.answer, q.prompt);
  }
});

test('seenCue: with one card up, seen cards on the other side are candidates and same-side ones are dimmed', () => {
  const seen = [1, 2, 4, 7];
  assert.equal(seenCue(1, seen, [6]), 'cand', 'an English card (6) is up: the seen meaning card (1) can be its pair');
  assert.equal(seenCue(7, seen, [6]), 'cand');
  assert.equal(seenCue(2, seen, [6]), 'dim', 'another English card cannot be');
  assert.equal(seenCue(4, seen, [3]), 'cand', 'a meaning card (3) is up: seen English cards are candidates');
  assert.equal(seenCue(1, seen, [3]), 'dim');
  assert.equal(seenCue(5, seen, [6]), null, 'not seen');
  assert.equal(seenCue(1, seen, []), null, 'nothing up');
  assert.equal(seenCue(1, seen, [6, 8]), null, 'two up: the turn is resolving');
});

test('quiz next: the topic after this one in a mixed deck, across block edges (design loop 218)', () => {
  const mixed = makeQuizDeck('mixed', 7).map(q => q.topic);
  assert.deepEqual(quizNext(mixed, 5), { topic: mixed[6], glyph: QUIZ_GLYPH[mixed[6]] });
  assert.equal(quizNext(mixed, 3)!.topic, mixed[4], 'the last of a block points into the next block');
  assert.notEqual(quizNext(mixed, 0)!.topic, mixed[0]);
  assert.equal(quizNext(mixed, mixed.length - 1), null, 'no next on the last question');
  assert.equal(quizNext(makeQuizDeck('flags', 7).map(q => q.topic), 2), null, 'single topic: no chip');
});

test('pairReview asks the most mixed-up pair again from three meanings of the round', () => {
  const d = [{ en: 'star', ko: '별', miss: 3 }, { en: 'book', ko: '책', miss: 1 }, { en: 'apple', ko: '사과', miss: 0 }, { en: 'chair', ko: '의자', miss: 0 }];
  const r = pairReview(d);
  assert.equal(r.found, 4);
  assert.equal(r.misses, 4);
  assert.equal(r.pick, 0);
  assert.equal(r.choices.length, 3);
  assert.ok(r.choices.includes('별'));
  assert.equal(r.choices.indexOf('별'), 'star'.length % 3);
  assert.deepEqual(r.choices.filter(c => c !== '별'), ['책', '사과']);
});

test('pairReview has nothing to ask when no pair was mixed up or meanings run short', () => {
  assert.equal(pairReview([{ en: 'star', ko: '별', miss: 0 }, { en: 'book', ko: '책', miss: 0 }, { en: 'cat', ko: '고양이', miss: 0 }]).pick, -1);
  assert.equal(pairReview([{ en: 'star', ko: '별', miss: 2 }, { en: 'book', ko: '책', miss: 0 }]).pick, -1);
  assert.deepEqual(pairReview([]), { found: 0, misses: 0, pick: -1, choices: [], pips: [], clean: [] });
  assert.equal(pairReview([{ en: 'star', ko: '별', miss: 1 }, { en: 'sun', ko: '별', miss: 0 }, { en: 'book', ko: '책', miss: 0 }]).pick, -1);
});

test('weakPill spells the weak operation out for the math result catch line', () => {
  assert.deepEqual(weakPill({ sign: '－', name: '뺄셈', right: 6, total: 10 }), { label: '약점 뺄셈', score: '6/10', aria: '약점 뺄셈, 10문제 중 6개 맞힘' });
});

test('word catch combo line: plain hint, streak length in fever, one aria name (design loop 249 · 250)', () => {
  assert.equal(wordComboHint(0), '콤보 0/5');
  assert.equal(wordComboHint(4), '콤보 4/5 · 하나 더면 피버!');
  assert.equal(wordComboHint(5), '5콤보 · FEVER! 점수 ×2');
  assert.equal(wordComboHint(9), '9콤보 · FEVER! 점수 ×2');
  assert.equal(comboAria(3), '콤보 3');
  assert.equal(comboAria(7), '콤보 7, 피버 점수 2배');
  assert.equal(comboAria(-2), '콤보 0');
});

test('number pop rail head and lit pips (design loop 253 · 254)', async () => {
  assert.equal(railLabel(0), '피버');
  assert.equal(railLabel(3), '🔥3');
  assert.equal(railLabel(12), '🔥12');
  // Lit pips are declared after every game's own pip colours, so they win (portrait fever showed empty pips).
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  const lit = css.lastIndexOf('main.game-math .combo-pips>i[data-on]');
  for (const game of ['.game-math .combo-pips>i{', 'main.game-quiz .combo-pips>i{', 'main.game-memory .combo-pips>i{']) {
    const own = css.lastIndexOf(game);
    assert.ok(own > 0 && own < lit, `${game} comes before the lit rule`);
  }
  assert.match(css, /main\.game-memory \.combo-pips>i\[data-on\]\{background:linear-gradient/);
  assert.match(css, /@media \(orientation:landscape\)\{\n  \.app-shell\[data-chrome=game\] main\.game-math \.ribbon-flame\{display:none\}/);
});

test('pairNumber · matchedShelf (design loop 257 · 258): found order numbers, both words, empty slots', () => {
  const cards = makeMemoryCards(11);
  const [a, b] = [cards[0].pair, cards.find(c => c.pair !== cards[0].pair)!.pair];
  assert.equal(pairNumber(b, [b, a]), 1);
  assert.equal(pairNumber(a, [b, a]), 2);
  assert.equal(pairNumber(a, []), null);
  const shelf = matchedShelf(cards, [b, a]);
  assert.deepEqual(shelf.rows.map(r => r.n), [1, 2]);
  assert.deepEqual(shelf.rows[0], { n: 1, ...pairWords(cards, b)! });
  assert.equal(shelf.empty, MEMORY_PAIRS - 2);
  assert.equal(shelf.label, `찾은 단어 2/${MEMORY_PAIRS}`);
  assert.deepEqual(matchedShelf(cards, []), { rows: [], empty: MEMORY_PAIRS, label: `찾은 단어 0/${MEMORY_PAIRS}` });
  assert.equal(matchedShelf(cards, [99]).rows.length, 0, 'unknown pairs are skipped');
});

test('일시정지 v4 (design loop 269 · 270): the pause sheet scales up only on a large screen', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  const at = css.indexOf('/* Design loop 269 · 270');
  assert.ok(at > 0, 'the 269 · 270 block exists');
  const block = css.slice(at, css.indexOf('\n}\n', at) + 2);
  assert.match(block, /@media \(min-width:1000px\) and \(min-height:640px\)\{/);
  for (const part of ['ps-ribbon', 'ps-chips', 'ps-medal', 'ps-tip', 'ps-go']) assert.match(block, new RegExp(`\\.dialog\\.play-sheet>\\.${part}[,{]`), `${part} scales`);
  assert.match(block, />\.ps-go\{zoom:1\.45\}/);
  assert.match(block, /\.dialog\.play-sheet \.ps-corner\{zoom:1\.3\}/);
  const phone = css.match(/@media\(max-height:430px\)\{\.dialog\.play-sheet[^\n]*/)?.[0] ?? '';
  assert.ok(phone && !phone.includes('zoom'), 'the short-phone block has no zoom');
});

test('quiz aha v5 (design loop 273 · 274): reading time follows the explanation, chip points at the right tile', () => {
  assert.equal(quizAhaMs(), QUIZ_AHA_MS, 'no explanation: the old pause');
  assert.equal(quizAhaMs('짧아요'), QUIZ_AHA_MS + 3 * 45);
  const mid = '백제는 온조가 세운 나라로, 고구려·신라와 함께 삼국 시대를 이루었어요.';
  assert.ok(quizAhaMs(mid) > 2600 && quizAhaMs(mid) < QUIZ_AHA_MAX_MS, `a 30-letter explanation gets about 3 s (${quizAhaMs(mid)})`);
  assert.equal(quizAhaMs('가'.repeat(200)), QUIZ_AHA_MAX_MS, 'capped');
  assert.equal(quizAhaMs('가 나 다'), quizAhaMs('가나다'), 'spaces are not letters');
  assert.equal(feedbackDelay('quiz', false, mid), quizAhaMs(mid));
  assert.equal(feedbackDelay('quiz', true, mid), 280, 'a hit stays quick');
  assert.equal(feedbackDelay('word', false, mid), WORD_AHA_MS, 'only the quiz reads longer');
  assert.deepEqual(ahaMark(['1914년', '1789년', '1492년', '1776년'], '1789년'), { slot: 2, shape: CHOICE_SHAPES[1] });
  assert.deepEqual(ahaMark(['온조', '왕건', '김수로', '주몽'], '온조'), { slot: 1, shape: '●' });
  assert.equal(ahaMark(['a', 'b'], 'z'), null);
});

test('pairReview pips and clean pairs: mixed-up pairs orange, the rest folded into one cell (design loop 285 · 286)', () => {
  const d = [{ en: 'star', ko: '별', miss: 2 }, { en: 'book', ko: '책', miss: 1 }, { en: 'apple', ko: '사과', miss: 0 }, { en: 'chair', ko: '의자', miss: 0 }];
  const r = pairReview(d);
  assert.deepEqual(r.pips, [true, true, false, false]);
  assert.deepEqual(r.clean, ['apple', 'chair']);
  const tidy = pairReview([{ en: 'star', ko: '별', miss: 0 }, { en: 'book', ko: '책', miss: 0 }]);
  assert.deepEqual(tidy.pips, [false, false]);
  assert.deepEqual(tidy.clean, ['star', 'book']);
  assert.deepEqual(pairReview([]).pips, []);
});

test('fitWord (design loop 297 · 298): long words shrink in two steps and never break mid-word', () => {
  assert.equal(fitWord('book'), null);
  assert.equal(fitWord('사과'), null);
  assert.equal(fitWord('dance'), null);
  assert.equal(fitWord('journey'), null, 'seven letters keep the card size');
  assert.equal(fitWord('language'), 'l');
  assert.equal(fitWord('knowledge'), 'l');
  assert.equal(fitWord('friendship'), 'xl');
  assert.equal(fitWord('  energy  '), null, 'spaces do not count');
});

test('columnDrift measures the gap between two boxes\' centres (design loop 305 · 306)', () => {
  assert.equal(columnDrift({ left: 378, width: 808 }, { left: 256, width: 765 }), 144, 'before: card centre 782, bubbles 638');
  assert.equal(columnDrift({ left: 100, width: 200 }, { left: 150, width: 100 }), 0);
  assert.equal(columnDrift({ left: 0, width: 10 }, { left: 0, width: 13 }), 2, 'rounded');
});

test('number pop desktop column and rail match MATH_DESK (design loop 309 · 310)', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  const at = css.indexOf('Design loop 309·310');
  assert.ok(at > 0, 'the 309·310 block exists');
  const block = css.slice(at, css.indexOf('\n}\n', at));
  assert.match(block, /@media \(min-width:900px\) and \(min-height:620px\)/, 'same media as the word-catch column (305·306)');
  const D = MATH_DESK;
  assert.ok(block.includes(`.game-math .answers{padding-left:${D.alignPct}%;justify-content:center}`), 'padded by a share of the stage, not vw');
  assert.ok(block.includes(`.answer-bubble{width:${D.bubble}px;height:${D.bubble}px}`));
  assert.ok(block.includes(`.math-track i{width:${D.pip}px;height:${D.pip}px}`));
  assert.ok(block.includes(`font-size:${D.railHead}px`), 'rail head is readable');
  // measured in 309: stage 94–1186 at 1280; card 400 + 786 → the padded row centres under it
  const stage = { left: 94, width: 1092 };
  const pad = stage.width * D.alignPct / 100;
  const row = { left: stage.left + pad, width: stage.width - pad };
  assert.ok(columnDrift({ left: 400, width: 786 }, row) <= 4, 'card and answers share one column');
  assert.ok(columnDrift({ left: 400, width: 786 }, stage) > 100, 'without the pad they zigzag');
});

test('quiz tiles show their 1–4 key caps with a mouse again, touch keeps them hidden (design loop 325 · 326)', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8'), tsx = readFileSync(new URL('../components/Game.tsx', import.meta.url), 'utf8');
  assert.match(tsx, /<\/button><kbd>\{index \+ 1\}<\/kbd><\/div>/, 'every answer slot (quiz included) carries its key');
  assert.match(tsx, /<i className="answer-shape" data-shape=\{index\}/, 'the shape stays beside the key');
  const fine = css.match(/@media\(pointer:fine\)\{main\.game-quiz \.answer-slot kbd\{([^}]*)\}\}/);
  assert.ok(fine, 'pointer:fine block for quiz keys');
  assert.match(fine![1], /display:grid/); assert.match(fine![1], /right:12px/); assert.match(fine![1], /bottom:14px/); assert.match(fine![1], /left:auto/);
  assert.ok(css.indexOf(fine![0]) > css.indexOf('main.game-quiz .answer-slot kbd{display:none}'), 'comes after the default hide');
  assert.match(css, /@media\(pointer:coarse\)\{\.answer-slot kbd,\.game-quiz \.answer-slot kbd\{display:none\}/);
});

test('design loop 345 · 346: while memory cards are shown, 바로! sits in the top row, not on the cards', async () => {
  const { readFileSync } = await import('node:fs');
  const tsx = readFileSync(new URL('../components/Game.tsx', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  const tray = tsx.indexOf('className="ribbon-tray"'), mute = tsx.indexOf('className="game-bar-button"', tray);
  const top = tsx.indexOf('className="cd-skip cd-skip-tray"');
  assert.ok(tray > 0 && top > tray && top < mute, 'the peek 바로! is in the header, right after the tray');
  assert.match(tsx, /\{peek && s\.phase === 'countdown' && bestBefore > 0 \? <button className="cd-skip cd-skip-tray" onClick=\{skip\}/);
  assert.match(tsx, /\{bestBefore > 0 && !peek \? <button className="cd-skip" onClick=\{skip\}/, 'the board corner 바로! is only for the other games');
  assert.match(css, /\.cd-skip\.cd-skip-tray\{position:relative;right:auto;bottom:auto;/);
  assert.match(css, /@media\(max-width:480px\)\{main\.game-memory \.cd-skip\.cd-skip-tray\{order:11;width:40px;/, 'icon circle after the flame on narrow phones');
});

test('design loop 349 · 350: portrait word catch shows the word combo pill above the card, not the shared pip line', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  const block = css.slice(css.indexOf('Design loop 349 · 350'));
  const media = block.slice(block.indexOf('@media(max-width:480px){'), block.indexOf('\n}\n'));
  assert.ok(media.includes('main.game-word .combo-pips{display:none}'));
  assert.match(media, /\.game-word \.word-pips\{display:flex;position:absolute;[^}]*bottom:calc\(100% \+ 16px\)/);
  assert.match(media, /\.word-pips\[data-fever\]\{background:linear-gradient\(#ffa24a,#ff5a1f\)/);
  assert.ok(!/main:not\(\.game-memory\) \.combo-pips\{display:none/.test(css), 'other minigames keep the shared pip line');
});

test('design loop 353 · 354: portrait number pop shows the fever rail at the stage edge, not the shared pip line', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  const block = css.slice(css.indexOf('Design loop 353 · 354'));
  const media = block.slice(block.indexOf('@media (orientation:portrait) and (max-width:480px){'), block.indexOf('\n}\n'));
  assert.ok(media.includes('main.game-math .combo-pips{display:none}'));
  assert.match(media, /\.game-math \.math-track\{display:flex;flex-direction:column-reverse;[^}]*left:-8px;bottom:14px;width:32px;height:286px/);
  assert.match(media, /\.math-track\[data-fever\]>b\{background:linear-gradient\(#ff9a3c,#ff5e3a\)/);
  assert.match(media, /\.math-track>em\{position:absolute;bottom:-12px/);
  assert.ok(!/main\.game-(memory|quiz) \.combo-pips\{display:none/.test(css), 'memory and quiz keep the shared pip line');
});

test('quiz play on short portrait phones (design loop 373 · 374): the question card shrinks so all four answers stay on screen', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  const at = css.indexOf('@media (orientation:portrait) and (max-height:700px){.app-shell main.game-quiz .quiz-question{margin:12px 0 10px}');
  assert.ok(at > 0, 'short-portrait rule exists');
  const block = css.slice(at, css.indexOf('\n', at));
  assert.ok(block.includes('.quiz-prompt{min-height:clamp(96px,calc(100dvh - 530px),201px)'), 'prompt height follows the screen, capped at the old 201px');
  assert.ok(block.includes('.quiz-flag{width:104px;height:78px}'));
  assert.ok(block.includes('.answer-bubble{min-height:min(150px,15vh)}'));
  assert.ok(css.includes('@media (orientation:portrait) and (max-height:600px){.app-shell main.game-quiz .arena .answers .answer-bubble{padding:26px 8px 6px;font-size:20px}}'), 'very short: text sits below the shape chip');
  assert.ok(at > css.indexOf('@media (orientation:portrait){.app-shell main.game-quiz .arena .answers .answer-bubble{min-height:min(150px,18vh)'), 'comes after the general portrait rule so it wins');
  assert.ok(css.indexOf('.app-shell main.game-quiz .quiz-question:has(.quiz-aha) .quiz-prompt{min-height:0') > 0, 'aha card still drops the prompt height (more specific)');
});

test('number pop fits small phones (design loop 405 · 406): landscape card takes the spare answer width, short portrait rail stays inside the stage', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  const land = css.indexOf('@media (orientation:landscape) and (max-height:450px) and (max-width:700px){.app-shell[data-chrome=game] main.game-math .arena{grid-template-columns:minmax(0,1fr) auto');
  assert.ok(land > 0, 'landscape rule exists');
  const lb = css.slice(land, css.indexOf('\n', land));
  assert.ok(lb.includes('main.game-math .question-cloud{width:calc(100% - 44px)'));
  assert.ok(lb.includes('main.game-math .question-cloud h2{font-size:42px}'));
  const port = css.indexOf('@media (orientation:portrait) and (max-height:700px){.app-shell[data-chrome=game] main.game-math .math-track{top:26px;bottom:10px;height:auto');
  assert.ok(port > 0, 'short-portrait rail rule exists');
  const pb = css.slice(port, css.indexOf('\n', port));
  assert.ok(pb.includes('main.game-math .question-cloud{width:auto;margin-left:30px;flex:1'));
  assert.ok(port > css.indexOf('left:-8px;bottom:14px;width:32px;height:286px'), 'comes after the 286px portrait rail so it wins');
  assert.ok(land > css.indexOf('.app-shell[data-chrome=game] .game-math .question-cloud{width:72%'), 'comes after the 72% card width');
});

test('memory play portrait HUD (design loop 421 · 422): the combo flame joins the pairs row instead of its own third line', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  const q = '@media (orientation:portrait) and (max-width:420px){.app-shell main.game-memory .ribbon-flame{';
  const at = css.indexOf(q);
  assert.ok(at > 0, 'portrait memory HUD rule exists');
  const line = css.slice(at, css.indexOf('\n', at));
  assert.match(line, /\.ribbon-flame\{order:8;margin-right:0;padding:0 8px 0 6px\}/, 'flame before the tray (order 8 < 9)');
  assert.match(line, /\.ribbon-tray\{flex:1 1 0;min-width:0;margin-left:0;gap:3px;padding:0 8px;justify-content:space-between\}/, 'tray takes the rest of the row');
  assert.match(line, /\.ribbon-tray>i\{width:12px;height:20px;border-radius:4px\}/);
  assert.ok(at > css.indexOf('main.game-memory .ribbon-flame{display:flex;order:10;margin-right:auto;height:36px}'), 'after the base order-10 rule so it wins');
  assert.ok(at > css.indexOf('main.game-memory .ribbon-tray{order:9;margin-left:auto;height:36px}'));
  // a flame at order 10 pushed the stretched tray up to the first row at 360 and off screen (421 experiment)
  assert.doesNotMatch(line, /order:10/);
});
