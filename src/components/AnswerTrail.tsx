import { useState } from 'react';
import { REVIEW_COMBO, catchBar, missedWords, reviewPick, trailView } from '../games/answerTrail';
import type { TrailItem } from '../games/answerTrail';
import { quizDrill, weakOp, weakPill, type QuizTopicScore } from '../games/playHud';
import { QUIZ_TOPICS, type QuizTopic } from '../games/quizData';
import { nextStar, starTick } from '../lib/resultBadge';

/**
 * Result trail for 숫자 · 워드 · 상식 (design loop 101 · 102): every answer in order, misses are buttons
 * that open an aha card, and the first miss can be answered once more for a combo head start.
 */
export function AnswerTrail({ trail, math, combo, topics, words, onReview, onDrill, onSheet }: { trail: TrailItem[]; math: boolean; combo: number; topics?: QuizTopicScore[] | null; words?: boolean; onReview: (ok: boolean) => void; onDrill?: (topic: QuizTopic) => void; onSheet?: () => void }) {
  const view = trailView(trail, topics || words || math ? 10 : 20), pick = reviewPick(trail, view.hidden);
  const missed = words || math ? missedWords(trail, pick) : null;
  const weak = math && missed?.words.length ? weakOp(trail) : null;
  const [open, setOpen] = useState<number | null>(null);
  const pills = quizDrill(topics ?? null), drill = onDrill ? pills.drill : null;
  const topicName = (t: QuizTopicScore) => QUIZ_TOPICS[t.topic as QuizTopic]?.label ?? t.glyph;
  const [tried, setTried] = useState<{ ok: boolean; choice: string } | null>(null);
  const item = open !== null ? trail[open] : null;
  const retry = open !== null && open === pick && !tried;
  const ask = (t: TrailItem) => math ? `${t.prompt} = ?` : t.prompt;
  const solved = (t: TrailItem) => math ? `${t.prompt} = ${t.answer}` : t.prompt;
  const answer = (choice: string) => { if (!item) return; const ok = choice === item.answer; setTried({ ok, choice }); onReview(ok); };
  return <div className="at">
    {(words || math) && onSheet ? (() => { const bar = catchBar(trail), verb = math ? '맞힘' : '잡음', pill = math && weak ? weakPill(weak) : null, star = nextStar(bar.right, bar.total), tick = starTick(bar.right, bar.total); return <div className="at-row at-catch" role="img" aria-label={`${bar.total}문제 중 ${bar.right}개 ${verb}${star ? `, ${star.aria}` : ''}, 최고 콤보 ${combo}${pill ? `, ${pill.aria}` : ''}`}>
      <span className="at-n" aria-hidden="true">{bar.right}<small>/{bar.total} {verb}</small></span><span className="at-bar" data-goal={tick ? true : undefined} aria-hidden="true"><i style={{ width: `${Math.round(bar.fill * 100)}%` }}/>{tick ? <b className="at-goal3" data-all={tick.all || undefined}>★<small>{tick.tag}</small></b> : null}</span><span className="at-combo" aria-hidden="true">✦{combo}<small>콤보</small></span>
      {pill && weak ? <span className="at-weakp" data-op={weak.sign} aria-hidden="true"><b>{weak.sign}</b>{pill.label}<small>{pill.score}</small></span> : null}
    </div>; })() : (() => { const star = nextStar(view.right, view.total); return <div className="at-row" role="group" aria-label={`푼 순서, ${view.total}문제 중 ${view.right}개 맞힘${star ? `, ${star.aria}` : ''}, 최고 콤보 ${combo}`}>
      <span className="at-n" aria-hidden="true">{view.right}<small>/{view.total} 맞힘</small>{star ? <em className="at-star" data-all={star.next === null || undefined}>{star.label}</em> : null}<span className="at-combo">✦{combo}</span></span>
      {view.hidden ? <span className="at-more" aria-hidden="true">앞 {view.hidden}개</span> : null}
      {view.cells.map(c => c.ok
        ? <i key={c.n} className={`at-c ok${c.gap ? ' gap' : ''}`} aria-hidden="true">✓</i>
        : <button key={c.n} className={`at-c x${c.gap ? ' gap' : ''}${open === c.n - 1 ? ' on' : ''}`} aria-expanded={open === c.n - 1} aria-label={`${c.n}번째 문제, 틀림, ${c.n - 1 === pick && !tried ? '다시 풀기' : '정답 보기'}`} onClick={() => setOpen(open === c.n - 1 ? null : c.n - 1)}>✕</button>)}
    </div>; })()}
    {topics ? <div className="at-topics" role="list" aria-label="주제별 성적" data-drill={drill ? true : undefined}>{(drill ? pills.rows : topics).map(t => t === drill
      // design loop 193 · 194: the weak pill starts a round of that topic only
      ? <span key={t.topic} role="listitem"><button className="at-topic at-drill" data-topic={t.topic} data-weak onClick={() => onDrill!(t.topic as QuizTopic)} aria-label={`약점 ${topicName(t)}, ${t.total}문제 중 ${t.right}개. ${topicName(t)}만 다시 풀기`}><b aria-hidden="true">{t.glyph}</b><span aria-hidden="true">{t.right}/{t.total}</span><em aria-hidden="true"><span className="at-drill-long">{topicName(t)}만</span><span className="at-drill-short">연습</span> ▶</em></button></span>
      : <span key={t.topic} role="listitem" className="at-topic" data-topic={t.topic} data-weak={t.weak || undefined} aria-label={`${topicName(t)} ${t.total}문제 중 ${t.right}개${t.weak ? ', 약점' : ''}`}><b aria-hidden="true">{t.glyph}</b><span aria-hidden="true">{t.right}/{t.total}</span><i aria-hidden="true"><i style={{ width: `${Math.round(t.right / t.total * 100)}%` }}/></i></span>)}</div> : null}
    {math && missed && missed.words.length ? <div className="at-words at-eqs" role="group" aria-label="틀린 식" data-cards={onSheet ? true : undefined}>
      {onSheet ? null : weak ? <span className="at-weak" data-op={weak.sign} aria-label={`약점 ${weak.name}, ${weak.total}문제 중 ${weak.right}개 맞힘`}><b aria-hidden="true">{weak.sign}</b><span aria-hidden="true">{weak.right}/{weak.total}</span><i aria-hidden="true">약점</i></span> : <em aria-hidden="true">틀린 식</em>}
      {missed.words.map(w => { const re = w.review && !tried; return <button key={w.index} className={`at-w at-eq${re ? ' re' : ''}${open === w.index ? ' on' : ''}`} aria-expanded={open === w.index} aria-label={re ? `틀린 식 ${w.prompt}, 다시 풀면 콤보 ${REVIEW_COMBO}` : `틀린 식 ${w.prompt} = ${w.answer}, 내 답 ${w.selected}`} onClick={() => setOpen(open === w.index ? null : w.index)}>
        <small>{w.prompt} =</small><b>{re ? '?' : w.answer}</b>{re ? <i aria-hidden="true">다시! 🔥{REVIEW_COMBO}</i> : w.selected ? <s aria-hidden="true">{w.selected}</s> : null}</button>; })}
      {onSheet ? <button className="at-wmore at-wall" onClick={onSheet} aria-label={`틀린 식 ${catchBar(trail).missed}개 모두 보기`}>오답 {catchBar(trail).missed}<span>모두 ›</span></button>
        : missed.more ? <span className="at-wmore" aria-label={`틀린 식 ${missed.more}개 더, 오답에서 보기`}>+{missed.more}</span> : null}
    </div> : null}
    {!math && missed && missed.words.length ? <div className="at-words" role="group" aria-label="놓친 단어" data-cards={onSheet ? true : undefined}><em aria-hidden="true">놓친 단어</em>
      {missed.words.map(w => { const re = w.review && !tried; return <button key={w.index} className={`at-w${re ? ' re' : ''}${open === w.index ? ' on' : ''}`} aria-expanded={open === w.index} aria-label={`놓친 단어 ${w.prompt} ${w.answer}${re ? `, 다시 풀면 콤보 ${REVIEW_COMBO}` : ', 정답 보기'}`} onClick={() => setOpen(open === w.index ? null : w.index)}>
        <small>{w.prompt}</small><b>{w.answer}</b>{re ? <i aria-hidden="true">다시! 🔥{REVIEW_COMBO}</i> : null}</button>; })}
      {onSheet ? <button className="at-wmore at-wall" onClick={onSheet} aria-label={`놓친 단어 ${catchBar(trail).missed}개 모두 보기`}>오답 {catchBar(trail).missed}<span>모두 ›</span></button>
        : missed.more ? <span className="at-wmore" aria-label={`놓친 단어 ${missed.more}개 더, 오답에서 보기`}>+{missed.more}</span> : null}
    </div> : null}
    {pick >= 0 && !tried && open === null && !missed?.words.length ? <p className="at-hint" aria-hidden="true">✕ 다시 맞히면 🔥{REVIEW_COMBO} 출발!</p> : null}
    {item && open !== null ? <section className={`at-aha${math ? ' math' : ''}`} aria-live="polite" aria-label={`${open + 1}번째 문제`}>
      <p className="at-h"><b>{open + 1}번째</b>{retry ? '다시 풀기 · 한 번만!' : `내 답 ${item.selected}`}</p>
      {item.flag ? <img className="at-flag" src={`/flags/${item.flag}.svg`} alt={item.flagDescription ?? ''} draggable={false}/> : null}
      <p className="at-q">{retry ? ask(item) : solved(item)}</p>
      {retry ? <>
        <div className="at-ch">{item.choices.map((c, i) => <button key={c} className={`at-b p${i + 1}`} onClick={() => answer(c)}>{c}</button>)}</div>
        <p className="at-f">맞히면 다음 판을 🔥 콤보 {REVIEW_COMBO}으로 시작해요</p>
      </> : <>
        <p className="at-a">정답 <b>{item.answer}</b>{open === pick && tried ? null : <s>{item.selected}</s>}</p>
        {!math && item.explanation ? <p className="at-f">{item.explanation}</p> : null}
      </>}
      {open === pick && tried ? <span className={`at-stamp${tried.ok ? '' : ' no'}`} aria-hidden="true">{tried.ok ? '복습 성공!' : '아깝다!'}</span> : null}
      {open === pick && tried ? <p className="sr-only">{tried.ok ? `복습 성공! 다음 판은 콤보 ${REVIEW_COMBO}부터 시작해요` : `아깝다! 정답은 ${item.answer}`}</p> : null}
      <button className="at-close" onClick={() => setOpen(null)} aria-label="닫기">✕</button>
    </section> : null}
  </div>;
}
