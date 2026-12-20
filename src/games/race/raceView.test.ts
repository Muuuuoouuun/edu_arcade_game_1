import test from 'node:test';
import assert from 'node:assert/strict';
import { createRace, LAP_LENGTH, LANES, METERS_PER_UNIT, RACE_LENGTH, racePlace } from './engine.ts';
import { lapNodes, lapShare, raceCourse, resultTrack, trackCard, podiumGap, boosterBox, withStartBoost, boxTags, BOX_TAG_METRES, slowLoss, lossLine, lossTally, LOSS_GLYPH, SLOW_COST, kartReady, trackLoad, pitRoad } from './raceView.ts';

test('course: rivals then me, as a share of the whole race, clamped', () => {
  const s = createRace(7);
  const dots = raceCourse({ ...s, distance: RACE_LENGTH / 2 });
  assert.deepEqual(dots.map(d => d.name), [...s.rivals.map(r => r.name), '나']);
  assert.equal(dots.at(-1)!.me, true);
  assert.equal(dots.at(-1)!.at, .5);
  assert.ok(dots.slice(0, 3).every(d => !d.me && d.at > 0 && d.at < .1), 'rivals start a little ahead');
  const wild = raceCourse({ distance: NaN, rivals: [{ ...s.rivals[0], distance: RACE_LENGTH * 2 }] });
  assert.deepEqual(wild.map(d => d.at), [1, 0]);
});

test('lap nodes follow raceLap and finish all done', () => {
  const s = createRace(7);
  assert.deepEqual(lapNodes({ ...s, distance: 0 }).map(n => n.state), ['on', 'next', 'next']);
  assert.deepEqual(lapNodes({ ...s, distance: LAP_LENGTH * 1.2 }).map(n => n.state), ['done', 'on', 'next']);
  assert.deepEqual(lapNodes({ ...s, distance: RACE_LENGTH + 5 }).map(n => n.state), ['done', 'done', 'on'], 'raceLap caps at 3 while racing');
  assert.deepEqual(lapNodes({ ...s, phase: 'finished', distance: RACE_LENGTH }).map(n => n.state), ['done', 'done', 'done']);
  assert.equal(lapShare({ distance: LAP_LENGTH * 1.25 }), .25);
  assert.equal(lapShare({ distance: -4 }), 0);
});

import { raceBanner, racePodium } from './raceView.ts';

test('podium: finishers by time, then the rest by distance; matches racePlace', () => {
  const s = createRace(7);
  const finished = { ...s, distance: RACE_LENGTH, finishTime: 100, place: 2, rivals: [
    { ...s.rivals[0], finishTime: 95, distance: RACE_LENGTH },
    { ...s.rivals[1], finishTime: null, distance: RACE_LENGTH - 50 },
    { ...s.rivals[2], finishTime: 110, distance: RACE_LENGTH },
  ] };
  assert.deepEqual(racePodium(finished).map(e => [e.name, e.time]), [[s.rivals[0].name, 95], ['나', 100], [s.rivals[2].name, 110], [s.rivals[1].name, null]]);
  assert.equal(racePodium(finished).findIndex(e => e.me) + 1, racePlace(finished));
  const timeout = { ...s, distance: 5000, finishTime: null, rivals: s.rivals.map((r, i) => ({ ...r, distance: [6000, 4000, 7000][i], finishTime: null })) };
  assert.deepEqual(racePodium(timeout).map(e => e.name), [s.rivals[2].name, s.rivals[0].name, '나', s.rivals[1].name]);
  assert.equal(racePodium(timeout).findIndex(e => e.me) + 1, racePlace(timeout));
  assert.deepEqual(racePodium(timeout).map(e => e.rival), [2, 0, null, 1], 'rival index keeps each colour');
});

test('race banner keeps the place words and picks a tone', () => {
  assert.deepEqual(raceBanner(1, true, 3000, 2000), { text: '짜릿한 우승!', tone: 'record' });
  assert.deepEqual(raceBanner(3, true, 1000, 2000), { text: '3위 완주!', tone: 'try' });
  assert.deepEqual(raceBanner(2, true, 1000, 2000), { text: '2위 완주!', tone: 'good' });
  assert.deepEqual(raceBanner(4, false, 0, 0), { text: '다음엔 완주까지!', tone: 'try' });
});

