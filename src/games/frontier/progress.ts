import {SOLO_EXIT,createFrontier,type Mode} from './engine.ts';
import type {FrontierTheme} from './themes';

/** Per map × mode training record for the frontier lobby (clear stamp, NEW, which card to offer next). */
export type FrontierEntry={plays:number;clears:number};
export type FrontierProgress=Partial<Record<FrontierTheme,Partial<Record<Mode,FrontierEntry>>>>;
export const FRONTIER_PROGRESS_KEY='arcana.frontier.progress.v1';
export const LOBBY_MODES:Mode[]=['defense','command','solo'];
const THEMES:FrontierTheme[]=['forest','frost'];

const count=(v:unknown)=>typeof v==='number'&&Number.isFinite(v)&&v>=0?Math.floor(v):0;

/** Reads stored progress, dropping anything malformed. */
export function parseProgress(raw:string|null):FrontierProgress{
 let data:unknown;try{data=JSON.parse(raw??'null');}catch{return {};}
 if(!data||typeof data!=='object')return {};
 const out:FrontierProgress={};
 for(const theme of THEMES){const t=(data as Record<string,unknown>)[theme];if(!t||typeof t!=='object')continue;
  for(const mode of LOBBY_MODES){const e=(t as Record<string,unknown>)[mode] as Record<string,unknown>|undefined;if(!e||typeof e!=='object')continue;
   const plays=count(e.plays),clears=count(e.clears);if(plays||clears)(out[theme]??={})[mode]={plays:Math.max(plays,clears),clears};}}
 return out;
}

/** A round started (`play`) or won (`clear`) on this map and mode. Returns a new object. */
export function recordFrontier(p:FrontierProgress,theme:FrontierTheme,mode:Mode,event:'play'|'clear'):FrontierProgress{
 const prev=p[theme]?.[mode]??{plays:0,clears:0};
 const next=event==='play'?{...prev,plays:prev.plays+1}:{plays:Math.max(prev.plays,prev.clears+1),clears:prev.clears+1};
 return {...p,[theme]:{...p[theme],[mode]:next}};
}

export type LobbyCard={mode:Mode;cleared:boolean;isNew:boolean;next:boolean};

/**
 * Cards for the lobby on one map. NEW = never started on any map. The “next” card (the one that gets 출격!) is the first
 * mode not yet cleared on this map; once all three are cleared it is the one cleared the fewest times.
 */
export function lobbyCards(p:FrontierProgress,theme:FrontierTheme):LobbyCard[]{
 const entry=(m:Mode)=>p[theme]?.[m]??{plays:0,clears:0};
 const playedAnywhere=(m:Mode)=>THEMES.some(t=>(p[t]?.[m]?.plays??0)>0);
 const open=LOBBY_MODES.find(m=>entry(m).clears===0);
 const next=open??LOBBY_MODES.reduce((best,m)=>entry(m).clears<entry(best).clears?m:best,LOBBY_MODES[0]);
 return LOBBY_MODES.map(mode=>({mode,cleared:entry(mode).clears>0,isNew:!playedAnywhere(mode),next:mode===next}));
}

/** Lobby tally (design-loop 68): cleared map × mode pairs out of all of them, for the header ‘★ 돌파 n/6’. */
export function frontierTally(p:FrontierProgress){
 let cleared=0;for(const t of THEMES)for(const m of LOBBY_MODES)if((p[t]?.[m]?.clears??0)>0)cleared++;
 return {cleared,total:THEMES.length*LOBBY_MODES.length};
}
/** Which maps a mode has been cleared on, in map order — the dots on a lobby card. */
export function modeMapClears(p:FrontierProgress,mode:Mode){return THEMES.map(t=>({theme:t,cleared:(p[t]?.[mode]?.clears??0)>0}));}
/** Which modes are cleared on one map, in lobby order — the dots on a map thumbnail. */
export function mapModeClears(p:FrontierProgress,theme:FrontierTheme){return LOBBY_MODES.map(m=>(p[theme]?.[m]?.clears??0)>0);}

