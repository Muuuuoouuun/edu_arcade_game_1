/** Display-only helpers for the mini-game ribbon (design loop 46). Pure: never change a round. */

export const ROUND_MS = 60_000;
export const LOW_MS = 10_000;
/** Combo at which fever (score ×2) starts; the same rule Game uses for its fever look. */
export const FEVER_COMBO = 5;

export type Dial = { sec: number; fill: number; low: boolean };

/** Round clock as whole seconds left, a 0..1 ring fill and the last-ten-seconds warning. */
export function timeDial(remainingMs: number, totalMs = ROUND_MS): Dial {
  const left = Math.max(0, Math.min(totalMs, Number.isFinite(remainingMs) ? remainingMs : 0));
  return { sec: Math.ceil(left / 1000), fill: totalMs > 0 ? left / totalMs : 0, low: left < LOW_MS };
}

export type RecordGauge = { fill: number; beaten: boolean; label: string };

/**
 * Progress toward the best score held before this round. A first round has no record to chase,
 * so the gauge reads '첫 기록' and fills with the score only once there is one.
 */
export function recordGauge(score: number, best: number): RecordGauge {
  const s = Math.max(0, score);
  if (!(best > 0)) return { fill: s > 0 ? 1 : 0, beaten: false, label: '첫 기록' };
  if (s > best) return { fill: 1, beaten: true, label: 'NEW!' };
  return { fill: s / best, beaten: false, label: `최고 ${best.toLocaleString('ko-KR')}` };
}

export type ComboFlame = { combo: number; fever: boolean; pips: number };

/** Combo chip: fever from FEVER_COMBO in a row; pips count toward it (full while in fever). */
export function comboFlame(combo: number): ComboFlame {
  const n = Math.max(0, Math.trunc(combo) || 0);
  return { combo: n, fever: n >= FEVER_COMBO, pips: Math.min(FEVER_COMBO, n) };
}

export type AnswerMark = 'ok' | 'no' | 'dim' | null;

/**
 * How one choice looks while the last answer is shown: the right answer is marked ok,
 * a wrong pick no, the rest dim. Null while waiting for an answer.
 */
export function answerMark(choice: string, feedback: { selected: string; answer: string; correct: boolean } | null | undefined): AnswerMark {
  if (!feedback) return null;
  if (choice === feedback.answer) return 'ok';
  if (choice === feedback.selected) return 'no';
  return 'dim';
}

/** Shape badges for the four quiz choices, so they differ by shape as well as colour. */
export const CHOICE_SHAPES = ['●', '▲', '■', '◆'] as const;

/** The shape chip in ‘아하! 정답은 ▲ 온조’ (design loop 273 · 274): the correct choice's slot and shape, so the card points at the tile. */
export function ahaMark(choices: readonly string[], answer: string): { slot: number; shape: string } | null {
  const slot = choices.indexOf(answer);
  return slot < 0 || slot >= CHOICE_SHAPES.length ? null : { slot: slot + 1, shape: CHOICE_SHAPES[slot] };
}

/* Design loop 50: memory card faces, pair tray and the shared pause sheet. */

export const MEMORY_PAIRS = 6;

/** Memory cards are dealt as [word, meaning] per pair (makeMemoryCards): even ids are English. */
export function cardSide(id: number): 'en' | 'ko' {
  return id % 2 === 0 ? 'en' : 'ko';
}

export type CardLook = 'back' | 'up' | 'hit' | 'no' | 'done';

/**
 * How one memory card looks: face down, face up, glowing as a fresh pair (`fresh` is the pair
 * just matched, or two matching cards about to resolve), red when two face-up cards differ,
 * pressed in once matched earlier.
 */
export function memoryCardLook(card: { id: number; pair: number }, flipped: { id: number; pair: number }[], matched: number[], fresh: number | null): CardLook {
  if (matched.includes(card.pair)) return card.pair === fresh ? 'hit' : 'done';
  if (!flipped.some(c => c.id === card.id)) return 'back';
  if (flipped.length < 2) return 'up';
  return flipped[0].pair === flipped[1].pair ? 'hit' : 'no';
}

/** Six tray sockets, filled one per matched pair. */
export function pairTray(matched: number, total = MEMORY_PAIRS): boolean[] {
  const n = Math.max(0, Math.min(total, Math.trunc(matched) || 0));
  return Array.from({ length: total }, (_, i) => i < n);
}

