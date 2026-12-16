import type {ReactNode} from 'react';
import {MODES,type Mode} from './engine';
import {FRONTIER_THEMES,type FrontierTheme} from './themes';
import {cardHasBadge,cardStar,firstVisit,frontierTally,lobbyCards,mapTab,modeObjectives,type BriefingView,type FrontierProgress,type ObjectiveChip} from './progress';
import {ACT_ICON_PATH,goalPlate,tickLabel,type FrontierResult,type Tactic} from './resultView';

const svg=(children:ReactNode)=><svg viewBox="0 0 24 24" aria-hidden="true">{children}</svg>;
const EMBLEM:Record<Mode,ReactNode>={
 defense:svg(<path className="fl-fill" d="M4 21V8l2-2V4h2v2h8V4h2v2l2 2v13h-6v-5a2 2 0 0 0-4 0v5z"/>),
 command:svg(<><path className="fl-line" d="M6 21V3"/><path className="fl-fill" d="M7 4h11l-3 4 3 4H7z"/></>),
 solo:svg(<path className="fl-gem" d="M12 2l6 7-6 13-6-13z"/>),
};
export const CHIP:Record<ObjectiveChip['icon'],ReactNode>={
 wave:svg(<><path className="fl-wave" d="M3 15c3-4 6 4 9 0s6 4 9 0"/><path className="fl-wave fl-dim" d="M3 9c3-4 6 4 9 0s6 4 9 0"/></>),
 gate:svg(<path className="fl-heart" d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>),
 beacon:svg(<path className="fl-flame" d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-3-1-6 1-9z"/>),
 crystal:svg(<path className="fl-gem" d="M12 3l6 7-6 11-6-11z"/>),
 foe:svg(<><path className="fl-bone" d="M12 3a8 8 0 0 0-5 14v3h10v-3a8 8 0 0 0-5-14z"/><circle className="fl-eye" cx="9" cy="11" r="1.8"/><circle className="fl-eye" cx="15" cy="11" r="1.8"/></>),
 exit:svg(<path className="fl-wave" d="M5 12h12m-4-5 5 5-5 5"/>),
};
const CONTROL:Record<Mode,{icon:ReactNode;text:string}>={
 defense:{icon:svg(<path className="fl-hand" d="M9 11V5a1.5 1.5 0 0 1 3 0v5l5 1.2c1 .3 1.6 1.2 1.4 2.2L17.5 20H10l-4-5c-.6-.8.4-1.9 1.3-1.3L9 15z"/>),text:'탭'},
 command:{icon:svg(<path className="fl-hand" d="M9 11V5a1.5 1.5 0 0 1 3 0v5l5 1.2c1 .3 1.6 1.2 1.4 2.2L17.5 20H10l-4-5c-.6-.8.4-1.9 1.3-1.3L9 15z"/>),text:'탭 · 명령'},
 solo:{icon:svg(<><circle className="fl-ring" cx="12" cy="12" r="9"/><circle className="fl-hand" cx="12" cy="12" r="4"/></>),text:'조이스틱'},
};
const PLAY=svg(<path className="fl-play" d="M7 4.5v15l13-7.5z"/>);

/** 변경 전장 출전 화면: map thumbnails, three mode cards on real scenes, one 출격! on the card to play next. */
export function FrontierLobby({theme,progress,onTheme,onChoose}:{theme:FrontierTheme;progress:FrontierProgress;onTheme:(t:FrontierTheme)=>void;onChoose:(m:Mode)=>void}){
 const cards=lobbyCards(progress,theme),first=firstVisit(progress),tally=frontierTally(progress);
 return <section className="fl" aria-label="변경 전장 출전">
  <div className="fl-bar">
   <a className="fl-sq" href="/" aria-label="아르카나로 돌아가기">{svg(<path className="fl-back" d="M15 5l-7 7 7 7"/>)}</a>
   <h1 className="fl-crest"><i aria-hidden="true">{EMBLEM.defense}</i>변경 전장</h1>
   <p className="fl-tally" aria-label={`모은 별 ${tally.maxStars}개 중 ${tally.stars}개, 돌파 ${tally.cleared}/${tally.total}`}><b aria-hidden="true">★</b><span aria-hidden="true">{tally.stars}/{tally.maxStars}</span></p>
   <div className="fl-maps" role="group" aria-label="전장 지도">{(Object.keys(FRONTIER_THEMES) as FrontierTheme[]).map(id=>{const tab=mapTab(progress,id);return <button key={id} className="fl-map" aria-pressed={theme===id} aria-label={`${FRONTIER_THEMES[id].name}, 별 ${tab.maxStars}개 중 ${tab.stars}개, ${tab.label}${tab.fresh?', 처음':''}`} onClick={()=>onTheme(id)}><img src={`/frontier/${id}-defense.jpg`} alt="" draggable={false}/><span className="fl-map-text" aria-hidden="true"><b>{FRONTIER_THEMES[id].name}</b><small><span className="fl-mstar">★ {tab.stars}<i>/{tab.maxStars}</i></span></small></span>{tab.fresh?<em className="fl-map-new" aria-hidden="true">NEW</em>:null}</button>;})}</div>
  </div>
  <ul className="fl-cards">{cards.map(c=>{const m=MODES[c.mode],chips=modeObjectives(c.mode),star=cardStar(progress,theme,c.mode);return <li key={c.mode}>
   <button className="fl-card" data-mode={c.mode} data-next={c.next||undefined} data-cleared={c.cleared||undefined} onClick={()=>onChoose(c.mode)} aria-label={`${m.name}: ${chips.map(x=>x.label).join(', ')}, 조작 ${CONTROL[c.mode].text}${c.cleared?', 돌파함':''}, ${star.label}${c.isNew?', 새 모드':''}${c.next?', 출격':''}`}>
    <img className="fl-scene" src={`/frontier/${theme}-${c.mode}.jpg`} alt="" draggable={false}/>
    <span className="fl-shade" aria-hidden="true"/>
    <span className="fl-fx" aria-hidden="true"><i/><i/><i/><i/></span>
    <span className="fl-ctl" data-compact={cardHasBadge(star,c.next)||undefined} aria-hidden="true">{CONTROL[c.mode].icon}<span className="fl-ctl-t">{CONTROL[c.mode].text}</span></span>
    {c.isNew?<span className="fl-new" aria-hidden="true">NEW</span>:null}
    {cardHasBadge(star,c.next)?<span className="fl-star" data-earned={star.earned||undefined} data-new={c.isNew||undefined} aria-hidden="true">{star.earned?<span className="fl-stars">{[0,1,2].map(k=><b key={k} data-on={k<star.stars||undefined}>★</b>)}</span>:<><i>☆</i>{star.text}</>}{star.short?<span className="fl-next">다음 <b>{star.short}</b></span>:null}</span>:null}
    {c.next&&first?<span className="fl-bubble" aria-hidden="true">처음이라면 여기부터!</span>:null}
    <span className="fl-body" aria-hidden="true">
     <span className="fl-id"><i className="fl-emb">{EMBLEM[c.mode]}</i><b>{m.name}</b>{c.next?null:<i className="fl-pl">{PLAY}</i>}</span>
     <span className="fl-obj">{chips.map(x=><span key={x.icon}>{CHIP[x.icon]}{x.value?<b>{x.value}</b>:null}{x.short?<small>{x.short}</small>:null}</span>)}</span>
     {c.next?<span className="fl-go">출격!{PLAY}</span>:null}
    </span>
   </button></li>;})}</ul>
  <p className="fl-sr">훈련 결과는 기존 원정의 저장·성장 골드에 반영되지 않습니다.</p>
 </section>;
}

const SQ_ICON={
 modes:svg(<path className="fl-stroke" d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>),
 map:svg(<path className="fl-stroke" d="M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9"/>),
 overview:svg(<path className="fl-stroke" d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>),
 near:svg(<path className="fl-stroke" d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>),
 zoomIn:svg(<path className="fl-stroke" d="M12 5v14M5 12h14"/>),
 zoomOut:svg(<path className="fl-stroke" d="M5 12h14"/>),
};

/** Pre-battle briefing, pause and result overlay: gold ribbon, objective tiles, one 시작!/계속!/다시! button, corner icon squares. */
export function FrontierBriefing({view,result,map,plan,mapLabel,speed,overview,onPrimary,onNext,onModes,onMap,onSpeed,onOverview,onZoomIn,onZoomOut}:{
 view:BriefingView;result?:FrontierResult|null;map?:ReactNode;plan?:string[]|null;mapLabel:string;speed?:number;overview?:boolean;
 onPrimary:()=>void;onNext?:(mode:Mode)=>void;onModes:()=>void;onMap:()=>void;onSpeed?:()=>void;onOverview?:()=>void;onZoomIn:()=>void;onZoomOut:()=>void;
}){
 if(result&&!view.blocked)return <FrontierResultCard r={result} map={map} plan={plan} mapLabel={mapLabel} onRetry={onPrimary} onNext={onNext} onModes={onModes} onMap={onMap}/>;
 return <div className="frontier-overlay fb" data-kind={view.kind}>
  <div className="fb-corner fb-left"><button className="fb-sq" onClick={onModes} aria-label="모드 선택">{SQ_ICON.modes}</button></div>
  <div className="fb-corner fb-right">
   {onSpeed?<button className="fb-sq fb-speed" onClick={onSpeed} aria-label={`속도 ${speed}배, 바꾸기`}>{speed}×</button>:null}
   <button className="fb-sq" onClick={onMap} aria-label={`3D 전장 변경: ${mapLabel}`}>{SQ_ICON.map}</button>
   {onOverview?<button className="fb-sq" onClick={onOverview} aria-pressed={!!overview} aria-label={overview?'가까이 보기':'전체 보기'}>{overview?SQ_ICON.near:SQ_ICON.overview}</button>:null}
   <button className="fb-sq" onClick={onZoomIn} aria-label="전장 확대">{SQ_ICON.zoomIn}</button>
   <button className="fb-sq" onClick={onZoomOut} aria-label="전장 축소">{SQ_ICON.zoomOut}</button>
  </div>
  <div className="fb-center" role="dialog" aria-label={view.title}>
   <h2 className="fb-ribbon">{view.title}</h2>
   {view.objectives.length?<ul className="fb-tiles" aria-label="목표">{view.objectives.map(o=><li key={o.icon}>{CHIP[o.icon]}<b>{o.label}</b></li>)}</ul>:null}
   {view.message?<p className="fb-msg">{view.message}</p>:null}
   <button className="fb-go" disabled={view.blocked} onClick={onPrimary} autoFocus>{view.action}{PLAY}</button>
   {view.hint?<p className="fb-hint">{view.hint}</p>:null}
  </div>
 </div>;
}

/** One tactic card under a solo loss (design loop 207 · 208): the in-battle button's round icon (key cap on desktop), a bold line and how. */
function TacticCard({t}:{t:Tactic}){
 return <li className="fr-tactic" data-icon={t.icon} aria-label={`${t.head}, ${t.body}${t.key?` (${t.key})`:''}`}><span className="fr-tactic-btn" aria-hidden="true"><svg viewBox="0 0 24 24"><path d={ACT_ICON_PATH[t.icon]}/></svg>{t.key?<kbd>{t.key}</kbd>:null}</span><span aria-hidden="true"><b>{t.head}</b>{t.body}</span></li>;
}

const RETRY=svg(<><path className="fl-stroke" d="M19 8a8 8 0 1 0 1 7"/><path className="fl-stroke" d="M20 3v6h-6"/></>);
/** Win/loss card (design-loop 59): cause ribbon + crest, wave nodes or gem slots, four stat plates (the problem ones glow red), one tip, a gold main button between two squares. */
function FrontierResultCard({r,map,plan,mapLabel,onRetry,onNext,onModes,onMap}:{r:FrontierResult;map?:ReactNode;plan?:string[]|null;mapLabel:string;onRetry:()=>void;onNext?:(mode:Mode)=>void;onModes:()=>void;onMap:()=>void}){
 const next=r.primary.next&&onNext?r.primary.next:null;
 const modes=<button className="fr-sq" onClick={onModes} aria-label="모드 선택">{SQ_ICON.modes}<span>모드</span></button>;
 return <div className="frontier-overlay fb fr-result" data-kind={r.won?'won':'lost'} data-map={map?true:undefined}>
  {map}
  {r.won?<div className="fr-rays" aria-hidden="true"/>:null}
  <div className="fr-center" role="dialog" aria-label={`${r.title}. ${r.subtitle}`}>
   {r.goals?<ol className="fr-stars fr-crown" aria-label={`별 ${r.stars}개, ${r.goals.map(g=>`${g.label} ${g.on?'달성':g.short?`${g.short} 필요`:'못 얻음'}`).join(', ')}`}>{r.goals.map((g,i)=><li key={i} data-on={g.on||undefined} aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 2l3 6.5 7 .8-5.2 4.8 1.5 7L12 17.6 5.7 21.1l1.5-7L2 9.3l7-.8z"/></svg></li>)}</ol>:<div className="fr-crest" aria-hidden="true"><svg viewBox="0 0 64 72"><path className="fr-crest-shield" d="M32 3 59 13v22c0 17-12 29-27 34C17 64 5 52 5 35V13z"/><path className="fr-crest-inner" d="M32 10 52 17v18c0 12-8 21-20 25-12-4-20-13-20-25V17z"/>{r.won?<path className="fr-crest-mark" d="m21 36 8 8 15-17"/>:<path className="fr-crest-mark" d="m22 24 20 22M42 24 22 46"/>}</svg></div>}
   <div className="fr-ribbon"><h2>{r.title}</h2><p>{r.won?`${r.subtitle} · ${mapLabel}`:r.subtitle}</p>{r.best?<span className="fr-best" data-new={r.best.isNew||undefined}>{r.best.isNew?<>새 기록! </>:<>최고 </>}<b>★{r.best.stars}</b></span>:null}</div>
   {r.gauge?<div className="fr-gauge" aria-label={`${r.gauge.word} ${r.gauge.value} / ${r.gauge.max}${r.gauge.goal?`, ${r.gauge.goal}`:', 별 셋 모두'}`} style={{['--v' as string]:r.gauge.value/r.gauge.max}}><span className="fr-gauge-track" aria-hidden="true"><i/></span>{r.gauge.ticks.map((k,i)=><span key={i} className="fr-gauge-tick" data-on={k.on||undefined} data-next={r.gauge!.next===i+2||undefined} style={{['--at' as string]:k.at}} aria-hidden="true">★<small>{tickLabel(i,k.need)}</small></span>)}<b className="fr-gauge-me" aria-hidden="true">{r.gauge.word} {r.gauge.value}</b></div>   :r.nodes.length?<ol className="fr-nodes" aria-label={r.won?'웨이브 모두 방어':`웨이브 ${r.nodes.indexOf('x')+1}에서 실패`}>{r.nodes.map((n,i)=><li key={i} data-n={n}><span>{n==='ok'||n==='gold'?'✓':n==='x'?'✕':i+1}</span></li>)}</ol>:null}
   {r.gems.length&&!r.chain&&!r.goals?<p className="fr-gems" aria-label={`수정 ${r.gems.filter(Boolean).length}/${r.gems.length}`}>{r.gems.map((on,i)=><svg key={i} viewBox="0 0 18 22" data-on={on||undefined} aria-hidden="true"><path d="M9 1 16 8 9 21 2 8Z"/></svg>)}</p>:null}
   {r.chain?<><ol className="fr-chain" aria-label={`원정 사슬, ${r.chain.steps.map((x,i)=>`${x.label} ${x.value}${x.state==='stuck'?` ${r.chain!.near?.text??'여기서 막힘'}`:x.state==='done'?' 완료':''}${r.chain!.best&&r.chain!.best.at===i?`, ${r.chain!.best.label}`:''}`).join(', ')}`}>{r.chain.steps.map((x,i)=><li key={x.id} data-step={x.id} data-state={x.state} data-best={r.chain!.best&&!r.chain!.best.isNew&&r.chain!.best.at===i&&x.state!=='stuck'||undefined} aria-hidden="true">{i?<i className="fr-chain-arrow">›</i>:null}<span>{x.id==='wolf'?<img src="/defense/models/frost-wolf.png" alt=""/>:<em>{x.id==='gem'?'◆':'⇢'}</em>}<b>{x.value}</b><small>{x.label}</small>{x.state==='stuck'?<strong data-near={r.chain!.near?true:undefined}>{r.chain!.near?.text??'여기서 막힘'}</strong>:null}{r.chain!.best?.at===i?<i className="fr-chain-best" data-new={r.chain!.best.isNew||undefined}>{r.chain!.best.text}</i>:null}</span></li>)}</ol>
    <ul className="fr-tactics" aria-label="다음 판 전술">{r.chain.tactics.map(t=><TacticCard key={t.head} t={t}/>)}</ul></>:r.fix?<><div className="fr-fix" role="group" aria-label={`${r.fix.label} ${r.fix.value} → ${r.fix.text}`}><span className="fr-fix-from" aria-hidden="true"><b>{r.fix.icon} {r.fix.value}</b><small>{r.fix.label}</small></span>{r.fix.slots?<><span className="fr-fix-arrow" aria-hidden="true">→</span><span className="fr-fix-slots" aria-hidden="true">{Array.from({length:r.fix.slots},(_,k)=><i key={k} data-first={k===0||undefined}>{k+1}</i>)}</span></>:null}<p aria-hidden="true">{r.fix.text}</p></div><p className="fr-fix-mini">{r.plates.filter(p=>p.k==='kills'||p.k==='time').map(p=><span key={p.k}>{p.icon} {p.label} <b>{p.value}</b></span>)}</p></>:<ul className="fr-plates" data-strip={r.won||undefined}>{r.plates.map(p=>{const goal=goalPlate(r.gauge)?.k===p.k?goalPlate(r.gauge)!.tag:null;return <li key={p.k} data-k={p.k} data-hot={p.hot||undefined} data-goal={goal?true:undefined} aria-label={`${p.label} ${p.value}${goal?`, ${goal}`:''}`}><span aria-hidden="true">{p.k==='gold'?<i className="frontier-coin"/>:p.icon}</span><b aria-hidden="true">{p.value}</b><small aria-hidden="true">{p.label}</small>{goal?<i className="fr-plate-goal" aria-hidden="true">{goal}</i>:null}</li>;})}</ul>}
   {r.fix?null:plan?.length?<div className="fr-plan"><b>다음 판 작전 · 지도에 표시</b><ol>{plan.map((line,i)=><li key={i}>{line}</li>)}</ol></div>:r.chain||r.gauge?.goal?null:<p className="fr-tip"><span className="fr-chip" aria-hidden="true">{r.tip.chip}</span>{r.tip.text}</p>}
   <nav className="fr-actions" aria-label="다음 행동">
    {next?<button className="fr-sq" onClick={onRetry} aria-label="같은 모드 한 번 더">{RETRY}<span>한 번 더</span></button>:modes}
    <button className="fb-go fr-go" onClick={next?()=>onNext!(next):onRetry} autoFocus>{next?<span className="fr-flag" aria-hidden="true">⚑</span>:RETRY}{r.primary.label}{r.fix&&!next?<small className="fr-go-sub">{r.fix.sub}</small>:plan?.length&&!next?<small className="fr-go-sub">추천 자리 짓기부터</small>:r.gauge?.goal&&!next?<small className="fr-go-sub fr-go-goal">{r.gauge.goal}</small>:null}</button>
    {next?modes:<button className="fr-sq" onClick={onMap} aria-label={`3D 전장 변경: ${mapLabel}`}>{SQ_ICON.map}<span>전장</span></button>}
   </nav>
  </div>
 </div>;
}
