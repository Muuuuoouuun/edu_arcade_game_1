import { useCallback, useEffect, useRef, useState } from 'react';
import { useCountUp } from '../lib/useCountUp';
import { createLegion, actLegion, stepLegion, deploymentIssue, retryOpening } from '../games/legion/engine';
import { LANE_NAMES, legionResult, nextMove, raidFoe, recordStamp } from '../games/legion/result';
import type { NextMove } from '../games/legion/result';
import { LANES, POPULATION_CAP, UNIT_DEFS, WAVE_COUNT, WAVE_TOTALS, WORLD } from '../games/legion/data';
import type { LegionAction, LegionState, Point, UnitKind } from '../games/legion/types';
import { cardBlock, legionStatus, raidLeft, unitRow } from '../games/legion/status';
import { bossForecast, bossSpotCall, clearedBanner, dangerPad, laneDuel, legionGate, reinforceSpot, quickReinforce, squadsBuyable, legionWaveNodes, pausePlan, pauseTip, reinforceBudget, reinforceHint, resetNeedsConfirm, squadHealth, suggestPlacement, planRows, startSub } from '../games/legion/battleView';
import type { GateInfo } from './gateView';
import { DefenseSprite } from './DefenseBoard';
import { spriteAsset } from '../games/defense/art';
import { legionShieldAsset } from '../games/legion/shieldMotion';
import LegionBoard, { type LegionPad } from './LegionBoard';
import { Dialog } from './Dialog';
import { Icon } from './Icon';
import { NATIVE_BACKGROUND } from '../lib/nativeEvents';
import { playCombatSound, playSound, unlockAudio } from '../lib/sound';
import '../legion.css';

const ORDER:UnitKind[] = ['shield','archer','mage','beast'];
const BEST_KEY = 'arcana.legion.best.v1';
function readBest() { try { const n=Number(localStorage.getItem(BEST_KEY)); return Number.isFinite(n)?Math.max(0,Math.min(100000,Math.trunc(n))):0; } catch { return 0; } }
const HOLD_WORD = { held: '우리 막는 중 ✓', thin: '우리 얇아요', open: '비었어요!' } as const;
const phaseNames = {prep:'배치 준비',wave:'자동 전투',intermission:'다음 습격 준비',won:'방어 성공',lost:'방어선 붕괴'};
/** Six placement pads: front row faces the lanes, back row sits behind it. Also the keyboard and screen-reader targets. */
const PADS: LegionPad[] = [
  {name:'상단 전열',point:{x:970,y:300},row:'front'}, {name:'중앙 전열',point:{x:970,y:450},row:'front'}, {name:'하단 전열',point:{x:970,y:610},row:'front'},
  {name:'상단 후열',point:{x:1210,y:300},row:'back'}, {name:'중앙 후열',point:{x:1210,y:450},row:'back'}, {name:'하단 후열',point:{x:1210,y:610},row:'back'},
];