/** Points the round adds for a pair matched at this combo (useRound: 300 + combo × 30). */
export function pairPoints(combo: number): number {
  return 300 + Math.max(0, Math.trunc(combo) || 0) * 30;
}

/**
 * One line for the pause sheet, from the round itself. Memory counts the pairs left;
 * the others point at fever first, then the record.
 */
export function playPauseTip(game: string, score: number, best: number, combo: number, matched = 0): string {
  const toBest = best > 0 && score <= best ? `최고까지 ${(best - score + 1).toLocaleString('ko-KR')}점` : null;
  if (game === 'memory') {
    const left = `남은 짝 ${Math.max(0, MEMORY_PAIRS - matched)}개!`;
    return toBest ? `${toBest} · ${left}` : left;
  }
  const flame = comboFlame(combo);
  if (flame.fever) return 'FEVER 중! 점수 ×2 이어 가요';
  if (flame.combo > 0) return `${FEVER_COMBO - flame.combo}콤보 더 → FEVER 점수 ×2`;
  if (toBest) return toBest;
  if (best > 0) return '새 기록 중! 이대로 끝까지';
  return '연속으로 맞히면 콤보 불꽃이 커져요';
}

/** Countdown length in counts (3 · 2 · 1); `useRound` steps one count per tick. */
export const COUNT_FROM = 3;
export type CountdownGoal = { text: string; sub: string | null };
/** One worked example shown while counting down (design loop 209 · 210): the question, four bubbles, which one is right. */
export type CountdownDemo = { question: string; choices: [string, string, string, string]; answer: 0 | 1 | 2 | 3 };
/**
 * Size step for a memory card word (design loop 297 · 298): long English words shrink and stay on one line,
 * instead of breaking mid-word (‘knowled / ge’). null keeps the card's own size.
 */
/**
 * Design loop 305 · 306: how far apart (px) two boxes' horizontal centres sit — the word-catch desktop column
 * (question card above, answer bubbles below) should read as one column, so this stays within a few px.
 */
export function columnDrift(a: { left: number; width: number }, b: { left: number; width: number }): number {
  return Math.round(Math.abs(a.left + a.width / 2 - (b.left + b.width / 2)));
}

/**
 * Design loop 309 · 310: number pop on a wide screen (≥900×620). The answer row is padded by `alignPct` % of the stage so
 * its centre lands under the question card (the rocket mascot pushes the card right); the fever rail head reads at `railHead` px.
 */
export const MATH_DESK = { alignPct: 28, bubble: 150, railHead: 15, pip: 20 } as const;

export function fitWord(label: string): 'l' | 'xl' | null {
  const n = [...label.trim()].length;
  return n >= 10 ? 'xl' : n >= 8 ? 'l' : null;
}

export type CountdownBrief = { verb: string; rule: string; goal: CountdownGoal; demo: CountdownDemo | null; keys: boolean };
const DEMOS: Record<string, CountdownDemo> = {
  math: { question: '3 + 5 = ?', choices: ['6', '8', '7', '9'], answer: 1 },
  // word catch shows the meaning and asks for the English word (wordChip: ‘뜻 → 영어’)
  word: { question: '사과', choices: ['chair', 'apple', 'book', 'future'], answer: 1 },
  quiz: { question: '무지개는 몇 색?', choices: ['5', '6', '7', '8'], answer: 2 },
};
/**
 * Countdown v3 (design loop 209 · 210): one goal banner instead of chips the HUD already shows
 * (beat your best, or set a first record), a worked example instead of a rule line, and the start word.
 * Memory has no example: its cards are face up while counting.
 */
export function countdownBrief(game: string, best: number): CountdownBrief {
  const goal: CountdownGoal = best > 0 ? { text: `${best.toLocaleString('ko-KR')}점 넘기기`, sub: '내 최고' } : { text: '첫 기록 만들기', sub: null };
  if (game === 'memory') return { verb: '찾아라!', rule: 'EN ↔ 뜻 짝!', goal, demo: null, keys: false };
  if (game === 'word') return { verb: '캐치!', rule: '뜻에 맞는 단어를 캐치!', goal, demo: DEMOS.word, keys: true };
  return { verb: '팡팡!', rule: '정답 버블을 팡!', goal, demo: DEMOS[game === 'quiz' ? 'quiz' : 'math'], keys: true };
}

