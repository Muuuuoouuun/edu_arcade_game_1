import {EXIT,MODES,SOLO_EXIT,TOWER_COST,createFrontier,type Frontier,type Mode} from './engine.ts';
import {WAVES,widestPads} from './waveView.ts';

export type ResultNode='ok'|'x'|'ahead'|'gold';
export type ResultPlate={k:'kills'|'towers'|'gold'|'time'|'gate'|'beacon'|'crystals'|'level'|'stars';icon:string;value:string;label:string;hot:boolean};
export type FrontierResult={
 won:boolean;cause:'gate'|'hero'|null;title:string;subtitle:string;
 /** Wave track for defense/command; empty for solo, which shows gem slots instead. */
 nodes:ResultNode[];gems:boolean[];
 plates:ResultPlate[];tip:{chip:string;text:string};stars:0|1|2|3;
 /** Solo loss only (design loop 151 · 152): the 늑대 → 수정 → 출구 chain in place of the plates, and why the hero fell. */
 chain:SoloChainResult|null;
 /** Gate/hero loss in 성문 방어 · 지휘 (design loop 275 · 276): one cause → one fix in place of the four plates and the plan box. */
 fix:LossFix|null;
 /** Win only (design loop 171 · 172): the three stars with what each one asks for; the first missed one says how much was short. */
 goals:StarGoal[]|null;
 /** Win only (design loop 223 · 224): the hp gauge with ★ ticks under the crown, and the next-star goal for the retry button. */
 gauge:StarGauge|null;
 /** Win only: best stars on this map × mode counting this win, and whether this win raised it. */
 best:{stars:number;isNew:boolean}|null;
 /** Main button: retry, or on a win the lobby's next mode when it is a different one. */
 primary:{label:string;next:Mode|null};
};

export const clock=(t:number)=>{const s=Math.max(0,Math.floor(t));return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;};
const GATE_MAX=createFrontier('defense').coreHp;

export type StarGoal={label:string;on:boolean;short:string|null};
export const STAR_SHARES=[.5,.88] as const;
/**
 * The star row on a win (design loop 171 · 172): ★ cleared, ★ half the gate (or hero) hp kept, ★ 88% kept —
 * the same cut-offs as frontierStars. The first star not earned carries how much hp was missing. Null on a loss.
 */
export function starGoals(s:Pick<Frontier,'mode'|'phase'|'coreHp'|'hero'>):StarGoal[]|null{
 if(s.phase!=='won')return null;
 const solo=s.mode==='solo',max=solo?Math.max(1,s.hero.maxHp):GATE_MAX,kept=Math.max(0,Math.ceil(solo?s.hero.hp:s.coreHp)),word=solo?'체력':'성문';
 const stars=frontierStars(s);
 let missing=true;
 return [{label:solo?'탈출 성공':'방어 성공',on:true,short:null},...STAR_SHARES.map((share,i)=>{
  const need=Math.ceil(max*share),on=stars>=i+2,short=!on&&missing?`${word} +${Math.max(1,need-kept)}`:null;
  if(!on)missing=false;
  return {label:`${word} ${need}+`,on,short};
 })];
}

export type StarGauge={word:string;value:number;max:number;ticks:{at:number;need:number;on:boolean}[];next:2|3|null;need:number;goal:string|null};
/**
 * One gauge for the star cut-offs (design loop 223 · 224): gate (or hero) hp kept out of its max, ★ ticks at the
 * frontierStars shares, and how much more the next star needs — the retry button's ‘★3 도전 · 성문 +27’. Null on a loss.
 */
export function starGauge(s:Pick<Frontier,'mode'|'phase'|'coreHp'|'hero'>):StarGauge|null{
 if(s.phase!=='won')return null;
 const solo=s.mode==='solo',max=solo?Math.max(1,s.hero.maxHp):GATE_MAX,value=Math.max(0,Math.min(max,Math.ceil(solo?s.hero.hp:s.coreHp))),word=solo?'체력':'성문';
 const stars=frontierStars(s),ticks=STAR_SHARES.map((share,i)=>({at:share,need:Math.ceil(max*share),on:stars>=i+2}));
 const miss=ticks.findIndex(t=>!t.on),next=miss<0?null:(miss+2) as 2|3,need=miss<0?0:Math.max(1,ticks[miss].need-value);
 return {word,value,max,ticks,next,need,goal:next?`★${next} 도전 · ${word} +${need}`:null};
}

