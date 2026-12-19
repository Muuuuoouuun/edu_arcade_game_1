import assert from 'node:assert/strict';
import test from 'node:test';
import {briefingView,cardHasBadge,cardStar,entryReach,firstVisit,frontierTally,lobbyCards,mapModeClears,mapTab,modeMapClears,modeObjectives,parseProgress,recordFrontier,recordReach} from './progress.ts';

test('parseProgress keeps valid counts and drops junk',()=>{
 assert.deepEqual(parseProgress(null),{});
 assert.deepEqual(parseProgress('not json'),{});
 assert.deepEqual(parseProgress(JSON.stringify({frost:{defense:{plays:2,clears:1},command:{plays:-3},solo:'x'},lava:{defense:{plays:1}}})),{frost:{defense:{plays:2,clears:1}}});
 // a clear always implies a play
 assert.deepEqual(parseProgress(JSON.stringify({forest:{solo:{plays:0,clears:2}}})),{forest:{solo:{plays:2,clears:2}}});
});

test('first visit offers 성문 방어 with every card NEW',()=>{
 const cards=lobbyCards({},'frost');
 assert.deepEqual(cards.map(c=>[c.mode,c.next,c.isNew,c.cleared]),[['defense',true,true,false],['command',false,true,false],['solo',false,true,false]]);
 assert.equal(firstVisit({}),true);
});

test('a clear moves the offer to the next mode on that map only',()=>{
 let p=recordFrontier({},'frost','defense','play');
 assert.equal(firstVisit(p),false);
 assert.equal(lobbyCards(p,'frost')[0].next,true);
 p=recordFrontier(p,'frost','defense','clear');
 const frost=lobbyCards(p,'frost');
 assert.deepEqual(frost.map(c=>c.next),[false,true,false]);
 assert.equal(frost[0].cleared,true);
 assert.equal(frost[0].isNew,false);
 const forest=lobbyCards(p,'forest');
 assert.deepEqual(forest.map(c=>c.next),[true,false,false]);
 assert.equal(forest[0].cleared,false);
 assert.equal(forest[0].isNew,false,'NEW means never started on any map');
});

test('with everything cleared the least-cleared mode is offered',()=>{
 let p={};
 for(const [m,n] of [['defense',2],['command',1],['solo',3]] as const)for(let i=0;i<n;i++)p=recordFrontier(p,'forest',m,'clear');
 assert.deepEqual(lobbyCards(p,'forest').map(c=>c.next),[false,true,false]);
 assert.deepEqual(p,{forest:{defense:{plays:2,clears:2,stars:1},command:{plays:1,clears:1,stars:1},solo:{plays:3,clears:3,stars:1}}},'a clear without a grade keeps one star');
});

test('objective chips come from the engine',()=>{
 assert.deepEqual(modeObjectives('defense').map(c=>c.icon+c.value),['wave×3','gate180']);
 assert.deepEqual(modeObjectives('command').map(c=>c.icon),['beacon','wave']);
 assert.deepEqual(modeObjectives('solo').map(c=>c.icon+c.value),['crystal×3','foe×6','exit']);
});

test('objective chips carry a short name for the card',()=>{
 assert.deepEqual(modeObjectives('defense').map(c=>c.short),['웨이브','성문']);
 assert.deepEqual(modeObjectives('command').map(c=>c.short),['봉화','웨이브']);
 assert.deepEqual(modeObjectives('solo').map(c=>c.short),['수정','적','출구']);
});

test('lobby tally and map dots count cleared map × mode pairs only',()=>{
 assert.deepEqual(frontierTally({}),{cleared:0,total:6,stars:0,maxStars:18});
 const p={forest:{defense:{plays:2,clears:1},command:{plays:3,clears:0}},frost:{defense:{plays:1,clears:2},solo:{plays:1,clears:0}}};
 assert.deepEqual(frontierTally(p),{cleared:2,total:6,stars:2,maxStars:18});
 assert.deepEqual(modeMapClears(p,'defense'),[{theme:'forest',cleared:true},{theme:'frost',cleared:true}]);
 assert.deepEqual(modeMapClears(p,'command').map(x=>x.cleared),[false,false]);
 assert.deepEqual(mapModeClears(p,'forest'),[true,false,false]);
 assert.deepEqual(mapModeClears(p,'frost'),[true,false,false]);
 assert.deepEqual(mapModeClears({},'frost'),[false,false,false]);
});

