import assert from 'node:assert/strict';
import test from 'node:test';
import {createFrontier,type Frontier} from './engine.ts';
import {ACT_ICON_PATH,REACH_MAX,clock,defeatMap,lossFix,frontierResult,frontierStars,reachFlag,soloChainResult,soloReach,soloTactics,starGoals} from './resultView.ts';
import {readFileSync} from 'node:fs';
import {widestPad,widestPads} from './waveView.ts';

const end=(mode:Frontier['mode'],patch:Partial<Frontier>):Frontier=>({...createFrontier(mode),phase:'lost',...patch});

test('frontierResult: defense loss names the cause, the wave and the fix', () => {
 const r=frontierResult(end('defense',{wave:2,coreHp:0,kills:14,gold:240,time:102,towers:[]}));
 assert.equal(r.title,'성문 함락');
 assert.equal(r.cause,'gate');
 assert.equal(r.subtitle,'웨이브 2에서 무너졌어요');
 assert.deepEqual(r.nodes,['ok','x','ahead']);
 assert.deepEqual(r.plates.map(p=>[p.k,p.value,p.hot]),[['kills','14',false],['towers','0',true],['gold','240',true],['time','1:42',false]]);
 assert.equal(r.tip.text,'금색 고리 자리에 노포부터! 금화 240이 남았어요');
 assert.deepEqual(r.primary,{label:'다시!',next:null});
 assert.equal(r.stars,0);
 const built=frontierResult(end('defense',{wave:3,coreHp:0,gold:20,towers:[{pad:0,level:1}] as Frontier['towers']}));
 assert.match(built.tip.text,/노포를 강화해요/);
 assert.equal(built.plates[2].hot,false,'too little gold to build is not a mistake');
});

test('frontierResult: solo loss counts gems, kills and the way to the exit', () => {
 const s=createFrontier('solo');
 const r=frontierResult(end('solo',{kills:2,crystals:[0],time:58,level:2,hero:{...s.hero,hp:0,x:23,z:15}}));
 assert.equal(r.title,'영웅 쓰러짐');
 assert.equal(r.subtitle,soloChainResult(end('solo',{kills:2,crystals:[0],time:58,level:2,hero:{...s.hero,hp:0,x:23,z:15}}))!.sub,'design loop 208: the ribbon says why, the chain says how far');
 assert.match(r.subtitle,/Lv2 · 0:58$/);
 assert.deepEqual(r.gems,[true,false,false]);
 assert.deepEqual(r.nodes,[]);
 assert.deepEqual(r.plates.map(p=>[p.k,p.value,p.hot]),[['kills','2/6',true],['crystals','1/3',true],['level','Lv2',false],['time','0:58',false]]);
 assert.match(r.tip.text,/처치 4 더/,'wolves come first, as on the in-battle chain');
 assert.match(frontierResult(end('solo',{kills:6,crystals:[0],hero:{...s.hero,hp:0}})).tip.text,/수정 2개를 모아요/);
 assert.match(frontierResult(end('solo',{kills:3,crystals:[0,1,2],hero:{...s.hero,hp:0}})).tip.text,/처치 3 더/);
});

test('frontierResult: a win shows stars and offers the next mode', () => {
 const r=frontierResult({...createFrontier('defense'),phase:'won',wave:3,coreHp:142,kills:38,time:200,towers:[{},{},{},{}] as Frontier['towers']},'command');
 assert.equal(r.title,'임무 완료!');
 assert.equal(r.stars,2);
 assert.deepEqual(r.nodes,['gold','gold','gold']);
 assert.deepEqual(r.plates.map(p=>p.value),['38','142','4','3:20'],'the star plate gives way to the time: stars have their own row');
 assert.equal(r.tip.chip,'★3 작전');
 assert.deepEqual(r.primary,{label:'다음: 변경 지휘',next:'command'});
 assert.deepEqual(frontierResult({...createFrontier('defense'),phase:'won',coreHp:180},'defense').primary,{label:'한 번 더',next:null});
 assert.equal(frontierResult(end('command',{wave:2,coreHp:90,beacon:.4,towers:[{}] as Frontier['towers'],gold:10,hero:{...createFrontier('command').hero,hp:0}})).tip.text,'땅을 눌러 분대를 봉화로 · 40%');
 const s=createFrontier('solo');
 assert.deepEqual([frontierStars({...s,phase:'won',hero:{...s.hero,hp:100}}),frontierStars({...s,phase:'won',hero:{...s.hero,hp:50}}),frontierStars({...s,phase:'won',hero:{...s.hero,hp:10}}),frontierStars({...s,phase:'lost'})],[3,2,1,0]);
 assert.equal(clock(125.7),'2:05');
});