/** Design loop 319 · 320: a gauge tick's label — the star it gives and its cut-off, ‘★2 · 90’ (was the bare number). */
export function tickLabel(i:number,need:number):string{return `★${i+2} · ${need}`;}

/**
 * Design loop 319 · 320: the result plate the next star hangs on (the gate plate on a defense/command win) and its
 * ‘★3 +9’ tag, so the gauge, the plate and the retry button's ‘★3 도전 · 성문 +9’ point at one goal. Null when every
 * star is in or on a solo win (no hp plate there).
 */
export function goalPlate(g:StarGauge|null):{k:'gate';tag:string}|null{
 return g?.next&&g.word==='성문'?{k:'gate',tag:`★${g.next} +${g.need}`}:null;
}

/** Best stars after this round: the stored best before it (0 = never cleared) against this win's stars. Null on a loss. */
export function bestStars(won:boolean,stars:number,before:number|null):{stars:number;isNew:boolean}|null{
 if(!won||before===null)return null;
 const prev=Math.max(0,Math.min(3,Math.floor(before)));
 return {stars:Math.max(prev,stars),isNew:stars>prev};
}

/** 1-3 stars on a win: gate hp kept (defense/command) or hero hp kept (solo). 0 on a loss. */
export function frontierStars(s:Pick<Frontier,'mode'|'phase'|'coreHp'|'hero'>):0|1|2|3{
 if(s.phase!=='won')return 0;
 const share=s.mode==='solo'?s.hero.hp/Math.max(1,s.hero.maxHp):s.coreHp/GATE_MAX;
 return share>=.88?3:share>=.5?2:1;
}

export type ChainStep={id:'wolf'|'gem'|'exit';value:string;label:string;state:'done'|'stuck'|'ahead'};
export type Tactic={icon:'attack'|'dash'|'gem'|'use'|'exit';key:'Q'|'Space'|'F'|null;head:string;body:string};
export type SoloChainResult={
 steps:ChainStep[];cause:string|null;chips:string[];
 /** Design loop 207 · 208: how many wolves/gems the stuck step was short when that is 1-2 (the ‘N마리만 더!’ stamp), else null. */
 near:{n:number;text:string}|null;
 /** Ribbon subtitle: why the hero fell · Lv · time — the chain already says the counts. */
 sub:string;
 /** Two cards that follow the stuck step, drawn with the in-battle button icons. */
 tactics:[Tactic,Tactic];
 /**
  * Design loop 255 · 256: the gold flag under the stuck step — this map's best solo run before this one (‘최고 4/6’,
  * ‘최고 ◆ 2/3’, …) or ‘새 최고!’ when this run went further. Null with no earlier record, or a tie at the exit step.
  */
 best:{text:string;label:string;isNew:boolean;at:0|1|2}|null;
};
/** The HUD buttons' icon paths (frontier.tsx), shared so a tactic card looks like the button it means. */
export const ACT_ICON_PATH={attack:'M5 19 19 5M13 5h6v6M8 13l3 3',dash:'M3 12h11M10 6l6 6-6 6M19 5v14',use:'M12 3l5 6-5 12-5-12z',gem:'M3 21h.01M7 17h.01M11 13h.01M17 3l4 4.5-4 5.5-4-5.5z',exit:'M4 12h12M12 6l6 6-6 6M20 4v16'} as const;
/** The cards per stuck step: wolves → strike/dash, gems → follow the ◆ trail / pick up, exit → run / dash. */
export function soloTactics(step:ChainStep['id'],metres:number):[Tactic,Tactic]{
 if(step==='wolf')return [{icon:'attack',key:'Q',head:'1마리면 강타',body:'고리 안에 들어오면 쾅'},{icon:'dash',key:'Space',head:'2마리부터 돌진',body:'뚫고 빠져서 다시 1:1'}];
 if(step==='gem')return [{icon:'gem',key:null,head:'◆ 점선 따라가기',body:'화면 끝 ◆ 표시가 방향'},{icon:'use',key:'F',head:'옆에 서서 줍기',body:'버튼이 빛나면 누르기'}];
 return [{icon:'exit',key:null,head:`출구까지 ${metres}m`,body:'⇢ 표시 쪽으로 달리기'},{icon:'dash',key:'Space',head:'막히면 돌진',body:'늑대는 뚫고 지나가기'}];
}
/** Wolves this close to the fallen hero count as the pack that brought it down (2.6 m hammer reach + a step). */
export const SURROUND_METRES=4;

