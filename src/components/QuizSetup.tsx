import { useEffect, useRef, useState } from 'react';
import { QUIZ_MODES, quizModeLabel, quizQuestionCount } from '../games/quizData';
import type { QuizMode } from '../games/quizData';
import { Art } from './Art';
import { Icon } from './Icon';
import { Trophy } from './HubBar';
import { nextStarHint, pickOffer, quizPick, quizTopicStats, rouletteSteps, starCollection } from '../lib/quizTopics';
import type { RoundRecord } from '../lib/storage';

/** Small picture for each topic token. Decorative: the token's name is the accessible label. */
function TopicArt({ mode }: { mode: QuizMode }) {
  if (mode === 'mixed') return <span className="qs-mix" aria-hidden="true"/>;
  if (mode === 'flags') return <span className="qs-flags" aria-hidden="true">{['jp', 'kr', 'fr'].map(code => <img key={code} src={`/flags/${code}.svg`} alt="" draggable={false}/>)}</span>;
  if (mode === 'idioms') return <span className="qs-seal" aria-hidden="true"><span>四</span><span>字</span><span>成</span><span>語</span></span>;
  if (mode === 'korean-history') return <svg className="qs-svg" viewBox="0 0 48 48" aria-hidden="true"><path d="M4 22Q24 6 44 22l-4 3H8z" fill="#3b2a26"/><path d="M10 25h28v15H10z" fill="#e9c38a"/><path d="M14 28h7v12h-7zM27 28h7v7h-7z" fill="#8a3b2a"/><path d="M2 22q22-4 44 0" stroke="#3b2a26" strokeWidth="3" fill="none" strokeLinecap="round"/></svg>;
  return <svg className="qs-svg" viewBox="0 0 48 48" aria-hidden="true"><path d="M6 40 22 12l16 28z" fill="#f0b64a"/><path d="M22 12l16 28H24z" fill="#d6922c"/><circle cx="36" cy="14" r="8" fill="#5fb0ff"/><path d="M31 11q4 2 3 6m4-9q-2 4 2 6" stroke="#3a9d5d" strokeWidth="2.5" fill="none" strokeLinecap="round"/><path d="M2 41h44" stroke="#c9a46a" strokeWidth="3" strokeLinecap="round"/></svg>;
}

