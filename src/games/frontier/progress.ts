import {SOLO_EXIT,createFrontier,type Mode} from './engine.ts';
import type {FrontierTheme} from './themes';
import {REACH_MAX,STAR_SHARES} from './resultView.ts';

/** Per map × mode training record for the frontier lobby (clear stamp, NEW, which card to offer next). */
/** `stars`: best win grade 1–3 (design loop 179 · 180); a clear stored before stars were kept reads as 1. */
/** `reach` (design loop 255 · 256): the furthest a solo run got, as soloReach scores it (0–10); absent on old saves. */
export type FrontierEntry={plays:number;clears:number;stars?:number;reach?:number};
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
   const plays=count(e.plays),clears=count(e.clears),stars=Math.min(3,count(e.stars)),reach=mode==='solo'&&typeof e.reach==='number'?Math.min(REACH_MAX,count(e.reach)):null;if(plays||clears){const entry:FrontierEntry=clears&&stars?{plays:Math.max(plays,clears),clears,stars}:{plays:Math.max(plays,clears),clears};if(reach!==null)entry.reach=reach;(out[theme]??={})[mode]=entry;}}}
 return out;
}

/** Best stars kept for a map × mode: 0 until cleared, at least 1 once cleared. */
export function entryStars(e:FrontierEntry|undefined):number{return e&&e.clears>0?Math.max(1,Math.min(3,e.stars??1)):0;}

/** A round started (`play`) or won (`clear`, with the win's 1–3 stars) on this map and mode. Returns a new object. */
export function recordFrontier(p:FrontierProgress,theme:FrontierTheme,mode:Mode,event:'play'|'clear',stars=1):FrontierProgress{
 const prev=p[theme]?.[mode]??{plays:0,clears:0};
 const next=event==='play'?{...prev,plays:prev.plays+1}:{plays:Math.max(prev.plays,prev.clears+1),clears:prev.clears+1,stars:Math.max(entryStars(prev),Math.max(1,Math.min(3,Math.floor(stars))))};
 return {...p,[theme]:{...p[theme],[mode]:next}};
}

/** The best solo reach kept for a map, or null when none was kept. A clear saved before reach existed counts as a win. */
export function entryReach(e:FrontierEntry|undefined):number|null{
 if(!e)return null;if(typeof e.reach==='number')return e.reach;return e.clears>0?REACH_MAX:null;
}
/** Keeps a solo run's reach when it went further than the stored best. Returns the same object when nothing changes. */
export function recordReach(p:FrontierProgress,theme:FrontierTheme,reach:number):FrontierProgress{
 const prev=p[theme]?.solo,r=Math.max(0,Math.min(REACH_MAX,Math.floor(reach))),best=entryReach(prev);
 if(best!==null&&best>=r&&typeof prev?.reach==='number')return p;
 return {...p,[theme]:{...p[theme],solo:{...(prev??{plays:0,clears:0}),reach:Math.max(r,best??0)}}};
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

/** Lobby tally (design-loop 68 · 180): cleared map × mode pairs, and best stars out of 3 per pair for the header ‘★ n/18’. */
export function frontierTally(p:FrontierProgress){
 let cleared=0,stars=0;for(const t of THEMES)for(const m of LOBBY_MODES){const s=entryStars(p[t]?.[m]);if(s){cleared++;stars+=s;}}
 const total=THEMES.length*LOBBY_MODES.length;
 return {cleared,total,stars,maxStars:total*3};
}
/** Which maps a mode has been cleared on, in map order — the dots on a lobby card. */
export function modeMapClears(p:FrontierProgress,mode:Mode){return THEMES.map(t=>({theme:t,cleared:(p[t]?.[mode]?.clears??0)>0}));}
/** Which modes are cleared on one map, in lobby order — the dots on a map thumbnail. */
export function mapModeClears(p:FrontierProgress,theme:FrontierTheme){return LOBBY_MODES.map(m=>(p[theme]?.[m]?.clears??0)>0);}

export type MapTab={clears:boolean[];cleared:number;total:number;label:string;fresh:boolean;stars:number;maxStars:number};
/** The lobby map tab (design loop 107 · 108): mode clears on that map, '돌파 n/3' (or '모두 돌파!'), and NEW until any mode was played there. */
export function mapTab(p:FrontierProgress,theme:FrontierTheme):MapTab{
 const clears=mapModeClears(p,theme),cleared=clears.filter(Boolean).length,total=clears.length;
 // design loop 235 · 236: the tab counts stars like the header (★ n/9), the clear dots said the same thing twice
 const stars=LOBBY_MODES.reduce((a,m)=>a+entryStars(p[theme]?.[m]),0);
 return {clears,cleared,total,label:cleared>=total?'모두 돌파!':`돌파 ${cleared}/${total}`,fresh:LOBBY_MODES.every(m=>(p[theme]?.[m]?.plays??0)===0),stars,maxStars:total*3};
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

export type CardStar={earned:boolean;stars:number;text:string;label:string;next:string|null;/** The next star's number only (‘성문 159+’), for the one-pill badge (design loop 235 · 236). */short:string|null};
/**
 * Lobby card star (design loop 135 · 136 · 179 · 180): this map's best stars for this mode — the same ★ the header counts —
 * and, short of three, what the next one asks for, in the result screen's words (성문 / 체력 kept, see starGoals).
 */
export function cardStar(p:FrontierProgress,theme:FrontierTheme,mode:Mode):CardStar{
 const stars=entryStars(p[theme]?.[mode]);
 if(!stars)return {earned:false,stars,text:'돌파하면 ★',label:'돌파하면 별',next:null,short:null};
 let next:string|null=null,short:string|null=null;
 if(stars<3){const s=createFrontier(mode),solo=mode==='solo',need=Math.ceil((solo?Math.max(1,s.hero.maxHp):s.coreHp)*STAR_SHARES[stars-1]);short=solo?`체력 ${need}+`:`성문 ${need}+`;next=`${short} ${solo?'남기기':'지키기'}`;}
 return {earned:true,stars,text:`★ ${stars}/3`,label:`이 지도 별 ${stars}개${next?`, 다음 별은 ${next}`:', 별 모두 모음'}`,next,short};
}

/**
 * Design loop 287 · 288: whether a lobby card wears a star badge in its top-right corner — earned stars, or the
 * ‘돌파하면 ★’ badge on the card to play next. On a low landscape screen such a card shows its control tag
 * (탭 · 조이스틱) as the icon only, so the two never touch.
 */
export function cardHasBadge(star:CardStar,isNext:boolean):boolean{return star.earned||isNext;}