/**
 * The solo loss chain (design loop 151 · 152): kills, gems and the exit in the in-battle ribbon's order,
 * the first unmet one is where the run got stuck, plus the wolves round the hero when it fell. Null otherwise.
 */
/** Top of the solo reach scale: 6 wolves + 3 gems + reaching the exit step (9), and a win (10). */
export const REACH_MAX=10;
/**
 * How far a solo run got, on one scale in the ribbon's order (design loop 255 · 256): wolves 0–6, then +gems 0–3
 * once all wolves are down, 9 = only the exit left, 10 = won. Gems picked up before the wolves are done don't count yet —
 * the chain doesn't either.
 */
export function soloReach(s:{phase:string;kills:number;crystals:readonly unknown[]}):number{
 if(s.phase==='won')return REACH_MAX;
 const wolves=Math.min(SOLO_EXIT.kills,Math.max(0,s.kills));
 return wolves<SOLO_EXIT.kills?wolves:wolves+Math.min(SOLO_EXIT.crystals,s.crystals.length);
}
/** The flag text for a stored best reach seen from the step this run got stuck on (see SoloChainResult.best). */
export function reachFlag(stuck:number,now:number,before:number|null):SoloChainResult['best']{
 if(before===null)return null;
 const here=Math.max(0,Math.min(2,stuck)) as 0|1|2;
 if(now>before)return {text:'새 최고!',label:'새 최고 기록',isNew:true,at:here};
 // Design loop 371 · 372: a record of 0 says nothing, so no '최고 0/6' flag.
 if(before<=0)return null;
 const k=SOLO_EXIT.kills,g=SOLO_EXIT.crystals;
 if(before>=REACH_MAX)return {text:'최고 돌파!',label:'최고 돌파',isNew:false,at:here};
 // Design loop 303 · 304: the flag hangs under the step the record was set on, so a gem record never sits under the wolves.
 if(before>=k+g)return stuck===2?null:{text:'최고 출구까지',label:'최고 출구까지',isNew:false,at:2};
 if(before>=k)return {text:`최고 ${before-k}/${g}`,label:`최고 수정 ${before-k}/${g}`,isNew:false,at:1};
 return {text:`최고 ${before}/${k}`,label:`최고 ${before}/${k}`,isNew:false,at:0};
}

export function soloChainResult(s:Pick<Frontier,'mode'|'phase'|'kills'|'crystals'|'hero'|'enemies'|'level'|'time'>,reachBefore:number|null=null):SoloChainResult|null{
 if(s.mode!=='solo'||s.phase!=='lost')return null;
 const metres=Math.round(Math.hypot(s.hero.x-EXIT.x,s.hero.z-EXIT.z));
 const met=[s.kills>=SOLO_EXIT.kills,s.crystals.length>=SOLO_EXIT.crystals,false];
 const stuck=met.indexOf(false);
 const raw:Omit<ChainStep,'state'>[]=[{id:'wolf',value:`${Math.min(s.kills,SOLO_EXIT.kills)}/${SOLO_EXIT.kills}`,label:'늑대'},{id:'gem',value:`${s.crystals.length}/${SOLO_EXIT.crystals}`,label:'수정'},{id:'exit',value:`${metres}m`,label:'출구'}];
 const steps=raw.map((x,i)=>({...x,state:i===stuck?'stuck':met[i]?'done':'ahead'} as ChainStep));
 const near=s.enemies.filter(e=>Math.hypot(e.x-s.hero.x,e.z-s.hero.z)<=SURROUND_METRES).length;
 const cause=near>=2?`늑대 ×${near}에게 둘러싸였어요`:near===1?'늑대와 맞서다 쓰러졌어요':null;
 const short=stuck===0?SOLO_EXIT.kills-s.kills:stuck===1?SOLO_EXIT.crystals-s.crystals.length:0;
 const why=near>=2?`늑대 ×${near}에게 둘러싸임`:near===1?'늑대와 맞서다':null;
 return {steps,cause,chips:[`⭐ Lv${s.level}`,`⏱ ${clock(s.time)}`],
  near:short>=1&&short<=2?{n:short,text:`${short}${stuck===0?'마리':'개'}만 더!`}:null,
  sub:[why,`Lv${s.level}`,clock(s.time)].filter(Boolean).join(' · '),
  tactics:soloTactics(steps[stuck].id,metres),best:reachFlag(stuck,soloReach(s),reachBefore)};
}

