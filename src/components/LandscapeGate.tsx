import {useEffect,useRef,useState,type KeyboardEvent,type ReactElement} from 'react';
import './landscapeGate.css';
import {gateHint,gateLine,GATE_HELP_AFTER,LOADING_CHIPS,type GateChip,type GateIcon,type GateInfo} from './gateView';
export function usePortrait(){
 const [portrait,setPortrait]=useState(()=>matchMedia('(orientation: portrait)').matches);
 useEffect(()=>{const query=matchMedia('(orientation: portrait)'),change=()=>setPortrait(query.matches);change();query.addEventListener('change',change);return()=>query.removeEventListener('change',change);},[]);
 return portrait;
}
const EMBLEM:Record<GateIcon,ReactElement>={
 shield:<svg viewBox="0 0 24 24"><path d="M12 2 4 5v6c0 5 3.5 9 8 11 4.5-2 8-6 8-11V5z" fill="#2f6a63" stroke="#d6a548" strokeWidth="1.8"/><path d="M8 12l3 3 5-6" fill="none" stroke="#f4ead2" strokeWidth="2"/></svg>,
 gate:<svg viewBox="0 0 24 24"><path d="M4 21V9l8-5 8 5v12M9 21v-6h6v6" fill="#2f6a63" stroke="#d6a548" strokeWidth="1.8" strokeLinejoin="round"/></svg>,
 flag:<svg viewBox="0 0 24 24"><path d="M6 21V4M6 4h11l-3 4 3 4H6" fill="#2f6a63" stroke="#d6a548" strokeWidth="1.8" strokeLinejoin="round"/></svg>,
 gem:<svg viewBox="0 0 24 24"><path d="M12 2 4 9l8 13 8-13z" fill="#7fd3e8" stroke="#d6a548" strokeWidth="1.6"/><path d="M4 9h16M12 2v20" stroke="#ffffff88"/></svg>,
};
const CHIP:Record<GateChip['icon'],ReactElement>={
 wave:<svg viewBox="0 0 24 24"><path d="M3 9c3-3 6 3 9 0s6 3 9 0M3 15c3-3 6 3 9 0s6 3 9 0" fill="none" stroke="#d6a548" strokeWidth="2.2" strokeLinecap="round"/></svg>,
 heart:<svg viewBox="0 0 24 24"><path d="M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-3 4.5 4.5 0 0 1 8 3c0 6-8 11-8 11z" fill="#ff6b6b"/></svg>,
 coin:<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="#f5c451" stroke="#b7860f" strokeWidth="2"/><path d="M12 7v10" stroke="#b7860f" strokeWidth="2"/></svg>,
 gem:<svg viewBox="0 0 24 24"><path d="M12 2 4 9l8 13 8-13z" fill="#7fd3e8" stroke="#d6a548" strokeWidth="1.6"/></svg>,
 skull:<svg viewBox="0 0 24 24"><path d="M12 3a8 8 0 0 0-5 14v3h10v-3a8 8 0 0 0-5-14z" fill="#e6e6e6"/><circle cx="9" cy="11" r="2" fill="#222"/><circle cx="15" cy="11" r="2" fill="#222"/></svg>,
 fire:<svg viewBox="0 0 24 28"><path d="M12 1c1 5 7 8 7 15a7 7 0 0 1-14 0c0-4 2-6 3-8 1 3 2 4 3 4-1-4 0-8 1-11z" fill="#ff8a3c"/></svg>,
};
const PHONE=<svg className="lg-phone" viewBox="0 0 140 140" aria-hidden="true"><path className="lg-arrow" d="M30 112a52 52 0 0 1 2-70M22 46l10-8 4 13" fill="none" stroke="#d6a548" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/><g className="lg-turn"><rect x="52" y="30" width="48" height="84" rx="9" fill="#1b3340" stroke="#f4ead2" strokeWidth="4"/><rect x="58" y="40" width="36" height="62" rx="3" fill="#2f6a63"/><path d="M64 84l8-14 6 8 5-6 8 12z" fill="#7fbf8f"/><circle cx="76" cy="108" r="2.5" fill="#f4ead2"/></g></svg>;
/**
 * Shown over the game while a phone is held upright (design loop 52). The game stays blurred
 * underneath; with `info` it names the mode and shows where the battle stands, and `onExit`
 * offers a way out so nobody is stuck on this screen.
 */
