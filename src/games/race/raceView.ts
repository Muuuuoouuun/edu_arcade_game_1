import { ITEM_INFO, RACE_LIMIT, SLOW_FACTOR, SLOW_SECONDS, LAPS, LAP_LENGTH, PREVIEW_DISTANCE, RACE_LENGTH, METERS_PER_UNIT, activeGate, choicesVisible, currentLane, raceLap, type Item, type RaceState } from './engine.ts';

export type CourseDot = { id: string; name: string; at: number; me: boolean };

const share = (distance: number) => Number.isFinite(distance) ? Math.min(1, Math.max(0, distance / RACE_LENGTH)) : 0;

/**
 * The mini course strip: every kart as a 0–1 share of the whole race (three laps), rivals first
 * so the player's dot paints on top. Rivals keep the engine's order, which also fixes their colour.
 */
export function raceCourse(s: Pick<RaceState, 'distance' | 'rivals'>): CourseDot[] {
  return [
    ...s.rivals.map((r, i) => ({ id: `rival-${i}`, name: r.name, at: share(r.distance), me: false })),
    { id: 'me', name: '나', at: share(s.distance), me: true },
  ];
}

export type LapNode = { n: number; state: 'done' | 'on' | 'next' };

/** Three lap nodes; a finished race shows them all done. */
export function lapNodes(s: Pick<RaceState, 'distance' | 'phase'>): LapNode[] {
  const finished = s.phase === 'finished' && s.distance >= RACE_LENGTH;
  const current = finished ? LAPS + 1 : raceLap(s as RaceState);
  return Array.from({ length: LAPS }, (_, i) => ({ n: i + 1, state: i + 1 < current ? 'done' : i + 1 === current ? 'on' : 'next' }));
}

/** Share of the current lap already driven, for the fill behind the lit node. */
export const lapShare = (s: Pick<RaceState, 'distance'>) => Number.isFinite(s.distance) ? Math.min(1, Math.max(0, (s.distance % LAP_LENGTH) / LAP_LENGTH)) : 0;

export type PodiumEntry = { name: string; me: boolean; time: number | null; rival: number | null };

/**
 * Final order for the result podium: finishers by time, then the rest by distance driven.
 * Mirrors `racePlace` (a rival ahead or already finished is above the player).
 */
export function racePodium(s: Pick<RaceState, 'distance' | 'rivals' | 'finishTime'>): PodiumEntry[] {
  const karts = [
    { name: '나', me: true, time: s.finishTime, distance: s.distance, rival: null as number | null },
    ...s.rivals.map((r, i) => ({ name: r.name, me: false, time: r.finishTime, distance: r.distance, rival: i as number | null })),
  ];
  karts.sort((a, b) => a.time !== null && b.time !== null ? a.time - b.time : a.time !== null ? -1 : b.time !== null ? 1 : b.distance - a.distance);
  return karts.map(({ name, me, time, rival }) => ({ name, me, time, rival }));
}

export type RaceTone = 'record' | 'good' | 'try';

/** Ribbon for the race result: place words as before, tone from the record first, then the place. */
export function raceBanner(place: number, finished: boolean, score: number, bestBefore: number): { text: string; tone: RaceTone } {
  const text = !finished ? '다음엔 완주까지!' : place === 1 ? '짜릿한 우승!' : `${place}위 완주!`;
  const tone: RaceTone = score > 0 && score > bestBefore ? 'record' : finished && place <= 2 ? 'good' : 'try';
  return { text, tone };
}

/* Design loop 54: the race clock dial and the pit-stop (pause) sheet. */

export type RaceClock = { sec: number; fill: number; low: boolean; label: string };

/** Time left of the race limit, for the HUD dial: whole seconds, a 0..1 ring and the last 20 s warning. */
export function raceClock(elapsed: number, limit: number): RaceClock {
  const left = Math.max(0, Math.min(limit, limit - (Number.isFinite(elapsed) ? elapsed : 0)));
  const sec = Math.ceil(left);
  return { sec, fill: limit > 0 ? left / limit : 0, low: left < 20, label: `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}` };
}