test('race clock and pit-stop tip', async () => {
  const { raceClock, racePauseTip } = await import('./raceView.ts');
  assert.deepEqual(raceClock(7, 180), { sec: 173, fill: 173 / 180, low: false, label: '2:53' });
  assert.equal(raceClock(165, 180).low, true);
  assert.equal(raceClock(300, 180).label, '0:00');
  assert.equal(raceClock(Number.NaN, 180).sec, 180);
  assert.equal(racePauseTip(true, 40), '문제를 읽고 정답 차선으로!');
  assert.equal(racePauseTip(false, 189.2), '다음 상자까지 190 m · 정답 차선으로!');
  assert.equal(racePauseTip(false, null), '마지막 스퍼트! 결승선까지 달려요');
});

test('kart v2: distance ring, answer streak and the aha card after a miss', async () => {
  const { gateRing, answerStreak, missCard } = await import('./raceView.ts');
  const { PREVIEW_DISTANCE, METERS_PER_UNIT } = await import('./engine.ts');
  const s = createRace(7);
  assert.equal(gateRing(s), null);
  const near = { ...s, distance: s.gates[0].at - PREVIEW_DISTANCE / 2 };
  const ring = gateRing(near)!;
  assert.equal(ring.fill, .5);
  assert.equal(ring.metres, Math.ceil(PREVIEW_DISTANCE / 2 * METERS_PER_UNIT));
  assert.deepEqual(answerStreak(near).slice(0, 2), ['now', 'next']);
  assert.equal(answerStreak(near).length, s.gates.length);
  const q = s.gates[0].question, wrong = q.choices.find(c => c !== q.answer)!;
  const after = { ...near, gateIndex: 1, reviews: [{ question: q, selected: wrong, correct: false, outcome: 'slow' as const }], notice: { id: 1, kind: 'wrong' as const, title: '', body: '', ttl: 4 } };
  assert.equal(answerStreak(after)[0], 'bad');
  const card = missCard(after)!;
  assert.equal(q.choices[card.lane], q.answer);
  assert.equal(card.explanation, q.explanation);
  assert.equal(missCard({ ...after, notice: { ...after.notice, kind: 'correct' } }), null);
});

test('result: lap box track, aha card per box, podium gap and the start booster', () => {
  const s = createRace(11), g = s.gates;
  const reviews = [
    { question: g[0].question, selected: g[0].question.answer, correct: true, outcome: g[0].reward },
    { question: g[1].question, selected: g[1].question.choices.find(c => c !== g[1].question.answer)!, correct: false, outcome: 'empty' as const },
    { question: g[2].question, selected: null, correct: false, outcome: 'miss' as const },
    { question: g[3].question, selected: g[3].question.answer, correct: true, outcome: g[3].reward },
  ];
  const track = resultTrack({ gates: g, reviews });
  assert.equal(track.length, 9);
  assert.deepEqual(track.map(c => c.state), ['ok', 'bad', 'miss', 'ok', 'none', 'none', 'none', 'none', 'none']);
  assert.deepEqual(track.map(c => `${c.lap}.${c.slot}`), ['1.1', '1.2', '1.3', '2.1', '2.2', '2.3', '3.1', '3.2', '3.3']);
  assert.equal(track[0].item, g[0].reward);
  assert.equal(track[1].item, null);
  assert.deepEqual(track.map(c => c.loss), [null, 'empty', 'miss', null, null, null, null, null, null]);
  const card = trackCard({ gates: g, reviews }, 1)!;
  assert.equal(card.where, '1바퀴 · 두 번째 상자');
  assert.equal(card.mine, reviews[1].selected);
  assert.equal(card.choices[card.lane], g[1].question.answer);
  assert.equal(trackCard({ gates: g, reviews }, 2)!.mine, '상자를 놓침');
  assert.equal(trackCard({ gates: g, reviews }, 6), null);
  assert.deepEqual(podiumGap([{ me: false, time: 88 }, { me: false, time: 91 }, { me: false, time: 94.2 }, { me: true, time: 95.1 }]), { text: '3위까지 1초!', rank: 4 });
  assert.equal(podiumGap([{ me: false, time: 88 }, { me: true, time: 95 }]), null, 'more than three seconds behind');
  assert.deepEqual(podiumGap([{ me: true, time: 80 }, { me: false, time: 82.5 }]), { text: '2위와 3초 차!', rank: 1 });
  assert.equal(podiumGap([{ me: false, time: 88 }, { me: true, time: null }]), null, 'no tag when not finished');
  assert.equal(boosterBox({ reviews }), 1);
  assert.equal(boosterBox({ reviews: reviews.filter(r => r.correct) }), null);
  assert.deepEqual(withStartBoost(createRace(3)).inventory, ['boost']);
});

