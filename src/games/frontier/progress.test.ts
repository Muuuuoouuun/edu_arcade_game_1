import assert from 'node:assert/strict';
import test from 'node:test';
import {firstVisit,lobbyCards,modeObjectives,parseProgress,recordFrontier} from './progress.ts';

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
 assert.deepEqual(p,{forest:{defense:{plays:2,clears:2},command:{plays:1,clears:1},solo:{plays:3,clears:3}}});
});

test('objective chips come from the engine',()=>{
 assert.deepEqual(modeObjectives('defense').map(c=>c.icon+c.value),['wave×3','gate180']);
 assert.deepEqual(modeObjectives('command').map(c=>c.icon),['beacon','wave']);
 assert.deepEqual(modeObjectives('solo').map(c=>c.icon+c.value),['crystal×3','foe×6','exit']);
});