export type MapTab={clears:boolean[];cleared:number;total:number;label:string;fresh:boolean};
/** The lobby map tab (design loop 107 · 108): mode clears on that map, '돌파 n/3' (or '모두 돌파!'), and NEW until any mode was played there. */
export function mapTab(p:FrontierProgress,theme:FrontierTheme):MapTab{
 const clears=mapModeClears(p,theme),cleared=clears.filter(Boolean).length,total=clears.length;
 return {clears,cleared,total,label:cleared>=total?'모두 돌파!':`돌파 ${cleared}/${total}`,fresh:LOBBY_MODES.every(m=>(p[theme]?.[m]?.plays??0)===0)};
}

/** True when nothing has been started yet — the lobby shows its first-visit bubble. */
export function firstVisit(p:FrontierProgress){return THEMES.every(t=>LOBBY_MODES.every(m=>(p[t]?.[m]?.plays??0)===0));}

export type ObjectiveChip={icon:'wave'|'gate'|'beacon'|'crystal'|'foe'|'exit';value:string;label:string;short:string};
/** The lobby card's picture chips, read from the engine's own start state and rules. */
export function modeObjectives(mode:Mode):ObjectiveChip[]{
 const waves={icon:'wave',value:'×3',label:'웨이브 3개',short:'웨이브'} as const;
 if(mode==='solo')return [{icon:'crystal',value:`×${SOLO_EXIT.crystals}`,label:`수정 ${SOLO_EXIT.crystals}개`,short:'수정'},{icon:'foe',value:`×${SOLO_EXIT.kills}`,label:`적 ${SOLO_EXIT.kills}마리`,short:'적'},{icon:'exit',value:'',label:'동쪽 출구',short:'출구'}];
 if(mode==='command')return [{icon:'beacon',value:'',label:'동쪽 봉화 점령',short:'봉화'},waves];
 return [waves,{icon:'gate',value:String(createFrontier(mode).coreHp),label:`성문 체력 ${createFrontier(mode).coreHp}`,short:'성문'}];
}

export type BriefingView={kind:'ready'|'paused'|'won'|'lost';title:string;action:string;message:string;hint:string;blocked:boolean;objectives:ObjectiveChip[]};
const HINT:Record<Mode,string>={defense:'빛나는 지점을 눌러 포탑 건설',command:'땅을 눌러 분대 이동',solo:'조이스틱으로 이동 · Q 공격'};
/** What the pre-battle / pause / result overlay shows. A 3D failure or lost connection blocks the main button and replaces the message. */
export function briefingView(s:{mode:Mode;phase:'ready'|'playing'|'won'|'lost';paused:boolean;message:string},name:string,notice:string):BriefingView{
 const blocked=notice.startsWith('이 환경에서는')||notice.includes('연결이 끊');
 const kind=s.paused?'paused':s.phase==='playing'?'paused':s.phase;
 const title=kind==='paused'?'잠시 멈춤':kind==='ready'?name:kind==='won'?'임무 완료!':'다시 한 번!';
 const action=kind==='paused'?'계속!':kind==='ready'?'시작!':'다시!';
 return {kind,title,action,blocked,message:blocked?notice:kind==='ready'?'':s.message,hint:kind==='ready'&&!blocked?HINT[s.mode]:'',objectives:kind==='ready'?modeObjectives(s.mode):[]};
}

export type CardStar={earned:boolean;text:string;label:string};
/** Lobby card star (design loop 135 · 136): this map's star for this mode — the same ★ the header counts. */
export function cardStar(p:FrontierProgress,theme:FrontierTheme,mode:Mode):CardStar{
 const earned=(p[theme]?.[mode]?.clears??0)>0;
 return earned?{earned,text:'받았어요',label:'이 지도 별 받음'}:{earned,text:'돌파하면 ★ +1',label:'돌파하면 별 1개'};
}