test('box tags: within 60 m each box carries its lane number and answer, the kart\'s lane is picked', () => {
  const s = createRace(7), gate = s.gates[0];
  const at = (metres: number, x = 0) => ({ ...s, distance: gate.at - metres / METERS_PER_UNIT, x });
  assert.equal(boxTags(at(BOX_TAG_METRES + 5)), null, 'too far: the road keeps its ? boxes');
  const tags = boxTags(at(40, LANES[2]))!;
  assert.deepEqual(tags.map(t => t.text), gate.question.choices, 'same words, same order as the buttons');
  assert.deepEqual(tags.map(t => t.lane), [0, 1, 2]);
  assert.deepEqual(tags.map(t => t.picked), [false, false, true], 'the lane the gate will judge');
  assert.deepEqual(boxTags(at(10, LANES[0]))!.map(t => t.picked), [true, false, false]);
  assert.equal(boxTags(at(BOX_TAG_METRES))!.length, 3, 'exactly 60 m shows');
  assert.equal(boxTags({ ...s, distance: gate.at + 1 }), null, 'passed');
});

test('slow loss (design loop 153 · 154): seconds the slow boxes cost and the line under the podium gap', () => {
  const r = (correct: boolean, outcome: 'slow' | 'empty' | 'miss' | 'boost') => ({ correct, outcome });
  assert.ok(Math.abs(SLOW_COST - 1.344) < 1e-9);
  assert.deepEqual(slowLoss([r(false, 'slow'), r(false, 'empty'), r(true, 'boost'), r(false, 'slow'), r(false, 'miss')]), { count: 2, seconds: 2 * SLOW_COST });
  const podium = [{ me: false, time: 88 }, { me: false, time: 91 }, { me: false, time: 94.2 }, { me: true, time: 95.1 }];
  assert.deepEqual(lossLine(podium, [r(false, 'slow')]), { text: '🐢 감속만 없었어도 3위!', flips: true }, '1.34 s ≥ 0.9 s gap');
  const far = [{ me: false, time: 92 }, { me: true, time: 94.9 }];
  assert.deepEqual(lossLine(far, [r(false, 'slow'), r(false, 'empty')]), { text: '🐢 감속 1번 ≈ 1초', flips: false });
  assert.equal(lossLine(far, [r(false, 'empty')]), null, 'no slow box');
  assert.equal(lossLine([{ me: true, time: 80 }, { me: false, time: 81 }], [r(false, 'slow')]), null, 'winner');
  assert.deepEqual(lossLine([{ me: false, time: 80 }, { me: true, time: 85 }], [r(false, 'slow')]), { text: '🐢 감속 1번 ≈ 1초', flips: false }, 'shown alone past the gap tag');
  assert.equal(lossLine([{ me: false, time: 80 }, { me: true, time: null }], [r(false, 'slow')]), null, 'unfinished');
});