export function LandscapeGate({active,info,onExit,exitLabel='나가기'}:{active:boolean;info?:GateInfo|null;onExit?:()=>void;exitLabel?:string}){
 const title=useRef<HTMLHeadingElement>(null),root=useRef<HTMLDivElement>(null),[help,setHelp]=useState(false);
 useEffect(()=>{setHelp(false);if(!active)return;const t=setTimeout(()=>setHelp(true),GATE_HELP_AFTER*1000);return()=>clearTimeout(t);},[active]);// design loop 204: still upright after a few seconds → the rotation lock is probably on
 useEffect(()=>{if(!active)return;const previous=document.activeElement;title.current?.focus();return()=>{if(previous instanceof HTMLElement&&previous.isConnected)previous.focus();};},[active]);
 if(!active)return null;
 const line=gateLine(info),hint=gateHint(info);
 const keep=(e:KeyboardEvent)=>{
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();return;}
  if(e.key!=='Tab')return;
  e.preventDefault();e.stopPropagation();
  const items=[title.current,...root.current?.querySelectorAll<HTMLElement>('button')??[]].filter(Boolean) as HTMLElement[];
  const at=items.indexOf(document.activeElement as HTMLElement),next=(at+(e.shiftKey?-1:1)+items.length)%items.length;items[next]?.focus();
 };
 return <div className="landscape-gate" ref={root} role="dialog" aria-modal="true" aria-labelledby="landscape-title" data-paused={info?.paused||undefined} data-loading={info?.loading||undefined} data-help={help||undefined} onKeyDown={keep}>
  {onExit?<button className="lg-exit" onClick={onExit} aria-label={exitLabel}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5 8 12l7 7"/></svg><small aria-hidden="true">나가기</small></button>:null}
  {info?<><span className="lg-emblem" aria-hidden="true">{EMBLEM[info.icon]}</span><p className="lg-ribbon">{info.title}</p>{info.paused?<p className="lg-stamp" aria-hidden="true">⏸ 전투 멈춤</p>:null}</>:null}
  {PHONE}
  <h2 id="landscape-title" tabIndex={-1} ref={title}>{line}<span className="sr-only">{info?.paused?' 전투는 멈춰 있어요. 가로로 돌리면 이어서 할 수 있어요.':' 넓은 전장은 가로 화면에서 플레이해요.'}</span></h2>
  {info?.loading?<ul className="lg-chips lg-chips-loading" aria-hidden="true">{Array.from({length:LOADING_CHIPS},(_,i)=><li key={i} className="lg-chip-skel"/>)}</ul>:info?.chips.length?<ul className="lg-chips" aria-label="지금 상황">{info.chips.map((c,i)=><li key={i} data-icon={c.icon}>{c.nodes?<span className="lg-nodes" aria-hidden="true">{c.nodes.map((m,j)=><i key={j} data-mark={m}/>)}</span>:CHIP[c.icon]}{c.fill!==undefined?<i className="lg-bar" aria-hidden="true"><b style={{width:`${c.fill*100}%`}}/></i>:null}<span>{c.text}</span></li>)}</ul>:null}
  {hint?<p className="lg-hint">{hint}</p>:null}
  {help?<p className="lg-help" role="note"><span className="lg-lock" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="10" rx="2.5" fill="#ffcf6b"/><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="#ffcf6b" strokeWidth="2.4"/><path d="M12 13.5v3" stroke="#16292f" strokeWidth="2.4" strokeLinecap="round"/></svg></span><span><b>안 돌아가요?</b><span>화면 회전 잠금을 꺼요 — 화면 맨 위에서 쓸어내려 <kbd aria-label="회전 잠금 단추">🔒</kbd> 누르기</span></span></p>:null}
 </div>;
}