test('defeatMap: gate losses get the next pad, a three-stop timeline and two plan lines', () => {
 const m=defeatMap(end('defense',{coreHp:0,time:27.4,firstBreachAt:12.2,towers:[],gold:194}))!;
 assert.equal(m.pad,widestPad({mode:'defense',towers:[]}));
 assert.ok(m.pad!==null);
 assert.deepEqual(m.timeline.map(e=>[Math.floor(e.t),e.label,e.bad]),[[0,'출발',false],[12,'첫 늑대 도착',true],[27,'성문 함락',true]]);
 assert.equal(m.plan.length,2);
 assert.match(m.plan[0],/금색 고리/);
 assert.equal(defeatMap(end('command',{coreHp:0,time:40}))?.pad,null);
 assert.equal(defeatMap(end('defense',{coreHp:20,time:40})),null);
 assert.equal(defeatMap({...end('defense',{coreHp:0}),phase:'won'}),null);
 assert.equal(defeatMap(end('solo',{coreHp:0})),null);
});

test('soloChainResult (design loop 151 · 152): ribbon order, the stuck step and the pack round the hero', () => {
 const s=createFrontier('solo'),hero={...s.hero,hp:0,x:0,z:0};
 const wolf=(x:number,z:number,id:number)=>({x,z,id,hp:20,cooldown:0,path:0}) as Frontier['enemies'][number];
 const r=soloChainResult(end('solo',{kills:0,crystals:[],level:1,time:17,hero,enemies:[wolf(1,1,1),wolf(-2,0,2),wolf(0,3.5,3),wolf(9,9,4)]}))!;
 assert.deepEqual(r.steps.map(x=>[x.id,x.state]),[['wolf','stuck'],['gem','ahead'],['exit','ahead']]);
 assert.equal(r.steps[0].value,'0/6');
 assert.equal(r.cause,'늑대 ×3에게 둘러싸였어요');
 assert.deepEqual(r.chips,['⭐ Lv1','⏱ 0:17']);
 const gem=soloChainResult(end('solo',{kills:7,crystals:[0],hero,enemies:[wolf(1,0,1)]}))!;
 assert.deepEqual(gem.steps.map(x=>x.state),['done','stuck','ahead']);
 assert.equal(gem.steps[0].value,'6/6');
 assert.equal(gem.cause,'늑대와 맞서다 쓰러졌어요');
 assert.deepEqual(soloChainResult(end('solo',{kills:6,crystals:[0,1,2],hero,enemies:[]}))!.steps.map(x=>x.state),['done','done','stuck']);
 assert.equal(soloChainResult(end('solo',{kills:6,crystals:[0,1,2],hero,enemies:[]}))!.cause,null);
 assert.equal(soloChainResult(end('defense',{coreHp:0})),null);
 assert.equal(soloChainResult({...s,phase:'won'}),null);
});