/**
 * One line for the pit stop: the open question first, then the distance to the next box,
 * then the final sprint once every box is behind.
 */
export function racePauseTip(inGate: boolean, metersToBox: number | null): string {
  if (inGate) return '문제를 읽고 정답 차선으로!';
  if (metersToBox !== null && Number.isFinite(metersToBox)) return `다음 상자까지 ${Math.max(0, Math.ceil(metersToBox))} m · 정답 차선으로!`;
  return '마지막 스퍼트! 결승선까지 달려요';
}

export type PitKart = { name: string; place: number; me: boolean; next: boolean; rival: number | null };
export type PitRoad = { me: number; place: number; lap: number; flags: number[]; order: PitKart[]; gap: number | null; goal: [string, string, string]; aria: string; /** 추격 띠 (design loop 293 · 294): me → metres → the kart just ahead; null when leading or when that kart is home. */ chase: { place: number; gap: number; next: { n: number; name: string; rival: number } } | null };

/**
 * 레이스 길 for the pit stop (design loop 205 · 206): how far the player has driven, where laps 2 and 3
 * start, the running order (the same rule as `racePlace`: a rival ahead or already home is above),
 * and the metres to the kart just ahead — the one a right box would boost past.
 */
export function pitRoad(s: Pick<RaceState, 'distance' | 'rivals'>): PitRoad {
  const ahead = (r: RaceState['rivals'][number]) => r.finishTime !== null || r.distance > s.distance;
  const rivals = s.rivals.map((r, i) => ({ r, i }));
  const above = rivals.filter(x => ahead(x.r)).sort((a, b) => (a.r.finishTime ?? Infinity) - (b.r.finishTime ?? Infinity) || b.r.distance - a.r.distance);
  const below = rivals.filter(x => !ahead(x.r)).sort((a, b) => b.r.distance - a.r.distance);
  const place = above.length + 1, lap = raceLap(s as RaceState), next = above.at(-1);
  const gap = next && next.r.finishTime === null ? Math.max(1, Math.round((next.r.distance - s.distance) * METERS_PER_UNIT)) : null;
  const order: PitKart[] = [
    ...above.map((x, n) => ({ name: x.r.name, place: n + 1, me: false, next: x === next, rival: x.i })),
    { name: '나', place, me: true, next: false, rival: null },
    ...below.map((x, n) => ({ name: x.r.name, place: place + n + 1, me: false, next: false, rival: x.i })),
  ];
  const goal: [string, string, string] = !next ? ['', '1위 달리는 중!', ' 이대로 결승까지'] : gap === null ? [`${next.r.name}는 벌써 결승! `, '남은 자리', '를 지켜요'] : ['정답 상자 = 부스트로 ', next.r.name, ' 추월!'];
  return {
    me: share(s.distance), place, lap, flags: Array.from({ length: LAPS - 1 }, (_, i) => (i + 1) / LAPS), order, gap, goal,
    chase: next && gap !== null ? { place, gap, next: { n: place - 1, name: next.r.name, rival: next.i } } : null,
    aria: `${place}위, ${lap}바퀴째${next ? gap === null ? `, ${next.r.name}는 결승` : `, ${place - 1}위 ${next.r.name}까지 ${gap}m` : ', 선두'}`,
  };
}

/** Answer buttons wear the colour of the box in their lane (the renderer tints lane 2 red and lane 3 blue). */
export const LANE_TONES = ['violet', 'red', 'blue'] as const;

/** The road sign's distance ring: metres to the box and how much of the preview stretch is left (1 → 0). */
export function gateRing(s: Pick<RaceState, 'gates' | 'gateIndex' | 'distance'>): { metres: number; fill: number } | null {
  const gate = activeGate(s as RaceState);
  if (!gate) return null;
  const left = Math.max(0, gate.at - s.distance);
  return { metres: Math.ceil(left * METERS_PER_UNIT), fill: Math.min(1, left / PREVIEW_DISTANCE) };
}