test('kart ready: three how-to steps with the first box topic, laps and time chips, start place goal (design loop 170)', () => {
  const s = createRace(7);
  const r = kartReady(s, racePlace(s), 2210, false);
  assert.equal(r.topic, s.gates[0].question.topic, 'the first box topic, not a made-up example');
  assert.deepEqual(r.steps.map(x => x.title), ['문제 보고', '정답 차선!', '아이템 쓰기']);
  assert.equal(r.steps[1].sub, '◀ ▶ 또는 1·2·3');
  assert.deepEqual(r.items.map(x => x.name), ['부스터', '쉴드', '번개']);
  assert.deepEqual(r.chips, ['3바퀴', '3:00']);
  assert.equal(r.goal, `${racePlace(s)}위 출발 → 1위!`);
  assert.equal(r.record, '2,210 넘기', 'the record sits in the fact chips (design loop 238)');
  const touch = kartReady(s, 1, 0, true);
  assert.equal(touch.steps[1].sub, '◀ ▶ 버튼', 'touch screens point at the on-screen buttons');
  assert.equal(touch.goal, '1위를 지켜!');
  assert.equal(touch.record, null, 'no record yet: nothing to beat');
  assert.equal(kartReady({ gates: [] }, 4, 0, false).topic, null);
  assert.deepEqual(kartReady(s, 4, 0, false).track, { from: 4, cars: 3 }, 'mini track: 4위 with three karts to pass (design loop 290)');
  assert.deepEqual(touch.track, { from: 1, cars: 0 });
  assert.deepEqual(kartReady(s, NaN, 0, false).track, { from: 1, cars: 0 }, 'a broken place never draws a negative road');
});

test('track load bar (design loop 238): share of pictures loaded, never an empty bar', () => {
  assert.deepEqual(trackLoad(0, 3), { label: '트랙 싣는 중…', pct: 8 });
  assert.deepEqual(trackLoad(2, 3), { label: '트랙 싣는 중…', pct: 67 });
  assert.equal(trackLoad(3, 3).pct, 100);
  assert.equal(trackLoad(5, 3).pct, 100);
  assert.equal(trackLoad(0, 0).pct, 8);
});

test('이유별 합계 (design loop 198): slow · empty · miss order, zeros left out, one glyph per reason', () => {
  const cell = (loss: 'slow' | 'empty' | 'miss' | null) => ({ loss });
  assert.deepEqual(lossTally([cell('empty'), cell('slow'), cell(null), cell('miss'), cell('slow'), cell('empty'), cell('empty')]), [{ loss: 'slow', count: 2 }, { loss: 'empty', count: 3 }, { loss: 'miss', count: 1 }]);
  assert.deepEqual(lossTally([cell(null), cell('empty')]), [{ loss: 'empty', count: 1 }]);
  assert.deepEqual(lossTally([cell(null)]), []);
  assert.deepEqual(Object.values(LOSS_GLYPH), ['🐢', '꽝', '💨']);
});

test('레이스 길 at the pit stop (design loop 206): order like racePlace, the gap to the kart just ahead', () => {
  const rival = (name: string, distance: number, finishTime: number | null = null) => ({ name, distance, x: 0, pace: 100, slow: 0, finishTime });
  const mid = pitRoad({ distance: 3500, rivals: [rival('라임', 3628), rival('코코', 4000), rival('루키', 3100)] });
  assert.deepEqual(mid.order.map(k => `${k.place}${k.name}${k.next ? '*' : ''}`), ['1코코', '2라임*', '3나', '4루키']);
  assert.equal(mid.place, 3); assert.equal(mid.lap, 2);
  assert.equal(mid.gap, Math.round(128 * 0.47), 'metres to 라임, in the same scale as the road sign');
  assert.deepEqual(mid.goal, ['정답 상자 = 부스트로 ', '라임', ' 추월!']);
  assert.equal(mid.aria, '3위, 2바퀴째, 2위 라임까지 60m');
  assert.deepEqual(mid.flags, [1 / 3, 2 / 3]);
  assert.ok(Math.abs(mid.me - 3500 / 9000) < 1e-9);
  assert.deepEqual(mid.order.map(k => k.rival), [1, 0, null, 2], 'rival index keeps the mini-course colour');
  const lead = pitRoad({ distance: 5000, rivals: [rival('라임', 100), rival('코코', 200), rival('루키', 300)] });
  assert.equal(lead.place, 1); assert.equal(lead.gap, null);
  assert.deepEqual(lead.goal, ['', '1위 달리는 중!', ' 이대로 결승까지']);
  assert.equal(lead.aria, '1위, 2바퀴째, 선두');
  const home = pitRoad({ distance: 8800, rivals: [rival('라임', 9000, 61), rival('코코', 8000), rival('루키', 7000)] });
  assert.equal(home.order[0].name, '라임'); assert.equal(home.gap, null, 'a finished kart cannot be caught');
  assert.equal(home.goal[1], '남은 자리');
  const tie = pitRoad({ distance: 100, rivals: [rival('라임', 100.2), rival('코코', 9000, 70), rival('루키', 9000, 64)] });
  assert.deepEqual(tie.order.slice(0, 2).map(k => k.name), ['루키', '코코'], 'finishers by time');
  assert.equal(tie.gap, 1, 'never 0m');
  assert.deepEqual(mid.chase, { place: 3, gap: 60, next: { n: 2, name: '라임', rival: 0 } }, '추격 띠 (design loop 294): me, metres, the kart just ahead');
  assert.equal(lead.chase, null, 'leading: nobody to chase');
  assert.equal(home.chase, null, 'the kart ahead is home: keep the goal line only');
  assert.equal(tie.chase?.gap, 1);
});