/** Everything the result overlay shows, read from the finished battle. */
export function frontierResult(s:Frontier,next:Mode|null=null,bestBefore:number|null=null,reachBefore:number|null=null):FrontierResult{
 const won=s.phase==='won',cause=won?null:s.coreHp<=0?'gate':'hero';
 const stars=frontierStars(s),wave=Math.max(1,Math.min(WAVES,s.wave));
 const nodes:ResultNode[]=s.mode==='solo'?[]:Array.from({length:WAVES},(_,i)=>won?'gold':i<wave-1?'ok':i===wave-1?'x':'ahead');
 const gems=s.mode==='solo'?Array.from({length:SOLO_EXIT.crystals},(_,i)=>i<s.crystals.length):[];
 const time={k:'time',icon:'⏱',value:clock(s.time),label:won?'걸린 시간':s.mode==='solo'?'탐험':'버틴 시간',hot:false} as const;
 const kills={k:'kills',icon:'🐺',value:s.mode==='solo'?`${Math.min(s.kills,SOLO_EXIT.kills)}/${SOLO_EXIT.kills}`:String(s.kills),label:'처치',hot:!won&&s.mode==='solo'&&s.kills<SOLO_EXIT.kills} as const;
 let plates:ResultPlate[],tip:{chip:string;text:string},subtitle:string;
 if(s.mode==='solo'){
  const left=Math.max(0,SOLO_EXIT.kills-s.kills),gemsLeft=SOLO_EXIT.crystals-s.crystals.length,metres=Math.round(Math.hypot(s.hero.x-EXIT.x,s.hero.z-EXIT.z));
  plates=[kills,{k:'crystals',icon:'◆',value:`${s.crystals.length}/${SOLO_EXIT.crystals}`,label:'수정',hot:!won&&gemsLeft>0},won?{k:'level',icon:'⭐',value:`Lv${s.level}`,label:'영웅',hot:false}:{k:'level',icon:'⭐',value:`Lv${s.level}`,label:'영웅',hot:false},time];
  subtitle=won?MODES.solo.name:soloChainResult(s)?.sub??`수정 ${s.crystals.length}/${SOLO_EXIT.crystals} · 출구까지 ${metres}m`;
  tip=won?(stars<3?{chip:'★3 작전',text:'몰리면 대시로 빠지며 · 체력을 지켜요'}:{chip:'★3',text:'완벽한 원정!'})
   :left>0?{chip:'💨',text:`고리 안에 한 마리만 · 몰리면 돌진! 처치 ${left} 더`}
   :gemsLeft>0?{chip:'◆',text:`빛나는 수정 ${gemsLeft}개를 모아요`}
   :{chip:'⇢',text:`출구까지 ${metres}m 남았어요!`};
 }else{
  const towers={k:'towers',icon:'🏹',value:String(s.towers.length),label:'노포',hot:!won&&s.towers.length===0} as const;
  const spare=!won&&s.gold>=TOWER_COST.build;
  const third:ResultPlate=won?{k:'gate',icon:'🛡',value:String(Math.max(0,Math.ceil(s.coreHp))),label:'성문 체력',hot:false}
   :s.mode==='command'?{k:'beacon',icon:'🔥',value:`${Math.round(s.beacon*100)}%`,label:'봉화',hot:s.beacon<1}
   :{k:'gold',icon:'●',value:String(s.gold),label:'남은 금화',hot:spare};
  plates=[kills,won?third:towers,won?towers:third,time];
  subtitle=won?MODES[s.mode].name:cause==='gate'?`웨이브 ${wave}에서 무너졌어요`:`웨이브 ${wave}에서 영웅이 쓰러졌어요`;
  tip=won?(stars<3?{chip:'★3 작전',text:s.mode==='command'?'분대를 성문 앞에 · 봉화는 첫 웨이브 뒤':'첫 웨이브 전에 노포 2개 · 성문 앞 길목부터'}:{chip:'★3',text:'성문이 거의 그대로! 완벽한 방어'})
   :s.towers.length===0?{chip:`+ ${TOWER_COST.build}`,text:s.mode==='defense'&&cause==='gate'?(spare?`금색 고리 자리에 노포부터! 금화 ${s.gold}이 남았어요`:'금색 고리 자리에 노포부터!'):spare?`빈 칸을 눌러 노포부터! 금화 ${s.gold}이 남았어요`:'빈 칸을 눌러 노포부터!'}
   :s.mode==='command'&&s.beacon<1?{chip:'🔥',text:`땅을 눌러 분대를 봉화로 · ${Math.round(s.beacon*100)}%`}
   :spare?{chip:`+ ${TOWER_COST.build}`,text:`금화 ${s.gold}이 남았어요 · 노포를 더!`}
   :cause==='hero'?{chip:'♥',text:'영웅이 앞에 서면 위험해요 · 노포 뒤에서 싸워요'}
   :{chip:'▲',text:`노포를 강화해요 (금화 ${TOWER_COST.upgrade})`};
 }
 const title=won?'임무 완료!':cause==='gate'?'성문 함락':'영웅 쓰러짐';
 const primary=won&&next&&next!==s.mode?{label:`다음: ${MODES[next].name}`,next}:{label:won?'한 번 더':'다시!',next:null};
 return {won,cause,title,subtitle,nodes,gems,plates,tip,stars,primary,chain:soloChainResult(s,reachBefore),fix:lossFix(s),goals:starGoals(s),gauge:starGauge(s),best:bestStars(won,stars,bestBefore)};
}