test('star goals: cleared, half and 88% of the gate kept; the first missed star says how much was short (design loop 172)', () => {
 const won=(coreHp:number)=>({...createFrontier('defense'),phase:'won' as const,coreHp});
 assert.deepEqual(starGoals(won(132)),[{label:'방어 성공',on:true,short:null},{label:'성문 90+',on:true,short:null},{label:'성문 159+',on:false,short:'성문 +27'}]);
 assert.deepEqual(starGoals(won(60))!.map(g=>[g.on,g.short]),[[true,null],[false,'성문 +30'],[false,null]],'only the next star carries the gap');
 assert.deepEqual(starGoals(won(180))!.map(g=>g.on),[true,true,true]);
 for(const hp of [60,89.5,90,132,158.4,159,180])assert.equal(starGoals(won(hp))!.filter(g=>g.on).length,frontierStars(won(hp)),`same cut-offs as frontierStars at ${hp}`);
 const s=createFrontier('solo');
 assert.deepEqual(starGoals({...s,phase:'won',hero:{...s.hero,hp:s.hero.maxHp*.6}})!.map(g=>g.label.split(' ')[0]),['탈출','체력','체력']);
 assert.equal(starGoals({...won(0),phase:'lost'}),null);
 assert.equal(frontierResult(won(132)).goals!.length,3);
});

test('soloChainResult (design loop 207 · 208): cause subtitle, near-miss stamp and tactics that follow the stuck step', () => {
 const s=createFrontier('solo'),hero={...s.hero,hp:0,x:0,z:0};
 const wolf=(x:number,z:number,id:number)=>({x,z,id,hp:20,cooldown:0,path:0}) as Frontier['enemies'][number];
 const at=(kills:number,crystals:number[],enemies:Frontier['enemies']=[])=>soloChainResult(end('solo',{kills,crystals,level:2,time:20,hero,enemies}))!;
 const pack=at(1,[],[wolf(1,1,1),wolf(-2,0,2),wolf(0,3,3),wolf(1,-1,4)]);
 assert.equal(pack.sub,'늑대 ×4에게 둘러싸임 · Lv2 · 0:20');
 assert.equal(pack.near,null,'five short is not a near miss');
 assert.deepEqual(pack.tactics.map(t=>[t.icon,t.key]),[['attack','Q'],['dash','Space']]);
 assert.equal(at(3,[]).near,null);
 assert.deepEqual(at(4,[]).near,{n:2,text:'2마리만 더!'});
 assert.deepEqual(at(5,[],[wolf(1,0,1)]).near,{n:1,text:'1마리만 더!'});
 assert.equal(at(5,[],[wolf(1,0,1)]).sub,'늑대와 맞서다 · Lv2 · 0:20');
 assert.equal(at(6,[]).sub,'Lv2 · 0:20','no wolf near: just level and time');
 assert.equal(at(6,[]).near,null,'0 of 3 gems is not close');
 assert.deepEqual(at(8,[0,2]).near,{n:1,text:'1개만 더!'});
 assert.deepEqual(at(8,[0]).tactics.map(t=>[t.icon,t.key]),[['gem',null],['use','F']]);
 const exit=at(6,[0,1,2]);
 assert.equal(exit.near,null);
 assert.deepEqual(exit.tactics.map(t=>t.icon),['exit','dash']);
 assert.match(exit.tactics[0].head,/^출구까지 \d+m$/);
 assert.deepEqual(soloTactics('wolf',0).map(t=>t.head),['1마리면 강타','2마리부터 돌진']);
});

test('tactic cards reuse the in-battle button icons (design loop 208)', () => {
 const hud=readFileSync(new URL('../../frontier.tsx',import.meta.url),'utf8');
 for(const k of ['attack','dash','use'] as const)assert.ok(hud.includes(`d="${ACT_ICON_PATH[k]}"`),`${k} icon matches the HUD button`);
 const lobby=readFileSync(new URL('./FrontierLobby.tsx',import.meta.url),'utf8');
 assert.ok(!lobby.includes('fr-chain-chips')&&!lobby.includes('fr-cause'),'the solo loss no longer stacks chip and cause lines');
});