test('briefing shows objectives before the battle and one action per state',()=>{
 const base={mode:'command' as const,phase:'ready' as const,paused:false,message:'분대로 동쪽 봉화를 점령하세요.'};
 const ready=briefingView(base,'변경 지휘','');
 assert.deepEqual([ready.kind,ready.title,ready.action,ready.message,ready.hint,ready.blocked],['ready','변경 지휘','시작!','','땅을 눌러 분대 이동',false]);
 assert.deepEqual(ready.objectives.map(o=>o.icon),['beacon','wave']);
 assert.deepEqual([briefingView({...base,phase:'playing',paused:true},'x','').action,briefingView({...base,phase:'won',message:'성문 방어 완료'},'x','').title,briefingView({...base,phase:'lost'},'x','').action],['계속!','임무 완료!','다시!']);
 assert.equal(briefingView({...base,phase:'won'},'x','').objectives.length,0);
 const broken=briefingView(base,'변경 지휘','이 환경에서는 3D 화면을 시작할 수 없습니다.');
 assert.deepEqual([broken.blocked,broken.message,broken.hint],[true,'이 환경에서는 3D 화면을 시작할 수 없습니다.','']);
});

test('map tab: clears per mode on that map, n/3 label, NEW until a mode was played there',()=>{
 const p=parseProgress(JSON.stringify({forest:{defense:{plays:3,clears:2},command:{plays:2,clears:0}}}));
 assert.deepEqual(mapTab(p,'forest'),{clears:[true,false,false],cleared:1,total:3,label:'돌파 1/3',fresh:false,stars:1,maxStars:9});
 assert.deepEqual(mapTab(p,'frost'),{clears:[false,false,false],cleared:0,total:3,label:'돌파 0/3',fresh:true,stars:0,maxStars:9});
 const all=parseProgress(JSON.stringify({frost:{defense:{plays:1,clears:1},command:{plays:1,clears:1},solo:{plays:4,clears:1}}}));
 assert.equal(mapTab(all,'frost').label,'모두 돌파!');
 assert.equal(mapTab(all,'frost').fresh,false);
});

test('card star: this map\'s star for the mode, earned only by a clear on this map',()=>{
 const p={forest:{defense:{plays:3,clears:2},command:{plays:2,clears:0}}};
 assert.deepEqual(cardStar(p,'forest','defense'),{earned:true,stars:1,text:'★ 1/3',label:'이 지도 별 1개, 다음 별은 성문 90+ 지키기',next:'성문 90+ 지키기',short:'성문 90+'});
 assert.deepEqual(cardStar(p,'frost','defense'),{earned:false,stars:0,text:'돌파하면 ★',label:'돌파하면 별',next:null,short:null},'a clear on another map does not count here');
 assert.equal(cardStar(p,'forest','command').earned,false,'played, not cleared');
 assert.equal(cardStar({},'forest','solo').earned,false);
 const stars=(['forest','frost'] as const).flatMap(th=>(['defense','command','solo'] as const).map(m=>cardStar(p,th,m).earned)).filter(Boolean).length;
 assert.equal(stars,frontierTally(p).cleared,'cleared cards add up to the header tally');
});

test('best stars per map × mode: kept from the win, never lowered, read back, added up in the header (design loop 180)', () => {
 let p=recordFrontier({},'forest','defense','clear',2);
 assert.equal(p.forest!.defense!.stars,2);
 p=recordFrontier(p,'forest','defense','clear',1);
 assert.equal(p.forest!.defense!.stars,2,'a weaker win keeps the best');
 assert.equal(p.forest!.defense!.clears,2);
 p=recordFrontier(p,'forest','solo','clear',3);
 p=recordFrontier(p,'frost','command','play');
 assert.deepEqual(frontierTally(p),{cleared:2,total:6,stars:5,maxStars:18});
 assert.deepEqual(parseProgress(JSON.stringify(p)),p,'stars survive storage');
 assert.equal(parseProgress(JSON.stringify({forest:{defense:{plays:1,clears:1}}})).forest!.defense!.stars,undefined);
 assert.equal(cardStar(parseProgress(JSON.stringify({forest:{defense:{plays:1,clears:1}}})),'forest','defense').stars,1,'an old clear counts as one star');
 assert.equal(parseProgress(JSON.stringify({forest:{defense:{plays:1,clears:1,stars:9}}})).forest!.defense!.stars,3);
 assert.equal(cardStar(p,'forest','defense').next,'성문 159+ 지키기','two stars: the 88% step next');
 const solo=cardStar(p,'forest','solo');
 assert.equal(solo.next,null);
 assert.equal(solo.label,'이 지도 별 3개, 별 모두 모음');
 assert.match(cardStar(recordFrontier({},'frost','solo','clear',1),'frost','solo').next!,/^체력 \d+\+ 남기기$/);
});