/** The ring around the count fills a third per count; dots light up the same way. */
export function countRing(count: number, from = COUNT_FROM): { fill: number; lit: number } {
  const lit = Math.max(0, Math.min(from, from + 1 - count));
  return { fill: lit / from, lit };
}

/** Memory shows every card face up while counting down, then flips them all at the start. */
export const MEMORY_PEEK = true;
export function memoryPeek(game: string, phase: string): boolean {
  return MEMORY_PEEK && game === 'memory' && phase === 'countdown';
}

/** Word catch v2 (design loop 74): each choice gets its own bubble colour by position, so the four never look alike. */
export const WORD_TONES = ['pink', 'gold', 'sky', 'leaf'] as const;
export type WordTone = typeof WORD_TONES[number];
export function wordTone(index: number): WordTone { return WORD_TONES[((index % 4) + 4) % 4]; }
/** The question card's chip: what to do and which question this is (1-based). */
export function wordChip(index: number): string { return `뜻 → 영어 · ${Math.max(0, Math.floor(index)) + 1}번째`; }

/** Operation chip for 숫자 팡팡: one operator names it (＋ 덧셈), mixed operators read 혼합 계산. */
const MATH_OPS: Record<string, { sign: string; name: string }> = { '+': { sign: '＋', name: '덧셈' }, '-': { sign: '－', name: '뺄셈' }, '×': { sign: '×', name: '곱셈' }, '÷': { sign: '÷', name: '나눗셈' } };
export function mathOp(prompt: string): { sign: string; name: string } {
  const ops = [...new Set(prompt.match(/[+\-×÷]/g) ?? [])];
  if (ops.length === 1) return MATH_OPS[ops[0]];
  if (ops.length === 0) return { sign: '＝', name: '계산' };
  return { sign: ops.map(o => MATH_OPS[o].sign).join(''), name: '혼합 계산' };
}
export type WeakOp = { sign: string; name: string; right: number; total: number };
/**
 * ‘약점’ chip on the 숫자 팡팡 result (design loop 165 · 166): the operation answered worst this round —
 * lowest share right, then more misses, then the one met later. Null when nothing was missed.
 */
export function weakOp(trail: { ok: boolean; prompt: string }[]): WeakOp | null {
  const by = new Map<string, WeakOp & { last: number }>();
  trail.forEach((t, i) => {
    const op = mathOp(t.prompt);
    const e = by.get(op.sign) ?? { ...op, right: 0, total: 0, last: 0 };
    e.total++; if (t.ok) e.right++; e.last = i;
    by.set(op.sign, e);
  });
  const weak = [...by.values()].filter(e => e.right < e.total)
    .sort((a, b) => a.right / a.total - b.right / b.total || (b.total - b.right) - (a.total - a.right) || b.last - a.last)[0];
  return weak ? { sign: weak.sign, name: weak.name, right: weak.right, total: weak.total } : null;
}
/** Design loop 233 · 234: the weak operation as a word pill on the math result's catch line — ‘약점 뺄셈’ + ‘6/10’. */
export function weakPill(w: WeakOp): { label: string; score: string; aria: string } {
  return { label: `약점 ${w.name}`, score: `${w.right}/${w.total}`, aria: `약점 ${w.name}, ${w.total}문제 중 ${w.right}개 맞힘` };
}
export function mathChip(prompt: string, level: number): string {
  const op = mathOp(prompt);
  return `${op.sign} ${op.name} · 레벨 ${Math.max(1, Math.floor(level))}`;
}

