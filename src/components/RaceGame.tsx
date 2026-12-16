import { Fragment, useEffect, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import { activeGate, choicesVisible, currentLane, ITEM_INFO, METERS_PER_UNIT, raceLap, racePlace, raceScore, RACE_LENGTH, RACE_LIMIT, SLOW_SECONDS } from '../games/race/engine';
import type { Item } from '../games/race/engine';
import { useRace } from '../games/race/useRace';
import { RACE_PICTURES } from '../games/race/render';
import { lapShare, raceBanner, raceClock, raceCourse, pitRoad, racePodium, answerStreak, gateRing, pickUrgency, slowLeft, LANE_TONES, missCard, resultTrack, trackCard, podiumGap, boosterBox, boostCall, BOOST_CALL, lossLine, lossTally, LOSS_GLYPH, LOSS_NAME, kartReady, trackLoad } from '../games/race/raceView';
import { ResultStage } from './ResultStage';
import type { RoundRecord } from '../lib/storage';
import { Art } from './Art';
import { DOOR, PlaySheet } from './PlaySheet';
import { Icon } from './Icon';
import '../race.css';

const time = (seconds: number) => `${Math.floor(seconds / 60).toString().padStart(2, '0')}:${Math.floor(seconds % 60).toString().padStart(2, '0')}`;

function ItemIcon({ item }: { item?: Item }) {
  return <svg viewBox="0 0 32 32" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {item === 'shield' ? <path d="M16 3 27 7v9c0 7-11 13-11 13S5 23 5 16V7Zm-6 12 4 4 8-9"/> : item === 'boost' ? <><path d="M12 21 7 18C8 10 17 5 27 5c0 10-5 19-13 20Z"/><circle cx="20" cy="12" r="3"/><path d="m9 23-5 5m3-9-4 4m10 3-4 4"/></> : item === 'lightning' ? <path d="m19 2-13 17h9l-2 11 13-17h-9Z" fill="currentColor" stroke="none"/> : <><rect x="4" y="4" width="24" height="24" rx="7"/><path d="M12 12a4 4 0 1 1 6 3.5c-2 1-2 2-2 3M16 23h.01"/></>}
  </svg>;
}

export default function RaceGame({ best, blocked, onExit, onFinish }: { best: number; blocked: boolean; onExit: () => void; onFinish: (record: RoundRecord) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const game = useRace(canvas, blocked);
  const s = game.state;
  const recorded = useRef(false), bestBefore = useRef(best);
  // result screen: the open box card, the one re-quiz try (booster) and its answer
  const [pick, setPick] = useState<number | null>(null), [guess, setGuess] = useState<number | null>(null);
  const [tried, setTried] = useState(false), [boost, setBoost] = useState(false);
  const gate = activeGate(s), showChoices = choicesVisible(s);
  const [touch] = useState(() => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches);
  const nextGate = s.gates[s.gateIndex];
  const correct = s.reviews.filter(review => review.correct).length;
  const mistakes = s.reviews.filter(review => !review.correct);
  const score = raceScore(s);
  const inventoryItem = s.inventory[0];
  const playing = s.phase === 'racing';
  const controlsDisabled = !playing;
  const clock = raceClock(s.elapsed, RACE_LIMIT);

  useEffect(() => {
    if (s.phase !== 'finished') { recorded.current = false; bestBefore.current = best; setPick(null); setGuess(null); setTried(false); setBoost(false); return; }
    if (recorded.current) return;
    recorded.current = true;
    onFinish({ game: 'race', score, correct, total: s.reviews.length, combo: s.maxCombo, date: new Date().toISOString(), racePlace: racePlace(s), raceTime: s.elapsed, raceFinished: s.finishReason === 'finish' });
  }, [s, score, correct, best, onFinish]);

  const pointer = (key: string) => ({
    onPointerDown: (event: PointerEvent<HTMLButtonElement>) => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); game.hold(key, true); },
    onPointerUp: () => game.hold(key, false), onPointerCancel: () => game.hold(key, false), onLostPointerCapture: () => game.hold(key, false),
  });

  const urgency = playing ? pickUrgency(s) : null;
  const missing = missCard(s);
  return <main id="main" className="race-page">
    <div className="race-title"><button className="back-button" onClick={playing || s.phase === 'countdown' ? game.pause : onExit}><Icon name="back"/>게임으로</button><h1>사이언스 카트</h1><span className="race-clock" aria-label="주행 시간">{time(s.elapsed)} <small>/ {time(RACE_LIMIT)}</small></span></div>
    <section className={`race-stage ${s.boost > 0 ? 'boosting' : ''}`} aria-label="사이언스 카트 레이스">
      <canvas ref={canvas} role="img" aria-label="과학 밸리의 굽은 도로 위를 달리는 카트. 방향키 또는 아래 버튼으로 조향합니다."/>
      <div className="race-hud">
        <div className="race-position" aria-label="현재 순위"><strong>{racePlace(s)}<small>위</small></strong><span>/ 4</span></div>
        <div className="race-laps" aria-label={`현재 바퀴 ${Math.min(3, raceLap(s))} / 3`} style={{ ['--lap' as string]: `${lapShare(s) * 100}%` }}><span aria-hidden="true"><b>{Math.min(3, raceLap(s))}</b>/3</span><small aria-hidden="true">바퀴</small></div>
        <div className="race-course" aria-hidden="true"><span className="race-course-rail"><i style={{ width: `${raceCourse(s).at(-1)!.at * 100}%` }}/></span>{raceCourse(s).map(d => <span key={d.id} className="race-course-dot" data-id={d.id} style={{ ['--at' as string]: d.at.toFixed(4) }} title={d.name}/>)}<span className="race-course-flag"/></div>
        <div className="race-dial" data-low={clock.low || undefined} role="timer" aria-label={`남은 시간 ${clock.label}`} style={{ ['--fill' as string]: `${clock.fill * 100}%` }}><span aria-hidden="true">{clock.label}</span></div>
        <div className="race-streak" aria-label={`정답 상자 ${s.reviews.filter(r => r.correct).length}개 / ${s.gates.length}개`}><b aria-hidden="true">정답</b>{answerStreak(s).map((c, i) => <i key={i} data-cell={c} aria-hidden="true">{c === 'ok' ? '✓' : c === 'bad' ? '✕' : null}</i>)}</div>
        <button className="race-pause" onClick={game.pause} disabled={!playing && s.phase !== 'countdown'} aria-label="레이스 일시 정지"><Icon name="pause" size={27}/></button>
      </div>
      {playing || s.phase === 'paused' ? <>
        {gate ? <div className="race-question" key={gate.question.id} data-urgent={urgency?.urgent || undefined}>{(() => { const ring = gateRing(s); return ring ? <span className="race-ring" aria-hidden="true" style={{ ['--fill' as string]: `${ring.fill * 100}%` }}><b>{ring.metres}<small>m</small></b></span> : null; })()}<p>아이템 상자까지 <strong>{Math.max(0, Math.ceil((gate.at - s.distance) * METERS_PER_UNIT))} m</strong></p><h2 aria-live="polite">{gate.question.prompt}</h2>{!showChoices && playing ? <span className="race-read-first">먼저 문제를 읽어요. 곧 정답 상자가 나타나요!</span> : null}</div> : !s.notice ? <div className="race-next-gate">{nextGate ? `다음 아이템 상자까지 ${Math.ceil((nextGate.at - s.distance) * METERS_PER_UNIT)} m` : '마지막 스퍼트! 결승선까지 달려요!'}</div> : null}
        {s.notice ? (() => { const aha = missing; return aha ? <div className={`race-notice wrong race-aha ${gate ? 'below-question' : ''}`} role="status"><strong>정답은 <i data-lane={LANE_TONES[aha.lane]}>{aha.lane + 1}</i> {aha.answer}</strong><p>{aha.explanation}</p>{s.slow > 0 ? <span className="race-aha-slow" aria-hidden="true" style={{ ['--slow' as string]: slowLeft(s) }}><b>🐢 감속 {SLOW_SECONDS}초</b><i/></span> : null}</div> : <div className={`race-notice ${s.notice.kind} ${gate ? 'below-question' : ''}`} role="status"><strong>{s.notice.title}</strong><p>{s.notice.body}</p></div>; })() : null}
        <div className="race-effects" aria-live="polite">{s.boost > 0 ? <span className="boost-effect">BOOST!</span> : null}{s.shield > 0 ? <span className="shield-effect">쉴드 {Math.ceil(s.shield)}초</span> : null}{s.lightning > 0 ? <span className="lightning-effect">찌릿! 라이벌 감속</span> : null}{s.slow > 0 ? <span className="slow-effect">감속 중</span> : null}{s.wasDrifting ? <span className="drift-effect">{s.driftCharge >= 0.85 ? '드리프트 놓으면 부스트!' : '드리프트 충전 중'}</span> : null}</div>
      </> : null}
      <div className="race-controls">
        <div className="race-steering"><button {...pointer('left')} onClick={event => { if (event.detail === 0) game.nudge(-1); }} disabled={controlsDisabled} aria-label="왼쪽으로 조향"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg></button><button {...pointer('right')} onClick={event => { if (event.detail === 0) game.nudge(1); }} disabled={controlsDisabled} aria-label="오른쪽으로 조향"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></button><button {...pointer('drift')} onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); game.hold('drift', true); } }} onKeyUp={event => { if (event.key === 'Enter') game.hold('drift', false); }} onBlur={() => game.hold('drift', false)} disabled={controlsDisabled} className={`race-drift ${s.wasDrifting ? 'active' : ''}`} aria-label="드리프트 누르고 조향" title="Shift를 누른 채 조향하고 놓으면 짧은 부스터">DRIFT<span>SHIFT</span></button></div>
        <div className="race-answers" role="group" aria-label="정답 상자 차선 선택" data-urgent={urgency?.urgent || undefined}>
          {urgency?.urgent ? <span className="race-pick-now" role="status" data-keep={urgency.choice ? true : undefined}>{urgency.choice ? <><span className="rp-go">그대로 가면 <i data-lane={LANE_TONES[urgency.lane]} aria-hidden="true">{urgency.lane + 1}</i><span className="rp-sr">{urgency.lane + 1}번 </span>{urgency.choice} <b aria-hidden="true">{urgency.metres}<small>m</small></b></span><small className="rp-alt">다른 답이면 버튼을 눌러요</small></> : <>지금 골라요! <b aria-hidden="true">{urgency.metres}<small>m</small></b></>}</span> : null}
          {showChoices && gate ? gate.question.choices.map((choice, index) => <button key={`${gate.question.id}-${index}`} data-lane={LANE_TONES[index]} className={currentLane(s.x) === index ? 'selected' : ''} onClick={() => game.choose(index)} aria-label={`${index + 1}번 차선: ${choice}`} aria-pressed={currentLane(s.x) === index}><kbd>{index + 1}</kbd><span>{choice}</span></button>) : missing ? null : <p className="race-steer-tip">{gate ? '문제를 읽고 정답 상자로!' : '코너를 돌아 순위를 올려봐요!'}</p>}
        </div>
        <button className="race-item" disabled={controlsDisabled || !inventoryItem} onClick={game.item} aria-label={inventoryItem ? `${ITEM_INFO[inventoryItem].name} 사용` : '아이템 없음'}><ItemIcon item={inventoryItem}/><span>{inventoryItem ? ITEM_INFO[inventoryItem].short : '아이템 없음'}<small>SPACE{s.inventory.length > 1 ? ` · +${s.inventory.length - 1}` : ''}</small></span></button>
      </div>
      <p className="race-help">← → 조향 · 1–3 정답 차선 · Shift 드리프트 · Space 아이템</p>
      <div className="race-progress" role="progressbar" aria-label="레이스 진행도" aria-valuenow={Math.round(s.distance / RACE_LENGTH * 100)} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${s.distance / RACE_LENGTH * 100}%` }}/></div>
      {s.phase === 'ready' ? <div className="race-ready-overlay"><button className="race-ready-back" onClick={onExit} aria-label="게임 목록으로"><Icon name="back"/></button><div className="race-ready-panel"><Art kind="race"/><div className="race-ready-body"><h2>과학으로 추월해!</h2>{(() => { const r = kartReady(s, racePlace(s), best, touch); return <>
        <ol className="race-steps" aria-label="하는 법">
          <li aria-label={`1단계 ${r.steps[0].title}${r.topic ? `, 첫 문제는 ${r.topic}` : ''}`}><span className="race-step-q" aria-hidden="true"><i>?</i>{r.topic ?? '과학'}</span><b aria-hidden="true">{r.steps[0].title}</b><small aria-hidden="true">{r.steps[0].sub}</small></li>
          <li aria-label={`2단계 ${r.steps[1].title} 정답이 있는 1, 2, 3 차선으로, ${r.steps[1].sub}`}><span className="race-step-road" aria-hidden="true"><i>1</i><i data-on="true">2</i><i>3</i></span><b aria-hidden="true">{r.steps[1].title}</b><small aria-hidden="true">{r.steps[1].sub}</small></li>
          <li aria-label={`3단계 ${r.steps[2].title}, 맞히면 ${r.items.map(x => x.name).join(', ')} 중 하나`}><span className="race-step-items" aria-hidden="true">{r.items.map(x => <span key={x.item}><span className="race-gem" data-item={x.item}><ItemIcon item={x.item}/></span><small>{x.name}</small></span>)}</span><b aria-hidden="true">{r.steps[2].title}</b><small aria-hidden="true">{r.steps[2].sub}</small></li>
        </ol>
        <div className="race-ready-chips">{r.chips.map(c => <span key={c}>{c}</span>)}{r.record ? <span className="race-record" aria-label={`최고 기록 ${best.toLocaleString()}점, 넘으면 신기록`}><i aria-hidden="true">🏆</i><b>{best.toLocaleString()}</b> 넘기</span> : null}</div>
        <div className="race-ready-foot">{r.track.cars ? <span className="race-mini" role="img" aria-label={`목표: ${r.goal}`}><span className="race-mini-me">{r.track.from}위 <span aria-hidden="true">🏎️</span></span><span className="race-mini-road" aria-hidden="true">{Array.from({ length: r.track.cars }, (_, i) => <i key={i}/>)}</span><span className="race-mini-flag" aria-hidden="true">🏁 1위!</span></span> : <span className="race-goal">🏁 {r.goal}</span>}{game.assetError ? <><p className="race-load-error">트랙 그림을 불러오지 못했어요.</p><button className="primary-button race-go" onClick={game.retry}>다시 불러오기</button></> : game.ready ? <button className="primary-button race-go" onClick={game.start} aria-keyshortcuts="Space Enter"><Icon name="play"/>출발!<kbd className="race-go-key" aria-hidden="true">Space</kbd></button> : (() => { const l = trackLoad(game.loaded, RACE_PICTURES); return <button className="primary-button race-go race-loading" disabled aria-label={`${l.label} ${l.pct}%`}><Icon name="play"/>{l.label}<span className="race-load-bar" aria-hidden="true"><span style={{ width: `${l.pct}%` }}/></span></button>; })()}</div>
        </>; })()}</div></div></div> : null}
      {s.phase === 'countdown' ? <div className="race-countdown" role="status"><strong>{Math.max(1, Math.ceil(s.countdown))}</strong><p>자동으로 출발해요. 준비!</p></div> : null}
    </section>
    {s.phase === 'paused' && !blocked ? <PlaySheet title="레이스 일시 정지" ribbon="피트 스톱" go="계속!" onGo={game.resume}
      chips={[{ icon: '⏱', text: `${clock.label} 남음` }, { k: 'box', icon: '', text: <>상자<span className="ps-boxes" aria-hidden="true">{answerStreak(s).map((c, i) => <i key={i} data-cell={c}>{c === 'ok' ? '✓' : c === 'bad' ? '✕' : null}</i>)}</span></>, sr: ` 정답 ${correct}개, 지나간 상자 ${s.reviews.length}개 / ${s.gates.length}개` }]}
      track={(() => { const road = pitRoad(s); return <div className="ps-medal ps-pit" role="img" aria-label={road.aria} data-chase={road.chase ? true : undefined}>
        {road.chase ? <div className="ps-chase" aria-hidden="true"><span className="ps-chase-me">★ 나 <small>{road.chase.place}위</small></span><span className="ps-chase-road"><b>{road.chase.gap}m</b></span><span className="ps-chase-next" data-rival={road.chase.next.rival}><i>{road.chase.next.n}</i>{road.chase.next.name}</span></div> : null}
        <div className="ps-lane" aria-hidden="true"><i className="ps-fill" style={{ width: `${road.me * 100}%` }}/>{road.flags.map((f, i) => <span key={f} className="ps-lapflag" style={{ left: `${f * 100}%` }}><small>{i + 2}바퀴</small></span>)}<span className="ps-finish"/>
          <span className="ps-kart" style={{ left: `${road.me * 100}%` }}>★</span><b className="ps-me" style={{ left: `${Math.max(.05, road.me) * 100}%` }}>{road.place}위</b></div>
        <div className="ps-order" aria-hidden="true">{road.order.map((k, i) => <Fragment key={k.name}>{i ? k.me && road.gap !== null ? <em className="ps-gap">◂{road.gap}m</em> : <span className="ps-dot">·</span> : null}<span className="ps-racer" data-me={k.me || undefined} data-next={k.next || undefined} data-rival={k.rival ?? undefined}><i>{k.me ? '★' : k.place}</i><b>{k.name}</b></span></Fragment>)}</div>
        <p className="ps-goal" aria-hidden="true"><span>{road.goal[0]}<em>{road.goal[1]}</em>{road.goal[2]}</span></p>
      </div>; })()}
      left={[{ icon: DOOR, label: '나가기', aria: '게임 목록으로 나가기', onClick: onExit }]}/> : null}
    {s.phase === 'finished' ? (() => {
      const place = racePlace(s), finished = s.finishReason === 'finish', podium = racePodium(s), gap = podiumGap(podium), loss = lossLine(podium, s.reviews);
      const hero = <div className="kr-podium" role="img" aria-label={`최종 순위: ${podium.map((e, n) => `${n + 1}위 ${e.name}${e.time === null ? ' 미완주' : ` ${time(e.time)}`}`).join(', ')}`}>{podium.some(e => e.me) && (gap || loss) ? <em className="kr-gap" data-alone={!gap || undefined}>{gap ? <b>{gap.text}</b> : null}{loss ? <span className="kr-loss" data-flips={loss.flips || undefined}>{loss.text}</span> : null}</em> : null}{[2, 1, 3, 4].map(rank => { const e = podium[rank - 1]; return e ? <div key={rank} className={`kr-step kr-p${rank}`} data-me={e.me || undefined}><span className="kr-face" data-rival={e.rival ?? undefined}>{e.me ? <Art kind="race" className="kr-face-art"/> : e.name.slice(0, 1)}</span><b>{rank}</b><small>{e.time === null ? '—' : time(e.time)}</small></div> : null; })}</div>;
      const track = resultTrack(s), call = boostCall(s, tried), card = pick !== null ? trackCard(s, pick) : null, quiz = card !== null && !tried && guess === null && pick === boosterBox(s);
      const answer = (lane: number) => { if (!card) return; setGuess(lane); setTried(true); if (lane === card.lane) setBoost(true); };
      const open = (i: number) => { setPick(pick === i ? null : i); setGuess(null); };
      const chips = <div className="kr-run">
        <ol className="kr-track" aria-label={`정답 상자 ${correct}개 / ${track.length}개`}>{[1, 2, 3].map(lap => <li key={lap} className="kr-lap"><em aria-hidden="true">{lap}</em>{track.filter(c => c.lap === lap).map(c => c.state === 'bad' || c.state === 'miss'
          ? <button key={c.i} className="kr-box" data-state={c.state} aria-pressed={pick === c.i} aria-label={`${lap}바퀴 ${c.slot}번째 상자, ${c.state === 'miss' ? '놓침' : c.loss === 'slow' ? '오답, 감속' : '오답, 빈 상자'}, 정답 보기`} onClick={() => open(c.i)} data-loss={c.loss ?? undefined} data-booster={c.i === call || undefined}>{c.loss ? <i className="kr-box-loss" data-loss={c.loss} aria-hidden="true">{LOSS_GLYPH[c.loss]}</i> : c.state === 'miss' ? '·' : '✕'}</button>
          : <span key={c.i} className="kr-box" data-state={c.state} aria-label={`${lap}바퀴 ${c.slot}번째 상자, ${c.state === 'ok' ? '정답' : '못 감'}`}>{c.state === 'ok' ? '✓' : ''}{c.item ? <small aria-hidden="true">{{ boost: '🚀', shield: '🛡', lightning: '⚡' }[c.item]}</small> : null}</span>)}</li>)}</ol>
        {(() => { const tally = lossTally(track); return tally.length ? <p className="kr-tally" aria-label={`틀린 이유: ${tally.map(t => `${LOSS_NAME[t.loss]} ${t.count}번`).join(', ')}`}>{tally.map(t => <span key={t.loss} data-loss={t.loss} aria-hidden="true">{LOSS_GLYPH[t.loss]} {t.count}번</span>)}</p> : null; })()}
        {call !== null ? (pick === call ? null : <button className="kr-boost-go" onClick={() => open(call)}>{BOOST_CALL}<i aria-hidden="true">›</i></button>) : mistakes.length && tried ? <p className="kr-hint">✕ 상자를 누르면 정답이 보여요</p> : null}
        {card ? <div className="kr-aha" role="dialog" aria-label={card.where} data-quiz={quiz || undefined}>
          <button className="kr-aha-x" onClick={() => setPick(null)} aria-label="닫기">✕</button>
          {quiz ? <><span className="kr-aha-k">복습 부스터 · {card.where} 다시!</span><b className="kr-aha-q">{card.prompt}</b>
            <div className="kr-aha-ans">{card.choices.map((c, lane) => <button key={c} data-lane={LANE_TONES[lane]} onClick={() => answer(lane)}><i>{lane + 1}</i>{c}</button>)}</div></>
          : <><span className="kr-aha-k">{card.where} · 내 답 {guess !== null ? card.choices[guess] : card.mine}</span><b><i data-lane={LANE_TONES[card.lane]}>{card.lane + 1}</i>{card.answer}</b><p>{card.explanation}</p>
            {guess !== null ? <span className="kr-aha-stamp" data-ok={guess === card.lane || undefined} role="status">{guess === card.lane ? '복습 성공!' : '아깝다!'}</span> : null}</>}
        </div> : null}
      </div>;
      const sheet = { title: '아까 그 과학', label: '오답', count: mistakes.length, body: <ol className="race-review-list">{mistakes.map(({ question, selected }) => <li key={question.id}><strong>{question.prompt}</strong><p>내 답: {selected ?? '상자를 놓침'}</p><b>정답: {question.answer}</b><p>{question.explanation}</p></li>)}</ol> };
      return <ResultStage id="race" art="race" score={score} correct={correct} total={s.reviews.length} maxCombo={s.maxCombo} bestBefore={bestBefore.current} mistakes={[]} reviews={[]} onReplay={() => game.restart(boost)} goBadge={boost ? <span className="kr-go-boost">🚀 들고 출발</span> : null} onExit={onExit} hero={hero} banner={raceBanner(place, finished, score, bestBefore.current)} chips={chips} sheet={sheet}/>;
    })() : null}
  </main>;
}