test('starGauge and bestStars: ★ ticks, the next-star goal and the best-record chip (design loop 223 · 224)', async () => {
  const { starGauge, bestStars, frontierStars } = await import('./resultView.ts');
  const { createFrontier } = await import('./engine.ts');
  const won = (hp: number) => ({ ...createFrontier('defense'), phase: 'won' as const, coreHp: hp });
  const g = starGauge(won(132))!;
  assert.equal(g.max, 180); assert.equal(g.value, 132); assert.deepEqual(g.ticks.map(t => [t.need, t.on]), [[90, true], [159, false]]);
  assert.equal(g.next, 3); assert.equal(g.need, 27); assert.equal(g.goal, '★3 도전 · 성문 +27');
  assert.equal(starGauge(won(60))!.goal, '★2 도전 · 성문 +30');
  const full = starGauge(won(180))!; assert.equal(full.next, null); assert.equal(full.goal, null);
  for (const hp of [1, 60, 89, 90, 158, 159, 180]) assert.equal(starGauge(won(hp))!.ticks.filter(t => t.on).length + 1, frontierStars(won(hp)));
  assert.equal(starGauge({ ...createFrontier('defense'), phase: 'lost' as const }), null);
  const solo = { ...createFrontier('solo'), phase: 'won' as const }; solo.hero = { ...solo.hero, hp: 1 };
  assert.match(starGauge(solo)!.goal!, /^★2 도전 · 체력 \+\d+$/);
  assert.deepEqual(bestStars(true, 2, 0), { stars: 2, isNew: true });
  assert.deepEqual(bestStars(true, 2, 3), { stars: 3, isNew: false });
  assert.deepEqual(bestStars(true, 3, 2), { stars: 3, isNew: true });
  assert.equal(bestStars(false, 0, 2), null); assert.equal(bestStars(true, 2, null), null);
});

test('soloReach · reachFlag (design loop 255 · 256): one scale in ribbon order, the flag under the stuck step', () => {
 const s=createFrontier('solo'),hero={...s.hero,hp:0};
 assert.equal(soloReach({phase:'lost',kills:4,crystals:[0,1]}),4,'gems before the wolves are done do not count yet');
 assert.equal(soloReach({phase:'lost',kills:9,crystals:[0]}),7);
 assert.equal(soloReach({phase:'lost',kills:6,crystals:[0,1,2]}),9);
 assert.equal(soloReach({phase:'won',kills:6,crystals:[0,1,2]}),REACH_MAX);
 const at=(kills:number,crystals:number[],before:number|null)=>soloChainResult(end('solo',{kills,crystals,hero,enemies:[]}),before)!.best;
 assert.equal(at(2,[],null),null,'no earlier run, no flag');
 assert.deepEqual(at(2,[],4),{text:'최고 4/6',label:'최고 4/6',isNew:false,at:0});
 assert.deepEqual(at(5,[],4),{text:'새 최고!',label:'새 최고 기록',isNew:true,at:0});
 assert.equal(at(4,[],4)!.isNew,false,'a tie is not a new best');
 assert.equal(at(6,[0],8)!.text,'최고 2/3','same step: the count in that step');
 assert.equal(at(3,[],8)!.text,'최고 2/3','a later step: the flag moves under that step, so no ◆ (design loop 303 · 304)');
 assert.equal(at(3,[],8)!.at,1,'gem record hangs under the gem step, not the wolves');
 assert.equal(at(6,[0],8)!.at,1);
 assert.equal(at(3,[],9)!.at,2,'exit record under the exit step');
 assert.equal(at(7,[0,1,2],2)!.at,2,'a new best stays on the stuck step');
 assert.equal(at(3,[],8)!.label,'최고 수정 2/3');
 assert.equal(at(3,[],9)!.text,'최고 출구까지');
 assert.equal(at(6,[0,1,2],9),null,'a tie at the exit step says nothing');
 assert.equal(at(1,[],REACH_MAX)!.text,'최고 돌파!');
 assert.equal(frontierResult(end('solo',{kills:1,crystals:[],hero}),null,null,3).chain!.best!.text,'최고 3/6');
});