/* Design loop 141 · 142: level steps — the engine moves up a level every MATH_LEVEL_SIZE questions (max 10). */
export const MATH_LEVEL_SIZE = 6;
export const MATH_LAST_LEVEL = 10;
/** The operation a level brings in for the first time (only those levels). */
const LEVEL_NEW_OP: Record<number, { sign: string; name: string }> = { 2: MATH_OPS['-'], 5: MATH_OPS['×'], 6: MATH_OPS['÷'], 7: { sign: '＋×', name: '혼합 계산' } };
export type MathLevelSteps = { level: number; done: number; total: number; last: boolean; next: { sign: string; name: string } | null; label: string };
/** Where question `index` (0-based) sits in its level: steps done before it, and the new operation the next level brings, if any. */
export function mathLevelSteps(index: number): MathLevelSteps {
  const i = Math.max(0, Math.floor(index));
  const level = Math.min(MATH_LAST_LEVEL, Math.floor(i / MATH_LEVEL_SIZE) + 1);
  const last = level === MATH_LAST_LEVEL;
  const done = last ? 0 : i % MATH_LEVEL_SIZE;
  const next = last ? null : LEVEL_NEW_OP[level + 1] ?? null;
  const label = last ? `레벨 ${level}, 마지막 레벨` : `레벨 ${level}, ${MATH_LEVEL_SIZE}문제 중 ${done + 1}번째${next ? `, 다음 레벨 ${next.name}` : ''}`;
  return { level, done, total: MATH_LEVEL_SIZE, last, next, label };
}

/**
 * The equation's answer slot: ? while asking, the answer once it was caught — and after a miss (design loop 117 · 118)
 * the answer too, marked missed, with the number that was picked so the card can show it struck through.
 */
export function mathSlot(answer: string, feedback: { correct: boolean; selected?: string } | null | undefined): { text: string; solved: boolean; missed: boolean; picked?: string } {
  if (!feedback) return { text: '?', solved: false, missed: false };
  return feedback.correct ? { text: answer, solved: true, missed: false } : { text: answer, solved: false, missed: true, ...(feedback.selected ? { picked: feedback.selected } : {}) };
}

export type MathDots = { n: number; cols: number; tone: 'a' | 'b'; cross: number };
export type MathPicture = { kind: 'add' | 'sub' | 'mul' | 'div'; groups: MathDots[]; sep: string | null; label: string; text: string };
/** Most dots a miss picture draws; bigger sums keep the plain ‘아하! 정답은 n’ line. */
export const MATH_PICTURE_MAX = 30;
/**
 * Miss picture on 숫자 팡팡 (design loop 185 · 186): why the answer is what it is, drawn as dots —
 * ＋ two groups in two colours, － the first group with the taken ones struck, × a rows × cols grid, ÷ the dots laid in rows.
 * Null for mixed prompts, more than MATH_PICTURE_MAX dots, or a division that does not come out even.
 */
export function mathPicture(prompt: string): MathPicture | null {
  const m = prompt.trim().match(/^(\d+)\s*([+\-×÷])\s*(\d+)$/);
  if (!m) return null;
  const a = Number(m[1]), op = m[2], b = Number(m[3]);
  const row = (n: number) => Math.max(1, Math.min(5, n));
  if (op === '+') {
    if (a + b === 0 || a + b > MATH_PICTURE_MAX) return null;
    const groups: MathDots[] = [{ n: a, cols: row(a), tone: 'a' as const, cross: 0 }, { n: b, cols: row(b), tone: 'b' as const, cross: 0 }].filter(g => g.n > 0);
    return { kind: 'add', groups, sep: groups.length > 1 ? '+' : null, label: `= ${a + b}개`, text: `${a}개와 ${b}개를 모으면 ${a + b}개` };
  }
  if (op === '-') {
    if (a === 0 || a > MATH_PICTURE_MAX || b > a) return null;
    return { kind: 'sub', groups: [{ n: a, cols: row(a), tone: 'a', cross: b }], sep: null, label: `${a}개에서 ${b}개 빼면 ${a - b}`, text: `${a}개에서 ${b}개 빼면 ${a - b}개` };
  }
  if (op === '×') {
    if (a * b === 0 || a * b > MATH_PICTURE_MAX) return null;
    return { kind: 'mul', groups: [{ n: a * b, cols: b, tone: 'a', cross: 0 }], sep: null, label: `${a}줄 × ${b}개 = ${a * b}`, text: `${b}개씩 ${a}줄이면 ${a * b}개` };
  }
  if (b === 0 || a === 0 || a > MATH_PICTURE_MAX || a % b) return null;
  return { kind: 'div', groups: [{ n: a, cols: a / b, tone: 'a', cross: 0 }], sep: null, label: `${b}줄로 나누면 한 줄에 ${a / b}`, text: `${a}개를 ${b}줄로 나누면 한 줄에 ${a / b}개` };
}