export type StreakCell = 'ok' | 'bad' | 'now' | 'next';

/** One cell per box in the race: answered boxes show right or wrong, the box on screen is ‘now’. */
export function answerStreak(s: Pick<RaceState, 'gates' | 'gateIndex' | 'distance' | 'reviews'>): StreakCell[] {
  const on = activeGate(s as RaceState) ? s.gateIndex : -1;
  return s.gates.map((_, i) => i < s.reviews.length ? (s.reviews[i].correct ? 'ok' : 'bad') : i === on ? 'now' : 'next');
}

/** The aha card for the box just missed: which lane held the answer, the answer and its one-line explanation. */
export function missCard(s: Pick<RaceState, 'notice' | 'reviews'>): { lane: number; answer: string; explanation: string } | null {
  if (s.notice?.kind !== 'wrong') return null;
  const review = s.reviews.at(-1);
  if (!review || review.correct) return null;
  return { lane: review.question.choices.indexOf(review.question.answer), answer: review.question.answer, explanation: review.question.explanation };
}

/* Design loop 94: the race result — lap box track, aha card per box, podium gap tag, start booster. */

export type TrackCell = { i: number; lap: number; slot: number; state: 'ok' | 'bad' | 'miss' | 'none'; item: Item | null; /** What a wrong box did (design loop 153 · 154). */ loss: 'slow' | 'empty' | 'miss' | null };

/** Every box of the race by lap: right (with the item it gave), wrong, missed, or never reached. */
export function resultTrack(s: Pick<RaceState, 'gates' | 'reviews'>): TrackCell[] {
  const perLap = new Map<number, number>();
  return s.gates.map((g, i) => {
    const lap = Math.min(LAPS, Math.floor(g.at / LAP_LENGTH) + 1), slot = (perLap.get(lap) ?? 0) + 1;
    perLap.set(lap, slot);
    const r = s.reviews[i];
    const state = !r ? 'none' : r.correct ? 'ok' : r.outcome === 'miss' ? 'miss' : 'bad';
    const loss = !r || r.correct ? null : r.outcome === 'slow' || r.outcome === 'empty' || r.outcome === 'miss' ? r.outcome : null;
    return { i, lap, slot, state, item: r?.correct ? g.reward : null, loss };
  });
}

export type LossKind = NonNullable<TrackCell['loss']>;
/** The glyph a wrong box shows in place of ✕ (design loop 197 · 198): the reason is the whole cell. */
export const LOSS_GLYPH: Record<LossKind, string> = { slow: '🐢', empty: '꽝', miss: '💨' };
export const LOSS_NAME: Record<LossKind, string> = { slow: '감속', empty: '빈 상자', miss: '놓침' };

/** 이유별 합계 under the result track (design loop 197 · 198): slow · empty · miss in that order, zeros left out. */
export function lossTally(track: Pick<TrackCell, 'loss'>[]): { loss: LossKind; count: number }[] {
  return (['slow', 'empty', 'miss'] as const).map(loss => ({ loss, count: track.filter(c => c.loss === loss).length })).filter(t => t.count > 0);
}

const ORDINAL = ['첫', '두', '세', '네', '다섯'];

/** The aha card for one box of the result track: where it was, what I picked, the answer lane and why. */
export function trackCard(s: Pick<RaceState, 'gates' | 'reviews'>, i: number): { where: string; mine: string; lane: number; answer: string; explanation: string; prompt: string; choices: string[] } | null {
  const cell = resultTrack(s)[i], r = s.reviews[i];
  if (!cell || !r) return null;
  const q = r.question;
  return { where: `${cell.lap}바퀴 · ${ORDINAL[cell.slot - 1] ?? cell.slot} 번째 상자`, mine: r.selected ?? '상자를 놓침', lane: q.choices.indexOf(q.answer), answer: q.answer, explanation: q.explanation, prompt: q.prompt, choices: q.choices };
}