/** Separate army simulation: never grants classic stage rewards or changes its campaign. */
export default function LegionGame({blocked,onExit,sound,exitLabel='마을로 돌아가기',onGate}:{blocked:boolean;onExit:()=>void;sound:boolean;exitLabel?:string;onGate?:(info:GateInfo)=>void}) {
  const [state,setState]=useState(createLegion), stateRef=useRef(state);
  const [selected,setSelected]=useState<UnitKind>('shield');
  const [inspected,setInspected]=useState<number|null>(null);
  const [pauseReason,setPauseReason]=useState<'manual'|'system'|null>(null);
  const pauseRef=useRef(pauseReason), blockedRef=useRef(blocked), soundRef=useRef(sound);
  blockedRef.current=blocked; soundRef.current=sound;
  const [speed,setSpeed]=useState<1|2>(1),speedRef=useRef(speed);
  const [reduced,setReduced]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [help,setHelp]=useState(false),helpRef=useRef(false);
  const [suggest,setSuggest]=useState(false);
  const [pop,setPop]=useState<{point:{x:number;y:number};text:string;id:number}|null>(null);
  useEffect(()=>{if(!pop)return;const t=setTimeout(()=>setPop(null),900);return()=>clearTimeout(t);},[pop]);
  // result v3: the pad the result screen recommended, lit on the prep board until something is placed
  const [fixPad,setFixPad]=useState<number|null>(null);
  const [resetArmed,setResetArmed]=useState(false);
  const [message,setMessage]=useState('병종을 고르고 빛나는 칸을 눌러 배치하세요.');
  const [best,setBest]=useState(readBest),[prevBest,setPrevBest]=useState(0),[saveFailed,setSaveFailed]=useState(false);
  const recorded=useRef(false), resetClock=useRef(true);
  const publish=useCallback((next:LegionState)=>{stateRef.current=next;setState(next);},[]);
  const pause=useCallback((reason:'manual'|'system')=>{pauseRef.current=reason;setPauseReason(reason);resetClock.current=true;},[]);
  const canAct=()=>!blockedRef.current&&!pauseRef.current&&!helpRef.current&&!document.hidden;
  const dispatch=useCallback((action:LegionAction)=>{
    if(blockedRef.current||pauseRef.current||helpRef.current||document.hidden)return;
    const before=stateRef.current;
    if(action.type==='deploy'){const issue=deploymentIssue(before,action.kind,action.point);if(issue){setMessage(issue);return;}}
    const next=actLegion(before,action);
    publish(next);
    if(action.type==='deploy'){
      setMessage(next.units.length>before.units.length?`${UNIT_DEFS[action.kind].name} 소환 완료 · 이동과 공격은 자동입니다.`:next.notice||'이 위치에는 소환할 수 없어요.');
      if(next.units.length>before.units.length){unlockAudio();playSound('flip');}
    }
    if(action.type==='remove'){setInspected(null);setMessage('부대를 정비했어요. 다른 위치에 다시 소환할 수 있어요.');}
    if(action.type==='start'&&next.phase==='wave'){unlockAudio();playSound('start');setInspected(null);setMessage('전투 중에도 병종과 위치를 골라 추가 소환할 수 있어요.');}
  },[publish]);
  const place=(point:Point)=>{setSuggest(false);setFixPad(null);dispatch({type:'deploy',kind:selected,point});};
  const resume=()=>{if(blockedRef.current||document.hidden)return;pauseRef.current=null;setPauseReason(null);setResetArmed(false);resetClock.current=true;};
  const reinforceFromPause=(kind:UnitKind,spot=false)=>{resume();setSelected(kind);setInspected(null);setMessage(spot?`${UNIT_DEFS[kind].name}: 지도의 ‘+’ 자리를 눌러 증원`:`${UNIT_DEFS[kind].name}: 빛나는 빈 칸을 눌러 증원`);};
  const closeHelp=()=>{helpRef.current=false;setHelp(false);resetClock.current=true;};
  /** From the pause screen: swap the pause for the picture help, which also keeps the battle stopped. */
  const helpFromPause=()=>{helpRef.current=true;setHelp(true);pauseRef.current=null;setPauseReason(null);setResetArmed(false);};
  const restart=(next:LegionState,text:string)=>{if(blockedRef.current)return;recorded.current=false;setSaveFailed(false);pauseRef.current=null;setPauseReason(null);helpRef.current=false;setHelp(false);resetClock.current=true;setInspected(null);publish(next);setMessage(text);};
  const reset=()=>{setFixPad(null);restart(createLegion(),'병종을 고르고 빛나는 칸을 눌러 배치하세요.');};
  const retrySame=()=>{const next=retryOpening(stateRef.current);if(next){setFixPad(null);restart(next,next.notice);}};
  /** ‘이 편성 고치기’: the same line-up back on the prep board, the recommended squad picked and its pad lit. */
  const fixFormation=(move:NextMove)=>{const next=retryOpening(stateRef.current);if(!next)return;restart(next,`추천 칸에 ${UNIT_DEFS[move.kind].name}를 세워 보세요. 금화 ${move.cost}G`);setSelected(move.kind);setFixPad(move.pad);};
  useEffect(()=>{ document.body.classList.add('legion-active'); return()=>document.body.classList.remove('legion-active'); },[]);
  useEffect(()=>{
    let frame=0,last=performance.now(),accumulator=0,lastPublish=last,lastSound=-Infinity;
    const tick=(now:number)=>{
      const s=stateRef.current;
      if(resetClock.current||blockedRef.current||pauseRef.current||helpRef.current||document.hidden||(s.phase!=='wave'&&s.effects.length===0)){
        accumulator=0;last=now;resetClock.current=false;
      }else{
        accumulator+=Math.min(.1,(now-last)/1000)*speedRef.current;last=now;
        let next=s;
        while(accumulator>=1/30){next=stepLegion(next,1/30);accumulator-=1/30;}
        stateRef.current=next;
        if(soundRef.current&&next.kills>s.kills&&now-lastSound>180){playCombatSound('impact',0);lastSound=now;}
        if(now-lastPublish>=1000/30||next.phase!==s.phase||(s.effects.length>0&&next.effects.length===0)){setState(next);lastPublish=now;}
      }
      frame=requestAnimationFrame(tick);
    };
    frame=requestAnimationFrame(tick);
    return()=>cancelAnimationFrame(frame);
  },[]);
  useEffect(()=>{
    const interrupt=()=>{if(!['won','lost'].includes(stateRef.current.phase))pause('system');};
    const visibility=()=>{if(document.hidden)interrupt();};
    const key=(event:KeyboardEvent)=>{if(event.code==='Escape'&&!event.defaultPrevented){event.preventDefault();if(!blockedRef.current)pause('manual');}};
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    const changeMotion=()=>setReduced(motion.matches);
    document.addEventListener('visibilitychange',visibility);window.addEventListener('blur',interrupt);
    window.addEventListener(NATIVE_BACKGROUND,interrupt);window.addEventListener('orientationchange',interrupt);
    window.addEventListener('keydown',key);motion.addEventListener('change',changeMotion);
    return()=>{document.removeEventListener('visibilitychange',visibility);window.removeEventListener('blur',interrupt);window.removeEventListener(NATIVE_BACKGROUND,interrupt);window.removeEventListener('orientationchange',interrupt);window.removeEventListener('keydown',key);motion.removeEventListener('change',changeMotion);};
  },[pause]);
  useEffect(()=>{if(state.phase!=='prep')setMessage(state.notice);},[state.phase]);
  useEffect(()=>{if(blocked)pause('system');},[blocked,pause]);
  const onGateRef=useRef(onGate);onGateRef.current=onGate;
  // the rotate gate (drawn by the parent, outside this inert tree) shows where the battle stands
  useEffect(()=>{if(blocked)onGateRef.current?.(legionGate(stateRef.current));},[blocked,state.phase]);
  useEffect(()=>{
    if(!['won','lost'].includes(state.phase)||recorded.current)return;
    recorded.current=true;
    const previous=readBest();setPrevBest(previous);const score=Math.max(previous,state.kills);setBest(score);
    try{localStorage.setItem(BEST_KEY,String(score));}catch{setSaveFailed(true);}
    playSound(state.phase==='won'?'finish':'wrong');
  },[state.phase,state.kills]);
  const terminal=state.phase==='won'||state.phase==='lost';
  const disabled=blocked||!!pauseReason||help||terminal;
  const population=state.units.length;
  const canStart=!disabled&&['prep','intermission'].includes(state.phase)&&population>0;
  const unit=state.units.find(u=>u.id===inspected);
  const selectedDef=UNIT_DEFS[selected];
  const status=legionStatus(state);
  const nodes=legionWaveNodes(state),raid=raidLeft(state),cleared=clearedBanner(state),bossCall=state.phase==='intermission'?bossForecast(state):null;
  const hint=disabled?null:reinforceHint(state,selected,PADS,POPULATION_CAP);
  // design loop 120: with every pad on the busy lane taken, a free 증원 spot between its front and back pads
  const spot=disabled||hint?null:reinforceSpot(state,selected,PADS,POPULATION_CAP);
  const spotCall=!disabled&&state.phase==='intermission'?bossSpotCall(bossCall,spot):null;
  const quick=disabled||hint?null:quickReinforce(state,selected,PADS,POPULATION_CAP);
  // design loop 188: between raids, gold that can still buy a squad shows as ‘빈 자리 n’ and under the start button
  const room=!disabled&&state.phase==='intermission'&&ORDER.some(k=>!cardBlock(state.coins,population,POPULATION_CAP,UNIT_DEFS[k]))?POPULATION_CAP-population:0;
  const more=room>0?squadsBuyable(state.coins,population,POPULATION_CAP):0;
  const sub=startSub(more,state.coins,spotCall);
  const budget=reinforceBudget(state,POPULATION_CAP),squads=state.phase==='wave'?squadHealth(state.units,PADS):undefined,danger=blocked||help||terminal||budget===0?null:dangerPad(state,PADS);
  // design loop 64: one-tap suggested army shown as see-through squads, applied right before the start
  const plan=!disabled&&(state.phase==='prep'||state.phase==='intermission')?suggestPlacement(state,PADS):null;
  const showPlan=suggest&&!!plan&&plan.squads.length>0;
  // design loop 176: while placing, the gold box shows what the selected card costs (like the plan preview's −600)
  const pick=!disabled&&!showPlan&&state.phase==='prep'&&!cardBlock(state.coins,population,POPULATION_CAP,selectedDef)?selectedDef.cost:0;
  // design loop 104: the weakest lane's empty pad (selected unit's row first) as the prep hint, 길 대결 게이지 on the board
  const duel=!disabled&&!showPlan?laneDuel(state,PADS,unitRow(selected)):null,duelNext=duel?.next??null;
  const planPreview=showPlan?planRows(state,PADS,plan!):null;
  const ghosts=showPlan?PADS.map((_,i)=>plan!.squads.find(q=>q.pad===i)?.kind??null):undefined;
  const padsLeft=PADS.filter(p=>!state.units.some(u=>Math.hypot(u.home.x-p.point.x,u.home.y-p.point.y)<70)).length;
  const applyAndStart=()=>{if(!plan||!canAct())return;for(const q of plan.squads)dispatch({type:'deploy',kind:q.kind,point:PADS[q.pad].point});setSuggest(false);dispatch({type:'start'});};
  // Village hits: remember the last drop so a short '−n ♥' pop can play beside the gate.
  const hpSeen=useRef(state.hp),hitRef=useRef<{n:number;at:number}|null>(null);
  if(state.hp<hpSeen.current&&state.phase==='wave')hitRef.current={n:hpSeen.current-state.hp,at:state.time};
  if(state.phase!=='wave')hitRef.current=null;
  hpSeen.current=state.hp;
  const hit=hitRef.current&&state.time-hitRef.current.at<1.2?hitRef.current:null;
  return <main id="main" className="legion-game" data-screen="legion" data-phase={state.phase} data-time={state.time.toFixed(2)} data-kills={state.kills} data-enemies={state.enemies.length}>
    <div className="legion-shell" inert={disabled||undefined}>
      <header className="legion-header">
        {state.phase!=='wave'?<button className="legion-home" onClick={()=>pause('manual')} aria-label="군단 방어 메뉴"><Icon name="back" size={18}/></button>:null}
        <div className="legion-title"><span>ARCANA · LEGION</span><h1>군단 방어 <small>{phaseNames[state.phase]}</small></h1></div>
        <div className="legion-resource" aria-label={`마을 체력 ${state.hp}`}><span>마을</span><strong>{state.hp}<i>/20</i></strong></div>
        <div className="legion-resource"><span>웨이브</span><strong>{state.wave}<i>/{WAVE_COUNT}</i></strong></div>
        <div className="legion-resource legion-coins"><span>소환 골드</span><strong>{state.coins}</strong></div>
        <button className="legion-speed" aria-label={`전투 속도 ${speed}배`} onClick={()=>{if(canAct()){const n=speedRef.current===1?2:1;speedRef.current=n;setSpeed(n);}}}>×{speed}</button>
        {state.phase!=='wave'?<button className="legion-help-head" aria-label="배치 도움말" onClick={()=>{if(canAct()){helpRef.current=true;setHelp(true);resetClock.current=true;}}}>?</button>:null}
        <button className="legion-pause" onClick={()=>pause('manual')} aria-label="군단 전투 일시정지">Ⅱ</button>
      </header>
      <section className="legion-battlefield" aria-label="군단 배치와 자동 전투">
        <LegionBoard pop={pop} state={state} selected={selected} onPlace={place} pads={PADS} planPreview={planPreview} hintPad={hint?.pad??(state.phase==='prep'&&fixPad!==null?fixPad:duelNext?.pad??null)} hintLabel={hint?`${UNIT_DEFS[hint.kind].name} 증원!`:state.phase==='prep'&&fixPad!==null?`추천! ${UNIT_DEFS[selected].name}`:duelNext?`${duelNext.name} ${duelNext.first?'먼저':'다음'}! · ${PADS[duelNext.pad].row==='front'?'앞':'뒤'} 칸`:undefined} squads={squads} dangerPad={danger} spot={spot?{point:spot.point,tag:state.phase==='intermission'&&!spotCall?spot.text:undefined,call:spotCall??undefined,label:`${PADS.filter(p=>p.row==='front').sort((a,b)=>a.point.y-b.point.y)[spot.lane]?.name??'위험 길'} 옆 빈자리에 ${UNIT_DEFS[spot.kind].name} ${spot.second?'두 부대 ':''}증원, ${UNIT_DEFS[spot.kind].cost*(spot.second?2:1)} 골드`,double:!!spot.second,onPick:()=>{if(!canAct())return;setSelected(spot.kind);setSuggest(false);setFixPad(null);dispatch({type:'deploy',kind:spot.kind,point:spot.point});if(spot.second)dispatch({type:'deploy',kind:spot.kind,point:spot.second});}}:null} ghosts={ghosts} ghostArt={kind=><LegionPortrait kind={kind} index={UNIT_DEFS[kind].sprite}/>} padLabel={(pad,filled)=>`${pad.name}${filled?' (배치됨)':''}에 ${selectedDef.name} 배치`} onInspect={id=>{if(canAct()&&stateRef.current.phase!=='wave')setInspected(id);}} disabled={disabled} reducedMotion={reduced}/>
        {terminal?null:<div className="legion-status legion-ribbon" role="group" aria-label={`${status.preview?'다음 습격':'습격'} ${status.wave}/${status.waves}${status.wave===status.waves?' (보스)':''}, ${status.preview?'적':'남은 적'} ${raid?`${raid.left}/${raid.total}`:status.remaining}, 마을 체력 ${status.hp}/${status.maxHp}, 격퇴 ${state.kills}`}>
          <ol className="legion-nodes" aria-hidden="true">{nodes.map(n=>{const face=n.mark==='done'?'✓':n.boss?<svg viewBox="0 0 24 24"><path d="M3 18 4 7l5 5 3-7 3 7 5-5 1 11z"/></svg>:n.n;return raid&&n.mark==='on'?<li key={n.n} data-mark="on" data-boss={n.boss||undefined} data-raid="true"><span>{face}</span><i className="legion-raid-bar"><i style={{width:`${raid.left/raid.total*100}%`}}/></i><b>{raid.left}<small>마리</small></b></li>:<li key={n.n} data-mark={n.mark} data-boss={n.boss||undefined}>{face}</li>;})}</ol>
          <span className="legion-status-hp" aria-hidden="true"><svg className="legion-house" viewBox="0 0 24 24"><path d="M3 11 12 3l9 8v10h-6v-6H9v6H3z"/></svg><i className="legion-hp-bar"><i style={{width:`${status.hp/status.maxHp*100}%`}} data-low={status.hp<=status.maxHp/4||undefined}/></i><b>{status.hp}</b></span>
          <span className="legion-kills" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M14 3h7v7L10 21l-4-4z" fill="#e6e0cf"/><path d="M4 15l5 5M3 21l3-3" stroke="#d6a548" strokeWidth="2.6" strokeLinecap="round"/></svg><b>{state.kills}</b></span>
        </div>}
        {hit&&state.phase==='wave'?<span key={hit.at} className="legion-hit" aria-hidden="true">−{hit.n} ♥</span>:null}
        {cleared&&!disabled?<div key={state.wave} className="legion-cleared" aria-hidden="true"><strong>{cleared.text}</strong><span><em className="legion-coin"/>+{cleared.supply} 보급</span><span className="legion-cleared-heal">♥ 부대 회복</span></div>:null}
        {bossCall&&!disabled?<p className={spotCall?'sr-only':'legion-boss-call'} role="status"><i aria-hidden="true">👑</i><span>다음 {bossCall.wave}습격 · <b>보스가 {bossCall.name} 길로!</b><small>뚫리면 마을 ❤20 전부 · {bossCall.name} 길에 방패 2겹</small></span></p>:null}
        <div className="legion-field-top"><span>이동 · 공격 · 스킬 자동</span><span>전장 적 <b>{state.enemies.length}</b> · 격퇴 <b>{state.kills}</b></span></div>
        {state.phase==='prep'&&population===0&&!disabled&&!showPlan&&!duelNext?<div className="legion-coach" aria-hidden="true">{unitRow(selected)==='front'?`${selectedDef.name}은 앞 칸에!`:`${selectedDef.name}는 뒤 칸에!`}</div>:null}
        {state.phase==='wave'?<div className="legion-wave-progress" aria-label={`출현 ${state.spawned}/${WAVE_TOTALS[state.wave-1]}`}><span>습격 {state.spawned}/{WAVE_TOTALS[state.wave-1]}</span><progress max={WAVE_TOTALS[state.wave-1]} value={state.spawned}/></div>:null}
        {unit&&state.phase!=='wave'?<div className="legion-unit-panel"><strong>{UNIT_DEFS[unit.kind].name}</strong><span>체력 {Math.ceil(unit.hp)}/{unit.maxHp}</span><button onClick={()=>dispatch({type:'remove',id:unit.id})}>회수 +{Math.floor(UNIT_DEFS[unit.kind].cost/UNIT_DEFS[unit.kind].count)} G</button><button onClick={()=>setInspected(null)} aria-label="부대 정보 닫기">×</button></div>:null}
      </section>
      <footer className="legion-command">
        <div className="legion-supply"><span>출전 병력</span><strong>{population}<i>/{POPULATION_CAP}</i></strong><small>최고 격퇴 {best}</small></div>
        <div className="legion-funds" aria-label={`소환 골드 ${state.coins}, 병력 ${population}/${POPULATION_CAP}${showPlan?`, 추천 배치 ${plan!.cost} 골드 · 병력 ${plan!.troops}`:''}`}><span><i className="legion-coin" aria-hidden="true"/><b>{state.coins}</b>{showPlan?<s className="legion-spend" aria-hidden="true">−{plan!.cost}</s>:pick?<s className="legion-spend legion-spend-pick" aria-hidden="true">−{pick}</s>:null}</span><span>병력 <b>{population+(showPlan?plan!.troops:0)}/{POPULATION_CAP}</b>{room>0&&!showPlan?<em className="legion-room" aria-hidden="true">빈 {room}</em>:null}</span>{budget>0?<em className="legion-reinforce" aria-hidden="true">증원 {budget}번 가능</em>:null}<i className="legion-pips" aria-hidden="true">{Array.from({length:POPULATION_CAP},(_,i)=><b key={i} data-on={i<population||undefined} data-ghost={showPlan&&i>=population&&i<population+plan!.troops||undefined}/>)}</i></div>
        <div className="legion-cards" role="group" aria-label={budget>0?`소환 병종 선택, 습격 중 증원 ${budget}번 가능`:'소환 병종 선택'} data-reinforce={budget>0||undefined} data-tip={state.phase==='wave'&&!quick?spot?.text:undefined} data-quick={quick?true:undefined}>{quick?<button className="legion-quick" onClick={()=>{setSuggest(false);setFixPad(null);dispatch({type:'deploy',kind:quick.kind,point:quick.point});const d=UNIT_DEFS[quick.kind];setPop({point:{x:quick.point.x,y:quick.point.y-70},text:`+${d.count} ${d.name}`,id:Date.now()});}} aria-label={quick.aria}><i aria-hidden="true">＋</i><span aria-hidden="true"><b>증원 ×{quick.count}</b><small>{quick.text}</small></span></button>:null}{ORDER.map(kind=>{const d=UNIT_DEFS[kind],block=cardBlock(state.coins,population,POPULATION_CAP,d),row=unitRow(kind);return <button key={kind} className={`legion-card lc ${block?'unavailable':''}`} data-block={block?.reason} data-hint={hint?.kind===kind||undefined} data-rec={spot?.kind===kind||undefined} data-afford={budget>0&&!block||undefined} aria-pressed={selected===kind} onClick={()=>{if(canAct()){setSelected(kind);setInspected(null);setMessage(`${d.name} ${d.count}${kind==='beast'?'체':'명'} · ${d.description}`);}}} aria-label={`${d.name} ${d.count}${kind==='beast'?'체':'명'}, ${row==='front'?'전열':'후열'}, ${d.cost} 골드${block?`, ${block.label}`:''}`}><span className="lc-art"><LegionPortrait kind={kind} index={d.sprite}/></span><span className="lc-name" aria-hidden="true">{d.name}</span>{selected===kind&&state.phase==='prep'&&!block?<span className="lc-tip" aria-hidden="true"><b>{d.name}</b>{d.tagline}<i>{row==='front'?'앞 칸':'뒤 칸'}</i></span>:null}<span className="lc-count" aria-hidden="true">×{d.count}</span><span className="lc-row" data-row={row} aria-hidden="true">{row==='front'?'전열':'후열'}</span>{block?<em className="legion-card-block lc-block" aria-hidden="true">{block.label}</em>:<b className="lc-cost" aria-hidden="true">{d.cost}</b>}</button>;})}{state.phase==='prep'&&!cardBlock(state.coins,population,POPULATION_CAP,selectedDef)?<span className="lc-tip lc-tip-dock" aria-hidden="true"><b>{selectedDef.name}</b>{selectedDef.tagline}<i>{unitRow(selected)==='front'?'앞 칸':'뒤 칸'}</i></span>:null}</div>
        <div className="legion-primary-actions">{state.phase==='wave'?null:<>
          {plan&&plan.squads.length>0?<button className="legion-suggest" aria-pressed={showPlan} aria-label={showPlan?'추천 배치 닫기':`추천 배치 보기: ${plan.squads.length}부대, ${plan.cost} 골드`} onClick={()=>{if(canAct())setSuggest(v=>!v);}}><span aria-hidden="true">✦</span><small aria-hidden="true">추천</small></button>:null}
          {showPlan?<button className="legion-start" data-ready aria-label={`추천 배치 ${plan!.squads.length}부대 적용하고 출전`} onClick={applyAndStart}><em className="legion-plan-tag" aria-hidden="true">미리보기 · 적용하면 길 줄대로</em>적용하고 출전!<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20 15 9M15 4h5v5M20 20 9 9M4 4v5h5"/></svg></button>
          :<button className="legion-start" data-ready={canStart||undefined} disabled={!canStart} aria-label={population===0?`출전: 부대를 한 칸 이상 배치하세요, 빈 칸 ${padsLeft}/${PADS.length}`:state.phase==='intermission'?`다음 습격 출전${room>0?`, 금화 ${state.coins} 남음, ${sub.boss?'보스 전에 +2 자리를 먼저 채우면 좋아요':`${more}부대 더 부를 수 있어요`}`:''}`:'출전'} onClick={()=>dispatch({type:'start'})}>{population===0?<>출전<small className="legion-start-left" aria-hidden="true">0/{PADS.length} 칸</small></>:room>0?<><span className="legion-start-stack">출전!<small className="legion-start-left" data-more={more>0||undefined} data-boss={sub.boss||undefined} aria-hidden="true">{sub.boss?<i aria-hidden="true">👑</i>:null}{sub.text}</small></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20 15 9M15 4h5v5M20 20 9 9M4 4v5h5"/></svg></>:<>출전!<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20 15 9M15 4h5v5M20 20 9 9M4 4v5h5"/></svg></>}</button>}
        </>}
        </div>
      </footer>
      <p className="legion-portrait-tip">가로로 돌리면 세 진입로와 전선을 더 넓게 볼 수 있어요.</p>
    </div>
    <p className="legion-live-status" role="status">{message}</p>
    {!blocked&&pauseReason&&!terminal?<Dialog title="군단 방어 일시정지" className="legion-sheet legion-pause-sheet" onClose={resume}>
      <h2 className="ls-ribbon">{pauseReason==='system'?'잠시 멈췄어요':'잠시 멈춤'}</h2>
      {(()=>{const plan=pausePlan(state,selected,PADS,POPULATION_CAP),tip=pauseTip(state,selected,PADS,POPULATION_CAP),go=<button className="ls-go" onClick={resume}>계속!<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg></button>;
        if(!plan)return <><p className="ls-tip">{tip}</p>{go}</>;
        const d=plan.kind?UNIT_DEFS[plan.kind]:null;
        return <><div className="ls-plan" role="group" aria-label="지금 작전">
          <div className="ls-plan-rows">
            {plan.boss?<p className="ls-plan-row ls-boss-row"><span className="ls-boss-chip"><i aria-hidden="true">👑</i>{plan.boss.name} 보스</span>{plan.boss.coming?<span>곧 나와요 · 뚫리면 <b>❤20 전부</b></span>:<span className="ls-boss-hp"><i aria-hidden="true"><i style={{width:`${Math.round(plan.boss.hp*100)}%`}}/></i>체력 {Math.round(plan.boss.hp*100)}% · 뚫리면 <b>❤20 전부</b></span>}{plan.bossHold?<span className="ls-hold" data-hold={plan.bossHold}>{HOLD_WORD[plan.bossHold]}</span>:null}</p>:null}
            {plan.lane&&plan.lane.index!==plan.boss?.lane&&!plan.laneSaid?<p className="ls-plan-row"><span className="ls-lane"><i aria-hidden="true">▲</i>{plan.lane.name} ×{plan.lane.count}</span><span>{plan.lane.hot?<><b>가장 위험!</b>{plan.spot?.lane===plan.lane.index?<> 지도 <b className="ls-plus">+</b> 자리</>:plan.kind?' 지도에 빨간 고리':''}</>:'적이 가장 많아요'}</span></p>:null}
            {plan.kind&&d?<button className="ls-plan-row ls-act" onClick={()=>reinforceFromPause(plan.kind!,!!plan.spot)} aria-label={`금화 ${plan.coins}골드, ${plan.spot&&plan.boss&&plan.spot.lane!==plan.boss.lane?`${plan.spot.name}이 먼저 밀려요, `:''}${plan.spot?`${plan.spot.name} 빈자리에 `:plan.boss?`${plan.boss.name}에 `:''}${d.name} ${plan.squads}부대, 증원하러 가기`}><span className="ls-tok" aria-hidden="true"><LegionPortrait kind={plan.kind} index={d.sprite}/></span>{plan.spot&&plan.boss&&plan.spot.lane!==plan.boss.lane?<span className="ls-act-txt" aria-hidden="true"><b className="ls-why">{plan.spot.name}이 먼저 밀려요</b><span className="ls-what">{d.name} <b>{plan.squads}부대</b> · {plan.squads*d.cost}G</span></span>:<span aria-hidden="true">금화 <b>{plan.coins}G</b> → {plan.spot?<><b className="ls-spot-to">{plan.spot.name}</b> 빈자리에 {d.name} <b>{plan.squads}부대</b>!</>:plan.boss?<><b className="ls-boss-to">{plan.boss.name}</b>에 {d.name} <b>{plan.squads}부대</b>!</>:<>{d.name} <b>{plan.squads}부대</b> 더 세울 수 있어요</>}</span>}<span className="ls-act-go" aria-hidden="true">＋ 증원하러 ›</span></button>:<p className="ls-plan-row"><span>금화 <b>{plan.coins}G</b> · {plan.supply?<>이 습격 막으면 <b>+{plan.supply}G</b> 보급</>:'끝까지 버텨요'}</span></p>}
            {!plan.boss&&tip.startsWith('마지막')?<p className="ls-plan-row ls-plan-boss"><span>{tip}</span></p>:null}
          </div>
          <div className="ls-plan-btns">{go}</div>
        </div></>;})()}
      <nav className="ls-corner ls-left" aria-label="다른 행동">
        <button className="ls-sq" onClick={onExit} aria-label={exitLabel}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/></svg><span>나가기</span></button>
        <button className="ls-sq" data-warn data-armed={resetArmed||undefined} onClick={()=>{if(resetArmed||!resetNeedsConfirm(state)){setResetArmed(false);reset();}else setResetArmed(true);}} aria-label={resetArmed?'한 번 더 누르면 처음부터 다시 배치':'처음부터 다시 배치'}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v5h5"/></svg><span>새로 배치</span></button>
        {resetArmed?<p className="ls-confirm" role="status">한 번 더 누르면 처음부터</p>:null}
      </nav>
      <nav className="ls-corner ls-right" aria-label="도움말"><button className="ls-sq" onClick={helpFromPause} aria-label="군단 도움말"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 9a3 3 0 1 1 4 2.8c-.8.4-1 1-1 1.7V15"/><path d="M12 18.5v.5"/></svg><span>도움말</span></button></nav>
    </Dialog>:null}
    {!blocked&&help&&!pauseReason?<Dialog title="군단 도움말" className="legion-sheet legion-help-sheet" onClose={closeHelp}>
      <h2 className="ls-ribbon">군단 작전</h2>
      <ol className="ls-cards">
        <li><svg viewBox="0 0 150 92" aria-hidden="true"><rect x="8" y="22" width="46" height="56" rx="8" fill="#243034" stroke="#d6a548" strokeWidth="2"/><path d="M31 34 42 38v11c0 8-5 12-11 15-6-3-11-7-11-15V38z" fill="#2b8fa1"/><path d="M60 50h22" stroke="#ffe39a" strokeWidth="4" strokeLinecap="round" strokeDasharray="2 7"/><path d="M80 44l8 6-8 6" fill="none" stroke="#ffe39a" strokeWidth="3"/><ellipse cx="118" cy="52" rx="26" ry="18" fill="#7ff3e122" stroke="#7ff3e1" strokeWidth="3" strokeDasharray="6 4"/><path d="M118 42 126 45v6c0 5-3 8-8 10-5-2-8-5-8-10v-6z" fill="#e9fffb"/></svg><p>병종 고르고 <b>빛나는 칸</b>에<small>앞 칸 = 방패·늑대 · 뒤 칸 = 궁수·마법사</small></p></li>
        <li><svg viewBox="0 0 150 92" aria-hidden="true"><path d="M75 14 98 22v22c0 16-10 26-23 31-13-5-23-15-23-31V22z" fill="#2b8fa1" stroke="#efcd81" strokeWidth="3"/><path d="M14 46h30" stroke="#ff8a7a" strokeWidth="4"/><path d="M38 38l9 8-9 8" fill="#ff8a7a"/><circle cx="20" cy="26" r="11" fill="#3fae6a"/><path d="m15 26 4 4 7-8" stroke="#fff" strokeWidth="2.6" fill="none"/><path d="M136 46h-24" stroke="#ff8a7a" strokeWidth="4"/><circle cx="132" cy="26" r="11" fill="#c94a4a"/><path d="m127 21 10 10m0-10-10 10" stroke="#fff" strokeWidth="2.6"/><text x="75" y="88" textAnchor="middle" fontSize="15" fontWeight="900" fill="#ffe39a">70%</text></svg><p>방패는 <b>앞에서만</b> 막아요<small>뒤에서 맞으면 못 막아요</small></p></li>
        <li><svg viewBox="0 0 150 92" aria-hidden="true"><g transform="translate(20 18) scale(2.2)"><path d="M14 3h7v7L10 21l-4-4z" fill="#e6e0cf"/><path d="M4 15l5 5M3 21l3-3" stroke="#d6a548" strokeWidth="2.6" strokeLinecap="round"/></g><ellipse cx="112" cy="52" rx="28" ry="20" fill="#ffd87722" stroke="#ffd877" strokeWidth="3" strokeDasharray="6 4"/><text x="112" y="61" textAnchor="middle" fontSize="26" fontWeight="900" fill="#ffe39a">+</text></svg><p>전투는 <b>자동</b><small>금화로 빈 칸에 증원 · 준비 때 부대를 누르면 회수</small></p></li>
        <li><svg viewBox="0 0 150 92" aria-hidden="true"><g transform="translate(6 20) scale(1.7)"><path d="M3 11 12 3l9 8v10h-6v-6H9v6H3z" fill="#d6a548"/></g><text x="26" y="80" textAnchor="middle" fontSize="15" fontWeight="900" fill="#ff8a7a">0</text><text x="64" y="50" textAnchor="middle" fontSize="13" fontWeight="900" fill="#c9c2b0">또는</text><circle cx="118" cy="44" r="24" fill="#5a1f1c" stroke="#ff8a7a" strokeWidth="3"/><path d="M103 54 104 36l8 8 6-13 6 13 8-8 1 18z" fill="#ffd0b8"/></svg><p>마을 0 · <b>보스 돌파</b> = 패배<small>네 번의 습격을 막으면 승리</small></p></li>
      </ol>
      <button className="ls-go" onClick={closeHelp}>알겠어!<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg></button>
    </Dialog>:null}
    {!blocked&&terminal?<LegionResultScreen state={state} prevBest={prevBest} saveFailed={saveFailed} exitLabel={exitLabel} onRetrySame={retrySame} onFix={fixFormation} onReset={reset} onExit={onExit} reduced={reduced}/>:null}
  </main>;
}

