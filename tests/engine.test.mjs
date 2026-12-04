import assert from 'node:assert/strict';
import {advance, start, attackTiming} from '../public/js/engine.mjs';

const cpu = () => .99;
const keys = (...buttons) => new Set(buttons);
const match = () => {
 const g = start(0,1);
 g.ticks=17;g.p.x=420;g.q.x=504;
 return g;
};
const incoming = (g) => Object.assign(g.q,{attack:'light',age:attackTiming.light.active-1,aim:'normal',stun:0,dizzy:0,face:-1});

const g = match();
for(const [i,duration] of [30,30,180].entries()){
 advance(g,keys(),cpu);
 incoming(g);
 advance(g,keys('l'),cpu);
 assert.equal(g.q.dizzy,duration);
 assert.equal(g.p.hp,100);
 assert.equal(g.q.parried,(i+1)%3);
}
for(let i=0;i<179;i++) advance(g,keys(),cpu);
assert.equal(g.q.dizzy,1);
advance(g,keys(),cpu);
assert.equal(g.q.dizzy,0);

const reset = match();
incoming(reset);
advance(reset,keys('l'),cpu);
assert.equal(reset.q.parried,1);
for(let i=0;i<35;i++)advance(reset,keys('l'),cpu);
incoming(reset);
advance(reset,keys('l'),cpu);
assert.equal(reset.q.parried,0);
assert(reset.p.hp<100);
assert(reset.events.includes('block'));

const hitReset=match();
hitReset.q.parried=2;
incoming(hitReset);
advance(hitReset,keys(),cpu);
assert.equal(hitReset.q.parried,0);
assert(hitReset.p.hp<100);

for(const [button,type,active] of [['j','light',attackTiming.light.active],['k','kick',attackTiming.kick.active]]){
 const low=match();
 advance(low,keys('arrowdown',button),cpu);
 assert.equal(low.p.crouch,true);
 assert.equal(low.p.aim,'low');
 assert.equal(low.p.attack,type);
 for(let i=1;i<active;i++)advance(low,keys('arrowdown'),cpu);
 assert(low.q.hp<100);
 const dive=match();
 dive.p.y=111;dive.p.vy=0;
 advance(dive,keys(button),cpu);
 assert.equal(dive.p.aim,'normal');
 advance(dive,keys('arrowdown'),cpu);
 assert.equal(dive.p.aim,'dive');
 for(let i=2;i<active;i++)advance(dive,keys(),cpu);
 assert(dive.q.hp<100);
}
for(let i=0;i<3;i++){
 const cross=start(i,(i+1)%3);cross.p.x=392;cross.q.x=505;
 for(let n=0;n<57;n++)advance(cross,n===0?keys('d','arrowup'):n<45?keys('d'):keys(),cpu);
 assert(cross.p.x>cross.q.x);
 assert.equal(cross.p.y,0);
 assert.equal(cross.p.face,-1);
}
console.log('Parries, 30/180-tick stun, resets, low attacks, dive attacks and crossing passed.');

const pace=match();pace.q.x=800;
advance(pace,keys('j'),cpu);
assert.equal(pace.p.attack,'light');
assert(pace.voices.some(event=>event.id===0&&event.cue==='attack'));
advance(pace,keys(),cpu);
advance(pace,keys('k'),cpu);
assert.equal(pace.p.attack,'light');
for(let i=0;i<attackTiming.light.duration+20;i++)advance(pace,keys('k'),cpu);
assert.equal(pace.p.attack,null);
advance(pace,keys(),cpu);
advance(pace,keys('k'),cpu);
assert.equal(pace.p.attack,'kick');
assert(attackTiming.kick.duration>attackTiming.light.duration);
console.log('Arrow Up, attack recovery, fresh presses and voice cues passed.');