/** Math pop miss (design loop 117 · 118): the filled aha slot stays up as long as the word catch pair. */
export const MATH_AHA_MS = 1100;

/* Design loop 82: quiz-show stage — topic medal and wheel, "aha" card after a miss. */

/** How long a missed quiz question stays up with its one-line explanation (the clock holds meanwhile). */
export const QUIZ_AHA_MS = 1600;

/** Longest a quiz miss holds its aha card (design loop 273 · 274). */
export const QUIZ_AHA_MAX_MS = 3600;

/**
 * Reading time for a quiz aha card (design loop 273 · 274): 1.6 s plus 45 ms a letter of the explanation, at most
 * 3.6 s — a 40-letter explanation used to vanish after 1.6 s, before a child could read it. The clock holds meanwhile.
 */
export function quizAhaMs(explanation?: string): number {
  if (!explanation) return QUIZ_AHA_MS;
  const letters = [...explanation.replace(/\s+/g, '')].length;
  return Math.min(QUIZ_AHA_MAX_MS, QUIZ_AHA_MS + Math.round(letters * 45));
}

/** Feedback pause before the next question: quick on a hit, longer on a quiz miss so the aha card can be read. */
export function feedbackDelay(game: string, correct: boolean, explanation?: string): number {
  if (correct) return 280;
  return game === 'quiz' ? quizAhaMs(explanation) : game === 'word' ? WORD_AHA_MS : game === 'math' ? MATH_AHA_MS : 850;
}

/** Word catch miss (design loop 113 · 114): the question card turns into the ‘뜻 = word’ pair, so it stays up a little longer. */
export const WORD_AHA_MS = 1100;

/** Whether the round clock holds during this feedback (only while a quiz miss shows its explanation). */
export function holdsClock(isQuiz: boolean, correct: boolean): boolean {
  return isQuiz && !correct;
}

/** One-letter medal per quiz topic: 국기 · 한국사 · 세계사 · 사자성어. */
export const QUIZ_GLYPH: Record<string, string> = { flags: '국', 'korean-history': '한', 'world-history': '세', idioms: '사' };

export type WheelSlot = { topic: string; glyph: string; state: 'done' | 'on' | 'next' };

/**
 * The four-topic wheel for a mixed deck: makeQuizDeck visits every topic once per block of four, so the
 * block holding `index` shows what was asked, what is up and what comes next. Null when the block is not
 * four different topics (a single-topic deck, or an uneven tail).
 */
export function quizWheel(topics: string[], index: number): WheelSlot[] | null {
  if (index < 0 || index >= topics.length) return null;
  const start = index - (index % 4);
  const block = topics.slice(start, start + 4);
  if (block.length < 4 || new Set(block).size < 4) return null;
  return block.map((topic, i) => ({ topic, glyph: QUIZ_GLYPH[topic] ?? '?', state: start + i < index ? 'done' : start + i === index ? 'on' : 'next' }));
}

export type QuizNext = { topic: string; glyph: string };

/**
 * The topic after this one in a mixed deck (design loop 217 · 218): the card's ‘다음 [사]’ chip replaces the four-dot wheel.
 * Null for a single-topic deck (no wheel) and on the last question.
 */
export function quizNext(topics: string[], index: number): QuizNext | null {
  if (!quizWheel(topics, index) || index + 1 >= topics.length) return null;
  const topic = topics[index + 1];
  return { topic, glyph: QUIZ_GLYPH[topic] ?? '?' };
}

/* Design loop 86: memory card table — fixed card tilts, matched marks with both words, pair stamp. */

const CARD_TILTS = [-2.5, -1.5, -0.8, 0.8, 1.5, 2.5] as const;

/** A small fixed tilt per card (degrees), from its id, so cards look dealt by hand and never jump between renders. */
export function cardTilt(id: number): number {
  const n = Math.trunc(id) || 0;
  return CARD_TILTS[(((n * 7 + 3) % 6) + 6) % 6];
}

/** The English word and its meaning for a pair (even id English, odd id meaning), for the matched mark. */
export function pairWords(cards: { id: number; pair: number; label: string }[], pair: number): { en: string; ko: string } | null {
  const two = cards.filter(c => c.pair === pair);
  const en = two.find(c => cardSide(c.id) === 'en'), ko = two.find(c => cardSide(c.id) === 'ko');
  return en && ko ? { en: en.label, ko: ko.label } : null;
}