test('mapTab counts the stars on that map like the header (design loop 235 · 236)',()=>{
 let p=recordFrontier({},'forest','defense','clear',2);
 p=recordFrontier(p,'forest','solo','clear',3);
 p=recordFrontier(p,'frost','command','clear',1);
 assert.equal(mapTab(p,'forest').stars,5);
 assert.equal(mapTab(p,'frost').stars,1);
 assert.equal(mapTab(p,'forest').maxStars,9);
 assert.equal(cardStar(p,'forest','defense').short,'성문 159+');
 assert.equal(cardStar(p,'forest','solo').short,null,'three stars: nothing next');
});

test('recordReach (design loop 255 · 256): keeps the furthest solo run, old saves still read',()=>{
 let p=recordReach({},'forest',3);
 assert.equal(entryReach(p.forest?.solo),3);
 assert.equal(recordReach(p,'forest',2),p,'a shorter run changes nothing');
 assert.equal(recordReach(p,'forest',3),p,'a tie changes nothing');
 p=recordReach(p,'forest',7);
 assert.deepEqual(p.forest?.solo,{plays:0,clears:0,reach:7});
 assert.equal(entryReach(p.frost?.solo),null,'per map');
 assert.equal(entryReach({plays:2,clears:1}),10,'a clear saved before reach existed counts as a win');
 assert.equal(recordReach({forest:{solo:{plays:2,clears:1}}},'forest',4).forest?.solo?.reach,10);
 assert.equal(entryReach({plays:3,clears:0}),null);
 assert.deepEqual(parseProgress(JSON.stringify({forest:{solo:{plays:4,clears:0,reach:5},defense:{plays:1,clears:0,reach:5}}})),{forest:{solo:{plays:4,clears:0,reach:5},defense:{plays:1,clears:0}}});
 assert.equal(parseProgress(JSON.stringify({forest:{solo:{plays:1,clears:0,reach:99}}})).forest?.solo?.reach,10);
 assert.equal(parseProgress(JSON.stringify({forest:{solo:{plays:1,clears:0,reach:'x'}}})).forest?.solo?.reach,undefined);
});

test('cardHasBadge: earned stars or the next card wear the corner badge, so its control tag goes icon-only (design loop 287 · 288)', () => {
  const fresh = parseProgress(null);
  const none = cardStar(fresh, 'forest', 'defense');
  assert.equal(cardHasBadge(none, false), false, 'an unplayed card that is not next keeps the full control tag');
  assert.equal(cardHasBadge(none, true), true, 'the next card shows ‘돌파하면 ★’');
  const won = recordFrontier(fresh, 'forest', 'defense', 'clear', 2);
  assert.equal(cardStar(won, 'forest', 'defense').earned, true);
  assert.equal(cardHasBadge(cardStar(won, 'forest', 'defense'), false), true, 'a cleared card shows its stars');
});

test('lobby low landscape: ≥800 wide shows the control word on badge cards, narrower moves the star badge under the tag (design loop 359 · 360)', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../../frontier.css', import.meta.url), 'utf8');
  const wide = css.match(/@media \(max-height:500px\) and \(orientation:landscape\) and \(min-width:800px\)\{([^}]*\}[^}]*\})/);
  assert.ok(wide, 'wide low-landscape block exists');
  assert.match(wide[1], /\.fl \.fl-ctl\[data-compact\] \.fl-ctl-t\{display:inline\}/);
  const narrow = css.match(/@media \(max-height:500px\) and \(orientation:landscape\) and \(max-width:799px\)\{([^}]*\})/);
  assert.ok(narrow, 'narrow low-landscape block exists');
  assert.match(narrow[1], /\.fl-star\[data-new\]\{top:40px;right:auto;left:8px\}/);
  assert.ok(css.indexOf(narrow[0]) > css.indexOf('.fl-star[data-new]{right:46px}'), 'comes after the base badge rules so it wins');
});