/** ‘n위까지 n초!’ when the kart just above finished within three seconds; the winner gets the gap to 2nd. */
export function podiumGap(podium: Pick<PodiumEntry, 'me' | 'time'>[], within = 3): { text: string; rank: number } | null {
  const k = podium.findIndex(e => e.me), me = podium[k];
  if (!me || me.time === null) return null;
  const other = k === 0 ? podium[1] : podium[k - 1];
  if (!other || other.time === null) return null;
  const gap = Math.abs(me.time - other.time);
  if (gap > within) return null;
  const secs = Math.max(1, Math.ceil(gap));
  return { text: k === 0 ? `2위와 ${secs}초 차!` : `${k}위까지 ${secs}초!`, rank: k + 1 };
}

/** The re-quiz booster: the first wrong (or missed) box of the race, if any. */
export function boosterBox(s: Pick<RaceState, 'reviews'>): number | null {
  const i = s.reviews.findIndex(r => !r.correct);
  return i < 0 ? null : i;
}

/** Design loop 321 · 322: the result screen's gold button that opens the booster box's card in one tap. */
export const BOOST_CALL = '🚀 1문제 풀고 부스터 받기';
/** The box that gold button opens (the first miss, boosterBox), or null once a try was spent or nothing was missed. */
export function boostCall(s: Pick<RaceState, 'reviews'>, tried: boolean): number | null {
  return tried ? null : boosterBox(s);
}

/** A fresh race that starts with one rocket booster in hand (earned on the result screen). */
export function withStartBoost<T extends Pick<RaceState, 'inventory'>>(s: T): T {
  return { ...s, inventory: ['boost', ...s.inventory] };
}

/* Design loop 129 · 130: answer tags over the boxes — the road says what the buttons say. */

/** Boxes closer than this many metres carry their answer above them. */
export const BOX_TAG_METRES = 60;

export type BoxTag = { lane: number; text: string; picked: boolean };

/**
 * The three boxes' tags once the box row is within BOX_TAG_METRES: lane number and answer, and which box
 * the kart is heading into (the lane `passGate` will judge). Null while the row is farther or already passed.
 */
export function boxTags(s: Pick<RaceState, 'gates' | 'gateIndex' | 'distance' | 'x'>): BoxTag[] | null {
  const gate = activeGate(s as RaceState);
  if (!gate) return null;
  const left = gate.at - s.distance;
  if (left < 0 || left * METERS_PER_UNIT > BOX_TAG_METRES) return null;
  const on = currentLane(s.x);
  return gate.question.choices.map((text, lane) => ({ lane, text, picked: lane === on }));
}

/* Design loop 153 · 154: what the wrong boxes cost — a badge per ✕ and the slow-down seconds under the podium gap. */

/** Seconds one slow box costs against full speed: SLOW_SECONDS at SLOW_FACTOR of the speed. */
export const SLOW_COST = SLOW_SECONDS * (1 - SLOW_FACTOR);

/** How many boxes slowed the kart and about how many seconds that cost (overlaps ignored). */
export function slowLoss(reviews: Pick<RaceState['reviews'][number], 'correct' | 'outcome'>[]): { count: number; seconds: number } {
  const count = reviews.filter(r => !r.correct && r.outcome === 'slow').length;
  return { count, seconds: count * SLOW_COST };
}

/**
 * The line under ‘n위까지 n초!’: ‘🐢 감속 n번 ≈ m초’, and ‘감속만 없었어도 n위!’ when the slow-downs cost
 * at least the gap to the kart above. Shown on its own when that gap is too wide for the ‘n위까지’ tag.
 * Null for the winner, an unfinished race or no slow box.
 */
export function lossLine(podium: Pick<PodiumEntry, 'me' | 'time'>[], reviews: Pick<RaceState['reviews'][number], 'correct' | 'outcome'>[]): { text: string; flips: boolean } | null {
  const k = podium.findIndex(e => e.me), me = podium[k], above = podium[k - 1];
  if (k <= 0 || !me || me.time === null || !above || above.time === null) return null;
  const gap = me.time - above.time;
  const loss = slowLoss(reviews);
  if (!loss.count) return null;
  const flips = loss.seconds >= gap;
  return { text: flips ? `🐢 감속만 없었어도 ${k}위!` : `🐢 감속 ${loss.count}번 ≈ ${Math.max(1, Math.round(loss.seconds))}초`, flips };
}