/** Design loop 257 · 258: a matched pair's number, 1-based in the order it was found (the same number on both tickets), or null. */
export function pairNumber(pair: number, matched: readonly number[]): number | null {
  const i = matched.indexOf(pair);
  return i < 0 ? null : i + 1;
}

export type ShelfRow = { n: number; en: string; ko: string };
/** The wide-screen 찾은 단어 shelf (design loop 257 · 258): found pairs in found order, the empty slots left, and its label. */
export function matchedShelf(cards: { id: number; pair: number; label: string }[], matched: readonly number[], total = MEMORY_PAIRS): { rows: ShelfRow[]; empty: number; label: string } {
  const rows = matched.flatMap((pair, i) => { const w = pairWords(cards, pair); return w ? [{ n: i + 1, ...w }] : []; });
  return { rows, empty: Math.max(0, total - rows.length), label: `찾은 단어 ${rows.length}/${total}` };
}

/** Which card of the fresh pair carries the 짝! stamp: the one dealt later, so it sits on the second card found. */
export function stampCard(cards: { id: number; pair: number }[], fresh: number | null): number | null {
  if (fresh === null) return null;
  let last: number | null = null;
  for (const c of cards) if (c.pair === fresh) last = c.id;
  return last;
}

/** Combo pips caption (design loop 113 · 114): one short of fever says so. */
export function comboHint(combo: number): string {
  const f = comboFlame(combo);
  if (f.fever) return 'FEVER! 점수 ×2';
  return f.combo === FEVER_COMBO - 1 ? `콤보 ${f.combo}/${FEVER_COMBO} · 하나 더면 피버!` : `콤보 ${f.combo}/${FEVER_COMBO}`;
}

/* Design loop 249 · 250: word catch v6 — on wide screens the combo lives in one place, the pips under
   the card; the ribbon flame chip goes. In fever the pip line says how long the streak is. */

/** Pip line text for word catch: the plain hint, or ‘n콤보 · FEVER! 점수 ×2’ once in fever. */
export function wordComboHint(combo: number): string {
  const f = comboFlame(combo);
  return f.fever ? `${f.combo}콤보 · FEVER! 점수 ×2` : comboHint(combo);
}

/* Design loop 253 · 254: number pop v6 — on landscape the left fever rail is the one combo display
   (the ribbon flame chip goes, as in word catch 250); its head shows the streak once there is one. */

/** Head of the math fever rail: ‘피버’ before any streak, then ‘🔥n’. */
export function railLabel(combo: number): string {
  const f = comboFlame(combo);
  return f.combo > 0 ? `🔥${f.combo}` : '피버';
}

/** Screen-reader name of the combo display (the same words the flame chip used). */
export function comboAria(combo: number): string {
  const f = comboFlame(combo);
  return `콤보 ${f.combo}${f.fever ? ', 피버 점수 2배' : ''}`;
}

/* Design loop 121 · 122: memory ‘봤어요’ — a card turned once keeps a mark on its back; the tray counts the cards never turned. */

/** Adds a turned card to the seen list once. */
export function markSeen(seen: number[], id: number): number[] {
  return seen.includes(id) ? seen : [...seen, id];
}

/**
 * Face-down cards the player has already turned (they get the 봤어요 mark), and how many cards are still unseen.
 * Matched pairs and the cards turned right now are neither.
 */
export function memorySeen(cards: { id: number; pair: number }[], seen: number[], flipped: number[], matched: number[]): { ids: number[]; fresh: number } {
  const down = cards.filter(c => !flipped.includes(c.id) && !matched.includes(c.pair));
  return { ids: down.filter(c => seen.includes(c.id)).map(c => c.id), fresh: down.filter(c => !seen.includes(c.id)).length };
}

/**
 * 봤어요 쪽 표시 (design loop 189 · 190): with one card face up, a seen face-down card on the other side
 * (English ↔ meaning) can be its pair — 'cand'; one on the same side cannot — 'dim'. Null otherwise.
 */
export function seenCue(id: number, seenIds: number[], flipped: number[]): 'cand' | 'dim' | null {
  if (flipped.length !== 1 || !seenIds.includes(id)) return null;
  return cardSide(id) === cardSide(flipped[0]) ? 'dim' : 'cand';
}

