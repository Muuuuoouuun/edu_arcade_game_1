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
import { CHOICE_SHAPES, MEMORY_PAIRS, answerMark, cardSide, comboFlame, memoryCardLook, pairPoints, pairTray, playPauseTip, recordGauge, timeDial } from '../games/playHud';

const DOOR = <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4H6v16h8M10 12h10M16 8l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"/></svg>;
const TOPICS = <svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" strokeWidth="2.6"><rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/></g></svg>;
const FIRE = <svg viewBox="0 0 24 28" aria-hidden="true"><path d="M12 1c1 5 7 8 7 15a7 7 0 0 1-14 0c0-4 2-6 3-8 1 3 2 4 3 4-1-4 0-8 1-11z" fill="currentColor"/><path d="M12 14c1 2 3 3 3 6a3 3 0 0 1-6 0c0-2 1-3 2-4z" fill="#ffe08a"/></svg>;

export function Game({ id, best, quizMode = 'mixed', sound, onToggleSound, onExit, onFinish, onReplay, onChangeTopic }: { id: GameId; best: number; quizMode?: QuizMode; sound: boolean; onToggleSound: () => void; onExit: () => void; onFinish: (record: RoundRecord) => void; onReplay: () => void; onChangeTopic: () => void }) {
  const [seed] = useState(() => crypto.getRandomValues(new Uint32Array(1))[0]);
  const { state: s, question, quizQuestion, quizCount, cards, answer, flip, pause, resume } = useRound(id, seed, quizMode);
  const saved = useRef(false);
  const bestBefore = useRef(best).current;
  const info = GAME_INFO[id];
  const flame = comboFlame(s.combo), fever = flame.fever;
  const dial = timeDial(s.remaining), rec = recordGauge(s.score, bestBefore);
  // memory: the pair just matched glows with a stamp for a moment before it settles
  const [fresh, setFresh] = useState<number | null>(null);
  const pairsSeen = useRef(0);
  useEffect(() => {
    if (s.matched.length <= pairsSeen.current) { pairsSeen.current = s.matched.length; return; }
    pairsSeen.current = s.matched.length;
    setFresh(s.matched[s.matched.length - 1]);
    const timer = window.setTimeout(() => setFresh(null), 1100);
    return () => clearTimeout(timer);
  }, [s.matched]);
  const flippedCards = s.flipped.map(fid => cards.find(c => c.id === fid)!).filter(Boolean);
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
      {id === 'memory' ? <div className="ribbon-tray" role="img" aria-label={`짝 ${s.matched.length}/${MEMORY_PAIRS}`}><b aria-hidden="true">짝</b>{pairTray(s.matched.length).map((on, i) => <i key={i} data-on={on || undefined}/>)}</div> : null}
      <span className="ribbon-gap"/>
      <button className="game-bar-button" onClick={onToggleSound} aria-label={sound ? '효과음 끄기' : '효과음 켜기'} aria-pressed={sound}><Icon name={sound ? 'sound' : 'muted'} size={22}/></button></header>
    <section className={`arena ${fever ? 'fever' : ''} ${s.remaining < 10000 ? 'time-low' : ''}`} aria-label={`${info.title} 게임 화면`}>
      <div className="combo-pips" data-fever={fever || undefined} aria-hidden="true">{Array.from({ length: 5 }, (_, i) => <i key={i} data-on={i < flame.pips || undefined}/>)}<b>{fever ? 'FEVER! 점수 ×2' : `콤보 ${flame.combo}/5`}</b></div>
      {id === 'memory' ? <div className="memory-board">{cards.map(card => {
        const matched = s.matched.includes(card.pair);
        const visible = matched || s.flipped.includes(card.id);
        const look = memoryCardLook(card, flippedCards, s.matched, fresh), side = cardSide(card.id);
        return <button className={`memory-card ${visible ? 'flipped' : ''} ${matched ? 'matched' : ''}`} data-side={visible ? side : undefined} data-look={look} key={card.id} onClick={() => flip(card.id)} disabled={matched || s.phase !== 'playing' || s.flipped.includes(card.id) || s.flipped.length === 2} aria-label={visible ? `${side === 'en' ? '영어' : '뜻'} ${card.label}${matched ? ', 맞춤' : ''}` : `카드 ${card.id + 1} 뒤집기`} aria-pressed={visible}>{visible ? <><i className="mc-tag" aria-hidden="true">{side === 'en' ? 'EN' : '뜻'}</i><span data-long={card.label.length > 7 || undefined}>{card.label}</span></> : <Art kind="tiles"/>}{look === 'done' ? <span className="matched-mark" aria-hidden="true">✓</span> : null}{look === 'no' ? <span className="mc-x" aria-hidden="true">✕</span> : null}</button>;
      })}{fresh !== null ? <div className="memory-pop" key={fresh} aria-hidden="true"><em>+{pairPoints(s.combo)}</em><b>짝!</b></div> : null}</div> : <>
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
    {s.phase === 'paused' ? <Dialog title="잠시 멈춤" onClose={resume} className="play-sheet">
      <h2 className="ps-ribbon">잠시 멈춤</h2>
      <ul className="ps-chips" aria-label="지금 상황">
        <li><i aria-hidden="true">⏱</i>{dial.sec}초</li>
        <li data-k="score"><i aria-hidden="true">★</i>{s.score.toLocaleString()}</li>
        {id === 'memory' ? <li data-k="pair"><i aria-hidden="true">🃏</i>짝 {s.matched.length}/{MEMORY_PAIRS}</li> : null}
        <li data-k="combo"><i aria-hidden="true">🔥</i>{s.combo}<span className="sr-only">콤보</span></li>
      </ul>
      <p className="ps-tip">{playPauseTip(id, s.score, bestBefore, s.combo, s.matched.length)}</p>
      <button className="ps-go" onClick={resume}><Icon name="play"/>계속!</button>
      <nav className="ps-corner ps-left" aria-label="나가기">
        <button className="ps-sq" onClick={onExit} aria-label="게임 목록으로 나가기">{DOOR}<small aria-hidden="true">나가기</small></button>
        {id === 'quiz' ? <button className="ps-sq" onClick={onChangeTopic} aria-label="다른 주제 고르기">{TOPICS}<small aria-hidden="true">주제</small></button> : null}
      </nav>
      <nav className="ps-corner ps-right" aria-label="설정">
        <button className="ps-sq" onClick={onToggleSound} aria-label={sound ? '효과음 끄기' : '효과음 켜기'} aria-pressed={sound}><Icon name={sound ? 'sound' : 'muted'} size={22}/><small aria-hidden="true">소리</small></button>
      </nav>
    </Dialog> : null}
    {s.phase === 'result' ? <ResultStage id={id} art={info.art} score={s.score} correct={s.correct} total={s.total} maxCombo={s.maxCombo} bestBefore={bestBefore} mistakes={s.mistakes} reviews={s.reviews} onReplay={onReplay} onExit={onExit} onChangeTopic={onChangeTopic}/> : null}
  </main>;
}
