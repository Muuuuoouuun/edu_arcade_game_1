import { useState } from 'react';
import { REVIEW_COMBO, reviewPick, trailView } from '../games/answerTrail';
import type { TrailItem } from '../games/answerTrail';
import type { QuizTopicScore } from '../games/playHud';
import { QUIZ_TOPICS, type QuizTopic } from '../games/quizData';

/**
 * Result trail for 숫자 · 워드 · 상식 (design loop 101 · 102): every answer in order, misses are buttons
 * that open an aha card, and the first miss can be answered once more for a combo head start.
 */
export function AnswerTrail({ trail, math, combo, topics, onReview }: { trail: TrailItem[]; math: boolean; combo: number; topics?: QuizTopicScore[] | null; onReview: (ok: boolean) => void }) {
  const view = trailView(trail, topics ? 10 : 20), pick = reviewPick(trail, view.hidden);
  const [open, setOpen] = useState<number | null>(null);
  const [tried, setTried] = useState<{ ok: boolean; choice: string } | null>(null);
  const item = open !== null ? trail[open] : null;
  const retry = open !== null && open === pick && !tried;
  const ask = (t: TrailItem) => math ? `${t.prompt} = ?` : t.prompt;
  const solved = (t: TrailItem) => math ? `${t.prompt} = ${t.answer}` : t.prompt;
  const answer = (choice: string) => { if (!item) return; const ok = choice === item.answer; setTried({ ok, choice }); onReview(ok); };
  return <div className="at">
    <div className="at-row" role="group" aria-label={`푼 순서, ${view.total}문제 중 ${view.right}개 맞힘, 최고 콤보 ${combo}`}>
      <span className="at-n" aria-hidden="true">{view.right}<small>/{view.total} 맞힘</small><span className="at-combo">✦{combo}</span></span>
      {view.hidden ? <span className="at-more" aria-hidden="true">앞 {view.hidden}개</span> : null}
      {view.cells.map(c => c.ok
        ? <i key={c.n} className={`at-c ok${c.gap ? ' gap' : ''}`} aria-hidden="true">✓</i>
        : <button key={c.n} className={`at-c x${c.gap ? ' gap' : ''}${open === c.n - 1 ? ' on' : ''}`} aria-expanded={open === c.n - 1} aria-label={`${c.n}번째 문제, 틀림, ${c.n - 1 === pick && !tried ? '다시 풀기' : '정답 보기'}`} onClick={() => setOpen(open === c.n - 1 ? null : c.n - 1)}>✕</button>)}
    </div>
    {topics ? <div className="at-topics" role="list" aria-label="주제별 성적">{topics.map(t => <span key={t.topic} role="listitem" className="at-topic" data-topic={t.topic} data-weak={t.weak || undefined} aria-label={`${QUIZ_TOPICS[t.topic as QuizTopic]?.label ?? t.glyph} ${t.total}문제 중 ${t.right}개${t.weak ? ', 약점' : ''}`}><b aria-hidden="true">{t.glyph}</b><span aria-hidden="true">{t.right}/{t.total}</span><i aria-hidden="true"><i style={{ width: `${Math.round(t.right / t.total * 100)}%` }}/></i></span>)}</div> : null}
    {pick >= 0 && !tried && open === null ? <p className="at-hint" aria-hidden="true">✕ 다시 맞히면 🔥{REVIEW_COMBO} 출발!</p> : null}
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