function LegionPortrait({kind,index}:{kind:UnitKind;index:number}) {
  const art=kind==='shield'?legionShieldAsset():spriteAsset(index);
  const [failedSource,setFailedSource]=useState('');
  useEffect(()=>{if(!art)return;let active=true;const image=new Image();image.onload=()=>{if(active)setFailedSource('');};image.onerror=()=>{if(active)setFailedSource(art.src);};image.src=art.src;return()=>{active=false;};},[art?.src]);
  if(kind==='shield'&&failedSource!==art.src)return <DefenseSprite index={index} art={art}/>;
  if(kind!=='shield') return failedSource===art.src
    ? <svg className="def-sprite legion-portrait-fallback" viewBox="0 0 48 56" aria-hidden="true">{kind==='beast'?<><path d="M9 29 13 11l10 8 11-8 5 18-5 15-11 5-10-5z" fill="#7fa9a2" stroke="#d5eee1" strokeWidth="2"/><circle cx="18" cy="29" r="2" fill="#183a3b"/><circle cx="30" cy="29" r="2" fill="#183a3b"/><path d="M20 38h8" stroke="#183a3b" strokeWidth="3" strokeLinecap="round"/></>:<><circle cx="24" cy="28" r="19" fill="#315e60" stroke="#d5eee1" strokeWidth="2"/><text x="24" y="36" textAnchor="middle" fontSize="26" fill="#f1d58d">{kind==='archer'?'↗':'✦'}</text></>}</svg>
    : <DefenseSprite index={index} art={art}/>;
  return <svg className="def-sprite" viewBox="0 0 48 56" aria-hidden="true"><ellipse cx="24" cy="51" rx="18" ry="4" fill="#06252b"/><path d="M13 30h22v16H13z" fill="#367b8b"/><path d="M15 44h7v9h-9zm13 0h7l2 9h-9z" fill="#bfc7bd"/><rect x="13" y="12" width="23" height="20" rx="9" fill="#e6d0a3"/><path d="M11 22Q10 5 24 5t14 17H11" fill="#c4d3ce" stroke="#607c82" strokeWidth="2"/><path d="M21 5h6v17h-6z" fill="#f4c568"/><path d="M15 24h18v6H15z" fill="#253c42"/><path d="m26 31 15 2v12l-7 8-8-8z" fill="#2b8fa1" stroke="#efcd81" strokeWidth="2"/><path d="M33 35v10m-4-6h8" stroke="#f9da8e" strokeWidth="2"/><path d="M7 19v22" stroke="#dfeae6" strokeWidth="4"/><path d="M3 38h9" stroke="#e5bd68" strokeWidth="3"/></svg>;
}

