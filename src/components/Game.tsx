import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { GameId } from '../games/engine';
import { GAME_INFO } from '../games/engine';
import { useRound } from '../games/useRound';
import type { RoundRecord } from '../lib/storage';
import { Art } from './Art';
import { DOOR, PlaySheet, TOPICS } from './PlaySheet';
import { Icon } from './Icon';
import { QuizQuestion } from './QuizQuestion';
import { ResultStage } from './ResultStage';
import { quizModeLabel } from '../games/quizData';
import { AnswerTrail } from './AnswerTrail';
import { REVIEW_COMBO } from '../games/answerTrail';
import type { QuizMode, QuizTopic } from '../games/quizData';
import { caughtPairs, pairDominoes, comboHint, comboAria, wordComboHint, railLabel, pairRope, ROPE_MIN, memorySeen, seenCue, CHOICE_SHAPES, MEMORY_PAIRS, answerMark, cardSide, comboFlame, countRing, countdownBrief, fitWord, COUNT_FROM, memoryCardLook, memoryPeek, pairPoints, pairTray, playPauseTip, recordGauge, timeDial, wordChip, wordTone, mathChip, mathOp, mathLevelSteps, mathPicture, mathSlot, quizNext, quizBeads, quizTopicScore, cardTilt, pairWords, pairNumber, matchedShelf, stampCard, FEVER_COMBO } from '../games/playHud';
import { pauseMedal } from '../lib/resultBadge';
import type { PairRope } from '../games/playHud';

const FIRE = <svg viewBox="0 0 24 28" aria-hidden="true"><path d="M12 1c1 5 7 8 7 15a7 7 0 0 1-14 0c0-4 2-6 3-8 1 3 2 4 3 4-1-4 0-8 1-11z" fill="currentColor"/><path d="M12 14c1 2 3 3 3 6a3 3 0 0 1-6 0c0-2 1-3 2-4z" fill="#ffe08a"/></svg>;

const SHORT_LAND = '(orientation: landscape) and (max-height: 500px)';

