import { useEffect, useRef, useState } from 'react';
import type { ComponentProps, ReactNode } from 'react';
import type { GameId } from '../games/engine';
import type { QuizQuestion as Question } from '../games/quizData';
import { MEDAL_NAMES, medalTrack, recordGauge, resultPlan, resultStars } from '../lib/resultBadge';
import { MEMORY_PAIRS, countdownBrief, pairReview } from '../games/playHud';
import type { PairDomino } from '../games/playHud';
import { REVIEW_COMBO } from '../games/answerTrail';
import { useCountUp } from '../lib/useCountUp';
import { Art } from './Art';
import { Dialog } from './Dialog';
import { QuizReviewList } from './QuizQuestion';

type Review = { question: Question; correct: boolean; selected: string };

function useReducedMotion() {
  const [reduced, setReduced] = useState(() => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    if (typeof matchMedia !== 'function') return;
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  return reduced;
}

/** Six sockets; each pair found is a domino, word over meaning, and a mixed-up pair says so (design loop 161 · 162). */
function PairTray({ pairs }: { pairs: { en: string; ko: string; miss?: number }[] }) {
  return <ul className="rs-tray" aria-label={`찾은 짝꿍 ${pairs.length}쌍`}>{Array.from({ length: MEMORY_PAIRS }, (_, i) => pairs[i]
    ? <li key={i} className={`rs-pair${pairs[i].miss ? ' is-miss' : ''}`} aria-label={`${pairs[i].en} ${pairs[i].ko}${pairs[i].miss ? `, 헷갈림 ${pairs[i].miss}번` : ''}`}><b className="en" aria-hidden="true">{pairs[i].en}</b><b className="ko" aria-hidden="true">{pairs[i].ko}</b>{pairs[i].miss ? <i className="rs-pair-miss" aria-hidden="true">헷갈림 ✕{pairs[i].miss}</i> : null}</li>
    : <li key={i} className="rs-pair empty" aria-hidden="true"/>)}</ul>;
}

/**
 * 짝꿍 찾기 result v2 (design loop 229 · 230): one line — pairs found of six as a bar, best combo, wrong flips — then
 * word cards, meaning over a big English word. The most mixed-up pair hides its meaning and can be answered once
 * from three meanings; right gives the next round the same 🔥 head start as the word catch review.
 */
function PairBoard({ pairs, combo, onReview }: { pairs: PairDomino[]; combo: number; onReview?: (ok: boolean) => void }) {
  const r = pairReview(pairs), pick = onReview ? r.pick : -1;
  const [open, setOpen] = useState(false);
  const [tried, setTried] = useState<{ ok: boolean; choice: string } | null>(null);
  const ask = pick >= 0 ? pairs[pick] : null;
  const answer = (choice: string) => { if (!ask) return; const ok = choice === ask.ko; setTried({ ok, choice }); onReview?.(ok); };
  return <div className="rs-pair-row" data-v2="">
    <div className="rs-pair-sum" role="img" aria-label={`짝 ${MEMORY_PAIRS}쌍 중 ${r.found}쌍, 최고 콤보 ${combo}${r.misses ? `, 헷갈림 ${r.misses}번` : ''}`}>
      <b aria-hidden="true">{r.found}<small>/{MEMORY_PAIRS} 짝</small></b>
      <span className="rs-pair-pips" aria-hidden="true">{Array.from({ length: MEMORY_PAIRS }, (_, i) => <i key={i} data-miss={r.pips[i] || undefined} data-off={i >= r.pips.length || undefined}/>)}</span>
      <span className="rs-pair-cb" aria-hidden="true">✦{combo} 콤보</span>
      {r.misses ? <span className="rs-pair-ms" aria-hidden="true">헷갈림 {r.misses}번</span> : null}
    </div>
    <ul className="rs-tray" aria-label={`찾은 짝꿍 ${pairs.length}쌍`}>{pairs.map((p, i) => p.miss ? (() => {
      const re = i === pick && !tried;
      const body = <><b className="ko" aria-hidden="true">{re ? '' : p.ko}</b><b className={`en${p.en.length >= 8 ? ' long' : ''}`} aria-hidden="true">{p.en}</b>
        {re ? <i className="rs-pair-miss re" aria-hidden="true">다시! 🔥{REVIEW_COMBO}</i> : p.miss ? <i className="rs-pair-miss" aria-hidden="true">헷갈림 {p.miss}번</i> : null}</>;
      return <li key={p.en + i} className={`rs-pair${p.miss ? ' is-miss' : ''}${re ? ' re' : ''}`}>
        {re ? <button type="button" className="rs-pair-btn" aria-expanded={open} aria-label={`${p.en}, 헷갈린 짝 다시 풀기. 맞히면 다음 판 콤보 ${REVIEW_COMBO}`} onClick={() => setOpen(!open)}>{body}</button>
          : <span className="rs-pair-btn" aria-label={`${p.en} ${p.ko}${p.miss ? `, 헷갈림 ${p.miss}번` : ''}`}>{body}</span>}
      </li>;
    })() : null)}{r.clean.length ? <li className="rs-pair-clean"><span aria-label={`헷갈림 없이 찾은 짝 ${r.clean.length}쌍: ${r.clean.join(', ')}`}><b aria-hidden="true">✓ {r.clean.length}짝 깔끔</b><small aria-hidden="true">{r.clean.join(' · ')}</small></span></li> : null}</ul>
    {ask && open ? <section className="rs-retry" aria-live="polite" aria-label={`${ask.en} 뜻 고르기`}>
      <p className="rs-retry-q"><b>{ask.en}</b>{tried ? <>= <em>{ask.ko}</em></> : ' 뜻은?'}</p>
      {tried ? <span className={`at-stamp${tried.ok ? '' : ' no'}`} aria-hidden="true">{tried.ok ? '복습 성공!' : '아깝다!'}</span>
        : <div className="rs-retry-ch">{r.choices.map((c, i) => <button key={c} type="button" className={`at-b p${i + 1}`} onClick={() => answer(c)}>{c}</button>)}</div>}
      <p className="sr-only">{tried ? (tried.ok ? `복습 성공! 다음 판은 콤보 ${REVIEW_COMBO}부터 시작해요` : `아깝다! 정답은 ${ask.ko}`) : `맞히면 다음 판을 콤보 ${REVIEW_COMBO}으로 시작해요`}</p>
      <button type="button" className="at-close" onClick={() => setOpen(false)} aria-label="닫기">✕</button>
    </section> : null}
  </div>;
}

const STAR = 'M12 1.8l3 6.4 7 .8-5.2 4.8 1.4 6.9L12 17.2l-6.2 3.5 1.4-6.9L2 9l7-.8z';

/** Full-stage mini-game result: ribbon, character, stars, count-up score, record gauge, one big replay button. */
export type ResultSheet = { title: string; label: string; count: number; body: ReactNode };

/**
 * Optional slots let another game reuse the stage: `hero` replaces the character on the pedestal,
 * `banner` the ribbon words and tone, `chips` the record chips, `sheet` the review sheet.
 */
export function ResultStage({ id, art, score, correct, total, maxCombo, bestBefore, mistakes, reviews, onReplay, onExit, onChangeTopic, hero, banner: bannerOverride, chips: chipsSlot, sheet: customSheet, pairs, onPairReview, goBadge, reviewInline }: {
  id: GameId; art: ComponentProps<typeof Art>['kind']; score: number; correct: number; total: number; maxCombo: number; bestBefore: number;
  mistakes: string[]; reviews: Review[]; onReplay: () => void; onExit: () => void; onChangeTopic?: () => void;
  hero?: ReactNode; banner?: { text: string; tone: 'record' | 'good' | 'try' }; chips?: ReactNode | ((openSheet: () => void) => ReactNode); sheet?: ResultSheet;
  /** Design loop 225 · 226: the chips row carries its own way into the review sheet, so the square 오답 button is left out. */
  reviewInline?: boolean;
  /** A small badge on the replay button (race: the booster earned on the result screen). */
  goBadge?: ReactNode;
  /** Memory: the pairs found this round, shown as cards on a tray instead of a count. */
  pairs?: { en: string; ko: string; miss?: number }[];
  /** Memory: the mixed-up pair answered again (design loop 229 · 230); right starts the next round on 🔥. */
  onPairReview?: (ok: boolean) => void;
}) {
  const reduced = useReducedMotion();
  const shown = useCountUp(score, reduced);
  // a game with its own ribbon (race) keeps the plain stage; the mini-games get the plan: memory pairs, medal steps, empty-round guide
  const plan = bannerOverride ? null : resultPlan(id, score, correct, total, bestBefore);
  const stars = plan ? plan.stars : resultStars(correct, total);
  const banner = bannerOverride ?? plan!.banner;
  const empty = plan?.empty ?? false;
  const gauge = recordGauge(score, bestBefore);
  const track = plan ? medalTrack(id, score, bestBefore) : null;
  const n = (v: number) => v.toLocaleString('ko-KR');
  const isQuiz = id === 'quiz';
  const wrong = customSheet ? customSheet.count : isQuiz ? reviews.filter(r => !r.correct).length : new Set(mistakes).size;
  const hasReview = customSheet ? customSheet.count > 0 : isQuiz ? reviews.length > 0 : wrong > 0;
  const [sheet, setSheetOpen] = useState(false);
  const reviewButton = useRef<HTMLButtonElement>(null);
  const setSheet = (open: boolean) => { setSheetOpen(open); if (!open) requestAnimationFrame(() => reviewButton.current?.focus({ preventScroll: true })); };
  const correctLabel = '맞힘';
  const chips = typeof chipsSlot === 'function' ? chipsSlot(() => setSheet(true)) : chipsSlot;

  return <Dialog onClose={sheet ? () => setSheet(false) : onExit} title={`플레이 결과: ${banner.text} ${score}점`} className={`result-stage tone-${banner.tone}${reduced ? ' is-still' : ''}`}>
    <div className="rs-hero" aria-hidden="true">
      <span className="rs-rays"/><span className="rs-pedestal"/>
      {banner.tone === 'record' ? <>{['a', 'b', 'c', 'd', 'e'].map(k => <i key={k} className={`rs-confetti rs-confetti-${k}`}/>)}</> : null}
      {hero ?? <Art kind={art} className="rs-art"/>}
    </div>
    <div className="rs-ribbon"><span className="rs-tail rs-tail-l" aria-hidden="true"/><h2>{banner.text}</h2><span className="rs-tail rs-tail-r" aria-hidden="true"/></div>
    <div className={`rs-main${empty ? ' is-empty' : ''}`}>
      {empty ? <>
        <p className="rs-headline">{plan!.headline}</p>
        {pairs ? <PairTray pairs={[]}/> : null}
        <p className="rs-how"><span className="rs-how-ball" aria-hidden="true">👆</span>{countdownBrief(id, bestBefore).rule}</p>
      </> : <>
      <div className="rs-stars" role="img" aria-label={`별 3개 중 ${stars}개`}>{[0, 1, 2].map(i => <svg key={i} viewBox="0 0 24 24" className={`rs-star ${i < stars ? 'on' : ''}`} style={{ animationDelay: `${0.25 + i * 0.18}s` }} aria-hidden="true"><path d={STAR}/></svg>)}</div>
      <p className="rs-score" aria-label={`${n(score)}점`}><span aria-hidden="true">{shown.toLocaleString('ko-KR')}</span><small aria-hidden="true">점</small></p>
      {plan?.goal && pairs ? null : <div className="rs-gauge">
        {track ? <div className="rs-track" role="img" aria-label={`메달 ${track.tier >= 0 ? MEDAL_NAMES[track.tier] : '없음'}${track.next ? `, ${track.next}까지 ${n(track.toNext)}점` : ''}`}>
          <i style={{ width: `${track.fill * 100}%` }}/>
          {track.nodes.map((m, i) => <span key={m.name} className={`rs-medal m${i}${m.on ? ' on' : ''}${i === track.tier ? ' now' : ''}`} style={{ left: `${m.pos * 100}%` }} aria-hidden="true">{i === 3 ? '◆' : m.name}<small>{n(m.at)}</small></span>)}
        </div> : <div className="rs-bar" role="img" aria-label={[gauge.left, gauge.right].filter(Boolean).join(', ')}><i style={{ width: `${gauge.fill * 100}%` }}/>{gauge.mark !== null ? <b style={{ left: `calc(${gauge.mark * 100}% - 2px)` }}/> : null}</div>}
        <div className="rs-gauge-label" aria-hidden={!track || undefined}><span>{gauge.left}</span><em>{gauge.right}</em></div>
        {track?.fresh ? <span className="rs-stamp rs-medal-stamp" aria-hidden="true">{track.fresh} 달성!</span> : gauge.isNew ? <span className="rs-stamp" data-first={bestBefore <= 0 || undefined} aria-hidden="true">{bestBefore <= 0 ? '첫 기록!' : 'NEW!'}</span> : null}
      </div>}
      {chips ?? (pairs ? <PairBoard pairs={pairs.map(p => ({ ...p, miss: p.miss ?? 0 }))} combo={maxCombo} onReview={onPairReview}/> : <ul className="rs-chips" aria-label="이번 판 기록">
        <li><span className="rs-chip-icon ok" aria-hidden="true">✔</span>{correct}<small>/{total} {correctLabel}</small></li>
        <li><span className="rs-chip-icon combo" aria-hidden="true">✦</span>{maxCombo}<small> 콤보</small></li>
      </ul>)}
      </>}
      {plan?.goal ? <p className="rs-goal"><span className="rs-goal-target" aria-hidden="true"/><span>{plan.goal.title}{plan.goal.sub ? <small>{plan.goal.sub}</small> : null}</span></p> : null}
    </div>
    <div className="rs-actions" inert={sheet || undefined}>
      <button className="rs-go" onClick={onReplay}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 3v5h-5"/></svg>{plan?.primary ?? '다시!'}{goBadge}</button>
      {hasReview && !reviewInline ? <button ref={reviewButton} className="rs-square rs-review" onClick={() => setSheet(true)} aria-label={`${customSheet ? customSheet.title : isQuiz ? '정답과 해설' : '틀린 문제'} 보기${wrong ? `, ${wrong}개` : ''}`}><span className="rs-sq-face"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6z"/></svg>{wrong ? <em aria-hidden="true">{wrong}</em> : null}</span><span aria-hidden="true">{customSheet ? customSheet.label : isQuiz ? '해설' : '오답'}</span></button> : null}
      {isQuiz && onChangeTopic ? <button className="rs-square rs-topic" onClick={onChangeTopic} aria-label="다른 주제 고르기"><span className="rs-sq-face"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 3.5c3 3 3 14 0 17M12 3.5c-3 3-3 14 0 17M3.5 12h17"/></svg></span><span aria-hidden="true">주제</span></button> : null}
      <button className="rs-square rs-list" onClick={onExit} aria-label="게임 목록으로"><span className="rs-sq-face"><svg viewBox="0 0 24 24" className="rs-grid" aria-hidden="true"><rect x="3" y="3" width="8" height="8" rx="2.5"/><rect x="13" y="3" width="8" height="8" rx="2.5"/><rect x="3" y="13" width="8" height="8" rx="2.5"/><rect x="13" y="13" width="8" height="8" rx="2.5"/></svg></span><span aria-hidden="true">목록</span></button>
    </div>
    {sheet ? <section className="rs-sheet" aria-label={customSheet ? customSheet.title : isQuiz ? '정답과 해설' : '틀린 문제'}>
      <header><h3>{customSheet ? customSheet.title : isQuiz ? '정답과 해설' : '아까 그 문제'}</h3><button className="rs-sheet-close" onClick={() => setSheet(false)} autoFocus aria-label="닫기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6"/></svg></button></header>
      <div className="rs-sheet-body quiz-review">{customSheet ? customSheet.body : isQuiz ? <QuizReviewList reviews={reviews}/> : <ul className="rs-mistakes">{[...new Set(mistakes)].map((m, i) => <li key={i}>{m}</li>)}</ul>}</div>
    </section> : null}
  </Dialog>;
}