const LANE_PATHS=LANES.map(lane=>lane.map(p=>`${(p.x/WORLD.width*100).toFixed(1)},${(p.y/WORLD.height*56.25).toFixed(1)}`).join(' '));

function LegionResultScreen({state,prevBest,saveFailed,exitLabel,onRetrySame,onFix,onReset,onExit,reduced}:{state:LegionState;prevBest:number;saveFailed:boolean;exitLabel:string;onRetrySame:()=>void;onFix:(move:NextMove)=>void;onReset:()=>void;onExit:()=>void;reduced:boolean}){
  const r=legionResult(state,prevBest),kills=useCountUp(state.kills,reduced);
  const stamp=recordStamp(state.kills,prevBest);
  const move=nextMove(state,r.need,PADS),foe=r.fellAt?raidFoe(r.fellAt):null,gp=move?PADS[move.pad].point:null;
  const ratio=r.newRecord?1:Math.min(1,state.kills/Math.max(1,prevBest));
  const hot=r.hotLane===null?null:LANES[r.hotLane][1];
  const crestMark=r.tone==='won'?<path d="m21 36 8 8 15-17" className="lr-crest-mark"/>:r.tone==='record'?<path d="M32 22l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z" className="lr-crest-star"/>:<path d="m22 24 20 22M42 24 22 46" className="lr-crest-mark"/>;
  const retryBtn=(main:boolean)=><button key="retry" className={`lr-btn ${main?'lr-btn-main':'lr-btn-sub'}`} onClick={onRetrySame} aria-label={r.won?'같은 배치로 한 번 더':`같은 배치로 재도전${main&&r.promise?`: ${r.promise}`:''}`}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 8a8 8 0 1 0 1 7"/><path d="M20 3v6h-6"/></svg><span>{r.won?'한 번 더':'재도전'}{main&&r.promise?<small>{r.promise}</small>:null}</span></button>;
  const resetBtn=(main:boolean)=><button key="reset" className={`lr-btn ${main?'lr-btn-main':'lr-btn-sub'}`} onClick={onReset} aria-label="다른 조합으로 새로 배치"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><path d="M16.5 13v7M13 16.5h7"/></svg><span>새 편성</span></button>;
  const fixBtn=(m:NextMove)=><button key="fix" className="lr-btn lr-btn-main lr-btn-fix" onClick={()=>onFix(m)} aria-label={`이 편성 고치기: 같은 배치에 ${UNIT_DEFS[m.kind].name} 추천 칸 표시`}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4l6 6-9 9H5v-6z"/><path d="M12 6l6 6"/></svg><span>이 편성 고치기<small>추천 자리 표시</small></span></button>;
  const lead=r.primary==='reset'||!r.canRetrySame;
  return <Dialog title={r.won?'군단 방어 승리':r.tone==='record'?'군단 방어 패배, 격퇴 신기록':'군단 방어 패배'} className={`legion-result is-${r.tone==='won'?'won':'lost'} tone-${r.tone}`}>
    {r.tone!=='lost'?<div className="lr-rays" aria-hidden="true"/>:null}
    <header className="lr-banner">
      <div className="lr-crest" aria-hidden="true"><svg viewBox="0 0 64 72"><path d="M32 3 59 13v22c0 17-12 29-27 34C17 64 5 52 5 35V13z" className="lr-crest-shield"/><path d="M32 10 52 17v18c0 12-8 21-20 25-12-4-20-13-20-25V17z" className="lr-crest-inner"/>{crestMark}</svg></div>
      <div className="lr-ribbon"><h2>{r.title}</h2><p>{r.subtitle}</p></div>
      {r.toWin===1?<span className="lr-foe lr-final" aria-label="마지막 습격에서 졌어요. 승리까지 1습격"><i aria-hidden="true">1</i>승리까지 1습격!</span>:foe?<span className="lr-foe" aria-label={`무너진 습격: ${foe.text}`}><i aria-hidden="true"/>{foe.text}</span>:null}
      <ol className="lr-waves" aria-label={r.won?'습격 4번 모두 방어':`습격 ${r.fellAt}번째에서 실패`}>{r.waves.map((w,i)=><li key={i} data-mark={w}><span>{w==='cleared'?'✓':w==='fell'?'✕':i+1}</span></li>)}<li className="lr-goal" data-won={r.won||undefined} aria-hidden="true"><span>🏆</span></li></ol>
    </header>
    <section className="lr-body">
      <div className="lr-score">
        {r.stars?<p className="lr-stars" aria-label={`별 ${r.stars}개`}>{[1,2,3].map(n=><span key={n} data-on={n<=r.stars||undefined} aria-hidden="true">★</span>)}</p>:null}
        <span className="lr-label">격퇴</span>
        <strong className="lr-kills">{kills}</strong>
        {stamp?<span className="lr-stamp" data-big={stamp.small?'':undefined}>{stamp.big}{stamp.small?<small>{stamp.small}</small>:null}</span>:null}
        {r.newRecord&&prevBest>0?<div className="lr-record lr-record-chip"><span className="lr-prev">이전 최고 <b>{prevBest}</b><em>+{r.overBest}</em></span></div>:<div className="lr-record"><div className="lr-record-bar" aria-hidden="true"><i style={{width:`${Math.round(ratio*100)}%`}}/>{prevBest>0?<em className="lr-flag" style={{left:'100%'}}>최고 {prevBest}</em>:null}</div><span>{r.newRecord?<b>첫 기록!</b>:<><b>{r.toBest}</b>마리 더!</>}</span></div>}
      </div>
      <figure className="lr-map" aria-label={`뚫린 적, 진입로별: ${r.breaches.map((n,i)=>`${LANE_NAMES[i]} ${n}`).join(', ')}`}>
        <svg viewBox="0 0 100 56.25" preserveAspectRatio="none" aria-hidden="true">{LANE_PATHS.map((d,i)=><polyline key={i} points={d} className="lr-lane" data-hot={r.hotLane===i||undefined}/>)}</svg>
        {r.breaches.map((n,i)=>{const p=LANES[i][1];return <span key={i} className="lr-pin" data-hot={r.hotLane===i||undefined} data-boss={r.bossLane===i||undefined} data-zero={n===0&&r.bossLane!==i||undefined} style={{left:`${p.x/WORLD.width*100}%`,top:`${p.y/WORLD.height*100}%`}}>{r.bossLane===i?<span aria-hidden="true">👑</span>:n===0?<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>:n}</span>;})}
        {r.heartRule?<span className="lr-rule" aria-label={`보스 1마리는 마을 체력 20, 일반 몬스터는 1`}><i aria-hidden="true">👑</i><span aria-hidden="true">{r.heartRule[0]}</span><s aria-hidden="true">·</s><span aria-hidden="true">{r.heartRule[1]}</span></span>:null}
        <span className="lr-village" aria-hidden="true" style={{left:`${LANES[1][5].x/WORLD.width*100}%`,top:`${LANES[1][5].y/WORLD.height*100}%`}}/>
        {hot&&!move&&r.laneNeed?<span className="lr-call" data-need="" aria-hidden="true" style={{left:`${hot.x/WORLD.width*100}%`,top:`${hot.y/WORLD.height*100}%`}}><span className="lr-call-tok"><LegionPortrait kind={r.laneNeed.kind} index={UNIT_DEFS[r.laneNeed.kind].sprite}/></span><span>{r.laneNeed.call}<small>다음 판 작전</small></span></span>:hot&&r.laneCall?<span className="lr-call" aria-hidden="true" style={{left:`${hot.x/WORLD.width*100}%`,top:`${hot.y/WORLD.height*100}%`}}>{r.laneCall}</span>:null}
        {move&&gp?<><span className="lr-ghost" aria-hidden="true" style={{left:`${gp.x/WORLD.width*100}%`,top:`${gp.y/WORLD.height*100}%`}}><LegionPortrait kind={move.kind} index={UNIT_DEFS[move.kind].sprite}/><b>+</b></span><span className="lr-next" aria-hidden="true" style={{left:`${gp.x/WORLD.width*100}%`,top:`${gp.y/WORLD.height*100}%`}}>다음엔 여기! {UNIT_DEFS[move.kind].name}</span></>:null}
        <figcaption>뚫린 적</figcaption>
      </figure>
      <div className="lr-squad" data-kind={r.hintKind}>
        <span className="lr-squad-t" aria-hidden="true">출전 군단</span>
        {r.squad.map(u=><span key={u.kind} className="lr-tok" aria-hidden="true"><LegionPortrait kind={u.kind} index={UNIT_DEFS[u.kind].sprite}/><b>×{u.n}</b></span>)}
        {r.need?<span className="lr-tok lr-tok-need" aria-hidden="true"><LegionPortrait kind={r.need} index={UNIT_DEFS[r.need].sprite}/></span>:null}
        {!move&&r.laneNeed?<><span className="lr-tok lr-tok-need" aria-hidden="true"><LegionPortrait kind={r.laneNeed.kind} index={UNIT_DEFS[r.laneNeed.kind].sprite}/></span></>:null}
        {move?<div className="lr-plan"><span className="lr-sr">{r.hint} </span><em aria-hidden="true">다음 판 작전 · 지도에 표시</em><ol>{move.plan.map(t=><li key={t}>{t}</li>)}</ol></div>:<p><span className="lr-sr">{r.won?`마을 체력 ${state.hp}/20. `:''}{r.hint}</span>{r.laneNeed?null:<span aria-hidden="true">{r.say}</span>}</p>}
      </div>
      {saveFailed?<p className="lr-save" role="status">기록을 저장하지 못했어요</p>:null}
    </section>
    <nav className="lr-actions" aria-label="다음 행동">
      <button className="lr-btn lr-btn-sub" onClick={onExit} aria-label={exitLabel}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/></svg><span>나가기</span></button>
      {move&&r.canRetrySame?[fixBtn(move),resetBtn(false)]:lead?[resetBtn(true),r.canRetrySame?retryBtn(false):null]:[retryBtn(true),resetBtn(false)]}
    </nav>
  </Dialog>;
}
