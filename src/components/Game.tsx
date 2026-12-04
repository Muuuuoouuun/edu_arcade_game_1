import { useEffect, useRef, useState } from 'react';
import type { GameId } from '../games/engine';
import { GAME_INFO } from '../games/engine';
import { useRound } from '../games/useRound';
import type { RoundRecord } from '../lib/storage';
import { Art } from './Art';
import { Dialog } from './Dialog';
import { Icon } from './Icon';
import { QuizQuestion } from './QuizQuestion';
import { ResultStage } from './ResultStage';
import { quizModeLabel } from '../games/quizData';
import type { QuizMode } from '../games/quizData';
import { CHOICE_SHAPES, answerMark, comboFlame, recordGauge, timeDial } from '../games/playHud';

const FIRE = <svg viewBox="0 0 24 28" aria-hidden="true"><path d="M12 1c1 5 7 8 7 15a7 7 0 0 1-14 0c0-4 2-6 3-8 1 3 2 4 3 4-1-4 0-8 1-11z" fill="currentColor"/><path d="M12 14c1 2 3 3 3 6a3 3 0 0 1-6 0c0-2 1-3 2-4z" fill="#ffe08a"/></svg>;

export function Game({ id, best, quizMode = 'mixed', sound, onToggleSound, onExit, onFinish, onReplay, onChangeTopic }: { id: GameId; best: number; quizMode?: QuizMode; sound: boolean; onToggleSound: () => void; onExit: () => void; onFinish: (record: RoundRecord) => void; onReplay: () => void; onChangeTopic: () => void }) {
  const [seed] = useState(() => crypto.getRandomValues(new Uint32Array(1))[0]);
  const { state: s, question, quizQuestion, quizCount, cards, answer, flip, pause, resume } = useRound(id, seed, quizMode);
  const saved = useRef(false);
  const bestBefore = useRef(best).current;
  const info = GAME_INFO[id];
  const flame = comboFlame(s.combo), fever = flame.fever;
  const dial = timeDial(s.remaining), rec = recordGauge(s.score, bestBefore);
  useEffect(() => {
    if (s.phase !== 'result' || saved.current) return;
    saved.current = true;
    onFinish({ game: id, score: s.score, correct: s.correct, total: s.total, combo: s.maxCombo, date: new Date().toISOString(), ...(id === 'quiz' ? { quizMode } : {}) });
  }, [s.phase, s.score, s.correct, s.total, s.maxCombo, id, quizMode, onFinish]);

  return <main className={`game-page game-${id}`} id="main">
    <header className="game-bar play-ribbon"><button className="game-bar-button" onClick={s.phase === 'playing' ? pause : onExit} aria-label={s.phase === 'playing' ? '일시정지 (Esc)' : '게임 목록으로'}><Icon name="back" size={22}/></button><div className="game-heading"><h1>{info.title}</h1><p>{id === 'quiz' ? `${quizModeLabel(quizMode)} · 아는 만큼 팡!` : info.caption}</p></div>
      <div className="ribbon-dial" data-low={dial.low || undefined} role="progressbar" aria-label="남은 시간" aria-valuenow={dial.sec} aria-valuemin={0} aria-valuemax={60} style={{ '--fill': `${dial.fill * 100}%` } as React.CSSProperties}><span>{dial.sec}</span></div>
      <div className="ribbon-plaque" role="group" aria-label={`점수 ${s.score.toLocaleString()}, ${rec.beaten ? '최고 기록 돌파' : rec.label}`}><b aria-hidden="true">{s.score.toLocaleString()}</b><span className="ribbon-rec" data-beaten={rec.beaten || undefined} aria-hidden="true"><i style={{ width: `${rec.fill * 100}%` }}/><u>{rec.label}</u></span></div>
      <div className="ribbon-flame" data-fever={fever || undefined} role="group" aria-label={`콤보 ${flame.combo}${fever ? ', 피버 점수 2배' : ''}`}>{FIRE}<b aria-hidden="true">{flame.combo}</b>{fever ? <small aria-hidden="true">×2</small> : null}</div>
      <span className="ribbon-gap"/>
      <button className="game-bar-button" onClick={onToggleSound} aria-label={sound ? '효과음 끄기' : '효과음 켜기'} aria-pressed={sound}><Icon name={sound ? 'sound' : 'muted'} size={22}/></button></header>
    <section className={`arena ${fever ? 'fever' : ''} ${s.remaining < 10000 ? 'time-low' : ''}`} aria-label={`${info.title} 게임 화면`}>
      <div className="combo-pips" data-fever={fever || undefined} aria-hidden="true">{Array.from({ length: 5 }, (_, i) => <i key={i} data-on={i < flame.pips || undefined}/>)}<b>{fever ? 'FEVER! 점수 ×2' : `콤보 ${flame.combo}/5`}</b></div>
      {id === 'memory' ? <div className="memory-board">{cards.map(card => {
        const matched = s.matched.includes(card.pair);
        const visible = matched || s.flipped.includes(card.id);
        return <button className={`memory-card ${visible ? 'flipped' : ''} ${matched ? 'matched' : ''}`} key={card.id} onClick={() => flip(card.id)} disabled={matched || s.phase !== 'playing' || s.flipped.includes(card.id) || s.flipped.length === 2} aria-label={visible ? card.label : `카드 ${card.id + 1} 뒤집기`} aria-pressed={visible}>{visible ? <span>{card.label}</span> : <Art kind="tiles"/>}{matched ? <span className="matched-mark">✓</span> : null}</button>;
      })}</div> : <>
        {quizQuestion ? <QuizQuestion question={quizQuestion} index={s.index} count={quizCount}/> : <div className="question-stage"><Art kind={id === 'word' ? 'cat' : 'rocket'} className="arena-art"/><div className={`question-cloud ${question.prompt.length > 7 ? 'long-question' : ''}`}><span className="level-label">{id === 'math' ? `LEVEL ${question.level}` : '이 뜻의 단어는?'}</span><h2 key={s.index}>{question.prompt}{id === 'math' ? <span> = ?</span> : null}</h2></div></div>}
        <div className="answers">{question.choices.map((choice, index) => {
          const selected = s.feedback?.selected === choice;
          const correct = s.feedback && s.feedback.answer === choice;
          const mark = answerMark(choice, s.feedback);
          return <div className="answer-slot" key={index}><button className={`answer-bubble ${choice.length > 7 ? 'long-answer' : ''} ${selected ? 'chosen' : ''} ${correct ? 'correct' : ''} ${selected && !s.feedback?.correct ? 'wrong' : ''}`} data-mark={mark ?? undefined} onClick={() => answer(choice)} disabled={s.phase !== 'playing' || Boolean(s.feedback)} aria-label={`답 ${choice}`}>{id === 'quiz' ? <i className="answer-shape" data-shape={index} aria-hidden="true">{CHOICE_SHAPES[index]}</i> : null}<span>{choice}</span>{mark === 'ok' && !s.feedback?.correct ? <em className="answer-tag" aria-hidden="true">정답!</em> : null}{mark === 'no' ? <em className="answer-x" aria-hidden="true">✕</em> : null}</button><kbd>{index + 1}</kbd></div>;
        })}</div>
      </>}
      <div className={`feedback ribbon-feedback ${s.feedback ? 'visible' : ''} ${s.feedback?.correct ? 'good' : 'bad'}`} aria-live="polite">{s.feedback ? <><span aria-hidden="true" key={s.index}>{s.feedback.correct ? `+${s.feedback.points}` : '아깝다!'}</span><span className="sr-only">{s.feedback.correct ? `${s.combo > 1 ? `${s.combo} 콤보` : '정답'} +${s.feedback.points}점` : `아깝다! 정답은 ${s.feedback.answer}`}</span></> : null}</div>
      {s.phase === 'countdown' ? <div className="countdown-overlay"><div className="countdown-number" key={s.countdown}>{s.countdown}</div><p>{id === 'memory' ? '영어와 뜻을 짝지어 보세요!' : '준비됐나요? 팡팡 시작!'}</p></div> : null}
    </section>
    <p className="game-instruction">{id === 'memory' ? '카드 두 장을 뒤집어 영어와 뜻의 짝을 맞춰요' : <>정답을 클릭하거나 <strong>1–4</strong> 키를 누르세요</>}</p>
    {s.phase === 'paused' ? <Dialog title="일시 정지" onClose={resume}><Art kind={info.art} className="dialog-art"/><h2>잠깐 쉬어가요.</h2><p>준비되면 콤보를 이어가 볼까요?</p><button className="primary-button" onClick={resume}><Icon name="play"/>계속 플레이</button><button className="text-button" onClick={onExit}>게임 목록으로 나가기</button>{id === 'quiz' ? <button className="text-button" onClick={onChangeTopic}>다른 주제 고르기</button> : null}</Dialog> : null}
    {s.phase === 'result' ? <ResultStage id={id} art={info.art} score={s.score} correct={s.correct} total={s.total} maxCombo={s.maxCombo} bestBefore={bestBefore} mistakes={s.mistakes} reviews={s.reviews} onReplay={onReplay} onExit={onExit} onChangeTopic={onChangeTopic}/> : null}
  </main>;
}
