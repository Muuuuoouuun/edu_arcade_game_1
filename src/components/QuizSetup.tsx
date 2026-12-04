import { useState } from 'react';
import { QUIZ_MODES, quizModeLabel, quizQuestionCount } from '../games/quizData';
import type { QuizMode } from '../games/quizData';
import { Art } from './Art';
import { Icon } from './Icon';
import { Trophy } from './HubBar';

/** Small picture for each topic token. Decorative: the token's name is the accessible label. */
function TopicArt({ mode }: { mode: QuizMode }) {
  if (mode === 'mixed') return <span className="qs-mix" aria-hidden="true"/>;
  if (mode === 'flags') return <span className="qs-flags" aria-hidden="true">{['jp', 'kr', 'fr'].map(code => <img key={code} src={`/flags/${code}.svg`} alt="" draggable={false}/>)}</span>;
  if (mode === 'idioms') return <span className="qs-seal" aria-hidden="true"><span>四</span><span>字</span><span>成</span><span>語</span></span>;
  if (mode === 'korean-history') return <svg className="qs-svg" viewBox="0 0 48 48" aria-hidden="true"><path d="M4 22Q24 6 44 22l-4 3H8z" fill="#3b2a26"/><path d="M10 25h28v15H10z" fill="#e9c38a"/><path d="M14 28h7v12h-7zM27 28h7v7h-7z" fill="#8a3b2a"/><path d="M2 22q22-4 44 0" stroke="#3b2a26" strokeWidth="3" fill="none" strokeLinecap="round"/></svg>;
  return <svg className="qs-svg" viewBox="0 0 48 48" aria-hidden="true"><path d="M6 40 22 12l16 28z" fill="#f0b64a"/><path d="M22 12l16 28H24z" fill="#d6922c"/><circle cx="36" cy="14" r="8" fill="#5fb0ff"/><path d="M31 11q4 2 3 6m4-9q-2 4 2 6" stroke="#3a9d5d" strokeWidth="2.5" fill="none" strokeLinecap="round"/><path d="M2 41h44" stroke="#c9a46a" strokeWidth="3" strokeLinecap="round"/></svg>;
}

/** 상식 팡팡 topic picker: one screen, picture tokens, one chunky start button. */
export function QuizSetup({ initialMode, best, sound, onSound, onStart, onExit }: {
  initialMode: QuizMode; best: number; sound: boolean; onSound: () => void; onStart: (mode: QuizMode) => void; onExit: () => void;
}) {
  const [mode, setMode] = useState<QuizMode>(initialMode);
  const count = quizQuestionCount(mode);
  return <main className="qs" id="main">
    <header className="hub-bar qs-bar">
      <button className="hub-sq" onClick={onExit} aria-label="게임 목록으로"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" className="hub-back"><path d="M15 5l-7 7 7 7"/></svg></button>
      <h1 className="hub-logo qs-title">상식 팡팡<small>60초 · 4지선다</small></h1>
      {best > 0 ? <span className="hub-stars qs-best" role="img" aria-label={`최고 기록 ${best}점`}><Trophy size={18}/><b aria-hidden="true">{best.toLocaleString('ko-KR')}</b></span> : null}
      <button className="hub-sq" onClick={onSound} aria-label={sound ? '효과음 끄기' : '효과음 켜기'} aria-pressed={sound}><Icon name={sound ? 'sound' : 'muted'} size={22}/></button>
    </header>
    <section className="qs-host" aria-label="안내">
      <p className="qs-bubble">오늘은 어떤 상식?</p>
      <Art kind="quiz" className="qs-owl"/>
      <ul className="qs-rules" aria-label="규칙">
        <li><i className="qs-r-time" aria-hidden="true">⏱</i>60초</li>
        <li className="qs-rule-4"><i className="qs-r-four" aria-hidden="true">4</i>지선다</li>
        <li><i className="qs-r-fire" aria-hidden="true">🔥</i>5콤보</li>
      </ul>
    </section>
    <div className="qs-topics" role="group" aria-label="퀴즈 주제 선택">
      {QUIZ_MODES.map(m => <button key={m} className={`qs-tk qs-tk-${m}`} aria-pressed={mode === m} aria-label={`${quizModeLabel(m)}, ${quizQuestionCount(m)}문제`} onClick={() => setMode(m)}>
        <span className="qs-ic"><TopicArt mode={m}/></span>
        <span className="qs-nm">{quizModeLabel(m)}</span>
        <span className="qs-q" aria-hidden="true"><b>?</b>{quizQuestionCount(m)}</span>
        {mode === m ? <span className="qs-stamp" aria-hidden="true">✓</span> : null}
      </button>)}
    </div>
    <div className="qs-go-row">
      <span className="qs-sum" aria-live="polite"><span className="qs-sum-dot" data-mode={mode} aria-hidden="true"/>{quizModeLabel(mode)} · {count}문제</span>
      <button className="qs-go" onClick={() => onStart(mode)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>팡팡!</button>
    </div>
  </main>;
}