test('solo result (design loop 371 · 372): no flag for a record of 0, and the controls hide under the result', async () => {
 const { readFileSync } = await import('node:fs');
 const s=createFrontier('solo'),hero={...s.hero,hp:0};
 const at=(kills:number,before:number|null)=>soloChainResult(end('solo',{kills,crystals:[],hero,enemies:[]}),before)!.best;
 assert.equal(at(0,0),null,'0 then 0: no \'최고 0/6\'');
 assert.equal(reachFlag(0,0,0),null);
 assert.deepEqual(at(2,0),{text:'새 최고!',label:'새 최고 기록',isNew:true,at:0},'beating a 0 record is still a new best');
 assert.equal(at(0,1)!.text,'최고 1/6','a record of 1 still shows');
 const css=readFileSync(new URL('../../frontier.css',import.meta.url),'utf8');
 assert.ok(css.includes('.frontier-stage:has(.fr-result)~.frontier-controls .frontier-solo{opacity:0;visibility:hidden;pointer-events:none}'));
});

test('lossFix (design loop 275 · 276): one cause → one fix, with slots that match the numbered pads on the map', () => {
 const none=end('defense',{coreHp:0,gold:180,towers:[]});
 assert.deepEqual(lossFix(none),{icon:'🏹',value:'0',label:'노포',slots:3,text:'금화 180이면 노포 3개!',sub:'금색 고리부터 · 노포 3개'});
 assert.equal(frontierResult(none).fix?.slots,3,'the result carries it');
 const m=defeatMap(none)!;
 assert.equal(m.pads.length,3,'three numbered pads for three slots');
 assert.equal(m.pad,m.pads[0]);
 assert.equal(m.pad,widestPad({mode:'defense',towers:[]}),'pad 1 is still the widest');
 assert.equal(new Set(m.pads).size,3,'three different pads');
 assert.deepEqual(widestPads({mode:'defense',towers:[]},2),m.pads.slice(0,2));
 assert.equal(lossFix(end('defense',{coreHp:0,gold:70,towers:[]}))?.text,'금색 고리 자리에 노포부터!','one tower’s worth: no count');
 assert.equal(defeatMap(end('defense',{coreHp:0,gold:70,towers:[]}))!.pads.length,1);
 const one={pad:0,level:1,cooldown:0,heading:0,actionTime:null,targetId:null,released:false};
 assert.equal(lossFix(end('defense',{coreHp:0,gold:130,towers:[one]}))?.text,'금화 130이면 노포 +2');
 assert.equal(lossFix(end('defense',{coreHp:0,gold:20,towers:[one]}))?.icon,'▲','no gold left: upgrade');
 assert.equal(lossFix(end('defense',{coreHp:30,gold:180}))?.label,'영웅','the hero fell, not the gate');
 assert.equal(lossFix({...end('defense',{coreHp:90}),phase:'won'}),null);
 assert.equal(lossFix(end('solo',{coreHp:0})),null,'solo keeps its chain card');
});