export function Game({ id, best, quizMode = 'mixed', startCombo = 0, sound, onToggleSound, onExit, onFinish, onReplay, onChangeTopic, onPlayTopic }: { id: GameId; best: number; quizMode?: QuizMode; startCombo?: number; sound: boolean; onToggleSound: () => void; onExit: () => void; onFinish: (record: RoundRecord) => void; onReplay: (boost?: boolean) => void; onChangeTopic: () => void; onPlayTopic?: (topic: QuizTopic) => void }) {
  const [seed] = useState(() => crypto.getRandomValues(new Uint32Array(1))[0]);
  const { state: s, question, quizQuestion, quizTopics, advance, cards, answer, flip, pause, resume, skip } = useRound(id, seed, quizMode, startCombo);
  // design loop 102: answering the first miss again on the result starts the next round with a combo
  const [boost, setBoost] = useState(false);
  const saved = useRef(false);
  const bestBefore = useRef(best).current;
  const info = GAME_INFO[id];
  const flame = comboFlame(s.combo), fever = flame.fever;
  const dial = timeDial(s.remaining), rec = recordGauge(s.score, bestBefore), medal = s.phase === 'paused' ? pauseMedal(id, s.score, bestBefore) : null;
  // memory: the pair just matched glows with a stamp for a moment before it settles
  const [fresh, setFresh] = useState<number | null>(null);
  // design loop 182: a short landscape phone fits two caught pairs on the grass, everything else three
  const [shortLand, setShortLand] = useState(() => typeof matchMedia === 'function' && matchMedia(SHORT_LAND).matches);
  useEffect(() => { if (typeof matchMedia !== 'function') return; const q = matchMedia(SHORT_LAND), on = () => setShortLand(q.matches); on(); q.addEventListener('change', on); return () => q.removeEventListener('change', on); }, []);
  const pairsSeen = useRef(0);
  useEffect(() => {
    if (s.matched.length <= pairsSeen.current) { pairsSeen.current = s.matched.length; return; }
    pairsSeen.current = s.matched.length;
    setFresh(s.matched[s.matched.length - 1]);
    const timer = window.setTimeout(() => setFresh(null), 1100);
    return () => clearTimeout(timer);
  }, [s.matched]);
  // memory v4 (design loop 145 · 146): while the fresh pair glows, a gold rope joins its two cards with ‘en = ko’ in the middle
  const boardRef = useRef<HTMLDivElement>(null);
  const [rope, setRope] = useState<(PairRope & { w: number; h: number; en: string; ko: string }) | null>(null);
  useLayoutEffect(() => {
    const board = boardRef.current, words = fresh === null ? null : pairWords(cards, fresh);
    if (!board || !words) { setRope(null); return; }
    const two = cards.filter(c => c.pair === fresh).map(c => board.querySelector<HTMLElement>(`[data-card="${c.id}"]`));
    if (two.length !== 2 || !two[0] || !two[1]) { setRope(null); return; }
    const o = board.getBoundingClientRect();
    const box = (e: HTMLElement) => { const r = e.getBoundingClientRect(); return { left: r.left - o.left, top: r.top - o.top, width: r.width, height: r.height }; };
    setRope({ ...pairRope(box(two[0]), box(two[1])), w: o.width, h: o.height, ...words });
  }, [fresh, cards]);
  // countdown v2: briefing while counting, then the game's word stamped for a moment at the start
  const brief = countdownBrief(id, bestBefore), ring = countRing(s.countdown), peek = memoryPeek(id, s.phase);
  const [go, setGo] = useState(false);
  const lastPhase = useRef(s.phase);
  useEffect(() => {
    const was = lastPhase.current; lastPhase.current = s.phase;
    if (was !== 'countdown' || s.phase !== 'playing') return;
    setGo(true);
    const timer = window.setTimeout(() => setGo(false), 700);
    return () => clearTimeout(timer);
  }, [s.phase]);
  const flippedCards = s.flipped.map(fid => cards.find(c => c.id === fid)!).filter(Boolean);
  useEffect(() => {
    if (s.phase !== 'result' || saved.current) return;
    saved.current = true;
    onFinish({ game: id, score: s.score, correct: s.correct, total: s.total, combo: s.maxCombo, date: new Date().toISOString(), ...(id === 'quiz' ? { quizMode } : {}) });
  }, [s.phase, s.score, s.correct, s.total, s.maxCombo, id, quizMode, onFinish]);

  // Word catch miss: the question card shows the ‘뜻 = word’ pair (design loop 113 · 114).
  const wordAha = id === 'word' && Boolean(s.feedback && !s.feedback.correct);
  // Math pop miss: the ? slot fills with the answer in gold, the picked number struck through (design loop 117 · 118).
  const mathAha = id === 'math' && Boolean(s.feedback && !s.feedback.correct);
  // Memory: cards turned once keep a 봤어요 mark face down; the tray counts the unseen ones (design loop 121 · 122).
  const memo = id === 'memory' && !peek ? memorySeen(cards, s.seen, s.flipped, s.matched) : null;
  return <main className={`game-page game-${id}`} id="main">
    <header className="game-bar play-ribbon"><button className="game-bar-button" onClick={s.phase === 'playing' ? pause : onExit} aria-label={s.phase === 'playing' ? '일시정지 (Esc)' : '게임 목록으로'}><Icon name="back" size={22}/></button><div className="game-heading"><h1>{info.title}</h1><p>{id === 'quiz' ? `${quizModeLabel(quizMode)} · 아는 만큼 팡!` : info.caption}</p></div>
      <div className="ribbon-dial" data-low={dial.low || undefined} role="progressbar" aria-label="남은 시간" aria-valuenow={dial.sec} aria-valuemin={0} aria-valuemax={60} style={{ '--fill': `${dial.fill * 100}%` } as React.CSSProperties}><span>{dial.sec}</span></div>
      <div className="ribbon-plaque" role="group" aria-label={`점수 ${s.score.toLocaleString()}, ${rec.beaten ? '최고 기록 돌파' : rec.label}`}><b aria-hidden="true">{s.score.toLocaleString()}</b><span className="ribbon-rec" data-beaten={rec.beaten || undefined} aria-hidden="true"><i style={{ width: `${rec.fill * 100}%` }}/><u>{rec.label}</u></span></div>
      <div className="ribbon-flame" data-fever={fever || undefined} role="group" aria-label={comboAria(flame.combo)}>{FIRE}<b aria-hidden="true">{flame.combo}</b>{fever ? <small aria-hidden="true">×2</small> : null}</div>
      {id === 'memory' ? <div className="ribbon-tray" role="img" aria-label={`짝 ${s.matched.length}/${MEMORY_PAIRS}${memo ? `, 새 카드 ${memo.fresh}장` : ''}`}><b aria-hidden="true">짝 {s.matched.length}/{MEMORY_PAIRS}</b>{peek ? <span className="tray-peek" aria-hidden="true" style={{ '--left': `${Math.min(1, s.countdown / COUNT_FROM) * 100}%` } as React.CSSProperties}><em><b key={s.countdown}>{s.countdown}</b>외워요!</em><u/></span> : pairTray(s.matched.length).map((on, i) => <i key={i} data-on={on || undefined}/>)}{memo ? <span className="tray-fresh" aria-hidden="true"><em>?</em>새 {memo.fresh}</span> : null}</div> : null}
      {peek && s.phase === 'countdown' && bestBefore > 0 ? <button className="cd-skip cd-skip-tray" onClick={skip} aria-label="카운트다운 건너뛰고 바로 시작"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5l9 7-9 7zM13 5l9 7-9 7z"/></svg><span>바로!</span></button> : null}
      <span className="ribbon-gap"/>
      <button className="game-bar-button" onClick={onToggleSound} aria-label={sound ? '효과음 끄기' : '효과음 켜기'} aria-pressed={sound}><Icon name={sound ? 'sound' : 'muted'} size={22}/></button></header>
    <section className={`arena ${fever ? 'fever' : ''} ${s.remaining < 10000 ? 'time-low' : ''}`} aria-label={`${info.title} 게임 화면`}>
      <div className="combo-pips" data-fever={fever || undefined} aria-hidden="true">{Array.from({ length: 5 }, (_, i) => <i key={i} data-on={i < flame.pips || undefined}/>)}<b>{comboHint(flame.combo)}</b></div>
      {id === 'memory' ? <><div className="memory-board" ref={boardRef} data-peek={peek || undefined}>{rope ? <>{rope.len >= ROPE_MIN ? <svg className="pair-rope" viewBox={`0 0 ${rope.w} ${rope.h}`} aria-hidden="true">{[['pr-shade', 12], ['pr-gold', 7], ['pr-dots', 2.5]].map(([k, sw]) => <path key={k} className={k as string} d={`M${rope.x1} ${rope.y1}Q${rope.cx} ${rope.cy} ${rope.x2} ${rope.y2}`} strokeWidth={sw}/>)}<circle cx={rope.x1} cy={rope.y1} r="8"/><circle cx={rope.x2} cy={rope.y2} r="8"/></svg> : null}<p className="pair-pill" style={{ left: rope.mx, top: rope.my }} aria-live="polite"><b>{rope.en}</b><em aria-hidden="true">=</em><span>{rope.ko}</span></p></> : null}{(() => { const stampId = stampCard(cards, fresh); return cards.map(card => {
        const matched = s.matched.includes(card.pair);
        const visible = matched || s.flipped.includes(card.id) || peek;
        const look = peek ? 'up' : memoryCardLook(card, flippedCards, s.matched, fresh), side = cardSide(card.id), words = look === 'done' ? pairWords(cards, card.pair) : null;
        const seenBack = !visible && Boolean(memo?.ids.includes(card.id)), cue = memo && !visible ? seenCue(card.id, memo.ids, s.flipped) : null;
        const finding = Boolean(memo?.ids.length) && s.flipped.length === 1 && s.flipped[0] === card.id && !matched;
        return <button className={`memory-card ${visible ? 'flipped' : ''} ${matched ? 'matched' : ''}`} data-side={visible ? side : undefined} data-look={look} data-seen={seenBack ? side : undefined} data-cue={cue ?? undefined} style={{ '--tilt': `${cardTilt(card.id)}deg` } as React.CSSProperties} key={card.id} data-card={card.id} onClick={() => flip(card.id)} disabled={matched || s.phase !== 'playing' || s.flipped.includes(card.id) || s.flipped.length === 2} aria-label={words ? `맞춘 짝 ${pairNumber(card.pair, s.matched) ?? ''}번 ${words.en} ${words.ko}` : visible ? `${side === 'en' ? '영어' : '뜻'} ${card.label}${matched ? ', 맞춤' : ''}` : `카드 ${card.id + 1} 뒤집기${seenBack ? `, 봤던 ${side === 'en' ? '영어' : '뜻'} 카드${cue === 'cand' ? ', 짝 후보' : ''}` : ''}`} aria-pressed={visible}>{words ? <span className="mc-done" aria-hidden="true"><i className="mc-no">{pairNumber(card.pair, s.matched)}</i><b>✓</b><span data-fit={fitWord(side === 'ko' ? words.ko : words.en) ?? undefined}>{side === 'ko' ? words.ko : words.en}</span><small>{side === 'ko' ? words.en : words.ko}</small></span> : visible ? <><i className="mc-tag" aria-hidden="true">{side === 'en' ? 'EN' : '뜻'}</i><span data-fit={fitWord(card.label) ?? undefined}>{card.label}</span>{finding ? <em className="mc-find" aria-hidden="true"><b>{side === 'en' ? '뜻' : 'EN'}</b> 짝 찾기</em> : null}</> : <><b className="mc-back" aria-hidden="true">?</b>{seenBack ? <span className="mc-seen" aria-hidden="true"><b>{side === 'en' ? 'EN' : '뜻'}</b>봤어요</span> : null}</>}{look === 'no' ? <span className="mc-x" aria-hidden="true">✕</span> : null}{card.id === stampId && look === 'hit' ? <span className="mc-stamp" key={fresh} aria-hidden="true"><b>짝!</b><em>+{pairPoints(s.combo)}</em></span> : null}</button>;
      }); })()}</div>{(() => { const shelf = matchedShelf(cards, s.matched); return <aside className="memory-shelf" aria-label={shelf.label}><h3 aria-hidden="true">찾은 단어 <b>{shelf.rows.length}/{MEMORY_PAIRS}</b></h3><ol>{shelf.rows.map(r => <li key={r.n}><i aria-hidden="true">{r.n}</i><b>{r.en}</b><em>{r.ko}</em></li>)}{Array.from({ length: shelf.empty }, (_, i) => <li key={`e${i}`} data-empty aria-hidden="true"/>)}</ol></aside>; })()}</> : <>
        {quizQuestion ? <QuizQuestion question={quizQuestion} index={s.index} next={quizNext(quizTopics, s.index)} aha={Boolean(s.feedback && !s.feedback.correct)} beads={quizBeads(s.reviews)} choices={question.choices} onNext={advance}/> : <div className="question-stage" style={id === 'math' ? { '--climb': flame.pips / FEVER_COMBO } as React.CSSProperties : undefined}><Art kind={id === 'word' ? 'cat' : 'rocket'} className="arena-art"/>{id === 'math' ? <div className="math-track" data-fever={fever || undefined} role="group" aria-label={comboAria(flame.combo)}><b aria-hidden="true">{railLabel(flame.combo)}</b>{Array.from({ length: FEVER_COMBO }, (_, i) => <i key={i} aria-hidden="true" data-on={i < flame.pips || undefined}/>)}{fever ? <em aria-hidden="true">×2</em> : null}</div> : null}<div className={`question-cloud ${question.prompt.length > 7 ? 'long-question' : ''}${wordAha || mathAha ? ' is-aha' : ''}`}><span className="level-label">{mathAha ? (() => { const pic = mathPicture(question.prompt); return pic ? <span className="math-pic" data-kind={pic.kind} aria-label={pic.text}>{pic.groups.map((g, gi) => <Fragment key={gi}>{gi > 0 && pic.sep ? <span className="math-pic-op" aria-hidden="true">{pic.sep}</span> : null}<span className="math-dots" data-tone={g.tone} style={{ '--cols': g.cols } as React.CSSProperties} aria-hidden="true">{Array.from({ length: g.n }, (_, i) => <i key={i} data-cross={i >= g.n - g.cross || undefined}/>)}</span></Fragment>)}<b aria-hidden="true">{pic.label}</b></span> : `아하! 정답은 ${question.answer}`; })() : id === 'math' ? (() => { const steps = mathLevelSteps(s.index); return <span className="math-level" aria-label={`${mathOp(question.prompt).name}, ${steps.label}`}><span aria-hidden="true">{mathChip(question.prompt, question.level)}</span>{steps.last ? <em className="math-last" aria-hidden="true">마지막</em> : <span className="math-steps" aria-hidden="true">{Array.from({ length: steps.total }, (_, i) => <i key={i} data-on={i < steps.done || undefined} data-now={i === steps.done || undefined}/>)}</span>}{steps.next ? <em className="math-next" aria-hidden="true">다음 <b>{steps.next.sign}</b></em> : null}</span>; })() : wordAha ? '아하! 이렇게 짝이에요' : id === 'word' ? wordChip(s.index) : '이 뜻의 단어는?'}</span>{wordAha || mathAha ? <span className="aha-tag" aria-hidden="true">아깝다!</span> : null}{mathAha && s.feedback?.selected ? <span className="aha-picked" aria-label={`고른 답 ${s.feedback.selected}`}><i aria-hidden="true">✕</i><s>{s.feedback.selected}</s></span> : null}<h2 key={s.index}>{question.prompt}{wordAha && s.feedback ? <><span className="aha-eq" aria-hidden="true"> = </span><b className={`aha-word${s.feedback.answer.length > 7 ? ' is-long' : ''}`}>{s.feedback.answer}</b></> : null}{id === 'math' ? (() => { const slot = mathSlot(question.answer, s.feedback); return <span className="eq-tail"> = <b className="eq-slot" data-solved={slot.solved || undefined} data-missed={slot.missed || undefined}>{slot.text}</b></span>; })() : null}</h2>{id === 'word' ? <div className="word-pips" data-fever={fever || undefined} role="group" aria-label={comboAria(flame.combo)}>{Array.from({ length: FEVER_COMBO }, (_, i) => <i key={i} aria-hidden="true" data-on={i < flame.pips || undefined}/>)}{FIRE}<b aria-hidden="true">{wordComboHint(flame.combo)}</b></div> : null}</div>{id === 'word' ? (() => { const caught = caughtPairs(s.trail, shortLand ? 2 : 3); return caught ? <div className="word-caught" aria-label={`잡은 단어 ${caught.count}개, 최근 ${caught.recent.map(p => `${p.ko} ${p.en}`).join(', ')}`}><em aria-hidden="true">잡은 단어 <b>{caught.count}</b></em>{caught.recent.map(p => <span key={`${p.ko}-${p.en}`} className="word-pair" data-fresh={p.fresh || undefined} aria-hidden="true">{p.ko} <b>{p.en}</b></span>)}</div> : null; })() : null}</div>}
        <div className="answers">{question.choices.map((choice, index) => {
          const selected = s.feedback?.selected === choice;
          const correct = s.feedback && s.feedback.answer === choice;
          const mark = answerMark(choice, s.feedback);
          return <div className="answer-slot" key={index}><button className={`answer-bubble ${choice.length > 7 ? 'long-answer' : ''} ${selected ? 'chosen' : ''} ${correct ? 'correct' : ''} ${selected && !s.feedback?.correct ? 'wrong' : ''}`} data-mark={mark ?? undefined} data-tone={id === 'word' || id === 'math' ? wordTone(index) : undefined} onClick={() => answer(choice)} disabled={s.phase !== 'playing' || Boolean(s.feedback)} aria-label={`답 ${choice}`}>{id === 'quiz' ? <i className="answer-shape" data-shape={index} aria-hidden="true">{CHOICE_SHAPES[index]}</i> : null}<span>{choice}</span>{mark === 'ok' && !s.feedback?.correct ? <em className="answer-tag" aria-hidden="true">정답!</em> : null}{mark === 'no' ? <em className="answer-x" aria-hidden="true">✕</em> : null}{id === 'quiz' && correct && s.feedback?.correct ? <em className="answer-stamp" aria-hidden="true">정답!</em> : null}{(id === 'word' || id === 'math' || id === 'quiz') && correct && s.feedback?.correct ? <em className="answer-pop" aria-hidden="true">+{s.feedback.points}</em> : null}</button><kbd>{index + 1}</kbd></div>;
        })}</div>
      </>}
      <div className={`feedback ribbon-feedback ${s.feedback ? 'visible' : ''} ${s.feedback?.correct ? 'good' : 'bad'}`} aria-live="polite">{s.feedback ? <><span aria-hidden="true" key={s.index}>{s.feedback.correct ? `+${s.feedback.points}` : '아깝다!'}</span><span className="sr-only">{s.feedback.correct ? `${s.combo > 1 ? `${s.combo} 콤보` : '정답'} +${s.feedback.points}점` : `아깝다! 정답은 ${s.feedback.answer}`}</span></> : null}</div>
      {s.phase === 'countdown' ? <div className={`countdown-overlay cd-v2 ${peek ? 'cd-peek' : ''}`} style={{ '--ring': `${ring.fill * 100}%` } as React.CSSProperties}>
        <p className="sr-only" role="status">{s.countdown}초 뒤 시작. {peek ? '카드를 외워 두세요.' : brief.rule}</p>
        {peek ? null : <>
          <div className="cd-rays" aria-hidden="true"/>
          <h2 className="cd-ribbon" aria-hidden="true">{info.title}</h2>
          <p className="cd-goal" aria-hidden="true"><i>★</i>{brief.goal.text}{brief.goal.sub ? <small>{brief.goal.sub}</small> : null}</p>
          <div className="cd-ring" aria-hidden="true"><b key={s.countdown}>{s.countdown}</b></div>
          <div className="cd-dots" aria-hidden="true">{[0, 1, 2].map(i => <i key={i} data-on={i < ring.lit || undefined}/>)}</div>
          {brief.demo ? <div className="cd-demo" aria-hidden="true"><span className="cd-demo-q">{brief.demo.question}</span><span className="cd-demo-bs">{brief.demo.choices.map((c, i) => (i === brief.demo!.answer && bestBefore > 0 ? <button key={i} type="button" tabIndex={-1} className="cd-demo-b" data-ok data-go onClick={skip}>{brief.keys ? <kbd>{i + 1}</kbd> : null}{c}</button> : <span key={i} className="cd-demo-b" data-ok={i === brief.demo!.answer || undefined}>{brief.keys ? <kbd>{i + 1}</kbd> : null}{c}</span>))}</span><span className="cd-demo-cap">{brief.rule} · <b>연속 {FEVER_COMBO}번 = 피버</b></span></div> : null}
        </>}
        {bestBefore > 0 && !peek ? <button className="cd-skip" onClick={skip} aria-label="카운트다운 건너뛰고 바로 시작"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5l9 7-9 7zM13 5l9 7-9 7z"/></svg><span>바로!</span></button> : null}
      </div> : null}
      {go && !s.feedback && s.index === 0 ? <div className="cd-go" aria-hidden="true"><div className="cd-rays"/><b>{brief.verb}</b></div> : null}
    </section>
    <p className="game-instruction">{id === 'memory' ? '카드 두 장을 뒤집어 영어와 뜻의 짝을 맞춰요' : <>정답을 클릭하거나 <strong>1–4</strong> 키를 누르세요</>}</p>
    {s.phase === 'paused' ? <PlaySheet title="잠시 멈춤" ribbon="잠시 멈춤" go="계속!" onGo={resume}
      chips={[{ icon: '⏱', text: `${dial.sec}초` }, ...(id === 'memory' ? [{ k: 'pair', icon: '🃏', text: <>짝<span className="ps-tray" aria-hidden="true">{Array.from({ length: MEMORY_PAIRS }, (_, i) => <i key={i} data-on={i < s.matched.length || undefined}/>)}</span></>, sr: ` ${s.matched.length}/${MEMORY_PAIRS}` }] : []), ...(s.combo > 0 ? [{ k: 'combo', icon: '🔥', text: <>{s.combo}<span className="ps-pips" aria-hidden="true">{Array.from({ length: FEVER_COMBO }, (_, i) => <i key={i} data-on={i < s.combo || undefined}/>)}</span></>, sr: s.combo >= FEVER_COMBO ? '콤보, FEVER 점수 ×2' : `콤보, FEVER까지 ${FEVER_COMBO - s.combo}` }] : [])]}
      track={medal ? <div className="ps-medal" role="img" aria-label={`점수 ${s.score.toLocaleString('ko-KR')}, ${medal.aria}`}>
        <div className="ps-road" aria-hidden="true"><i className="ps-fill" style={{ width: `${medal.fill * 100}%` }}/>{medal.best !== null ? <span className="ps-best" style={{ left: `${medal.best * 100}%` }}/> : null}
          {medal.nodes.map((m, i) => <span key={m.name} className={`ps-node m${i}`} data-on={m.on || undefined} data-next={m.next || undefined} style={{ left: `${m.pos * 100}%` }}>{i === 3 ? '◆' : m.name}<small>{m.at.toLocaleString('ko-KR')}</small></span>)}
          <b className="ps-me" style={{ left: `${Math.max(.06, medal.fill) * 100}%` }}>★ {s.score.toLocaleString('ko-KR')}</b></div>
        <p className="ps-goal" aria-hidden="true"><span>{medal.goal[0]}<em>{medal.goal[1]}</em></span>{medal.toBest ? <span className="ps-tobest"><i/>{medal.toBest[0]}<em>{medal.toBest[1]}</em></span> : null}</p>
      </div> : undefined}
      tip={medal ? undefined : playPauseTip(id, s.score, bestBefore, s.combo, s.matched.length)}
      left={[{ icon: DOOR, label: '나가기', aria: '게임 목록으로 나가기', onClick: onExit }, ...(id === 'quiz' ? [{ icon: TOPICS, label: '주제', aria: '다른 주제 고르기', onClick: onChangeTopic }] : [])]}
      right={[{ icon: <Icon name={sound ? 'sound' : 'muted'} size={22}/>, label: '소리', aria: sound ? '효과음 끄기' : '효과음 켜기', onClick: onToggleSound, pressed: sound }]}/> : null}
    {s.phase === 'result' ? <ResultStage id={id} art={info.art} score={s.score} correct={s.correct} total={s.total} maxCombo={s.maxCombo} bestBefore={bestBefore} mistakes={s.mistakes} reviews={s.reviews} onReplay={() => onReplay(boost)}
      chips={id !== 'memory' && s.trail.length ? (openSheet: () => void) => <AnswerTrail trail={s.trail} math={id === 'math'} combo={s.maxCombo} topics={id === 'quiz' && quizMode === 'mixed' ? quizTopicScore(s.reviews) : null} words={id === 'word'} onReview={setBoost} onDrill={onPlayTopic} onSheet={id === 'word' || id === 'math' ? openSheet : undefined}/> : undefined}
      reviewInline={(id === 'word' || id === 'math') && s.trail.some(t => !t.ok)}
      goBadge={boost ? <span className="at-badge" aria-label={`, 콤보 ${REVIEW_COMBO}부터 출발`}>🔥{REVIEW_COMBO} 들고 출발</span> : undefined} onExit={onExit} onChangeTopic={onChangeTopic} pairs={id === 'memory' ? pairDominoes(s.matched.map(p => ({ pair: p, en: cards.find(c => c.id === p * 2)?.label ?? '', ko: cards.find(c => c.id === p * 2 + 1)?.label ?? '' })), s.missedPairs) : undefined} onPairReview={id === 'memory' ? setBoost : undefined}/> : null}
  </main>;
}