/* Design loop 125 · 126: quiz 정답 구슬 — a bead per answered question under the question card. */

export type QuizBead = { glyph: string; ok: boolean };

/**
 * The beads under the quiz card: the latest answers (room left for the ? bead of the current question),
 * gold with the topic glyph when right, ✕ when wrong, and the running score of right answers.
 * Null before the first answer, so the first question stays clean.
 */
export function quizBeads(reviews: { question: { topic: string }; correct: boolean }[], max = 8): { beads: QuizBead[]; correct: number; total: number } | null {
  if (!reviews.length) return null;
  const beads = reviews.slice(-Math.max(1, max - 1)).map(r => ({ glyph: QUIZ_GLYPH[r.question.topic] ?? '?', ok: r.correct }));
  return { beads, correct: reviews.filter(r => r.correct).length, total: reviews.length };
}

/* Design loop 137 · 138: 잡은 단어 띠 — the word pairs caught this round stay on screen. */
export type CaughtPair = { ko: string; en: string; fresh: boolean };

/**
 * Word catch strip: how many words were caught this round and the last `max` caught pairs (meaning → English),
 * oldest first. `fresh` marks the pair caught by the latest answer. Misses are left out (the aha card shows them).
 * Null until the first catch.
 */
export function caughtPairs(trail: { ok: boolean; prompt: string; answer: string }[], max = 3): { count: number; recent: CaughtPair[] } | null {
  const caught = trail.filter(t => t.ok);
  if (!caught.length) return null;
  const lastOk = trail[trail.length - 1]?.ok ?? false;
  // Newest first (design loop 181 · 182): the pair just caught sits beside the count, so a narrow strip drops the oldest, never it.
  const recent = caught.slice(-Math.max(1, max)).reverse();
  return { count: caught.length, recent: recent.map((t, i) => ({ ko: t.prompt, en: t.answer, fresh: lastOk && i === 0 })) };
}

/* Design loop 145 · 146: 짝 연결 줄 — the two cards of a pair just matched, joined by a gold rope with ‘en = ko’ at its middle. */
export type Box = { left: number; top: number; width: number; height: number };
export type PairRope = { x1: number; y1: number; x2: number; y2: number; cx: number; cy: number; mx: number; my: number; /** Edge-to-edge length; under ROPE_MIN the cards touch and only the pill shows. */ len: number };
export const ROPE_MIN = 60;
/** Where the ray from a box's centre towards (tx, ty) leaves the box, pulled `inset` px back inside. */
function edgePoint(b: Box, tx: number, ty: number, inset: number): [number, number] {
  const cx = b.left + b.width / 2, cy = b.top + b.height / 2, dx = tx - cx, dy = ty - cy;
  if (dx === 0 && dy === 0) return [cx, cy];
  const t = Math.min(dx ? (b.width / 2) / Math.abs(dx) : Infinity, dy ? (b.height / 2) / Math.abs(dy) : Infinity);
  const len = Math.hypot(dx, dy), back = Math.min(inset / len, t);
  return [cx + dx * (t - back), cy + dy * (t - back)];
}
/**
 * The rope between two matched cards, in the board's own coordinates: it starts and ends on the edges
 * the cards turn to each other (so it never sits on a word), bows upward by a fifth of its length
 * (at least 24 px), and `mx, my` is the curve's middle, where the ‘en = ko’ pill goes.
 */
export function pairRope(a: Box, b: Box, inset = 6): PairRope {
  const ac = [a.left + a.width / 2, a.top + a.height / 2], bc = [b.left + b.width / 2, b.top + b.height / 2];
  const [x1, y1] = edgePoint(a, bc[0], bc[1], inset), [x2, y2] = edgePoint(b, ac[0], ac[1], inset);
  const lift = Math.max(24, Math.hypot(x2 - x1, y2 - y1) / 5);
  const cx = (x1 + x2) / 2, cy = Math.min(y1, y2) - lift;
  const r = (n: number) => Math.round(n * 10) / 10;
  return { x1: r(x1), y1: r(y1), x2: r(x2), y2: r(y2), cx: r(cx), cy: r(cy), mx: r(0.25 * x1 + 0.5 * cx + 0.25 * x2), my: r(0.25 * y1 + 0.5 * cy + 0.25 * y2), len: r(Math.hypot(x2 - x1, y2 - y1)) };
}

