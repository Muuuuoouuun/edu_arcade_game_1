import assert from 'node:assert/strict';
import test from 'node:test';
import {createFrontier,type Frontier} from './engine.ts';
import {clock,defeatMap,frontierResult,frontierStars,soloChainResult,starGoals} from './resultView.ts';
import {widestPad} from './waveView.ts';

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
 assert.equal(r.subtitle,'수정 1/3 · 출구까지 38m');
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