const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** 상식 팡팡 topic picker: a quiz-show stage, picture tokens with each topic's stars, the owl's pick and a dice roulette. */
export function QuizSetup({ initialMode, rounds, best, sound, onSound, onStart, onExit }: {
  initialMode: QuizMode; rounds: RoundRecord[]; best: number; sound: boolean; onSound: () => void; onStart: (mode: QuizMode) => void; onExit: () => void;
}) {
  const [mode, setMode] = useState<QuizMode>(initialMode);
  const [lit, setLit] = useState<number | null>(null);
  const [landed, setLanded] = useState<QuizMode | null>(null);
  const timers = useRef<number[]>([]);
  const stop = () => { timers.current.forEach(t => clearTimeout(t)); timers.current = []; setLit(null); };
  useEffect(() => () => timers.current.forEach(t => clearTimeout(t)), []);
  const stats = quizTopicStats(rounds), pick = quizPick(stats), shelf = starCollection(stats), offer = lit === null && !landed ? pickOffer(pick, mode) : null;
  const count = quizQuestionCount(mode);
  const choose = (m: QuizMode) => { stop(); setLanded(null); setMode(m); };
  const spin = () => {
    if (lit !== null) return;
    stop(); setLanded(null);
    const target = Math.floor(Math.random() * QUIZ_MODES.length), done = () => { setLit(null); setMode(QUIZ_MODES[target]); setLanded(QUIZ_MODES[target]); timers.current.push(window.setTimeout(() => setLanded(null), 1400)); };
    if (reducedMotion()) { done(); return; }
    let at = 0;
    for (const step of rouletteSteps(target, QUIZ_MODES.length)) { at += step.wait; timers.current.push(window.setTimeout(() => setLit(step.at), at)); }
    timers.current.push(window.setTimeout(done, at + 260));
  };
  return <main className={`qs qs-v2${lit !== null ? ' qs-spinning' : ''}`} id="main">
    <header className="hub-bar qs-bar">
      <button className="hub-sq" onClick={onExit} aria-label="게임 목록으로"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" className="hub-back"><path d="M15 5l-7 7 7 7"/></svg></button>
      <h1 className="hub-logo qs-title">상식 팡팡<small>60초 · 4지선다 · <span aria-hidden="true">🔥</span>5콤보</small></h1>
      {shelf.got > 0 ? <span className="hub-stars qs-shelf" role="img" aria-label={`모은 별 ${shelf.max}개 중 ${shelf.got}개`}><i aria-hidden="true">★</i><b aria-hidden="true">{shelf.got}<small>/{shelf.max}</small></b></span> : null}
      {best > 0 ? <span className={`hub-stars qs-best${shelf.got > 0 ? ' qs-best-side' : ''}`} role="img" aria-label={`최고 기록 ${best}점`}><Trophy size={18}/><b aria-hidden="true">{best.toLocaleString('ko-KR')}</b></span> : null}
      <button className="hub-sq" onClick={onSound} aria-label={sound ? '효과음 끄기' : '효과음 켜기'} aria-pressed={sound}><Icon name={sound ? 'sound' : 'muted'} size={22}/></button>
    </header>
    <section className="qs-host" aria-label="안내">
      {offer && pick ? <button className="qs-bubble qs-bubble-pick" onClick={() => { choose(offer.mode); requestAnimationFrame(() => document.querySelector<HTMLButtonElement>(`.qs-tk-${offer.mode}`)?.focus()); }} aria-label={offer.aria}><span aria-hidden="true">{pick.lead}<b>{pick.label}</b>{pick.tail}</span><span className="qs-pick" aria-hidden="true">{offer.action}</span></button> : <p className="qs-bubble">{landed ? <>두구두구… <b>{quizModeLabel(landed)}</b>!</> : lit !== null ? <>어디서 멈출까? <b>두근두근!</b></> : pick ? <>{pick.lead}<b>{pick.label}</b>{pick.tail}</> : '오늘은 어떤 상식?'}</p>}
      <Art kind="quiz" className="qs-owl"/>
    </section>
    <div className="qs-topics" role="group" aria-label="퀴즈 주제 선택">
      {QUIZ_MODES.map((m, i) => {
        const st = stats[m], rec = pick?.mode === m && lit === null && !landed, n = quizQuestionCount(m);
        const hint = nextStarHint(st);
        const said = st.plays ? `별 ${st.stars}개, 최고 ${st.best}점${hint ? hint.done ? ', 별 모두 모음' : `, 다음 별은 ${hint.text}` : ''}` : '처음';
        return <button key={m} className={`qs-tk qs-tk-${m}${rec ? ' qs-rec' : ''}${lit === i ? ' qs-lit' : ''}`} aria-pressed={mode === m} aria-label={`${quizModeLabel(m)}, ${n}문제, ${said}${rec ? ', 부엉이 추천' : ''}`} onClick={() => choose(m)}>
          <span className="qs-ic"><TopicArt mode={m}/></span>
          <span className="qs-nm">{quizModeLabel(m)}</span>
          {st.plays ? <span className="qs-st" aria-hidden="true"><span className="qs-stars">{[0, 1, 2].map(k => <i key={k} className={k < st.stars ? 'on' : ''}>★</i>)}</span>{hint ? <span className={`qs-next${hint.done ? ' done' : ''}`}>{hint.done ? hint.text : <>다음 ★ <b>{hint.text}</b></>}</span> : null}</span>
            : <span className="qs-q" aria-hidden="true"><b>?</b>{n}문제</span>}
          {!st.plays && !rec ? <span className="qs-new" aria-hidden="true">처음!</span> : null}
          {rec ? <span className="qs-rec-tag" aria-hidden="true">부엉이 추천</span> : null}
          {mode === m && lit === null ? <span className="qs-stamp" aria-hidden="true">✓</span> : null}
        </button>;
      })}
    </div>
    <div className="qs-go-row">
      <span className="sr-only" aria-live="polite">{landed ? `${quizModeLabel(landed)} 골랐어요. ` : ''}{quizModeLabel(mode)} · {count}문제</span>
      <button className="qs-dice" onClick={spin} disabled={lit !== null} aria-label="주제 골라 줘 (룰렛)"><span aria-hidden="true">🎲</span>골라 줘</button>
      <button className="qs-go" onClick={() => { stop(); onStart(mode); }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg><span className="qs-go-t">팡팡!<small>{quizModeLabel(mode)} · {count}문제</small></span></button>
    </div>
  </main>;
}