export type ReadyStep = { title: string; sub: string };
export type KartReady = { topic: string | null; steps: [ReadyStep, ReadyStep, ReadyStep]; items: { item: Item; name: string }[]; chips: string[]; goal: string; record: string | null; /** Mini track on the ready panel (design loop 289 · 290): start place and the karts to pass before 1위. */ track: { from: number; cars: number } };
/**
 * Science kart ready panel (design loop 169 · 170): how to play in three numbered steps — read the question,
 * drive into the answer lane, use the item — with the first box's real topic, small lap/time chips, the
 * start place as a goal and the record as something to beat. Touch screens get the on-screen buttons.
 * Design loop 237 · 238: the record joins the fact chips (‘2,210 넘기’) and the goal moves beside 출발.
 */
export function kartReady(s: Pick<RaceState, 'gates'>, place: number, best: number, touch: boolean): KartReady {
  const items = (['boost', 'shield', 'lightning'] as Item[]).map(item => ({ item, name: ITEM_INFO[item].short }));
  return {
    topic: s.gates[0]?.question.topic ?? null,
    steps: [
      { title: '문제 보고', sub: '화면 위 문제' },
      { title: '정답 차선!', sub: touch ? '◀ ▶ 버튼' : '◀ ▶ 또는 1·2·3' },
      { title: '아이템 쓰기', sub: '맞히면 하나씩' },
    ],
    items,
    chips: [`${LAPS}바퀴`, raceClock(0, RACE_LIMIT).label],
    goal: place > 1 ? `${place}위 출발 → 1위!` : '1위를 지켜!',
    record: best > 0 ? `${best.toLocaleString('ko-KR')} 넘기` : null,
    track: { from: Math.max(1, Math.round(place) || 1), cars: Math.max(1, Math.round(place) || 1) - 1 },
  };
}

/** Start button while the track pictures load (design loop 237 · 238): a share for the bar instead of a bare grey ‘준비 중…’. */
export function trackLoad(loaded: number, total: number): { label: string; pct: number } {
  const pct = total > 0 ? Math.round(Math.min(loaded, total) / total * 100) : 0;
  return { label: '트랙 싣는 중…', pct: Math.max(8, pct) };
}

/* Design loop 221 · 222: the pick-now signal — the box is close and no answer lane is chosen yet. */
export const PICK_URGENT_METRES = 25;

/**
 * Metres to the box on screen and whether to flash ‘지금 골라요!’: racing, answer buttons showing,
 * within PICK_URGENT_METRES and no lane chosen (`targetLane` is set by a 1–3 pick, cleared by steering).
 */
export function pickUrgency(s: RaceState): { metres: number; urgent: boolean; lane: number; choice: string } | null {
  const gate = activeGate(s);
  if (!gate) return null;
  const left = Math.max(0, gate.at - s.distance);
  const metres = Math.ceil(left * METERS_PER_UNIT);
  // 그대로 가면 (design loop 277 · 278): the lane the kart sits in and that lane's answer, so the chip says what
  // happens if the child does nothing — steering by hand no longer reads as ‘nothing picked yet’.
  const lane = currentLane(s.x);
  return { metres, urgent: choicesVisible(s) && s.targetLane === null && left > 0 && metres <= PICK_URGENT_METRES, lane, choice: gate.question.choices[lane] ?? '' };
}

/** Share of the wrong-answer slow-down still left, 1 → 0, for the 🐢 bar inside the aha card (design loop 277 · 278). */
export function slowLeft(s: Pick<RaceState, 'slow'>): number {
  return Math.max(0, Math.min(1, s.slow / SLOW_SECONDS));
}
