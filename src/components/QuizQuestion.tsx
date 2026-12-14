import type { CSSProperties } from 'react';
import { QUIZ_TOPICS } from '../games/quizData';
import type { QuizQuestion as Question } from '../games/quizData';
import { QUIZ_GLYPH, ahaMark, quizAhaMs } from '../games/playHud';
import type { QuizBead, QuizNext } from '../games/playHud';

export function QuizQuestion({ question, index, next, aha, beads, onNext, choices }: { question: Question; index: number; next: QuizNext | null; aha: boolean; choices?: readonly string[]; beads: { beads: QuizBead[]; correct: number; total: number } | null; onNext: () => void }) {
  const label = QUIZ_TOPICS[question.topic].label;
  const mark = aha ? ahaMark(choices ?? question.choices, question.answer) : null;
  return <div className={`quiz-question ${question.flag ? 'with-flag' : ''}`} data-topic={question.topic}>
    <div className="quiz-question-meta">
      <b className="quiz-medal" data-topic={question.topic} aria-hidden="true">{QUIZ_GLYPH[question.topic]}</b>
      <span className="quiz-q">{label} · Q{index + 1}</span>
      {next ? <span className="quiz-next" role="img" aria-label={`다음 주제 ${QUIZ_TOPICS[next.topic as keyof typeof QUIZ_TOPICS]?.label ?? next.topic}`}><small aria-hidden="true">다음</small><i data-topic={next.topic} aria-hidden="true">{next.glyph}</i></span> : null}
    </div>
    <div className="quiz-prompt" key={question.id}>
      {question.flag ? <img className="quiz-flag" src={`/flags/${question.flag}.svg`} alt={question.flagDescription} draggable={false}/> : null}
      <h2>{question.prompt}</h2>
    </div>
    {aha ? <button className="quiz-aha" onClick={onNext} style={{ '--aha-ms': `${quizAhaMs(question.explanation)}ms` } as CSSProperties} aria-label={`아하! 정답은 ${mark ? `${mark.slot}번 ` : ''}${question.answer}. ${question.explanation} 눌러서 다음 문제`}>
      <b>아하! 정답은 {mark ? <i className="quiz-aha-mark" data-slot={mark.slot} aria-hidden="true">{mark.shape}</i> : null}{question.answer}</b><span>{question.explanation}</span><i className="quiz-aha-bar" aria-hidden="true"/><em className="quiz-aha-next" aria-hidden="true">다음 ▶</em>
    </button> : beads ? <div className="quiz-beads" role="img" aria-label={`지금까지 ${beads.total}문제 중 ${beads.correct}개 정답`}>
      {beads.beads.map((b, i) => <i key={beads.total - beads.beads.length + i} data-ok={b.ok || undefined} data-miss={!b.ok || undefined}>{b.ok ? b.glyph : '✕'}</i>)}
      <i data-now="">?</i>
      <b>정답 <em>{beads.correct}</em>/{beads.total}</b>
    </div> : null}
  </div>;
}

export function QuizReview({ reviews }: { reviews: { question: Question; correct: boolean; selected: string }[] }) {
  if (!reviews.length) return null;
  return <details className="review quiz-review"><summary>아하! 정답과 해설 보기 ({reviews.length})</summary><QuizReviewList reviews={reviews}/></details>;
}

export function QuizReviewList({ reviews }: { reviews: { question: Question; correct: boolean; selected: string }[] }) {
  return <ol className="quiz-review-list">{reviews.map(({ question, correct, selected }, i) => <li key={question.id}>
      <div className="review-label"><span>{i + 1}. {QUIZ_TOPICS[question.topic].label}</span><b className={correct ? 'review-correct' : 'review-wrong'}>{correct ? '✓ 정답' : '다음엔 정답!'}</b></div>
      {question.flag ? <img src={`/flags/${question.flag}.svg`} alt={`${question.answer} 국기`}/> : null}
      <strong>{question.prompt}</strong>
      {!correct ? <p className="review-selected">내 답: {selected}</p> : null}
      <p className="review-answer">정답: {question.answer}</p><p>{question.explanation}</p>
    </li>)}</ol>;
}
