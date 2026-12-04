import assert from 'node:assert/strict';
import test from 'node:test';
import { answerMark, comboFlame, recordGauge, timeDial } from './playHud.ts';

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