test('pickUrgency flashes only when the box is close, choices show and no lane is picked', async () => {
  const { pickUrgency, PICK_URGENT_METRES } = await import('./raceView.ts');
  const { selectLane } = await import('./engine.ts');
  const base = { ...createRace(7), phase: 'racing' as const };
  const at = base.gates[0].at;
  assert.equal(pickUrgency({ ...base, distance: 0 }), null, 'box not on screen yet');
  const far = pickUrgency({ ...base, distance: at - 200 })!;
  assert.equal(far.urgent, false); assert.equal(far.metres, Math.ceil(200 * METERS_PER_UNIT));
  const near = { ...base, distance: at - 40 };
  const n = pickUrgency(near)!;
  assert.ok(n.metres <= PICK_URGENT_METRES); assert.equal(n.urgent, true);
  assert.equal(pickUrgency(selectLane(near, 2))!.urgent, false, 'a pick switches it off');
  assert.equal(pickUrgency({ ...near, phase: 'paused' })!.urgent, false, 'not while paused');
  assert.equal(pickUrgency({ ...base, gateIndex: base.gates.length }), null);
});

test('그대로 가면 (design loop 277 · 278): the chip names the lane the kart sits in and that answer; the aha card bar is the slow left', async () => {
  const { pickUrgency, slowLeft } = await import('./raceView.ts');
  const { selectLane, LANES, SLOW_SECONDS } = await import('./engine.ts');
  const base = { ...createRace(7), phase: 'racing' as const };
  const near = { ...base, distance: base.gates[0].at - 40 };
  const choices = base.gates[0].question.choices;
  for (const lane of [0, 1, 2]) {
    const u = pickUrgency({ ...near, x: LANES[lane] })!;
    assert.equal(u.lane, lane, 'steering by hand moves the chip lane');
    assert.equal(u.choice, choices[lane]);
    assert.equal(u.urgent, true, 'still asks while nothing is picked');
  }
  assert.equal(pickUrgency(selectLane({ ...near, x: LANES[0] }, 2))!.urgent, false, 'a 1–3 pick still switches it off');
  assert.equal(slowLeft({ slow: SLOW_SECONDS }), 1);
  assert.equal(slowLeft({ slow: SLOW_SECONDS / 2 }), .5);
  assert.equal(slowLeft({ slow: 0 }), 0);
  const tsx = (await import('node:fs')).readFileSync(new URL('../../components/RaceGame.tsx', import.meta.url), 'utf8');
  assert.ok(!tsx.includes('className="race-stamp"'), 'no separate 앗! stamp beside the aha card');
});