/* Design loop 149 · 150: 주제별 성적 — the quiz result of a mixed round, one pill per topic. */
export type QuizTopicScore = { topic: string; glyph: string; right: number; total: number; weak: boolean };

/**
 * Right / asked per topic in the fixed wheel order (국 · 한 · 세 · 사), topics never asked left out.
 * `weak` marks the one topic with the lowest share of right answers among those asked at least
 * `minAsked` times, only when there are two such topics and it is not perfect. Null with fewer than two topics.
 */
export function quizTopicScore(reviews: { question: { topic: string }; correct: boolean }[], minAsked = 3): QuizTopicScore[] | null {
  const rows = Object.keys(QUIZ_GLYPH).map(topic => {
    const mine = reviews.filter(r => r.question.topic === topic);
    return { topic, glyph: QUIZ_GLYPH[topic], right: mine.filter(r => r.correct).length, total: mine.length, weak: false };
  }).filter(r => r.total > 0);
  if (rows.length < 2) return null;
  const ranked = rows.filter(r => r.total >= minAsked);
  if (ranked.length >= 2) {
    const share = (r: QuizTopicScore) => r.right / r.total;
    const low = Math.min(...ranked.map(share));
    const lows = ranked.filter(r => share(r) === low);
    if (low < 1 && lows.length === 1) lows[0].weak = true;
  }
  return rows;
}

/**
 * 약점 연습 (design loop 193 · 194): the weak topic pill turns into a button that starts a round of that topic
 * only, and leads the row. Null when no topic is weak; `rows` then keeps the wheel order.
 */
export function quizDrill(rows: QuizTopicScore[] | null): { drill: QuizTopicScore | null; rows: QuizTopicScore[] } {
  if (!rows) return { drill: null, rows: [] };
  const drill = rows.find(r => r.weak) ?? null;
  return { drill, rows: drill ? [drill, ...rows.filter(r => r !== drill)] : rows };
}

export type PairDomino = { en: string; ko: string; miss: number };

/**
 * 짝 도미노 on the 짝꿍 찾기 result (design loop 161 · 162): the pairs found, each with how many wrong flips it
 * was part of. Pairs that were mixed up come first (most first); the rest keep the order they were found.
 */
export function pairDominoes(found: { pair: number; en: string; ko: string }[], missedPairs: number[]): PairDomino[] {
  const count = (pair: number) => missedPairs.filter(p => p === pair).length;
  return found.map((f, i) => ({ en: f.en, ko: f.ko, miss: count(f.pair), i }))
    .sort((a, b) => b.miss - a.miss || a.i - b.i)
    .map(({ en, ko, miss }) => ({ en, ko, miss }));
}

export type PairReview = { found: number; misses: number; pick: number; choices: string[]; /** Design loop 285 · 286: per pair found, whether it was mixed up (one pip each). */ pips: boolean[]; /** Pairs found with no wrong flip, folded into one ‘✓ n짝 깔끔’ cell. */ clean: string[] };

/**
 * 짝꿍 찾기 result v2 (design loop 229 · 230): one summary line (pairs found of six, wrong flips in all) and one
 * pair to answer again — the most mixed-up one, its meaning hidden, picked from three meanings of this round.
 * Answering it right gives the same 🔥 head start as the word catch review. `pick` is -1 when nothing was mixed up
 * or there are too few other meanings to make a choice.
 */
export function pairReview(dominoes: PairDomino[]): PairReview {
  const found = dominoes.length, misses = dominoes.reduce((a, d) => a + d.miss, 0);
  const pips = dominoes.map(d => d.miss > 0), clean = dominoes.filter(d => d.miss <= 0).map(d => d.en);
  const first = dominoes[0];
  const others = first ? [...new Set(dominoes.slice(1).map(d => d.ko).filter(ko => ko && ko !== first.ko))].slice(0, 2) : [];
  if (!first || first.miss <= 0 || others.length < 2) return { found, misses, pick: -1, choices: [], pips, clean };
  const at = [...first.en].length % 3, choices = [...others];
  choices.splice(at, 0, first.ko);
  return { found, misses, pick: 0, choices, pips, clean };
}
