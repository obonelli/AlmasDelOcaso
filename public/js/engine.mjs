export const roster = [
 {name:'Itza', title:'Guardiana lunar', color:'#c6a4ff', speed:3.7, reach:116, power:10},
 {name:'David', title:'Sombra nocturna', color:'#77d9ff', speed:4.4, reach:98, power:9},
 {name:'María', title:'Llama del alba', color:'#ff987d', speed:3.4, reach:132, power:13}
];
export const controls=['a','d','s','arrowdown','arrowleft','arrowright','arrowup','w','j','k','l',' ','enter']
export const mobilityTiming={dash:15,roll:25};
const dashTapWindow=17, chordWindow=4;
export const attackTiming = {light: {active:11, duration:36}, kick: {active:17, duration:49}};
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
export function start(player,rival){
 const fighter=(id,x,face)=>({id,x,y:0,vy:0,face,hp:100,block:false,move:0,attack:null,age:0,stun:0,landing:0,walk:0,jumpHeld:false,punchHeld:false,kickHeld:false,guardHeld:false,parry:0,parried:0,dizzy:0,crouch:false,aim:'normal',mobility:null,mobilityLock:0,directionHeld:0,lastTap:{'-1':-100,1:-100},pendingAttack:null});
 return {p:fighter(player,275,1),q:fighter(rival,685,-1),ticks:0,aiReadyAt:65,flash:null,result:null,over:0,events:[]};
}
function strike(f,type){
 if(f.attack || f.stun || f.block || f.dizzy || f.mobility)return;
 f.attack=type;
 f.age=0;
 f.aim=f.down?(f.y || f.vy>0?'dive':'low'):'normal';
}
function beginMobility(f,kind,dir,opponent){
 const cross=kind==='roll'&&(opponent.x-f.x)*dir>0;
 const duration=cross?Math.max(mobilityTiming.roll,Math.ceil((Math.abs(opponent.x-f.x)+65)/16)):mobilityTiming[kind];
 f.mobility={kind,dir,age:0,forward:dir===f.face,cross,duration};
 f.block=false;f.parry=0;f.crouch=false;f.pendingAttack=null;
 f.lastTap[-1]=f.lastTap[1]=-100;
}
function act(f,opponent,keys,tick,canRoll=true){
 const guard=keys.has('l'), down=keys.has('s')||keys.has('arrowdown');
 const ready=!f.attack&&!f.stun&&!f.dizzy&&!f.mobility;
 f.block=guard&&ready&&!f.y;
 if(f.block&&!f.guardHeld)f.parry=6;
 if(!f.block)f.parry=0;
 f.guardHeld=guard;
 f.down=down;
 f.crouch=down&&!f.y&&!f.dizzy&&!f.mobility;
 const direction=Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft'));
 const directionTap=direction!==0&&direction!==f.directionHeld;
 f.directionHeld=direction;f.move=direction;
 const jump=keys.has(' ')||keys.has('arrowup')||keys.has('w'), freshJump=jump&&!f.jumpHeld;
 const punch=keys.has('j'),kick=keys.has('k'),punchTap=punch&&!f.punchHeld,kickTap=kick&&!f.kickHeld;
 f.jumpHeld=jump;f.punchHeld=punch;f.kickHeld=kick;
 if(f.stun||f.dizzy||f.mobility){f.pendingAttack=null;return;}
 const oppositePending=f.pendingAttack&&(punchTap&&f.pendingAttack.type==='kick'||kickTap&&f.pendingAttack.type==='light');
 if(canRoll&&ready&&!f.y&&!f.block&&!f.mobilityLock&&(punchTap&&kickTap||oppositePending&&punch&&kick)){
   beginMobility(f,'roll',direction||f.face,opponent);return;
 }
 if(directionTap){
   const doubleTap=tick-f.lastTap[direction]<=dashTapWindow;
   f.lastTap[direction]=tick;
   if(doubleTap&&ready&&!f.y&&!f.block&&!f.crouch&&!f.mobilityLock){
     beginMobility(f,'dash',direction,opponent);return;
   }
 }
 if(freshJump && ready && !f.block && f.y===0 && !f.crouch)f.vy=16;
 if(f.attack&&f.y&&down&&f.age<attackTiming[f.attack].active)f.aim='dive';
 const attack=kickTap?'kick':punchTap?'light':null;
 if(!canRoll){if(attack)strike(f,attack);return;}
 if(attack&&ready&&!f.block&&!f.pendingAttack)f.pendingAttack={type:attack,at:tick+chordWindow,down};
 if(f.pendingAttack&&f.y&&down)f.pendingAttack.down=true;
 if(f.pendingAttack&&tick>=f.pendingAttack.at){
   const pending=f.pendingAttack;
   f.pendingAttack=null;
   f.down=down||pending.down;
   strike(f,pending.type);
   f.down=down;
 }
}
function canHit(f,t){
 if(t.mobility?.kind==='roll'&&(t.mobility.cross||t.mobility.age>=3&&t.mobility.age<=20))return false;
 const reach=(t.x-f.x)*f.face, height=f.y-t.y;
 const maxReach=roster[f.id].reach+(f.attack==='kick'?43:0)-(f.aim==='low'?9:0);
 if(reach<=0||reach>=maxReach)return false;
 if(f.aim==='dive')return height>=-4&&height<=125;
 if(f.aim==='low')return Math.abs(height)<=34;
 return Math.abs(height)<(t.crouch?42:65);
}
export function advance(g, keys, random=Math.random){
 if(g.result){g.over++;return;}
 g.events.length=0;
 const {p,q}=g;
 const crossings=[];
 g.ticks++;
 act(p,q,keys,g.ticks);
 const gap=Math.abs(p.x-q.x);
 const ai=new Set();
 if(gap>roster[q.id].reach-6)ai.add(q.x<p.x?'d':'a');
 else if(p.attack && (g.ticks%70<14 || (p.age===attackTiming[p.attack].active-2 && g.ticks%7===0)))ai.add('l');
 else if(g.ticks>=g.aiReadyAt&&!q.attack&&!q.stun&&!q.dizzy){
   ai.add(random()<.35?'k':'j');
   g.aiReadyAt=g.ticks+62+Math.floor(random()*24);
 }
 if(gap<150 && g.ticks%90>70)ai.add('arrowdown');
 if(gap>105 && g.ticks%134===0 && random()<.5)ai.add(' ');
 act(q,p,ai,g.ticks,false);
 for(const [f,opponent] of [[p,q],[q,p]]){
   if(f.mobilityLock)f.mobilityLock--;
   if(f.mobility){
     const action=f.mobility;
     if(action.age===0)g.events.push(action.kind);
     const speed=action.kind==='roll'?(action.age<3?3:action.age<21?10.5:4):Math.max(2,11-action.age*.61);
     if(action.cross){
       const destination=clamp(opponent.x+action.dir*65,58,902);
       const remaining=action.duration-action.age;
       const distance=(destination-f.x)*action.dir;
       const step=distance>0?Math.max(3,distance/remaining):0;
       f.x=clamp(f.x+action.dir*Math.min(Math.max(0,distance),step),58,902);
     }else f.x=clamp(f.x+action.dir*speed,58,902);
     action.age++;
     if(action.age>=action.duration){
       if(action.cross)crossings.push({f,opponent,dir:action.dir});
       f.mobility=null;f.mobilityLock=action.kind==='roll'?18:8;
     }
   }else{
     f.x=clamp(f.x+f.move*roster[f.id].speed*(f.block?.25:f.attack?.28:f.y?1.08:1)*(f.dizzy||f.crouch?0:f.stun?.15:1),58,902);
   }
   const wasAirborne=f.y>0;
   if(!wasAirborne && f.vy>0)g.events.push('jump');
   f.y=Math.max(0,f.y+f.vy);f.vy=f.y>0?f.vy-.63:0;
   if(f.landing)f.landing--;
   if(wasAirborne && !f.y){f.landing=8;g.events.push('land');}
   if(f.move && !f.y && !f.attack && !f.block && !f.stun && !f.mobility)f.walk++;else f.walk=0;
   if(f.stun)f.stun--;
   
 }
 for(const {f,opponent,dir} of crossings){
   const gap=(f.x-opponent.x)*dir;
   if(gap<65){
     f.x=clamp(opponent.x+dir*65,58,902);
     opponent.x=clamp(f.x-dir*65,58,902);
   }
 }
 if(p.mobility?.kind!=='roll' && q.mobility?.kind!=='roll' && Math.abs(p.x-q.x)<65 && Math.abs(p.y-q.y)<108){const mid=clamp((p.x+q.x)/2,91,869);const sign=p.x<=q.x?1:-1;p.x=mid-32.5*sign;q.x=mid+32.5*sign;}
 if(!p.y&&!p.attack&&!p.mobility)p.face=p.x<q.x?1:-1;
 if(!q.y&&!q.attack&&!q.mobility)q.face=q.x<p.x?1:-1;
 if(g.flash && --g.flash.life<=0)g.flash=null;
 const hits=[];
 for(const [f,t] of [[p,q],[q,p]]){
   if(!f.attack)continue;
   const kick=f.attack==='kick';
   const timing=attackTiming[f.attack];
   f.age++;
   if(f.age===timing.active){
     if(canHit(f,t))hits.push({f,t,kick,parry:t.block&&t.parry>0});
     else g.events.push(kick?'kickAir':'punchAir');
   }
   if(f.age>=timing.duration)f.attack=null;
 }
 for(const {f,t,parry} of hits){
   if(!parry)continue;
   f.parried++;
   f.dizzy=f.parried===3?180:30;
   if(f.parried===3)f.parried=0;
   f.attack=null;f.pendingAttack=null;f.move=0;
   t.parry=0;
   g.events.push(f.dizzy===180?'dizzy':'parry');
   g.flash={x:t.x,y:t.y,life:22,color:'#9effea',parry:true};
 }
 for(const {f,t,kick,parry} of hits){
   if(parry||f.dizzy)continue;
   f.parried=0;
   const damage=roster[f.id].power+(kick?6:0);
   t.hp=Math.max(0,t.hp-(t.block?Math.ceil(damage*.23):damage));
   t.x=clamp(t.x+f.face*(t.block?7:kick?26:16),58,902);
   if(!t.block){t.stun=15;t.attack=null;t.pendingAttack=null;t.mobility=null;}
   g.events.push(t.block?'block':kick?'kick':'punch');
   g.flash={x:t.x-30*f.face,y:t.y,life:17,color:roster[f.id].color,block:t.block};
 }
 for(const f of [p,q]){
  if(f.parry)f.parry--;
  if(f.dizzy&&!hits.some(hit=>hit.f===f&&hit.parry))f.dizzy--;
 }
 if(!p.hp || !q.hp || g.ticks>=99*60)g.result=p.hp===q.hp?'Empate':p.hp>q.hp?'Victoria':'Derrota';
}