test('간격은 리본 아래 한 자리 (design loop 265 · 266): the gap line sits once in the podium, not on a step', async () => {
  const { readFileSync } = await import('node:fs');
  const tsx = readFileSync(new URL('../../components/RaceGame.tsx', import.meta.url), 'utf8'), css = readFileSync(new URL('../../race.css', import.meta.url), 'utf8');
  const step = tsx.slice(tsx.indexOf('className={`kr-step'), tsx.indexOf('<span className="kr-face"'));
  assert.ok(step.length > 0 && !step.includes('kr-gap'), 'no gap tag inside a podium step');
  assert.match(tsx, /\{podium\.some\(e => e\.me\) && \(gap \|\| loss\) \? <em className="kr-gap"/, 'one gap tag, first in the podium');
  assert.doesNotMatch(css, /\.kr-p\d \.kr-gap|\.kr-step \.kr-gap|\.kr-gap:after/, 'no per-rank nudges or tail left');
  assert.match(css, /\.kr-gap\{position:absolute;left:50%;top:12px;/);
  assert.match(css, /@media \(min-width:1200px\) and \(min-height:760px\)\{\.result-stage:has\(\.kr-podium\)\{zoom:1\.3\}\}/);
});

test('booster call: one gold button opens the first-miss box, ring on that box, gone after a try (design loop 321 · 322)', async () => {
  const { boostCall, BOOST_CALL, boosterBox } = await import('./raceView.ts');
  const r = (correct: boolean) => ({ correct }) as never;
  const reviews = [r(true), r(false), r(true), r(false)];
  assert.equal(boostCall({ reviews }, false), 1);
  assert.equal(boostCall({ reviews }, false), boosterBox({ reviews }));
  assert.equal(boostCall({ reviews }, true), null, 'one try only');
  assert.equal(boostCall({ reviews: [r(true), r(true)] }, false), null, 'nothing to retry');
  assert.match(BOOST_CALL, /^🚀 1문제 풀고 부스터 받기$/);
  const { readFileSync } = await import('node:fs');
  const tsx = readFileSync(new URL('../../components/RaceGame.tsx', import.meta.url), 'utf8'), css = readFileSync(new URL('../../race.css', import.meta.url), 'utf8');
  assert.match(tsx, /className="kr-boost-go" onClick=\{\(\) => open\(call\)\}/);
  assert.match(tsx, /data-booster=\{c\.i === call \|\| undefined\}/);
  assert.doesNotMatch(tsx, /✕ 상자 다시 맞히면/);
  assert.match(css, /\.kr-boost-go\{[^}]*linear-gradient\(#ffe48a,#f0b72c\)/);
  assert.match(css, /button\.kr-box\[data-booster\]\{[^}]*animation:kr-booster/);
  assert.match(css, /prefers-reduced-motion:reduce\)\{button\.kr-box\[data-booster\]\{animation:none/);
});

test('design loop 329 · 330: the reading phase says "read first" in one place, so the question keeps the whole card', async () => {
  const { readFileSync } = await import('node:fs');
  const tsx = readFileSync(new URL('../../components/RaceGame.tsx', import.meta.url), 'utf8'), css = readFileSync(new URL('../../race.css', import.meta.url), 'utf8');
  assert.doesNotMatch(tsx, /race-read-first|먼저 문제를 읽어요/, 'no second "read first" line squeezed beside the question');
  assert.doesNotMatch(css, /race-read-first/);
  assert.match(tsx, /'문제를 읽고 정답 상자로!'/, 'the coach line under the road still says it');
});

test('design loop 341 · 342: portrait ready panel trims its padding so the three step cards breathe', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../../race.css', import.meta.url), 'utf8');
  const at = css.lastIndexOf('@media (orientation:portrait) and (max-width:600px){');
  assert.ok(at > 0, 'a portrait phone block');
  const block = css.slice(at, css.indexOf('\n}', at));
  assert.match(block, /\.race-ready-overlay\{padding:8px\}/);
  assert.match(block, /\.race-ready-panel\{padding:18px 12px 22px\}/);
  assert.match(block, /\.race-ready-panel>\.art\{width:184px;height:162px\}/);
  assert.match(block, /\.race-steps>li>b\{font-size:17px\}/);
  assert.match(block, /\.race-steps>li>small\{font-size:12px\}/);
  assert.ok(at > css.indexOf('.race-steps>li>small{font-size:11px'), 'after the base step rules, so it wins');
  assert.match(css, /@media \(min-width:1200px\) and \(min-height:720px\)\{\.race-ready-panel\{zoom:1\.16\}\}/, 'desktop zoom unchanged');
});

test('kart result booster button stays readable on a landscape phone: 32px / 13px, not 28px / 11px (design loop 369 · 370)', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../../race.css', import.meta.url), 'utf8');
  const land = css.match(/@media\(orientation:landscape\) and \(max-height:540px\)\{\.kr-boost-go\{([^}]*)\}([^}]*\})?\}/);
  assert.ok(land, 'landscape booster rule');
  assert.match(land[1], /height:32px/);
  assert.match(land[1], /font-size:13px/);
  assert.doesNotMatch(land[1], /font-size:11px/);
  assert.match(land[2] ?? '', /\.kr-boost-go i\{font-size:15px\}/);
});