test('tick labels and the goal plate: gauge, gate plate and retry button name one goal (design loop 319 · 320)', async () => {
  const { starGauge, tickLabel, goalPlate } = await import('./resultView.ts');
  const won = (hp: number) => ({ ...createFrontier('defense'), phase: 'won' as const, coreHp: hp, kills: 42, time: 192 });
  const g = starGauge(won(150))!;
  assert.deepEqual(g.ticks.map((t, i) => tickLabel(i, t.need)), ['★2 · 90', '★3 · 159']);
  assert.deepEqual(goalPlate(g), { k: 'gate', tag: '★3 +9' });
  assert.ok(g.goal!.endsWith(`성문 +${g.need}`) && goalPlate(g)!.tag.endsWith(`+${g.need}`));
  assert.deepEqual(goalPlate(starGauge(won(60))), { k: 'gate', tag: '★2 +30' });
  assert.equal(goalPlate(starGauge(won(180))), null);
  assert.equal(goalPlate(null), null);
  const r = frontierResult(won(150), null, null, null);
  assert.ok(r.plates.some(p => p.k === goalPlate(r.gauge)!.k));
  const solo = { ...createFrontier('solo'), phase: 'won' as const }; solo.hero = { ...solo.hero, hp: 1 };
  assert.equal(goalPlate(starGauge(solo)), null);
  const tsx = readFileSync(new URL('./FrontierLobby.tsx', import.meta.url), 'utf8'), css = readFileSync(new URL('../../frontier.css', import.meta.url), 'utf8');
  assert.match(tsx, /data-next=\{r\.gauge!\.next===i\+2/); assert.match(tsx, /tickLabel\(i,k\.need\)/); assert.match(tsx, /className="fr-plate-goal"/);
  assert.match(css, /\.fr-gauge-tick\[data-next\]\{[^}]*animation:fr-next-tick/); assert.match(css, /\.fr-plates li\[data-goal\]\{/);
  assert.match(css, /prefers-reduced-motion:reduce\)\{\.fr-gauge-tick\[data-next\]\{animation:none/);
});

test('design loop 339 · 340: on desktop the result grows for defeats too, map and fix-card results keep their own size', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../../frontier.css', import.meta.url), 'utf8');
  const D = '@media(min-width:1000px) and (min-height:700px){';
  assert.ok(css.includes(D + '.fr-result:not([data-map]) .fr-center{zoom:1.42}}'), 'wins and defeats alike on wide, tall screens');
  assert.ok(!css.includes('.fr-result[data-kind=won]:not([data-map]) .fr-center{zoom'), 'no longer wins only');
  assert.ok(css.includes(D + '.fr-result[data-kind=lost] .fr-center:has(.fr-fix){zoom:1.25}}'), 'the taller fix-card defeat keeps 1.25 (more specific)');
  assert.ok(css.indexOf(D + '.fr-result:not([data-map])') < css.indexOf(D + '.fr-result[data-kind=lost] .fr-center:has(.fr-fix)'));
});

test('design loop 351 · 352: the ★3 +k goal tag hangs above the plate, centred, clear of the icon', () => {
  const css = readFileSync(new URL('../../frontier.css', import.meta.url), 'utf8');
  const rule = css.match(/\n\.fr-plate-goal\{[^}]*\}/)![0];
  assert.match(rule, /top:-12px;left:50%;translate:-50% 0/);
  assert.match(rule, /border-radius:9px/);
  assert.match(rule, /box-shadow:0 0 0 2px #2a2410/);
  assert.match(rule, /font:900 12px/);
  assert.ok(!/right:-1px/.test(rule), 'no longer pinned to the corner over the icon');
});

test('loss result fits small landscape phones (design loop 391 · 392)', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../../frontier.css', import.meta.url), 'utf8');
  const rule = '@media (orientation:landscape) and (max-width:700px){.fr-result[data-map] .fr-center{width:62%;padding-left:6px}';
  const at = css.indexOf(rule);
  assert.ok(at > 0, 'the ≤700 landscape loss rule exists');
  for (const base of ['.fr-result[data-map] .fr-center{left:auto;right:0;width:min(440px,50%)', '.fr-fix{display:flex;align-items:center;gap:12px', '.fr-map-timeline li{position:relative;display:flex']) {
    const b = css.indexOf(base); assert.ok(b >= 0 && b < at, `comes after ${base.slice(0, 30)}`);
  }
  const block = css.slice(at, css.indexOf('}}', at) + 2);
  assert.ok(block.includes('.fr-result[data-map] .fr-fix{flex-wrap:wrap'), 'the hint wraps');
  assert.ok(block.includes('.fr-result[data-map] .fr-map-timeline li{min-width:56px}'), 'the timeline slims');
});
