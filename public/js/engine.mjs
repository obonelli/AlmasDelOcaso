export const roster = [
 {name:'Itza', heightCm:165, guardPixels:220, title:'Guardiana lunar', color:'#c6a4ff', speed:4.95, reach:116, power:6},
 {name:'David', heightCm:178, guardPixels:214, title:'Sombra nocturna', color:'#77d9ff', speed:5.8, reach:98, power:5},
 {name:'María', heightCm:161, guardPixels:221, title:'Llama del alba', color:'#ff987d', speed:4.55, reach:132, power:7},
 {name:'Liria', heightCm:168, guardPixels:224, title:'Guardiana de los lirios', color:'#a8d8ff', speed:3.1, reach:105, power:0}
];
// Grounded idle silhouettes are measured from sole to crown at native resolution.
export const fighterScale=id=>roster[id].heightCm*(220/165)/roster[id].guardPixels;
export const controls=['a','d','s','arrowdown','arrowleft','arrowright','arrowup','w','u','i','o','j','k','l',' ','enter']
export const mobilityTiming={dash:12,roll:20};
const dashTapWindow=18, rollBuffer=14;
const jumpImpulse=27.6, gravity=1.8;
export const attackTiming={
 light:{active:3,duration:18,bonus:0,kick:false},
 punchMedium:{active:5,duration:21,bonus:2,kick:false},
 punchHeavy:{active:8,duration:29,bonus:5,kick:false},
 kick:{active:5,duration:26,bonus:3,kick:true},
 kickMedium:{active:7,duration:28,bonus:5,kick:true},
 kickHeavy:{active:10,duration:35,bonus:8,kick:true}
};
const landingTicks=2;
const attackBufferTicks=7;
const attackButtons=[['k','kickHeavy'],['j','kickMedium'],['i','punchHeavy'],['u','punchMedium']];
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
export function createInputBuffer(){
 const held=new Set(),presses=new Set();
 return {
   press(key){if(!held.has(key))presses.add(key);held.add(key);},
   release(key){held.delete(key);},
   sample(){const input={held,pressed:new Set(presses)};presses.clear();return input;},
   clear(){held.clear();presses.clear();}
 };
}
export function start(player,rival){
 const fighter=(id,x,face)=>({id,x,y:0,vx:0,vy:0,face,shieldLift:0,hp:100,combo:0,comboUntil:-1,comboDisplay:0,comboHideAt:0,block:false,move:0,attack:null,age:0,stun:0,landing:0,jumpUntil:-1,walk:0,dashNext:null,running:false,jumpHeld:false,heldStrikes:new Set(),guardHeld:false,parry:0,parried:0,dizzy:0,crouch:false,aim:'normal',mobility:null,mobilityLock:0,directionHeld:0,lastTap:{'-1':-100,1:-100},cast:null,castReadyAt:0,downUntil:-1,shotUntil:-1,shotDir:0,sideTick:-100,punchTick:-100,grabHeld:false,push:0,grabAge:0,grabPose:null,rollHeld:false,nextAttackAt:0,rollQueued:-100,rollDirection:0,pendingAttack:null});
 return {p:fighter(player,275,1),q:fighter(rival,685,-1),round:1,wins:[0,0],roundResult:null,ticks:0,aiReadyAt:120,shots:[],grapple:null,wallImpact:null,flash:null,result:null,over:0,events:[]};
}
function strike(f,type){
 if((f.attack && f.age<attackTiming[f.attack].active) || f.stun || f.block || f.dizzy || f.mobility)return;
 f.attack=type;f.connected=false;
 f.age=0;
 const airborne=f.y>0||f.vy>0;
 f.aim=f.down?(airborne?'dive':'low'):airborne?'air':'normal';
}
function beginMobility(f,kind,dir,opponent){
 const cross=kind==='roll'&&(opponent.x-f.x)*dir>0;
 const duration=cross?Math.max(mobilityTiming.roll,Math.ceil((Math.abs(opponent.x-f.x)+65)/21)):mobilityTiming[kind];
 const forward=dir===Math.sign(opponent.x-f.x);
 f.mobility={kind,dir,age:0,forward,holdForward:kind==='dash'&&forward,cross,duration};
 f.running=false;f.dashNext=null;
 f.block=false;f.parry=0;f.crouch=false;f.pendingAttack=null;f.rollQueued=-100;f.vx=0;
 f.attack=null;
 f.lastTap[-1]=f.lastTap[1]=-100;
}
function horizontal(keys){
 if(!keys)return 0;
 let dir=0;
 for(const key of keys){
   if(key==='d'||key==='arrowright')dir=1;
   else if(key==='a'||key==='arrowleft')dir=-1;
 }
 return dir;
}
export const spells=[
 {windup:4,recovery:17,speed:7,damage:8,push:9,height:132,radius:18,cooldown:65},
 {windup:3,recovery:12,speed:14,damage:5,push:5,height:143,radius:8,cooldown:49},
 {windup:5,recovery:20,speed:9,damage:10,push:17,height:147,radius:19,cooldown:80}
];
function startCast(f,dir,tick){
 f.face=dir;f.move=0;f.vx=0;f.crouch=false;f.block=false;f.parry=0;
 f.pendingAttack=null;f.rollQueued=-1;f.downUntil=-1;
 f.cast={age:0,dir};f.castReadyAt=tick+spells[f.id].cooldown;
}
function advanceShots(g,hits){
 for(const shot of g.shots){
  const f=shot.player?g.p:g.q,t=shot.player?g.q:g.p,spell=spells[f.id];
  shot.age++;shot.x+=shot.dir*spell.speed;
  if(f.id===0)shot.y=spell.height*fighterScale(f.id)+20*Math.sin(shot.age*.10);
  const top=t.y+(t.crouch?164:roster[t.id].guardPixels)*fighterScale(t.id);
  if(Math.abs(t.x-shot.x)<=27*fighterScale(t.id)+spell.radius&&shot.y+spell.radius>=t.y&&shot.y-spell.radius<=top&&
     !g.grapple&&t.mobility?.kind!=='roll'){
   hits.push({f,t,shot,parry:t.block&&t.parry>0});shot.done=true;
  }
 }
 g.shots=g.shots.filter(s=>!s.done&&s.x>=0&&s.x<=960);
}
const motionWindow=20, punchWindow=18, chordGrace=3;
function plantedKick(f){
 return !f.y&&!f.vy&&Boolean(attackTiming[f.attack]?.kick);
}
function planted(f){return f.block||plantedKick(f);}
function act(f,opponent,keys,tick,canRoll=true,presses=null){
 if(f.id===3){
  f.block=keys.has('l')&&!f.stun&&!f.dizzy&&!f.y;
  f.shieldLift=clamp(f.shieldLift+(f.block?1:-1),0,9);
  f.move=f.block?0:horizontal(keys);
  return;
 }
 if(f.cast)return;
 const guard=keys.has('l'), down=keys.has('s')||keys.has('arrowdown');
 const jump=keys.has('arrowup')||keys.has('w');
 const jumpPressed=presses?(presses.has('arrowup')||presses.has('w')):jump&&!f.jumpHeld;
 if(canRoll&&f.attack&&!plantedKick(f)&&!f.y&&(jumpPressed||guard)){
   f.attack=null;f.pendingAttack=null;
 }
 const ready=(!f.attack||f.age>=attackTiming[f.attack].active)&&!f.stun&&!f.dizzy&&!f.mobility;
 const tapped=(key,repeated)=>presses?presses.has(key):keys.has(key)&&!repeated;
 const guardTap=tapped('l',f.guardHeld);
 f.block=(guard||guardTap)&&ready&&!plantedKick(f)&&!f.y;
 if(f.block&&guardTap&&canRoll)f.parry=6;
 if(!f.block)f.parry=0;
 f.guardHeld=guard;
 f.down=down;
 f.crouch=down&&!f.y&&!f.dizzy&&!f.mobility;
 const direction=horizontal(keys);
 const tapDirection=presses?horizontal(presses):(direction!==f.directionHeld?direction:0);
 const downInput=down||presses?.has('s')||presses?.has('arrowdown');
 if(downInput)f.downUntil=tick+motionWindow;
 const attack=attackButtons.find(([key])=>tapped(key,f.heldStrikes.has(key)))?.[1];
 for(const [key] of attackButtons){
  if(keys.has(key))f.heldStrikes.add(key);else f.heldStrikes.delete(key);
 }
 const punchTap=attack&&!attackTiming[attack].kick;
 if(punchTap)f.punchTick=tick;
 if(tapDirection){f.shotDir=tapDirection;f.sideTick=tick;}
 const chordDirection=tapDirection||direction||(tick-f.sideTick<=chordGrace?f.shotDir:0);
 if(tick<=f.downUntil&&chordDirection){
  f.shotDir=chordDirection;f.shotUntil=tick+punchWindow;
 }
 f.directionHeld=direction;f.move=tapDirection||direction;
 const earlyPunch=f.attack&&!attackTiming[f.attack].kick&&!f.connected&&f.age<attackTiming[f.attack].active;
 if(canRoll&&tick-f.punchTick<=chordGrace&&tick<=f.shotUntil&&tick>=f.castReadyAt&&
    (!f.attack||earlyPunch)&&!f.stun&&!f.dizzy&&!f.mobility&&!f.block&&!f.y){
  f.attack=null;f.shotUntil=-1;f.punchTick=-100;f.sideTick=-100;
  startCast(f,f.shotDir,tick);return;
 }
 f.jumpHeld=jump;
 if(canRoll){
   const rollTap=tapped(' ',f.rollHeld);
   f.rollHeld=keys.has(' ');
   if(rollTap){
     f.rollQueued=tick+rollBuffer;
     f.rollDirection=tapDirection||direction;
     f.pendingAttack=null;
   }
   if(f.rollQueued>=tick&&!plantedKick(f)&&!f.y&&!f.stun&&!f.dizzy&&!f.mobilityLock&&
    !f.mobility){
     beginMobility(f,'roll',f.rollDirection||direction||(opponent.x>=f.x?1:-1),opponent);return;
   }
 }
 if(f.stun||f.dizzy){f.dashNext=null;f.pendingAttack=null;return;}
 if(tapDirection&&!planted(f)&&!attackTiming[attack]?.kick&&(!f.mobility||f.mobility.kind==='dash')){
   if(tick-f.lastTap[tapDirection]<=dashTapWindow){
    f.dashNext={dir:tapDirection,until:tick+mobilityTiming.dash};
   }
   f.lastTap[tapDirection]=tick;
 }
 if(f.mobility){f.pendingAttack=null;return;}
 if(f.dashNext&&(tick>f.dashNext.until||f.block||f.crouch||plantedKick(f)))f.dashNext=null;
 if(f.dashNext&&ready&&!f.y&&f.landing<=1&&!f.mobilityLock){
   beginMobility(f,'dash',f.dashNext.dir,opponent);return;
 }
 // A held W with a direction repeats on landing; a solo jump stays edge-triggered.
 if(jumpPressed&&f.landing)f.jumpUntil=tick+landingTicks;
 const repeatingJump=keys.has('w')&&direction!==0;
 if((jumpPressed||repeatingJump||tick<=f.jumpUntil)&&f.landing<=1&&!plantedKick(f)&&ready&&!f.block&&!f.y&&!f.crouch){
   f.jumpUntil=-1;
   f.attack=null;f.vy=jumpImpulse;f.landing=0;
 }
 if(f.attack&&f.y&&down&&f.age<attackTiming[f.attack].active)f.aim='dive';
 if(f.rollQueued>=tick)return;
 if(f.block)f.pendingAttack=null;
 if(attack&&!f.block&&tick>=f.nextAttackAt-attackBufferTicks){
   f.pendingAttack={type:attack,down};
 }
 if(f.pendingAttack&&tick>=f.nextAttackAt&&ready&&!f.block){
   const pending=f.pendingAttack;
   f.pendingAttack=null;
   f.down=down||pending.down;
   strike(f,pending.type);
   f.nextAttackAt=tick+attackTiming[pending.type].duration;
   f.down=down;
 }

}
// Contact points on the extended sprites, in arena pixels from the feet [forward, up].
const contactPoints={
 normal:{punchMedium:[[109, 167], [102, 161], [100, 153]],punchHeavy:[[140, 151], [121, 150], [107, 138]],kickMedium:[[147, 136], [153, 127], [154, 133]],kickHeavy:[[148, 195], [149, 206], [157, 191]],light:[[120,166],[100,158],[112,150]],kick:[[120,143],[120,139],[120,134]]},
 air:{punchHeavy:[[95, 112], [101, 112], [101, 105]],kickHeavy:[[150, 75], [158, 83], [163, 66]]},
 low:{punchHeavy:[[125, 97], [133, 104], [109, 95]],kickHeavy:[[145, 13], [188, 26], [162, 24]],light:[[102,16],[103,16],[95,20]],kick:[[111,16],[111,16],[111,20]]},
 dive:{light:[[97,41],[101,40],[84,39]],kick:[[110,11],[109,34],[97,12]]}
};
function nativeContactPoint(f){
 const heavy=f.attack==='punchHeavy'||f.attack==='kickHeavy';
 if(f.aim==='dive'&&heavy){
  const [x,y]=contactPoints.air[f.attack][f.id],angle=.46;
  return [x*Math.cos(angle)+(y-68)*Math.sin(angle),68+(y-68)*Math.cos(angle)-x*Math.sin(angle)];
 }
 const points=contactPoints[f.aim];
 const family=attackTiming[f.attack].kick?'kick':'light';
 return (points[f.attack]??points[family]??contactPoints.normal[f.attack])[f.id];
}
export function contactPoint(f){return nativeContactPoint(f).map(value=>value*fighterScale(f.id));}
function canHit(f,t){
 if(t.mobility?.kind==='roll'&&(t.mobility.cross||t.mobility.age>=3&&t.mobility.age<t.mobility.duration-3))return false;
 const kick=attackTiming[f.attack].kick;
 const [forward,up]=contactPoint(f);
 const reach=(t.x-f.x)*f.face;
 const tip=forward+(kick?(plantedKick(f)?0:20):15);
 const h=f.y+up-t.y;
 const top=(t.crouch?[194,177,202][t.id]:roster[t.id].guardPixels)*fighterScale(t.id);
 const radius=kick?18:f.attack==='punchHeavy'?22:12;
 const halfWidth=(h>top-44?24:36)*fighterScale(t.id);
 return reach>=0&&reach-halfWidth<=tip&&h+radius>=0&&h-radius<=top;
}
function grabInput(f,target,keys,pressed,tick){
 if(f.id===3)return null;
 const held=keys.has('o'),tap=pressed?pressed.has('o'):held&&!f.grabHeld;
 f.grabHeld=held;
 if(tap&&!f.cast&&!f.grabAge&&!f.attack&&!f.mobility&&!f.stun&&!f.dizzy&&!f.y&&tick>=f.nextAttackAt){
  f.grabAge=1;f.move=0;f.vx=0;f.block=false;f.parry=0;f.crouch=false;f.pendingAttack=null;f.rollQueued=-1;
 }
 if(!f.grabAge)return null;
 f.grabPose=f.grabAge<4?'signature0':'grabReach';
 const distance=(target.x-f.x)*f.face;
 if(f.grabAge===5&&distance>0&&distance<=94&&!target.y&&!target.mobility){
  const dir=horizontal(pressed)||horizontal(keys)||f.face;
  for(const fighter of [f,target]){
   fighter.cast=null;fighter.downUntil=-1;fighter.shotUntil=-1;fighter.running=false;fighter.dashNext=null;fighter.push=0;fighter.grabAge=0;fighter.attack=null;fighter.pendingAttack=null;fighter.combo=0;
   fighter.block=false;fighter.parry=0;fighter.vx=0;fighter.move=0;fighter.crouch=false;
   fighter.grabPose=null;fighter.dizzy=0;fighter.stun=0;fighter.rollQueued=-1;
  }
  f.parried=0;
  return {fromPlayer:false,dir,age:0,origin:target.x,startFace:f.face};
 }
 if(++f.grabAge>16){f.grabAge=0;f.grabPose=null;}
 return null;
}
const throwStyles=[
 {hold:22,flight:33,lift:124,arc:136,range:344,step:4}, // Itza lifts the target before the crescent toss.
 {hold:16,flight:24,lift:88,arc:90,range:404,step:28},  // David pivots underneath the target.
 {hold:14,flight:20,lift:34,arc:50,range:470,step:55}   // María drives through with her shoulder.
];
function wallHit(g,dir,height){
 g.wallImpact={dir,height,tick:g.ticks};
 g.events.push('glass');
}
function strikeWall(g,attacker,target,dir){
 wallHit(g,dir,target.y+100);
 if(!attacker.wallCancelUsed){
  attacker.nextAttackAt=Math.min(attacker.nextAttackAt,g.ticks+7);
  attacker.wallCancelUsed=true;
 }
}
function animateGrab(g){
 const a=g.grapple,f=a.fromPlayer?g.p:g.q,t=a.fromPlayer?g.q:g.p;
 const style=throwStyles[f.id],age=++a.age,dir=a.dir;
 if(age===1)a.anchor=f.x;
 if(age<=style.hold){
  const u=age/style.hold,turn=u*u*(3-2*u);
  f.x=clamp(a.anchor+dir*style.step*turn,58,902);
  const pivot=f.id===1?Math.sin(Math.PI*u)*56*a.startFace:0;
  t.x=clamp(a.origin+(f.x+dir*48-a.origin)*turn-pivot,58,902);
  t.y=style.lift*(f.id===2?u*u:Math.sin(u*Math.PI/2));
  f.face=u<.45?a.startFace:dir;
  f.grabPose='signature'+Math.min(3,Math.floor(u*4));
  t.face=-a.startFace;t.grabPose=u<.28?'hurt':'thrown';
  if(age===style.hold){
   a.release=t.x;f.combo=1;f.wallCancelUsed=false;f.comboUntil=g.ticks+style.flight+30;g.events.push('kickAir');
  }
 }else{
  const elapsed=age-style.hold,u=Math.min(1,elapsed/style.flight);
  const dest=a.release+dir*style.range*(1-(1-u)**1.35);
  t.y=style.lift*(1-u)+4*style.arc*u*(1-u);
  if(!a.hitWall&&(dest<=58||dest>=902)){
   a.hitWall=age;a.wallHeight=t.y;wallHit(g,dir,t.y+72);
  }
  if(a.hitWall)t.y=Math.min(t.y,Math.max(0,a.wallHeight-9*(age-a.hitWall)));
  const bounce=a.hitWall?50*Math.sin(Math.min(1,(age-a.hitWall)/23)*Math.PI):0;
  t.x=clamp(dest,58,902)-dir*bounce;
  if(t.y===0&&!a.landedAt)a.landedAt=age;
  const groundedFor=a.landedAt?age-a.landedAt:-1;
  t.face=-dir;t.grabPose=groundedFor<0?'thrown':groundedFor<9?'knockdown':'land';
  f.grabPose=elapsed<=3?'signature4':null;
  if(groundedFor===0){
   t.hp=Math.max(0,t.hp-9);g.events.push('land');
   g.flash={x:t.x,y:0,life:10,color:roster[f.id].color,low:true};
  }
  if(groundedFor>=15){
   if(a.hitWall)t.stun=10;
   t.grabPose=null;g.grapple=null;
  }
 }
}
export function advance(g, keys, random=Math.random, presses=null){
 if(g.result||g.roundResult){g.over++;return;}
 g.events.length=0;
 const {p,q}=g;
 const crossings=[];
 g.ticks++;

 const gap=Math.abs(p.x-q.x);
 const ai=new Set();
 const rhythm=g.ticks%150;
 // The sparring rival has long, predictable pauses for trying new moves.
 if(q.id===3){
  const toward=q.x<p.x?'d':'a',away=toward==='a'?'d':'a';
  if(gap>130)ai.add(toward);
  else if(p.attack||p.cast||rhythm<90)ai.add('l');
  else if(gap<107)ai.add(away);
 }else if(gap>roster[q.id].reach-12){
   if(rhythm<103)ai.add(q.x<p.x?'d':'a');
 }else if(g.ticks>=g.aiReadyAt&&!q.attack&&!q.stun&&!q.dizzy){
   const choice=random();
   ai.add(gap<=90&&choice<.06?'o':choice<.16?'k':choice<.32?'j':choice<.48?'i':'u');
   g.aiReadyAt=g.ticks+112+Math.floor(random()*44);
 }else if(rhythm>=95&&rhythm<111){
   ai.add('l');
   if(g.ticks%300>=150)ai.add('arrowdown');
 }
 if(!g.grapple){
  const playerGrab=grabInput(p,q,keys,presses,g.ticks);
  const cpuGrab=playerGrab?null:grabInput(q,p,ai,null,g.ticks);
  if(playerGrab||cpuGrab){
   g.grapple=playerGrab||cpuGrab;g.grapple.fromPlayer=Boolean(playerGrab);g.events.push('block');
  }
 }
 let thrown=null;
 if(g.grapple){
  const grab=g.grapple,owner=grab.fromPlayer?p:q;
  p.grabHeld=keys.has('o');
  animateGrab(g);
  if(g.grapple){
   const released=grab.age-throwStyles[owner.id].hold;
   if(released<4&&!grab.hitWall){
    if(released>=0&&grab.fromPlayer){
     const taps=presses??keys;
     const button=attackButtons.find(([key])=>taps.has(key));
     if(button)grab.buffered=button[0];
    }
    if(g.flash&&--g.flash.life<=0)g.flash=null;
    return;
   }
   if(grab.buffered){
    presses=new Set(presses??keys);presses.add(grab.buffered);grab.buffered=null;
   }
   thrown=grab.fromPlayer?q:p;
  }
 }
 if(!p.grabAge&&p!==thrown)act(p,q,keys,g.ticks,true,presses);
 if(q.id!==3&&!g.grapple&&!q.cast&&!q.attack&&!q.mobility&&!q.stun&&!q.dizzy&&!q.y&&gap>310&&g.ticks>=q.aiReadyAt&&g.ticks%180===0&&random()<.18){
  startCast(q,p.x>q.x?1:-1,g.ticks);g.aiReadyAt=g.ticks+150;
 }
 if(!q.grabAge&&q!==thrown)act(q,p,ai,g.ticks,false);
 for(const [f,opponent] of [[p,q],[q,p]]){
   if(f===thrown)continue;
   const direction=horizontal(f===p?keys:ai);
   const forward=direction!==0&&direction===Math.sign(opponent.x-f.x);
   if(!forward||f.y||f.vy||f.attack||f.block||f.crouch||f.mobility||f.stun||f.dizzy||f.grabAge||f.cast)f.running=false;
   if(f.cast){
    const cast=f.cast,spell=spells[f.id];cast.age++;f.face=cast.dir;
    if(cast.age===spell.windup){
     g.shots.push({player:f===p,id:f.id,dir:cast.dir,x:f.x+cast.dir*(f.id===2?88:54)*fighterScale(f.id),y:spell.height*fighterScale(f.id),age:0});
     g.events.push(['moonShot','shadowShot','fireShot'][f.id]);
    }
    if(cast.age>=spell.windup+spell.recovery)f.cast=null;
   }
   if(f.mobilityLock)f.mobilityLock--;
   if(f.mobility){
     const action=f.mobility;
     if(direction!==action.dir||!forward)action.holdForward=false;
     if(action.age===0)g.events.push(action.kind);
     const speed=action.kind==='roll'?(action.age<2?7:action.age<action.duration-4?14:6):Math.max(5,18.5-action.age*.95)*(action.forward?1:1.25);
     if(action.cross){
       const destination=clamp(opponent.x+action.dir*65,58,902);
       const remaining=action.duration-action.age;
       const distance=(destination-f.x)*action.dir;
       const step=distance>0?Math.max(5,distance/remaining):0;
       f.x=clamp(f.x+action.dir*Math.min(Math.max(0,distance),step),58,902);
     }else f.x=clamp(f.x+action.dir*speed,58,902);
     action.age++;
     if(action.age>=action.duration){
       if(action.cross)crossings.push({f,opponent,dir:action.dir});
       f.mobility=null;f.mobilityLock=action.kind==='roll'?10:0;
       f.running=action.holdForward;
     }
   }else{
     const grounded=!f.y&&!f.vy;
     const target=f.move*roster[f.id].speed*(f===q?.65:1)*(f.attack?.88:!grounded?1.85:f.running?1.72:1);
     if(planted(f)||f.landing>1||f.dizzy||f.crouch||f.stun)f.vx=0;
     else{
       f.vx+=(target-f.vx)*(grounded?.72:.54);
       if(Math.abs(f.vx)<.08)f.vx=0;
     }
     if(f.push){
      const next=f.x+f.push;
      f.x=clamp(next,58,902);
      if(next<=58||next>=902){strikeWall(g,opponent,f,Math.sign(f.push));f.push=0;}
      else{f.push*=.76;if(Math.abs(f.push)<.7)f.push=0;}
     }
     f.x=clamp(f.x+f.vx,58,902);
   }
   const wasAirborne=f.y>0;
   if(!wasAirborne && f.vy>0)g.events.push('jump');
   f.y=Math.max(0,f.y+f.vy);f.vy=f.y>0?f.vy-gravity:0;
   if(f.landing)f.landing--;
   if(wasAirborne && !f.y){f.landing=landingTicks;g.events.push('land');}
   if(Math.abs(f.vx)>.5 && !f.y && !f.attack && !f.block && !f.stun && !f.mobility)f.walk+=Math.abs(f.vx)/roster[f.id].speed;else f.walk=0;
   if(f.stun)f.stun--;
   
 }
 for(const {f,opponent,dir} of crossings){
   const gap=(f.x-opponent.x)*dir;
   if(gap<65){
     f.x=clamp(opponent.x+dir*65,58,902);
     opponent.x=clamp(f.x-dir*65,58,902);
   }
 }
 if(p.mobility?.kind!=='roll'&&q.mobility?.kind!=='roll'&&Math.abs(p.x-q.x)<65&&Math.abs(p.y-q.y)<108){
  const sign=p.x<=q.x?1:-1;
  const center=planted(p)?p.x+32.5*sign:planted(q)?q.x-32.5*sign:(p.x+q.x)/2;
  const mid=clamp(center,90.5,869.5);
  p.x=mid-32.5*sign;q.x=mid+32.5*sign;
 }
 if(!p.cast&&!p.grabAge&&!p.y&&!p.attack&&!p.mobility)p.face=p.x<q.x?1:-1;
 if(!q.cast&&!q.grabAge&&!q.y&&!q.attack&&!q.mobility)q.face=q.x<p.x?1:-1;
 if(g.flash && --g.flash.life<=0)g.flash=null;
 const hits=[];
 advanceShots(g,hits);
 for(const [f,t] of [[p,q],[q,p]]){
   if(!f.attack)continue;
   const kick=attackTiming[f.attack].kick;
   const timing=attackTiming[f.attack];
   f.age++;
   if(!f.connected&&f.age>=timing.active&&f.age<timing.active+5){
     if(canHit(f,t)){f.connected=true;hits.push({f,t,kick,heavy:f.attack.endsWith('Heavy'),bonus:timing.bonus,parry:t.block&&t.parry>0});}
     else if(f.age===timing.active){
      const [reach,height]=contactPoint(f);
      const edgeDistance=f.face===1?960-f.x:f.x;
      if(edgeDistance<=reach+(kick?(plantedKick(f)?0:20):15)){
       wallHit(g,f.face,f.y+height);f.connected=true;
      }else g.events.push(kick?'kickAir':'punchAir');
     }
   }
   if(f.age>=timing.duration)f.attack=null;
 }
 for(const {f,t,parry} of hits){
   if(!parry)continue;
   f.combo=0;
   f.parried++;
   f.dizzy=f.parried===3?180:60;
   if(f.parried===3)f.parried=0;
   f.cast=null;f.attack=null;f.pendingAttack=null;f.move=0;
   t.parry=0;
   g.events.push(f.dizzy===180?'dizzy':'parry');
   g.flash={x:t.x,y:t.y,life:22,color:'#9effea',parry:true,low:t.crouch};
 }
 for(const {f,t,kick,heavy,bonus,parry,shot} of hits){
   if(parry||(!shot&&f.dizzy))continue;
   f.parried=0;
   const dir=shot?shot.dir:Math.sign(t.x-f.x)||f.face;
   let damage=shot?spells[f.id].damage:roster[f.id].power+bonus;
   if(t===thrown&&g.grapple){
    const grab=g.grapple;
    // Pay the throw damage once if a follow-up interrupts the landing.
    if(!grab.landedAt)damage+=9;
    t.vy=t.y>0?4:0;t.grabPose=null;g.grapple=null;
   }
   if(t.block){
    f.combo=0;
   }else{
    f.combo=(g.ticks<=f.comboUntil?f.combo:0)+1;
    if(f.combo===1)f.wallCancelUsed=false;
    f.comboUntil=g.ticks+45;
    t.combo=0;
    if(f.combo>=2){
     f.comboDisplay=f.combo;
     f.comboHideAt=g.ticks+75;
    }
   }
   t.hp=Math.max(0,t.hp-(t.block?Math.ceil(damage*.23):damage));
   if(t.block)t.x=clamp(t.x+dir*7,58,902);
   else{
    const recoil=(kick?12:7)+(heavy?5:0);
    t.push=dir*(shot?spells[f.id].push:(kick?15:9)+(heavy?3:0));
    if(t.x+dir*recoil<=58||t.x+dir*recoil>=902){
     strikeWall(g,f,t,dir);t.push=0;
    }
    t.x=clamp(t.x+dir*recoil,58,902);
   }
   if(!t.block){t.running=false;t.dashNext=null;t.cast=null;t.downUntil=-1;t.shotUntil=-1;t.grabAge=0;t.grabPose=null;t.stun=f===q?10:15;t.attack=null;t.pendingAttack=null;t.mobility=null;}
   g.events.push(t.block?'block':kick?'kick':'punch');
   g.flash={x:t.x-30*f.face,y:t.y,life:17,color:roster[f.id].color,block:t.block,low:t.crouch||f.aim==='low'};
 }
 for(const f of [p,q]){
  if(f.parry)f.parry--;
  if(f.dizzy&&!hits.some(hit=>hit.f===f&&hit.parry))f.dizzy--;
 }
 checkRound(g);
}
function checkRound(g){
 const {p,q}=g;
 if(!p.hp||!q.hp||g.ticks>=99*60){
  g.roundResult=p.hp===q.hp?'Empate':p.hp>q.hp?'Victoria':'Derrota';
  if(p.hp!==q.hp){
   const winner=p.hp>q.hp?0:1;
   if(++g.wins[winner]===2)g.result=g.roundResult;
  }
 }
}
export function nextRound(g){
 if(!g.roundResult||g.result)return;
 const {wins}=g;
 Object.assign(g,start(g.p.id,g.q.id),{wins,round:1+wins[0]+wins[1]});
}