test('small phones (design loop 377 · 378): portrait drops the stage floor, very short landscape hides the keep chip', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../../race.css', import.meta.url), 'utf8');
  const port = '@media (orientation:portrait) and (max-height:620px){.race-page .race-stage{min-height:0}}';
  const land = '@media (orientation:landscape) and (max-height:340px){.race-page .race-pick-now{display:none}}';
  assert.ok(css.includes(port), '320×568: no 590px floor');
  assert.ok(css.includes(land), '568×320: no chip over the question');
  assert.ok(css.indexOf(port) > css.lastIndexOf('min-height:590px'), 'after the 590px floor so it wins');
  assert.ok(css.indexOf(land) > css.indexOf('.race-pick-now[data-keep]{display:flex'), 'after the keep chip display:flex');
  assert.match(css, /\.race-page \.race-pick-now\{display:none\}/, '.race-page prefix beats .race-pick-now[data-keep] specificity');
});

test('kart ready panel keeps two columns on 568 landscape (design loop 389 · 390)', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../../race.css', import.meta.url), 'utf8');
  const rule = '@media (orientation:landscape) and (max-height:520px) and (max-width:600px){.race-page .race-ready-panel{display:grid;grid-template-columns:140px minmax(0,1fr)';
  const at = css.indexOf(rule);
  assert.ok(at > 0, 'the ≤600 short-landscape ready rule exists');
  const stacked = css.indexOf('.race-ready-panel{display:block;padding:17px 21px 23px');
  assert.ok(stacked >= 0 && stacked < at, 'comes after the max-width:600 display:block stack');
  const short = css.indexOf('.race-ready-panel{grid-template-columns:200px minmax(0,1fr)');
  assert.ok(short >= 0 && short < at, 'comes after the short-landscape column rule');
  assert.ok(css.slice(at).includes('.race-page .race-ready-panel .race-go{min-height:46px;font-size:22px}'), 'start button fits');
});

test('kart result v8 on short portrait phones (design loop 425 · 426): the podium no longer spills over the score', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../../race.css', import.meta.url), 'utf8');
  const q = '@media (orientation:portrait) and (max-height:600px){.result-stage .rs-hero:has(.kr-podium){height:auto}';
  const at = css.indexOf(q);
  assert.ok(at > 0, 'v8 rule exists');
  const line = css.slice(at, css.indexOf('\n', at));
  assert.match(line, /\.result-stage \.kr-podium\{zoom:\.5\}\.result-stage \.kr-podium \.kr-gap\{zoom:1\.8\}/, 'half-size podium, gap pill scaled back to ~0.9');
  assert.match(line, /\.result-stage \.kr-box\{width:20px;height:20px;font-size:11px\}/, 'lap boxes fit inside the card');
  assert.ok(at > css.indexOf('.kr-podium{position:relative;display:flex;'), 'after the base podium');
  assert.ok(at > css.indexOf('@media(max-width:420px){.kr-track{gap:3px;'), 'after the narrow-phone track rule');
  // only the race result has a podium: other mini-game heroes keep the 13dvh height
  assert.doesNotMatch(line, /\.rs-hero\{height:auto\}/);
  const styles = readFileSync(new URL('../../styles.css', import.meta.url), 'utf8');
  assert.ok(styles.includes('.rs-hero{height:min(13dvh,110px)}'));
});