export type LossFix={icon:string;value:string;label:string;slots:number;text:string;sub:string};

/**
 * 진 판: 원인 하나 → 처방 하나 (design loop 275 · 276). What was missing (🏹 0 · 노포) and the one fix the gold
 * left on the table buys: ‘금화 180이면 노포 3개!’ with 1 · 2 · 3 slots that match the numbered pads on the map.
 * A hero loss names the hero; with no gold to spend, the fix is an upgrade. Null for wins and solo (its chain card).
 */
export function lossFix(s:Pick<Frontier,'mode'|'phase'|'coreHp'|'gold'|'towers'>):LossFix|null{
 if(s.phase!=='lost'||s.mode==='solo')return null;
 if(s.coreHp>0)return {icon:'♥',value:'0',label:'영웅',slots:0,text:'영웅은 노포 뒤에서 싸워요',sub:'노포 뒤에서 싸우기'};
 const can=Math.min(3,Math.floor(s.gold/TOWER_COST.build)),built=s.towers.length;
 if(!built)return {icon:'🏹',value:'0',label:'노포',slots:Math.max(1,can),text:can>1?`금화 ${s.gold}이면 노포 ${can}개!`:'금색 고리 자리에 노포부터!',sub:can>1?`금색 고리부터 · 노포 ${can}개`:'금색 고리 자리부터'};
 if(can)return {icon:'🏹',value:String(built),label:'노포',slots:can,text:`금화 ${s.gold}이면 노포 +${can}`,sub:`노포 ${can}개 더`};
 return {icon:'▲',value:String(built),label:'노포',slots:0,text:`노포를 강화해요 (금화 ${TOWER_COST.upgrade})`,sub:'노포 강화부터'};
}

export type DefeatMap={pad:number|null;pads:number[];timeline:{t:number;label:string;bad:boolean}[];plan:string[]};

/**
 * The 작전 지도 under a gate loss (design-loop 91): the pad to build first next time
 * (the widest path cover on an empty field — what the retry pre-selects), a three-stop timeline and two plan lines.
 * Null for wins, solo and hero losses.
 */
export function defeatMap(s:Pick<Frontier,'mode'|'phase'|'coreHp'|'time'|'firstBreachAt'|'towers'|'gold'>):DefeatMap|null{
 if(s.phase!=='lost'||s.mode==='solo'||s.coreHp>0)return null;
 const fix=lossFix(s),pads=s.mode==='defense'?widestPads({mode:'defense',towers:[]},Math.max(1,fix?.slots??1)):[],pad=pads[0]??null;
 const first=s.firstBreachAt??s.time;
 const timeline=[{t:0,label:'출발',bad:false},{t:first,label:'첫 늑대 도착',bad:true},{t:s.time,label:'성문 함락',bad:true}];
 const plan=s.mode==='command'
  ?['분대를 성문 앞 길목에 세워요','봉화는 첫 웨이브를 막은 뒤에']
  :[`금색 고리 자리에 노포 먼저 (금화 ${TOWER_COST.build})`,s.towers.length?`노포를 강화해요 (금화 ${TOWER_COST.upgrade})`:`금화 ${TOWER_COST.build*2}이면 두 번째 노포도 바로`];
 return {pad,pads,timeline,plan};
}