test('lobby map tabs and card ribbons fit 568–700 short landscape (design loop 399 · 400)', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../../frontier.css', import.meta.url), 'utf8');
  const media = '@media (orientation:landscape) and (max-height:500px) and (max-width:700px){.fl .fl-bar .fl-maps{gap:4px;padding:3px}';
  const tab = '.fl .fl-bar .fl-map{width:auto;gap:0;padding:3px 9px}.fl .fl-bar .fl-map img{display:none}';
  const ribbon = '.fl .fl-card .fl-emb{width:34px;height:34px;border-width:2px}';
  const chips = '.fl .fl-card .fl-obj>span>small{display:none}';
  for (const rule of [media, tab, ribbon, chips]) assert.ok(css.includes(rule), `has ${rule.slice(0, 50)}`);
  const at = css.indexOf(media);
  for (const r of [tab, ribbon, chips]) assert.ok(css.indexOf(r) > at, 'inside the 399 block');
  for (const base of ['.fl .fl-map{display:flex;align-items:center;gap:7px;width:176px', '.fl .fl-map img{width:80px;height:54px}', '.fl-emb{width:50px;height:50px', ".fl-id b{font:800 21px/1.1 'Noto Sans KR'", '.fl-obj>span{display:flex;align-items:center;gap:3px;height:28px']) {
    const b = css.indexOf(base); assert.ok(b >= 0 && b < at, `base rule before the 399 block: ${base.slice(0, 40)}`);
  }
});

test('crystal run action buttons shrink on ≤380-tall landscape (design loop 407 · 408)', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../../frontier.css', import.meta.url), 'utf8');
  const media = '@media (orientation:landscape) and (max-height:380px){.frontier .frontier-solo .frontier-act{width:50px;height:50px;min-height:50px;border-width:3px}';
  const attack = '.frontier .frontier-solo .frontier-act.frontier-act-attack{width:64px;height:64px}';
  const gap = '.frontier[data-menu=false] .frontier-solo .frontier-actions{gap:7px;padding-bottom:10px}';
  const name = '.frontier .frontier-solo .frontier-act .frontier-act-name{bottom:-5px;padding:0 5px;font-size:10px;line-height:14px}';
  for (const rule of [media, attack, gap, name]) assert.ok(css.includes(rule), `has ${rule.slice(0, 50)}`);
  const at = css.indexOf(media);
  for (const r of [attack, gap, name]) assert.ok(css.indexOf(r) > at, 'inside the 407 block');
  for (const base of ['.frontier .frontier-act.frontier-act-attack{width:76px;height:76px', '.frontier .frontier-solo .frontier-act{border-width:4px', '.frontier[data-menu=false] .frontier-solo .frontier-actions{display:flex;gap:10px', '.frontier .frontier-act .frontier-act-name{position:absolute']) {
    const b = css.indexOf(base); assert.ok(b >= 0 && b < at, `base rule before the 407 block: ${base.slice(0, 40)}`);
  }
});

test('crystal run result keeps edge room on 568×320 (design loop 411 · 412)', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../../frontier.css', import.meta.url), 'utf8');
  const media = '@media (orientation:landscape) and (max-height:340px){.fr-result:not([data-map]) .fr-center{gap:4px}';
  const at = css.indexOf(media);
  assert.ok(at > 0, 'short-landscape result rule exists');
  const block = css.slice(at, css.indexOf('\n', at));
  for (const r of ['.fr-result .fr-ribbon h2{font-size:21px}', '.fr-result .fr-chain li>span{height:52px}', '.fr-result .fr-tactic{padding:4px 12px 4px 6px}', '.fr-result .fr-tactic-btn{width:36px;height:36px}']) assert.ok(block.includes(r), r);
  for (const base of ['.fr-ribbon h2{margin:0;font:900 24px/1', '@media(max-height:420px){.fr-chain li>span{min-width:76px;height:60px', '.fr-tactic-btn{position:relative;flex:none;display:grid;place-items:center;width:42px;height:42px', '.fr-tactic{display:flex;align-items:center;gap:9px;padding:7px 14px 7px 8px']) {
    const b = css.indexOf(base); assert.ok(b >= 0 && b < at, `base rule before the 411 block: ${base.slice(0, 40)}`);
  }
});
