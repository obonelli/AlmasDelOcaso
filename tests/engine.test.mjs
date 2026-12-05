import assert from 'node:assert/strict';
import {roster, fighterScale, advance, start, nextRound, attackTiming, mobilityTiming, createInputBuffer} from '../public/js/engine.mjs';

const cpu = () => .99;
const keys = (...buttons) => new Set(buttons);
const match = () => {
 const g = start(0,1);
 g.ticks=17;g.p.x=420;g.q.x=504;
 return g;
};
const incoming = (g) => Object.assign(g.q,{attack:'light',connected:false,age:attackTiming.light.active-1,aim:'normal',stun:0,dizzy:0,face:-1});

const g = match();
for(const [i,duration] of [60,60,180].entries()){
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
for(let i=0;i<65;i++)advance(reset,keys('l'),cpu);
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

for(const [button,type,active] of [['u','punchMedium',attackTiming.punchMedium.active],['j','kickMedium',attackTiming.kickMedium.active]]){
 const low=match();
 advance(low,keys('arrowdown',button),cpu);
 assert.equal(low.p.crouch,true);
 for(let i=0;i<4;i++)advance(low,keys('arrowdown'),cpu);
 assert.equal(low.p.aim,'low');
 assert.equal(low.p.attack,type);
 for(let i=1;i<active;i++)advance(low,keys('arrowdown'),cpu);
 assert(low.q.hp<100);
 const dive=match();
 dive.p.y=100;dive.p.vy=0;
 advance(dive,keys(button),cpu);
 assert.equal(dive.p.aim,'air');
 advance(dive,keys('arrowdown'),cpu);
 for(let i=0;i<3;i++)advance(dive,keys(),cpu);
 assert.equal(dive.p.aim,'dive');
 for(let i=1;i<active;i++)advance(dive,keys(),cpu);
 assert(dive.q.hp<100);
}
for(let i=0;i<3;i++){
 const cross=start(i,(i+1)%3);cross.p.x=392;cross.q.x=505;
 for(let n=0;n<57;n++)advance(cross,n===0?keys('d','arrowup'):n<45?keys('d'):keys(),cpu);
 assert(cross.p.x>cross.q.x);
 assert.equal(cross.p.y,0);
 assert.equal(cross.p.face,-1);
}
console.log('Parries, 60/180-tick stun, resets, low attacks, dive attacks and crossing passed.');

const pace=match();pace.q.x=800;
advance(pace,keys('u'),cpu);
assert.equal(pace.p.attack,'punchMedium');
assert.equal(pace.p.age,1);
for(let i=1;i<attackTiming.punchMedium.duration;i++)advance(pace,keys(),cpu);
advance(pace,keys('j'),cpu);
assert.equal(pace.p.attack,'kickMedium');
for(let i=0;i<attackTiming.punchMedium.duration+20;i++)advance(pace,keys('j'),cpu);
assert.equal(pace.p.attack,null);
advance(pace,keys(),cpu);
advance(pace,keys('j'),cpu);
for(let i=0;i<4;i++)advance(pace,keys(),cpu);
assert.equal(pace.p.attack,'kickMedium');
assert(attackTiming.kick.duration>attackTiming.light.duration);
console.log('Arrow Up, attack recovery, and fresh presses passed.');

const jumpW=match();
advance(jumpW,keys('w'),cpu);
assert(jumpW.p.y>0);

for(const [key,dir,forward] of [['d',1,true],['a',-1,false]]){
 const dash=start(0,1);
 dash.q.x=830;
 advance(dash,keys(key),cpu);
 for(let i=0;i<6;i++)advance(dash,keys(),cpu);
 const before=dash.p.x;
 advance(dash,keys(key),cpu);
 assert.equal(dash.p.mobility?.kind,'dash');
 assert.equal(dash.p.mobility?.forward,forward);
 assert(dash.events.includes('dash'));
 for(let i=0;i<mobilityTiming.dash;i++)advance(dash,keys(),cpu);
 assert((dash.p.x-before)*dir>75);
}
const hold=start(0,1);
for(let i=0;i<25;i++)advance(hold,keys('d'),cpu);
assert.equal(hold.p.mobility,null);

for(const side of [-1,1]){
 const roll=start(0,1);
 roll.p.x=side===1?60:900;roll.q.x=side===1?136:824;
 roll.p.face=side;roll.q.face=-side;
 advance(roll,keys('u'),cpu);
 assert.equal(roll.p.attack,'punchMedium');
 advance(roll,keys(' '),cpu);
 assert.equal(roll.p.mobility?.kind,'roll');
 assert(roll.events.includes('roll'));
 for(let i=0;i<4;i++)advance(roll,keys(' '),cpu);
 incoming(roll);
 roll.q.face=roll.q.x>roll.p.x?-1:1;
 advance(roll,keys(' '),cpu);
 assert.equal(roll.p.hp,100);
 for(let i=0;i<35;i++)advance(roll,keys(' '),cpu);
 assert((roll.p.x-roll.q.x)*side>0);
 assert.equal(roll.p.face,-side);
 assert.equal(roll.p.attack,null);
}
console.log('W jump, both double-tap dashes, and corner escape with a Space press passed.');


for (const [playerX,rivalX,dir] of [[115,902,1],[845,58,-1],[855,900,1],[105,60,-1],[390,555,1]]) {
 const crossing=start(1,2);
 crossing.p.x=playerX;crossing.q.x=rivalX;
 crossing.p.face=dir;crossing.q.face=-dir;
 advance(crossing,keys(' '),cpu);
 assert(crossing.p.mobility?.cross);
 const duration=crossing.p.mobility.duration;
 for(let i=1;i<=duration;i++)advance(crossing,keys(),cpu);
 assert((crossing.p.x-crossing.q.x)*dir>=65-1e-6);
 assert.equal(crossing.p.face,-dir);
 assert(crossing.p.x>=58&&crossing.p.x<=902);
 assert(crossing.q.x>=58&&crossing.q.x<=902);
}
const retreat=start(0,1);
retreat.p.x=340;retreat.q.x=470;
advance(retreat,keys('a',' '),cpu);
assert.equal(retreat.p.mobility?.cross,false);
for(let i=0;i<mobilityTiming.roll;i++)advance(retreat,keys(),cpu);
assert(retreat.p.x<300);
console.log('Directed rolls cross the opponent at short/long range and on both screen edges.');

const sampled=match();
sampled.q.x=850;
const input=createInputBuffer();
function frame(g){
 const {held,pressed}=input.sample();
 advance(g,held,cpu,pressed);
}
input.press('w');input.release('w');frame(sampled);
assert(sampled.p.y>0,'a key tap between animation frames still jumps');
let time=1,height=sampled.p.y;
while(sampled.p.y>0&&time<50){frame(sampled);time++;height=Math.max(height,sampled.p.y);}
assert(time<=33&&height>224&&height<235);
const fast=match();fast.q.x=850;
input.clear();input.press('u');input.release('u');frame(fast);
assert.equal(fast.p.attack,'punchMedium');
assert.equal(fast.p.age,1);
for(let i=0;i<4;i++)frame(fast);
input.press('j');input.release('j');frame(fast);
assert.equal(fast.p.mobility,null);
assert.equal(fast.p.attack,'punchMedium');
const buffered=match();buffered.q.x=850;
buffered.p.attack='kick';buffered.p.age=attackTiming.kick.duration-9;
input.clear();input.press(' ');frame(buffered);
assert.equal(buffered.p.mobility,null);
input.release(' ');
for(let i=0;i<12;i++)frame(buffered);
assert.equal(buffered.p.mobility?.kind,'roll','a late recovery roll fires at the next legal frame');
const aerial=match();aerial.q.x=850;
aerial.p.y=14;aerial.p.vy=-8;
input.clear();input.press(' ');frame(aerial);
assert.equal(aerial.p.mobility,null);
input.clear();frame(aerial);frame(aerial);
assert.equal(aerial.p.mobility?.kind,'roll','a roll buffered just before landing still executes');
console.log('Fast taps, bite-sized jump, instant startup, Space roll and buffered rolls passed.');


const lowGuard=match();
for(let i=0;i<7;i++)advance(lowGuard,keys('s','l'),cpu);
incoming(lowGuard);lowGuard.q.aim='low';
advance(lowGuard,keys('s','l'),cpu);
assert(lowGuard.p.crouch&&lowGuard.p.block);
assert(lowGuard.p.hp>90&&lowGuard.p.hp<100);
assert(lowGuard.events.includes('block')&&lowGuard.flash.low);
advance(lowGuard,keys('s'),cpu);
assert(lowGuard.p.crouch&&!lowGuard.p.block);

const sparring=start(0,1);
sparring.p.x=430;sparring.q.x=510;
let starts=[],last=null;
for(let t=0;t<440;t++){
 advance(sparring,keys(),()=>.1);
 if(sparring.q.attack&&!last)starts.push(sparring.ticks);
 last=sparring.q.attack;
 assert.equal(sparring.q.parry,0);
}
assert(starts.length>=2&&starts.length<=4);
assert(starts[0]>=120&&starts.slice(1).every((t,i)=>t-starts[i]>=112));
console.log('Low guard, slower sparring attacks and no CPU parries passed.');


for(const direction of ['a','d','arrowleft','arrowright']){
 const held=start(0,1);
 let jumps=0,landings=0;
 for(let tick=0;tick<130;tick++){
   advance(held,keys('w',direction),cpu);
   if(held.events[0]==='jump')jumps++;
   if(held.events[0]==='land')landings++;
 }
 assert(jumps>=3&&landings>=2,direction+' keeps jumping while held');
 const roll=start(0,1);
 advance(roll,keys(direction,' '),cpu);
 assert.equal(roll.p.mobility?.dir,['a','arrowleft'].includes(direction)?-1:1);
}
const solo=start(0,1);
let soloJumps=0;
for(let tick=0;tick<110;tick++){
 advance(solo,keys('w'),cpu);
 if(solo.events[0]==='jump')soloJumps++;
}
assert.equal(soloJumps,1);
const queuedDirection=match();
queuedDirection.p.y=12;queuedDirection.p.vy=-8;
advance(queuedDirection,keys('arrowleft',' '),cpu);
advance(queuedDirection,keys(),cpu);
advance(queuedDirection,keys(),cpu);
assert.equal(queuedDirection.p.mobility?.dir,-1);
assert.equal(queuedDirection.p.mobility?.cross,false);
const rapidTurn=match();
advance(rapidTurn,keys('a','arrowright',' '),cpu);
assert.equal(rapidTurn.p.mobility?.dir,1);
const tappedTurn=match();
const shortInput=createInputBuffer();
for(const key of ['arrowleft',' ']){shortInput.press(key);shortInput.release(key);}
const turn=shortInput.sample();
advance(tappedTurn,turn.held,cpu,turn.pressed);
assert.equal(tappedTurn.p.mobility?.dir,-1);
console.log('Directional repeat jumps and rolls passed with both key layouts and buffered presses.');

for(const button of ['u','j']){
 for(const action of ['w','l','d']){
  const g=match();
  advance(g,keys(button),cpu);
  const before=g.p.x;
  advance(g,keys(action),cpu);
  if(action==='w')assert.equal(g.p.y>0,button==='u');
  if(action==='l')assert.equal(g.p.block,button==='u');
  if(action==='d')assert.equal(g.p.x>before,button==='u');
 }
}
console.log('Movement, jump and guard respond directly after either attack.');

for(const [key,type] of [['u','punchMedium'],['j','kickMedium']]){
 const g=match();g.q.x=875;
 const duration=attackTiming[type].duration;
 for(let i=0;i<duration*2;i++){
  const next=keys(key);
  advance(g,next,cpu,next);
  assert.equal(g.p.age,i%duration+1);
  assert.equal(g.p.mobility,null);
 }
}
const both=match();
advance(both,keys('u','j'),cpu);
assert.equal(both.p.mobility,null);
assert.equal(both.p.attack,'kickMedium');
console.log('Rapid presses respect the full return animation. Simultaneous punch and kick stays an attack.');

for(let fighter=0;fighter<3;fighter++){
 for(const face of [-1,1]){
  // A descending dive kick first extends above the defender and then reaches the head.
  const g=start(fighter,(fighter+1)%3);
  g.p.x=460;g.q.x=460+face*108;g.p.face=face;g.q.face=-face;
  Object.assign(g.p,{y:250+roster[g.q.id].guardPixels*(fighterScale(g.q.id)-1)-[11,34,12][fighter]*(fighterScale(fighter)-1),vy:-10,attack:'kick',aim:'dive',age:attackTiming.kick.active-1});
  advance(g,keys(),cpu);
  assert.equal(g.q.hp,100);
  for(let i=0;i<8;i++)advance(g,keys(),cpu);
  assert.equal(g.q.hp,100-(fighter===0?9:fighter===1?8:10));
 }
}
function finishRound(g,health){
 [g.p.hp,g.q.hp]=health;g.ticks=99*60-1;
 advance(g,keys(),cpu);
}
for(const series of [[[90,40],[0,60],[50,0]],[[0,100],[0,90]]]){
 const g=start(1,2);
 finishRound(g,[50,50]);nextRound(g);
 assert.equal(g.round,1);
 for(const [i,health] of series.entries()){
  finishRound(g,health);
  if(i<series.length-1){
   assert.equal(g.result,null);nextRound(g);
   assert.equal(g.round,i+2);assert.equal(g.p.hp,100);assert.equal(g.q.hp,100);
  }
 }
 assert.equal(g.result,series.length===3?'Victoria':'Derrota');
 assert.deepEqual(g.wins,series.length===3?[2,1]:[0,2]);
}
console.log('Descending head contact, single-hit windows, draws and best-of-three results passed.');

const chain=match();chain.ticks=112;chain.aiReadyAt=1000;chain.q.x=508;
for(let i=0;i<6*attackTiming.punchMedium.duration;i++){
 const input=keys('d','u');
 advance(chain,input,cpu,keys('u'));
}
assert.equal(chain.p.comboDisplay,6);
assert.equal(chain.q.hp,52);
for(let i=0;i<80;i++)advance(chain,keys(),cpu);
assert(chain.ticks>=chain.p.comboHideAt);
chain.q.x=chain.p.x+80;
for(let i=0;i<5;i++)advance(chain,i===0?keys('u'):keys(),cpu);
assert.equal(chain.p.combo,1);
console.log('Six timed punches connect for 48 damage; the combo expires between exchanges.');

for(let id=0;id<3;id++){
 for(const dir of [-1,1]){
  const g=start(id,(id+1)%3);g.p.x=430;g.q.x=505;
  advance(g,keys('o'),cpu);
  for(let i=0;i<4;i++)advance(g,keys(dir<0?'a':'d'),cpu);
  assert.equal(g.grapple.dir,dir);
  for(let i=0;i<75&&g.q.grabPose!=='knockdown';i++)advance(g,keys(dir<0?'d':'a'),cpu);
  assert.equal(g.q.grabPose,'knockdown');
  assert.equal(g.q.hp,91);
  for(let i=0;i<15;i++)advance(g,keys(),cpu);
  assert.equal(g.grapple,null);assert.equal(g.q.y,0);
  assert((g.q.x-g.p.x)*dir>=65);
 }
}
for(const [x,face] of [[650,1],[345,1]]){
 const g=start(0,1);g.p.x=430;g.q.x=x;g.p.face=face;
 for(let i=0;i<18;i++)advance(g,keys('o'),cpu);
 assert.equal(g.grapple,null);assert.equal(g.q.hp,100);
}
console.log('All three grab, throw in either direction and land once; rear and distant attempts miss.');

for(const dir of [-1,1]){
 for(let id=0;id<3;id++){
  const g=start(id,(id+1)%3);
  g.p.x=dir>0?730:230;g.q.x=g.p.x+dir*78;g.p.face=dir;
  const poses=new Set();let cracks=0;
  for(let i=0;i<80;i++){
   advance(g,i===0?keys('o'):keys(),cpu);
   if(g.p.grabPose)poses.add(g.p.grabPose);
   if(g.events.includes('glass'))cracks++;
  }
  assert.equal(cracks,1);assert.equal(g.wallImpact.dir,dir);
  for(let i=0;i<5;i++)assert(poses.has('signature'+i));
  assert.equal(g.q.hp,91);
 }
 for(const key of ['j','u']){
  const g=match();g.q.x=dir>0?882:78;g.p.x=g.q.x-dir*78;g.p.face=dir;
  let cracks=0;
  for(let i=0;i<22;i++){advance(g,i===0?keys(key):keys(),cpu);if(g.events.includes('glass'))cracks++;}
  assert.equal(cracks,1);assert.equal(g.wallImpact.dir,dir);
 }
}
console.log('Signature frames and single wall impacts passed on both sides for throws, punches and kicks.');

for(const dir of [-1,1]){
 const g=match();g.p.x=dir>0?890:70;g.q.x=480;g.p.face=dir;
 for(let i=0;i<attackTiming.kickMedium.active;i++)advance(g,i===0?keys('j'):keys(),cpu);
 assert.equal(g.wallImpact.dir,dir);assert.equal(g.q.hp,100);
}

for(let id=0;id<3;id++){
 for(const dir of [-1,1]){
  for(const button of ['u','j']){
   const g=start(id,(id+1)%3),toward=dir===1?'d':'a';
   g.p.x=dir===1?785:175;g.q.x=g.p.x+dir*78;g.p.face=dir;
   advance(g,keys('o'),cpu);
   for(let i=0;i<65&&!g.wallImpact;i++)advance(g,keys(toward),cpu);
   assert(g.wallImpact&&g.grapple);
   advance(g,keys(toward,button),cpu,keys(button));
   for(let i=0;i<12&&g.grapple;i++)advance(g,keys(toward),cpu);
   assert.equal(g.p.comboDisplay,2);
   assert.equal(g.grapple,null);
   assert.equal(g.q.hp,91-[6,5,7][id]-(button==='j'?5:2));
  }
 }
}
console.log('All fighters link both strikes after a throw on either wall.');

for(const [down,left,right] of [['s','a','d'],['arrowdown','arrowleft','arrowright']]){
 for(let id=0;id<3;id++)for(const dir of [-1,1]){
  const g=start(id,(id+1)%3),direction=dir<0?left:right;
  g.p.x=480-dir*150;g.q.x=480+dir*150;
  g.aiReadyAt=2000;
  advance(g,keys(down),cpu,keys(down));advance(g,keys(),cpu);
  advance(g,keys(direction),cpu,keys(direction));
  assert.equal(g.p.cast,null);
  advance(g,keys(direction,'u'),cpu,keys('u'));
  assert.equal(g.p.cast.dir,dir);
  let emitted=0;
  for(let i=0;i<80;i++){
   advance(g,keys(),cpu);
   if(g.events.some(e=>e.endsWith('Shot'))){
    emitted++;
    if(id===2){assert.equal(g.shots[0].y,147*fighterScale(id));assert((g.shots[0].x-g.p.x)*dir>=85);}
   }
  }
  assert.equal(emitted,1);assert.equal(g.q.hp,100-[8,5,10][id]);
  assert.equal(g.shots.length,0);
 }
}
console.log('Three ranged powers hit once in either direction on both keyboard layouts.');

for(const [down,side] of [['s','d'],['arrowdown','arrowleft']]){
 const g=start(2,0);
 advance(g,keys(down),cpu);advance(g,keys(side,'u'),cpu);
 assert.equal(g.p.cast.dir,side==='d'?1:-1);
 const late=start(2,0);
 advance(late,keys(down),cpu);advance(late,keys(side),cpu);
 for(let i=0;i<45;i++)advance(late,keys(),cpu);
 advance(late,keys('u'),cpu);assert.equal(late.p.cast,null);assert.equal(late.p.attack,'punchMedium');
}

for(const [down,dir,sign] of [['s','a',-1],['s','d',1],['arrowdown','arrowleft',-1],['arrowdown','arrowright',1]]){
 for(const order of [[down,dir,'u'],[down,'u',dir],[dir,down,'u'],[dir,'u',down],['u',dir,down],['u',down,dir]]){
  const g=start(0,1);
  for(const key of order)advance(g,keys(),cpu,keys(key));
  assert.equal(g.p.cast?.dir,sign,order.join(' '));
 }
 const g=start(1,0);
 advance(g,keys(down,dir,'u'),cpu,keys(down,dir,'u'));
 assert.equal(g.p.cast?.dir,sign);
}
console.log('Fast projectile chords work in both directions, including taps released between frames.');

for(let id=0;id<3;id++){
 for(const [button,type] of [['u','punchMedium'],['i','punchHeavy'],['j','kickMedium'],['k','kickHeavy']]){
  const g=start(id,(id+1)%3);
  g.p.x=420;g.q.x=497;g.aiReadyAt=1000;
  advance(g,keys(button),cpu);
  assert.equal(g.p.attack,type);assert.equal(g.p.block,false);
  for(let i=1;i<attackTiming[type].duration;i++)advance(g,keys(button),cpu);
  assert.equal(g.q.hp,100-[6,5,7][id]-attackTiming[type].bonus);
  assert.equal(g.p.attack,null);
 }
}
for(const key of ['u','i','o','j','k','l']){
 const g=start(0,1);advance(g,keys('s','d',key),cpu);
 assert.equal(Boolean(g.p.cast),['u','i'].includes(key));
}
console.log('All four strikes, single-hit damage and both punch projectile commands passed.');

for(let id=0;id<3;id++)for(const [key,type] of [['i','punchHeavy'],['k','kickHeavy']]){
 for(const aim of ['air','dive','low']){
  const g=start(id,(id+1)%3);
  g.p.x=420;g.q.x=498;
  if(aim!=='low'){g.p.y=48;g.p.vy=4;}
  const buttons=aim==='air'?keys(key):keys('s',key);
  advance(g,buttons,cpu);
  assert.equal(g.p.aim,aim);assert.equal(g.p.attack,type);
  for(let i=1;i<attackTiming[type].active+4;i++)advance(g,keys(),cpu);
  assert(g.q.hp<100,id+' '+type+' '+aim);
 }
}

for(const key of ['j','k','l']){
 for(const side of ['a','d','arrowleft','arrowright']){
  const g=start(0,1);g.aiReadyAt=1000;
  advance(g,keys(side),cpu);const x=g.p.x;
  const ticks=key==='l'?40:attackTiming[key==='j'?'kickMedium':'kickHeavy'].duration;
  for(let i=0;i<ticks;i++){
   advance(g,i===3?keys(key):keys(key,side),cpu);
   assert.equal(g.p.x,x,key+' sliding with '+side);
  }
  advance(g,keys(side),cpu);assert.notEqual(g.p.x,x);
 }
}

for(const [first,second,attack,next] of [
 ['u','j','punchMedium','kickMedium'],['j','i','kickMedium','punchHeavy'],
 ['i','k','punchHeavy','kickHeavy'],['k','u','kickHeavy','punchMedium']
]){
 const g=start(0,1),duration=attackTiming[attack].duration;
 advance(g,keys(first),cpu);
 for(let frame=1;frame<duration;frame++){
  advance(g,frame===duration-7?keys(second):keys(),cpu);
  assert.notEqual(g.p.attack,next);
 }
 advance(g,keys(),cpu);
 assert.equal(g.p.attack,next);
 assert.equal(g.p.age,1);
}
console.log('Four buffered punch/kick transitions start on the first available tick.');

for(let id=0;id<3;id++)for(const dir of [-1,1]){
 const side=dir>0?'d':'a',back=dir>0?'a':'d';
 const g=start(id,(id+1)%3);
 g.p.x=dir>0?60:900;g.q.x=dir>0?900:60;g.aiReadyAt=2000;
 for(let i=0;i<155;i++)advance(g,keys(side),cpu);
 assert.equal(g.p.running,false);
 for(const key of [side,dir>0?'arrowright':'arrowleft']){
  const run=start(id,(id+1)%3);
  run.p.x=480-dir*300;run.q.x=480+dir*300;
  advance(run,keys(key),cpu);advance(run,keys(),cpu);
  for(let t=0;t<mobilityTiming.dash;t++){
   advance(run,keys(key),cpu);
   if(t<mobilityTiming.dash-1)assert.equal(run.p.running,false);
  }
  assert.equal(run.p.running,true);assert.equal(run.p.mobility,null);
  advance(run,keys(key),cpu);assert(Math.abs(run.p.vx)>5);
  advance(run,keys(),cpu);assert.equal(run.p.running,false);
 }
 const distances=[];
 for(const button of ['u','i','j','k']){
  const h=start(id,(id+1)%3);
  h.p.x=480-dir*65;h.q.x=480;h.p.face=dir;
  const before=h.q.x;
  advance(h,keys(button),cpu);
  while(!h.events.includes('punch')&&!h.events.includes('kick')&&h.ticks<20)advance(h,keys(),cpu);
  assert(h.q.hp<100);
  for(let t=0;t<9;t++)advance(h,keys(),cpu);
  distances.push((h.q.x-before)*dir);
 }
 assert(distances[1]>distances[0]+8&&distances[3]>distances[2]+8);

 const h=start(id,(id+1)%3);
 h.p.x=dir>0?140:820;h.q.x=h.p.x+dir*78;h.p.face=dir;
 advance(h,keys('o'),cpu);
 for(let t=0;t<85&&h.q.hp===100;t++)advance(h,keys(),cpu);
 assert.equal(h.q.hp,91);
 assert((h.q.x-h.p.x)*dir>[330,400,460][id]);
}
console.log('Run starts after a held forward dash, cancels on release, and heavy blows and throws displace enemies on both sides.');

for(const dir of [-1,1]){
 const g=start(0,1),key=dir>0?'d':'a';
 g.p.x=450;g.q.x=850;
 advance(g,keys(key),cpu);advance(g,keys(),cpu);
 const origin=g.p.x;
 for(let t=0;t<mobilityTiming.dash;t++){
  advance(g,(t===0||t===8||t===10)?keys(key):keys(),cpu);
  assert.equal(g.events.includes('dash'),t===0);
 }
 assert.equal(g.p.mobility,null);assert.equal(g.p.running,false);
 const expected=dir>0?159.3:199.125;
 assert(Math.abs(Math.abs(g.p.x-origin)-expected)<.01);
 advance(g,keys(),cpu);assert(g.events.includes('dash'));
}
const land=start(0,1);
advance(land,keys('w'),cpu);
while(land.p.y>0)advance(land,keys(),cpu);
assert.equal(land.p.landing,2);
const landedX=land.p.x;
advance(land,keys('d'),cpu);assert.equal(land.p.x,landedX);
advance(land,keys('d'),cpu);
assert(land.p.x>landedX);assert.equal(land.p.landing,0);
console.log('Consecutive dashes have no empty tick, backdash range is longer and landing transitions in two ticks.');
for(const player of [true,false]){
 const g=player?start(3,1):start(0,3);
 if(player){
  const f=g.p;
  for(const key of ['w','s','u','i','j','k','o',' '])advance(g,keys(key),cpu,keys(key));
  assert.equal(f.y,0);assert.equal(f.attack,null);assert.equal(f.cast,null);assert.equal(f.mobility,null);assert.equal(f.grabAge,0);assert.equal(f.crouch,false);
  const x=f.x;
  for(let i=0;i<12;i++)advance(g,keys('d'),cpu,i%2?keys('d'):keys());
  assert(f.x>x);assert.equal(f.mobility,null);
  const advanced=f.x;
  for(let i=0;i<14;i++)advance(g,keys('a'),cpu);
  assert(f.x<advanced);
  const planted=f.x;
  for(let i=0;i<12;i++)advance(g,keys('d','l'),cpu);
  assert.equal(f.block,true);assert.equal(f.shieldLift,9);assert.equal(f.x,planted);
  for(let i=0;i<10;i++)advance(g,keys(),cpu);
  assert.equal(f.shieldLift,0);
 }else{
  for(let i=0;i<700;i++){advance(g,keys(),()=>0);assert.equal(g.q.cast,null);assert.equal(g.q.attack,null);assert.equal(g.q.mobility,null);}
 }
}
console.log('Liria advances, retreats and plants her shield; player and CPU respect her limited moveset.');
