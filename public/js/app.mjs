import {liriaFrame} from './liria.mjs';
import {chooseBattleFighter,playSound} from './audio.mjs';
const {useEffect,useRef,useState}=React;
import {roster,fighterScale,start,advance,nextRound,controls,attackTiming,contactPoint,spells,createInputBuffer} from './engine.mjs';
const h=React.createElement;
const names=['itza','davidad','maria','liria'];
const fighterArt=(name,pose='portrait')=>new URL('../assets/fighters/'+name+'/'+pose+'.webp',import.meta.url).href;
const propArt=name=>new URL('../assets/props/'+name+'.webp',import.meta.url).href;
const paths=names.map(name=>fighterArt(name));
function loadArt(src,priority='auto'){
 const image=new Image();
 image.fetchPriority=priority;
 image.src=src;
 return image;
}
const menuIdle=['menuRest','menuBreathe0','menuBreathe1','menuBlink','menuLead','menuFlow0','menuFlow1','menuFlow2','menuFlow3'];
const menuPreviews=names.map(name=>framesForMenu(name));
function framesForMenu(name){
 if(name==='liria')return Object.fromEntries(['portrait','motion','selectFace'].map(p=>[p,loadArt(fighterArt(name,p))]));
 return Object.fromEntries([...menuIdle,'menuReady','menuReadyCycle','selectFace'].map(pose=>[pose,loadArt(fighterArt(name,pose),'high')]));
}
const portraits=paths.map(src=>loadArt(src));
const frames=(prefix,count)=>Array.from({length:count},(_,i)=>prefix+i);
const runSequence=frames('run',12).flatMap((pose,i)=>[pose,'runBetween'+i]);
const rollSequence=['roll0','rollFlow0','rollFlow1','rollFlow2','rollFlow3','roll2'];
const poses=['crouchInhale','lowGuardInhale','blockInhale','guard','windup','hurt','jump','land','block','intro','lowPunch','lowKick','divePunch','diveKick','dizzy0','dizzy1','crouch','lowGuard',
 ...frames('walkFlow',8),...runSequence,...frames('airFlow',4),...['punchMedium','punchHeavy','kickMedium','kickHeavy','airPunchHeavy','airKickHeavy','lowPunchHeavy','lowKickHeavy'].flatMap(name=>frames(name,4)),...frames('punchFlow',4),...frames('kickFlow',4),...rollSequence,
 ...frames('signature',5),'grabReach','thrown','knockdown',...frames('dashForward',3),...frames('dashBack',3)];
const sprites=names.slice(0,3).map(n=>Object.fromEntries(poses.map(p=>[p,loadArt(fighterArt(n,p),'low')])));
const combatFrames=names.slice(0,3).map(n=>frames('combat0_',8).map(pose=>loadArt(fighterArt(n,pose),'low')));
const motorcycle=loadArt(propArt('moto'));
const mounted=loadArt(propArt('mounted'));
const ground=454;
const introLength=320;
const defaultMenuTrack=new URL('../assets/menu.mp3',import.meta.url).href;
const itzaMenuTrack=new URL('../assets/itza.mp3',import.meta.url).href;
const davidMenuTrack=new URL('../assets/david.mp3',import.meta.url).href;
const itzaLista=new URL('../assets/voices/itza/espero_lista.mp3',import.meta.url).href;
const itzaListo=new URL('../assets/voices/itza/espero_listo.mp3',import.meta.url).href;
const menuVolume=.30, speakingVolume=.13;
const fighterTracks=[itzaMenuTrack,davidMenuTrack,defaultMenuTrack,defaultMenuTrack];
const itzaIntroDavid=new URL('../assets/voices/itza/intro_david.mp3',import.meta.url).href;
const itzaDavidCommentary=new URL('../assets/voices/commentary/itza_david.mp3',import.meta.url).href;
function itzaFacesDavid(match){
 return (match.p.id===0&&match.q.id===1)||(match.p.id===1&&match.q.id===0);
}
function introLine(match,id){
 return id===0&&itzaFacesDavid(match)?'La luna te mostrará el camino…':fighterLines[id];
}
const fighterLines=['A ver si alcanzas a la luna.', 'Cuando quieras.', '¡Vamos, que ya calenté!','Mi escudo está contigo.'];
const rivalCue=185,roundCue=255,fightCue=290;
const valid=art=>art?.complete&&art.naturalWidth;
function shade(ctx,x,y,w,alpha){
 ctx.save();ctx.translate(x,y);ctx.scale(1,.23);
 const shadow=ctx.createRadialGradient(0,0,1,0,0,w);
 shadow.addColorStop(0,'rgba(7,4,14,'+alpha+')');shadow.addColorStop(1,'#07040e00');
 ctx.fillStyle=shadow;ctx.fillRect(-w,-w,w*2,w*2);ctx.restore();
}
function idleFrame(tick,id){
 const t=(tick+id*31)%192;
 if(t>=139&&t<146)return 2;
 const breath=t%96;
 return breath<17?0:breath<28?6:breath<40?7:breath<57?1:breath<69?7:breath<80?6:0;
}
function paint(ctx,id,pose,x,y,face,tick=null){
 if(id===3){
  let mode='Idle',time=0;
  if(pose==='Advance'||pose==='Retreat'||pose==='Block'){mode=pose;time=tick??0;}
  else if(pose.startsWith('walkFlow')){mode='Advance';time=Number(pose.slice(8))*4;}
  const live=liriaFrame(mode,time),atlas=menuPreviews[3].motion;
  ctx.save();ctx.translate(x,y);ctx.scale(face,1);
  if(live)ctx.drawImage(live,-120,-233,240,240);
  else if(valid(atlas)){
   const i=mode==='Advance'?Math.floor(time/39.6*16)%16:mode==='Retreat'?16+Math.floor(time/46.8*16)%16:mode==='Block'?32+Math.round(time*7):0;
   ctx.drawImage(atlas,i%8*240,Math.floor(i/8)*240,240,240,-120,-234,240,240);
  }else if(valid(portraits[3]))ctx.drawImage(portraits[3],-120,-240,240,240);
  ctx.restore();return;
 }
 const index=pose==='guard'&&tick!==null?idleFrame(tick,id):pose.startsWith('cast')?3+Number(pose.slice(4)):null;
 const special=index===null?null:combatFrames[id][index];
 const inhale=tick!==null&&['crouch','block','lowGuard'].includes(pose)&&((tick+id*31)%96)>=29&&((tick+id*31)%96)<65;
 const poseName=inhale&&valid(sprites[id][pose+'Inhale'])?pose+'Inhale':pose;
 const regular=sprites[id][poseName]??sprites[id].guard;
 const frame=valid(special)?special:valid(regular)?regular:portraits[id];
 if(!valid(frame))return;
 ctx.save();ctx.translate(x,y);ctx.scale(face*fighterScale(id),fighterScale(id));
 ctx.drawImage(frame,-frame.width/2,-240,frame.width,240);
 ctx.restore();
}
function bike(ctx,x,face,riding=false){
 const art=riding&&valid(mounted)?mounted:motorcycle;
 if(!valid(art))return;
 const w=205,h=w*art.height/art.width;
 shade(ctx,x,ground+1,100,.75);
 ctx.save();ctx.translate(x,ground);ctx.scale(-face,1);ctx.drawImage(art,-w/2,-h,w,h);ctx.restore();
}
function introDraw(ctx,g,t){
 for(const [i,f] of [g.p,g.q].entries()){
  const side=i===0?-1:1, start=f.x+side*(f.id===1?510:370);
  const progress=Math.min(1,t/(f.id===1?74:88)), smooth=1-(1-progress)**2;
  const x=start+(f.x-start)*smooth;
  let y=ground, pose=progress<1?'walkFlow'+Math.floor(t/5)%8:'guard';
  if(f.id===1&&t<130){
   if(t<74){bike(ctx,x,f.face,true);if(valid(mounted))continue;y-=65;pose='land';}
   else bike(ctx,x+side*(t-74)*1.55,f.face);
   if(t>=74&&t<106){y-=65*(1-(t-74)/32)**2;pose='jump';}
   else if(t>=106&&t<114)pose='land';
  }else if(f.id===2&&t>=65&&t<97){
   const hop=(t-65)/32;y-=Math.sin(hop*Math.PI)*43;pose='jump';
  }else if(f.id===2&&t>=97&&t<105)pose='land';
  if((i===0&&t>=120&&t<182)||(i===1&&t>=rivalCue&&t<241))pose='intro';
  shade(ctx,x,ground+1,49,.76-(ground-y)*.004);
  paint(ctx,f.id,pose,x,y,f.face,pose==='guard'||pose==='intro'?t:null);
 }
}
function airbornePose(f){
 if(f.vy>17)return 'airFlow0';
 if(f.vy>6)return 'airFlow1';
 if(f.vy>=-6)return 'airFlow2';
 return 'airFlow3';
}
function attackSprite(f){
 const {active,duration}=attackTiming[f.attack];
 const after=f.age-active;
 const heavy=f.attack==='punchHeavy'||f.attack==='kickHeavy';
 if(f.aim==='normal'||f.aim==='air'||heavy){
   let prefix=f.attack;
   if(heavy&&f.aim!=='normal'){
    prefix=(f.aim==='low'?'low':'air')+(f.attack==='punchHeavy'?'PunchHeavy':'KickHeavy');
   }
   if(after<0)return prefix+(f.age<active*.53?0:1);
   if(after<5)return prefix+2;
   if(after<Math.min(13,duration-active-4))return prefix+3;
   return f.y?airbornePose(f):'guard';
 }
 if(after<0)return f.y?airbornePose(f):f.aim==='low'?'crouch':'windup';
 if(after<8)return f.aim+(attackTiming[f.attack]?.kick?'Kick':'Punch');
 return f.y?airbornePose(f):f.crouch?'crouch':'guard';
}
function drawGlass(ctx,g){
 const hit=g.wallImpact;
 if(!hit)return;
 const age=g.ticks-hit.tick;
 if(age>=37)return;
 const spread=Math.min(1,(age+1)/5);
 ctx.save();ctx.translate(hit.dir>0?956:4,ground-hit.height);ctx.scale(-hit.dir,1);
 ctx.globalAlpha=Math.min(1,(37-age)/16);
 const glow=ctx.createRadialGradient(0,0,0,0,0,91);
 glow.addColorStop(0,'#e9fbffbb');glow.addColorStop(.26,'#6af1ff44');glow.addColorStop(1,'#7460ff00');
 ctx.fillStyle=glow;ctx.fillRect(-92,-92,184,184);
 let prev=null;
 for(let i=0;i<10;i++){
  const angle=-1.53+i*.34+.06*Math.sin(hit.tick+i);
  const dx=Math.cos(angle),dy=Math.sin(angle),r=spread*(58+34*Math.sin(i*2.4+1)**2);
  const mid=[dx*r*.53,dy*r*.53+4*Math.cos(i)];
  ctx.strokeStyle=i%3?'#c5faff':'#c7aeff';ctx.lineWidth=i%3?1.2:2.1;
  ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(dx*r*.22,dy*r*.22);ctx.lineTo(...mid);ctx.lineTo(dx*r,dy*r);ctx.stroke();
  if(prev&&i%3!==0){ctx.beginPath();ctx.moveTo(...prev);ctx.lineTo(...mid);ctx.stroke();}
  prev=mid;
  const t=age/36;
  ctx.save();ctx.translate(dx*(12+t*94),dy*(12+t*85)+48*t*t);
  ctx.rotate(angle+t*(i%2?3:-4));ctx.fillStyle=i%2?'#aff9ffbb':'#c299ef99';
  ctx.beginPath();ctx.moveTo(0,-3);ctx.lineTo(9+i%4,0);ctx.lineTo(-2,4);ctx.closePath();ctx.fill();ctx.restore();
 }
 ctx.restore();
}
function drawShot(ctx,shot){
 const tint=['#d9a3ff','#66e9ff','#ff792c'][shot.id];
 ctx.save();ctx.translate(shot.x,ground-shot.y);ctx.scale(shot.dir,1);
 ctx.shadowColor=tint;ctx.shadowBlur=11;ctx.fillStyle=tint;
 if(shot.id===0){
  ctx.rotate(shot.age*.12);
  ctx.beginPath();ctx.arc(0,0,17,-1.3,1.3+Math.PI);ctx.quadraticCurveTo(12,1,17*Math.cos(-1.3),17*Math.sin(-1.3));ctx.fill();
 }else if(shot.id===1){
  ctx.beginPath();ctx.moveTo(-36,0);ctx.lineTo(0,-6);ctx.lineTo(15,0);ctx.lineTo(-2,5);ctx.closePath();ctx.fill();
  ctx.fillStyle='#dcffff';ctx.fillRect(-17,-1,25,2);
 }else{
  const flicker=Math.sin(shot.age*.7)*4;
  ctx.beginPath();ctx.moveTo(-27,-13+flicker);ctx.quadraticCurveTo(-9,-7,-12,-20);
  ctx.bezierCurveTo(17,-14,27,7,7,14);ctx.quadraticCurveTo(-8,18,-35,4);ctx.lineTo(-15,2);ctx.fill();
  ctx.fillStyle='#ffe497';ctx.beginPath();ctx.ellipse(4,3,9,6,0,0,Math.PI*2);ctx.fill();
 }
 ctx.restore();
}
const stageArt=loadArt(new URL('../assets/arenas/stage.webp',import.meta.url).href);
const cameraStates=new WeakMap();
function combatCamera(g,intro,now){
 const prev=cameraStates.get(g)??{zoom:1,center:480,time:now-16};
 const dt=Math.min(100,Math.max(0,now-prev.time));
 const follow=1-Math.exp(-dt/150);
 const left=Math.min(g.p.x,g.q.x),right=Math.max(g.p.x,g.q.x);
 const top=Math.max(...[g.p,g.q].map(f=>f.y+roster[f.id].heightCm*220/165));
 const active=intro>=introLength;
 const safeZoom=Math.min(960/(right-left+200),394/(top+5));
 const target=active?Math.min(1.5,safeZoom):1;
 const zoom=active?Math.min(safeZoom,prev.zoom+(target-prev.zoom)*follow):prev.zoom+(1-prev.zoom)*follow;
 const half=480/zoom;
 const centerTarget=active?(left+right)/2:480;
 let center=prev.center+(centerTarget-prev.center)*follow;
 if(active){
  center=Math.max(right+90-half,Math.min(left-90+half,center));
 }
 center=half>=480?480:Math.max(half,Math.min(960-half,center));
 const floor=454+14*Math.min(1,Math.max(0,(zoom-1)*2));
 const cam={zoom,center,time:now,floor};
 cameraStates.set(g,cam);return cam;
}
function draw(ctx,g,intro=introLength,now=performance.now()){
 const {zoom,center,floor}=combatCamera(g,intro,now);
 ctx.clearRect(0,0,960,520);
 if(valid(stageArt)){
  const scale=Math.max(960/stageArt.width,520/stageArt.height)*Math.max(1,zoom);
  const w=stageArt.width*scale,h=stageArt.height*scale;
  const x=Math.min(0,Math.max(960-w,480-w/2-(center-480)*zoom));
  const y=Math.min(0,Math.max(520-h,floor-ground*zoom+(520*zoom-h)/2));
  ctx.drawImage(stageArt,x,y,w,h);
 }
 ctx.save();ctx.translate(480-center*zoom,floor-ground*zoom);ctx.scale(zoom,zoom);
 drawFighters(ctx,g,intro);ctx.restore();
}
function drawFighters(ctx,g,intro){
 if(intro<introLength){introDraw(ctx,g,intro);return;}
 drawGlass(ctx,g);
 for(const f of [g.p,g.q]){
  const color=roster[f.id].color, y=ground-f.y;
  const active=attackTiming[f.attack]?.active??0;
  const extension=f.attack?Math.min(1,f.age/active):0;
  const recovery=f.attack?Math.max(0,(f.age-active)/(attackTiming[f.attack].duration-active)):0;
  const idlePose=f.y?airbornePose(f):f.landing?'land':f.crouch?'crouch':f.running?runSequence[Math.floor(f.walk/2)%runSequence.length]:f.walk?'walkFlow'+Math.floor(f.walk/3.8)%8:'guard';
  let pose=!f.hp?'hurt':f.dizzy?'dizzy'+Math.floor(f.dizzy/7)%2:f.stun?'hurt':f.block?(f.crouch?'lowGuard':'block'):f.attack?attackSprite(f):idlePose;
  let visualFace=f.face;
  if(f.mobility){
   const {kind,dir,age,forward,duration}=f.mobility;
   const count=kind==='roll'?rollSequence.length:3;
   const phase=Math.min(count-1,Math.floor(age*count/duration));
   pose=kind==='roll'?rollSequence[phase]:(forward?'dashForward':'dashBack')+phase;
   if(kind==='roll')visualFace=dir;
  }
  if(f.cast){
   const release=spells[f.id].windup;
   pose='cast'+(f.cast.age<release?0:f.cast.age<release+5?1:2);
   visualFace=f.cast.dir;
  }
  if(f.grabPose)pose=f.grabPose;
  const lean=(f.attack==='punchHeavy'&&f.aim==='normal'?24:attackTiming[f.attack]?.kick?(f.y?20:0):15)*extension*(1-recovery)*(1-recovery);
  shade(ctx,f.x,ground+1,Math.max(24,56-f.y*.23),Math.max(.19,.82-f.y*.016));
  if(!f.y && f.walk && pose.startsWith('walkFlow')){
   shade(ctx,f.x-31,ground,20,.63);shade(ctx,f.x+31,ground,20,.63);
  }
  const resting=!f.grabPose&&f.hp&&!f.y&&!f.attack&&!f.stun&&!f.dizzy&&!f.landing&&!f.mobility&&(f.crouch||f.block||!f.walk);
  ctx.save();
  if(g.grapple&&pose==='thrown'){
   const owner=g.grapple.fromPlayer?g.p:g.q;
   const u=Math.min(1,g.grapple.age/[55,40,34][owner.id]);
   const pivot=y-65;
   ctx.translate(f.x,pivot);
   ctx.rotate(g.grapple.dir*Math.sin(Math.PI*u)*[.55,2.6,.32][owner.id]);
   ctx.translate(-f.x,-pivot);
  }
  if(f.aim==='dive'&&pose.startsWith('air')&&pose.includes('Heavy')){
   const pivot=y-68*fighterScale(f.id);ctx.translate(f.x+lean*f.face,pivot);ctx.rotate(f.face*.46);ctx.translate(-f.x-lean*f.face,-pivot);
  }
  if(f.id===3){
   const mode=f.shieldLift?'Block':f.walk?(f.vx*f.face>0?'Advance':'Retreat'):'Idle';
   paint(ctx,3,mode,f.x,y,visualFace,f.shieldLift?f.shieldLift/9:f.walk);
  }else paint(ctx,f.id,pose,f.x+lean*f.face,y,visualFace,resting?g.ticks:null);
  ctx.restore();
  ctx.save();ctx.translate(f.x,y);ctx.scale(f.face,1);
  if(f.block){ctx.strokeStyle='#b9efff';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(36,f.crouch?-74:-112,40,f.crouch?55:83,0,-1.35,1.35);ctx.stroke();}
  if(f.attack && f.age>=active && f.age<active+12){
    ctx.strokeStyle=color;ctx.globalAlpha=(active+12-f.age)/12;ctx.lineWidth=attackTiming[f.attack]?.kick?6:3;
    const [tip,height]=contactPoint(f);
    ctx.beginPath();ctx.ellipse(tip+lean-38,-height,38,19,f.aim==='dive'?.46:0,-1.12,1.12);ctx.stroke();
  }
  if(f.dizzy>30){
   ctx.fillStyle='#ffe181';
   const a=g.ticks*.13;
   for(let n=0;n<3;n++){const angle=a+n*2.094;ctx.beginPath();ctx.arc(28*Math.cos(angle),-214+6*Math.sin(angle),3,0,Math.PI*2);ctx.fill();}
  }
  ctx.restore();
 }
 for(const shot of g.shots)drawShot(ctx,shot);
 if(g.flash){
  const fx=g.flash;ctx.save();ctx.translate(fx.x,(fx.low?392:332)-fx.y);ctx.globalAlpha=Math.min(1,fx.life/17);ctx.strokeStyle=fx.block?'#d4f6ff':fx.color;
  for(let i=0;i<9;i++){ctx.rotate(Math.PI*2/9);ctx.lineWidth=i%2?2:4;ctx.beginPath();ctx.moveTo(11,0);ctx.lineTo((18-fx.life)*2+23,0);ctx.stroke();}
  ctx.restore();
  if(fx.parry){ctx.save();ctx.globalAlpha=Math.min(1,fx.life/13);ctx.fillStyle='#aefff1';ctx.strokeStyle='#11232b';ctx.lineWidth=5;ctx.font='bold 27px system-ui';ctx.textAlign='center';ctx.strokeText('PARRY',fx.x,255-fx.y);ctx.fillText('PARRY',fx.x,255-fx.y);ctx.restore();}
 }
}
// Each entry holds one complete sprite until the next pose is ready.
const idleCycle=[[0,1024],[1,576],[2,768],[1,768],[3,128],[0,896],[1,512],
 [4,192],[5,192],[6,192],[7,192],[8,192],[4,192],[0,576]];
const readyIdle=[[0,1024],[1,160],[2,192],[3,320],[2,192],[1,160],[0,768],
 [4,110],[0,896],[1,160],[2,192],[3,320],[2,192],[1,160],[0,640]];
function MenuPortrait({id,side,confirmed}){
 const surface=useRef(null);
 useEffect(()=>{
  const canvas=surface.current,ctx=canvas.getContext('2d');
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  let timer,disposed=false,generation=0;
  function run(){
   clearTimeout(timer);
   const version=++generation;
   let index=side==='right'?2:0;
   const animated=!motion.matches;
   const sequence=confirmed?readyIdle:idleCycle;
   const cycle=menuPreviews[id].menuReadyCycle;
   function show(){
    if(disposed||generation!==version)return;
    const [pose,delay]=sequence[animated?index:0];
    const art=confirmed?cycle:menuPreviews[id][menuIdle[pose]];
    function paintFrame(){
     if(disposed||generation!==version||!valid(art))return;
     const nativeHeight=(confirmed?[220,214,221]:[218,219,218])[id];
     const size=240*roster[id].heightCm*(218/165)/nativeHeight;
     ctx.clearRect(0,0,260,260);
     if(confirmed){
      ctx.drawImage(cycle,pose*240,0,240,240,(260-size)/2,260-size,size,size);
     }else ctx.drawImage(art,(260-size)/2,260-size,size,size);
     if(animated){
      index=(index+1)%sequence.length;
      timer=setTimeout(show,delay);
     }
    }
    if(valid(art))paintFrame();
    else art.decode().then(paintFrame).catch(()=>{});
   }
   show();
  }
  run();motion.addEventListener('change',run);
  return()=>{disposed=true;clearTimeout(timer);motion.removeEventListener('change',run);};
 },[id,side,confirmed]);
 return h('div',{className:'contender-art'},h('canvas',{ref:surface,width:260,height:260,'aria-hidden':true}));
}
function contender(id,side,confirmed){
 const f=roster[id];
 return h('figure',{className:'contender '+side,style:{'--fighter':f.color}},
  id===3?h('div',{className:'contender-art'},h('img',{className:'liria-preview',src:menuPreviews[3].portrait.src,alt:''})):h(MenuPortrait,{id,side,confirmed}),
  h('figcaption',null,h('strong',null,f.name),h('small',null,f.title)));
}
const gameVersion='1.7.0';
const techniqueRows=[
 ['A / D · ← / →','Caminar'],['Doble toque adelante','Mantén el segundo toque para correr'],['W / ↑','Saltar'],['S / ↓','Agacharse'],
 ['U / I','Puño medio / fuerte'],['J / K','Patada media / fuerte'],
 ['L','Guardia'],['S + L','Guardia baja'],['L al impacto','Parry'],
 ['O + ← / →','Agarrar de cerca y lanzar'],
 ['↓, luego ← / → + U / I','Proyectil · también con S y A/D'],
 ['← ← / → →','Dash · mayor distancia hacia atrás'],['Espacio','Rodar · añade una dirección para elegir el lado'],
 ['↓ + ataque','Ataque bajo o en picada durante el salto']
];
function Techniques({fighter}){
 const dialog=useRef(null);
 return h(React.Fragment,null,
  h('button',{className:'tech-trigger',type:'button','aria-haspopup':'dialog',onClick:()=>dialog.current.showModal()},'Técnicas'),
  h('dialog',{className:'tech-dialog',ref:dialog,'aria-labelledby':'tech-title',onClick:e=>{if(e.target===dialog.current)dialog.current.close();}},
   h('div',{className:'tech-body'},
    h('div',{className:'tech-head'},h('div',null,h('small',null,fighter.name),h('h2',{id:'tech-title'},'Técnicas')),
     h('button',{type:'button','aria-label':'Cerrar técnicas',onClick:()=>dialog.current.close()},'×')),
    h('dl',null,(fighter===roster[3]?[techniqueRows[0],techniqueRows[6]]:techniqueRows).map(([key,move])=>h('div',{key},h('dt',null,h('kbd',null,key)),h('dd',null,move)))))));
}
function Roster({pick,rival,confirmed,rivalConfirmed,onMove,onChoose,onLaunch}){
 const cursor=confirmed?rival:pick;
 return h('div',{className:'versus-select'},
  h('small',{className:'game-version'},'v'+gameVersion),
  confirmed&&h(Techniques,{fighter:roster[pick]}),
  contender(pick,'left',confirmed),contender(rival,'right',rivalConfirmed),
  h('div',{className:'draft'},h('div',{className:'roster-grid',role:'group','aria-label':confirmed?'Selecciona al oponente':'Selecciona a tu personaje'},roster.map((f,i)=>
   h('button',{key:f.name,className:'roster-tile',style:{'--fighter':f.color},'data-locked':confirmed&&(i===pick||rivalConfirmed&&i===rival),
    'aria-pressed':i===cursor,'aria-label':f.name,'data-side':confirmed?'cpu':'player',
    onPointerEnter:e=>{if(e.pointerType==='mouse')onMove(i);},onClick:()=>onChoose(i)},
    h('img',{className:'roster-portrait',src:menuPreviews[i].selectFace.src,alt:''}))))),
  h('button',{className:'primary match-button',disabled:!rivalConfirmed,onClick:onLaunch},'FIGHT!'));
}
const amigaEnding=new URL('../assets/endings/amiga.mp4',import.meta.url).href;
const ilusoEnding=new URL('../assets/endings/iluso.mp4',import.meta.url).href;
function itzaEnding(match){
 if(!match?.result)return null;
 const won=match.result==='Victoria', winner=won?match.p:match.q, other=won?match.q:match.p;
 if(winner.id!==0)return null;
 return other.id===1?ilusoEnding:other.id===2?amigaEnding:null;
}
function VictoryMovie({src,muted,onFinish}){
 const video=useRef(null);
 const [needsPlay,setNeedsPlay]=useState(false);
 function play(){
  video.current?.play().then(()=>setNeedsPlay(false)).catch(()=>setNeedsPlay(true));
 }
 useEffect(()=>{play();},[src]);
 return h('div',{className:'victory-movie'},
  h('video',{ref:video,src,muted,playsInline:true,onEnded:onFinish,onError:onFinish,'aria-label':'Despedida de Itza'}),
  needsPlay&&h('button',{className:'primary movie-play',onClick:play},'Reproducir escena'),
  h('button',{className:'plain movie-skip',onClick:onFinish},'Saltar escena'));
}
function App(){
 const [pick,setPick]=useState(0),[rival,setRival]=useState(1),[match,setMatch]=useState(null),[hud,setHud]=useState(null),[intro,setIntro]=useState(0),[muted,setMuted]=useState(false);
 const [confirmed,setConfirmed]=useState(false),[rivalConfirmed,setRivalConfirmed]=useState(false);
 const [endingSeen,setEndingSeen]=useState(false);
 const music=useRef(null),voice=useRef(null),matchVoice=useRef(null);
 const activeTrack=fighterTracks[match?.musicFighter??pick];
 const input=useRef(null),canvas=useRef(null),skip=useRef(false),audio=useRef(null),silence=useRef(false);
 if(!input.current)input.current=createInputBuffer();
 function unlock(){
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(Audio&&!audio.current)audio.current=new Audio();
  if(audio.current?.state==='suspended')audio.current.resume().catch(()=>{});
 }
 function sound(name){
  const ctx=audio.current;
  if(silence.current||!ctx)return;
  if(ctx.state==='running')playSound(ctx,name);
  else ctx.resume().then(()=>{if(!silence.current)playSound(ctx,name);}).catch(()=>{});
 }
 function playMenu(){
  if(match||silence.current||!music.current?.src)return;
  music.current.play().catch(()=>{});
 }
 function playBattle(){
  const player=music.current;
  if(!player||silence.current)return;
  player.volume=.12;
  player.play().catch(()=>{});
 }
 function stopVoice(){
  const clip=voice.current;
  if(!clip)return;
  voice.current=null;
  clip.onended=null;clip.onerror=null;clip.pause();
  if(music.current)music.current.volume=menuVolume;
 }
 function speakSelection(player,opponent){
  stopVoice();
  if(silence.current||(player!==0&&opponent!==0))return;
  const other=player===0?opponent:player;
  const clip=new Audio(other===1?itzaListo:itzaLista);
  voice.current=clip;
  music.current.volume=speakingVolume;
  const finish=()=>{if(voice.current===clip)stopVoice();};
  clip.onended=finish;clip.onerror=finish;
  clip.play().catch(finish);
 }
 function toggle(){
  unlock();silence.current=!silence.current;setMuted(silence.current);
  if(matchVoice.current)matchVoice.current.muted=silence.current;
  if(silence.current){stopVoice();music.current?.pause();}
  else if(match&&!match.result&&intro>=fightCue)playBattle();
  else playMenu();
 }
 useEffect(()=>{
  const player=music.current;
  player.volume=menuVolume;
  return()=>{stopVoice();player.pause();};
 },[]);
 useEffect(()=>{
  const player=music.current;
  if(match){
   player.pause();player.currentTime=0;player.volume=.12;
  }else{
   player.volume=menuVolume;playMenu();
  }
 },[match,activeTrack]);
 function duel(){
  unlock();stopVoice();sound('menuConfirm');music.current?.pause();input.current.clear();
  setEndingSeen(false);skip.current=false;setIntro(0);setHud(null);
  setMatch({...start(pick,rival),musicFighter:chooseBattleFighter(pick,rival)});
 }
 function rosterBack(){
  if(music.current)music.current.currentTime=0;
  setConfirmed(false);setRivalConfirmed(false);setHud(null);setMatch(null);
 }
 function select(i,confirm=false){
  if(confirm&&confirmed&&(i===pick||rivalConfirmed&&i===rival)){
   stopVoice();setRivalConfirmed(false);
   if(i===pick)setConfirmed(false);
   sound('menuMove');return;
  }
  if(confirmed&&(i===pick||rivalConfirmed))return;
  unlock();playMenu();
  if(confirm)sound('menuConfirm');else if(i!==(confirmed?rival:pick))sound('menuMove');
  if(confirmed){
   setRival(i);if(confirm){setRivalConfirmed(true);speakSelection(pick,i);}
  }else{
   setPick(i);
   if(confirm){
    if(i===rival)setRival((i+1)%roster.length);
    setConfirmed(true);
   }
  }
 }
 useEffect(()=>{
  if(match)return;
  function menuKey(e){
   if(document.querySelector('.tech-dialog[open]'))return;
   if(e.target.closest?.('.tech-trigger')&&(e.key==='Enter'||e.key===' '))return;
   if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.target instanceof HTMLInputElement)return;
   const key=e.key;
   const current=confirmed?rival:pick;
   if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(key)){
    e.preventDefault();
    if(rivalConfirmed)return;
    const step=key==='ArrowLeft'||key==='ArrowUp'?-1:1;
    let next=(current+roster.length+step)%roster.length;
    if(confirmed&&next===pick)next=(next+roster.length+step)%roster.length;
    select(next);
   }else if(key==='Escape'){
    stopVoice();
    if(rivalConfirmed)setRivalConfirmed(false);else setConfirmed(false);
   }else if(key==='Enter'&&!e.target.closest?.('.audio-toggle')){
    e.preventDefault();
    if(rivalConfirmed)duel();else select(current,true);
   }
  }
  addEventListener('keydown',menuKey);
  return()=>removeEventListener('keydown',menuKey);
 },[match,pick,rival,confirmed,rivalConfirmed]);
 useEffect(()=>{
  if(!match)return;
  const keys=input.current,ctx=canvas.current.getContext('2d');
  let handle, previous=0, accumulated=0, introTick=0, shownIntro=-1, lastHud='', musicDuck=0;
  let introHold=0,extraHold=0,commentaryStarted=false;
  const itzaCue=match.p.id===0?120:rivalCue;
  function stopMatchVoice(){
   const clip=matchVoice.current;
   if(clip){clip.pause();clip.onended=null;clip.onerror=null;matchVoice.current=null;}
  }
  function speak(src){
   stopMatchVoice();
   const clip=new Audio(src);
   clip.muted=silence.current;matchVoice.current=clip;
   const finish=()=>{if(matchVoice.current===clip)stopMatchVoice();};
   clip.onended=finish;clip.onerror=finish;clip.play().catch(finish);
  }
  function beginRoundAudio(){
   if(!commentaryStarted&&match.round===1&&match.p.id===0&&match.q.id===1){
    commentaryStarted=true;speak(itzaDavidCommentary);
   }
  }
  function loop(now){
   accumulated+=Math.min(100,previous?now-previous:0);previous=now;
   while(accumulated>=1000/60){
    if(skip.current && introTick<introLength){introTick=introLength;skip.current=false;stopMatchVoice();keys.clear();sound('fight');playBattle();beginRoundAudio();}
    else if(introTick<introLength){
      const endOfLine=match.p.id===0?rivalCue-1:roundCue-1;
      if(introTick===endOfLine&&itzaFacesDavid(match)&&(introHold>0||(matchVoice.current&&extraHold<180))){
       if(introHold>0)introHold--;else extraHold++;
      }else{
       introTick++;
      }
      if(introTick===itzaCue&&itzaFacesDavid(match)){
       speak(itzaIntroDavid);
       // Keep the caption through the complete 2.69-second recording.
       introHold=166-(endOfLine-itzaCue);
      }
      if(introTick===12 && (match.p.id===1||match.q.id===1))sound('motor');
      if(introTick===roundCue){sound('round');}
      if(introTick===fightCue){sound('fight');playBattle();}
      if(introTick===introLength){keys.clear();beginRoundAudio();}
    } else {
      const finished=match.roundResult;
      const {held,pressed}=keys.sample();
      advance(match,held,Math.random,pressed);
      if(!finished){
       for(const event of match.events){
        sound(event);
        if(event==='punch'||event==='kick'||event==='block'||event==='parry')musicDuck=10;
       }
       if(match.roundResult){sound('finish');if(match.result){music.current.pause();stopMatchVoice();}}
      }
    }
    if(match.roundResult&&!match.result&&match.over>=90){
     nextRound(match);introTick=roundCue;skip.current=false;keys.clear();sound('round');
    }
    if(introTick>=fightCue){
      music.current.volume=(.12-.05*Math.min(1,musicDuck/8))*(matchVoice.current?.paused===false ? .55 : 1);
      if(musicDuck>0)musicDuck--;
    }
    accumulated-=1000/60;
   }
   draw(ctx,match,introTick);
   const cue=[introLength,fightCue,roundCue,rivalCue,120,0].find(t=>introTick>=t);
   if(cue!==shownIntro){shownIntro=cue;setIntro(cue);}
   const hud={p:match.p.hp,q:match.q.hp,pc:match.ticks<match.p.comboHideAt?match.p.comboDisplay:0,qc:match.ticks<match.q.comboHideAt?match.q.comboDisplay:0,ps:match.p.parried,qs:match.q.parried,pd:Boolean(match.p.dizzy),qd:Boolean(match.q.dizzy),time:Math.max(0,99-Math.floor(match.ticks/60)),roundResult:match.roundResult,result:match.result,score:match.wins.join(' – ')};
   const signature=Object.values(hud).join('|');
   if(signature!==lastHud){lastHud=signature;setHud(hud);}
   if(!match.result)handle=requestAnimationFrame(loop);
  }
  function down(e){if(match.roundResult)return;const k=e.key.toLowerCase();if(controls.includes(k)){e.preventDefault();if(k==='enter'){skip.current=true;}else if(!e.repeat)keys.press(k);}}
  function up(e){keys.release(e.key.toLowerCase());}
  function clear(){keys.clear();}
  handle=requestAnimationFrame(loop);
  addEventListener('keydown',down);addEventListener('keyup',up);addEventListener('blur',clear);
  return()=>{stopMatchVoice();cancelAnimationFrame(handle);removeEventListener('keydown',down);removeEventListener('keyup',up);removeEventListener('blur',clear);clear();};
 },[match]);
 function comboBadge(count,side){
  if(!count)return null;
  const grade=count>=6?'EXCELLENT':count>=4?'GREAT':'GOOD';
  return h('div',{key:side+count,className:'combo-badge '+side,'aria-label':count+' golpes, '+grade},
   h('div',null,h('strong',null,count),h('span',null,' HIT COMBO')),
   h('b',null,grade));
 }
 function meter(f,hp,streak=0,dizzy=0,right=false){return h('div',{className:'fighter-hud'+(right?' right':''),style:{'--accent':f.color}},
   h('strong',null,f.name),h('div',{className:'meter',role:'meter','aria-label':'Vida de '+f.name,'aria-valuenow':hp,'aria-valuemin':0,'aria-valuemax':100},h('i',{style:{width:hp+'%'}})),
   (streak>0||dizzy>0)&&h('small',{className:'parry-count'},dizzy?'Aturdido':streak+' / 3 parries recibidos'));}
 const ending=hud?.result&&!endingSeen?itzaEnding(match):null;
 const snapshot=hud??{p:100,q:100,time:99};
 return h('main',{className:match?'fight-screen':'selection-screen',onPointerDown:match?undefined:playMenu},
  h('audio',{ref:music,loop:true,preload:'metadata',src:activeTrack}),
  h('header',null,h('div',{className:'sigil','aria-hidden':true},'◈'),h('div',null,h('p',{className:'eyebrow'},'DUELOS ARCADE'),h('h1',null,'Almas del Ocaso')),h('button',{className:'plain audio-toggle',onClick:toggle,'aria-pressed':muted},muted?'Sonido apagado':'Sonido activo'),match&&h('button',{className:'plain',onClick:rosterBack},'Volver al elenco')),
  h('section',{className:'arena'+(match?'':' arena-select'),'aria-label':match?'Terraza del Ocaso':'Selección de combatientes'},match?
    h(React.Fragment,null,h('canvas',{ref:canvas,width:960,height:520,'aria-label':'Arena de combate'}),
      h('div',{className:'hud'},meter(roster[match.p.id],snapshot.p,snapshot.ps,snapshot.pd),h('b',{className:'timer'},snapshot.time,h('small',{className:'round-score'},snapshot.score??'0 – 0')),meter(roster[match.q.id],snapshot.q,snapshot.qs,snapshot.qd,true)),
      comboBadge(snapshot.pc,'player'),comboBadge(snapshot.qc,'cpu'),
      intro<introLength&&h('div',{className:'pre-round'},
        h('button',{className:'plain skip',onClick:()=>{skip.current=true;}},'Saltar intro'),
        intro>=roundCue?h('div',{className:'round-call'},intro<fightCue?'ROUND '+match.round:'¡PELEEN!'):
           intro>=120?h('div',{className:'banter '+(intro>=rivalCue?'rival':'')},h('strong',null,roster[intro>=rivalCue?match.q.id:match.p.id].name),introLine(match,intro>=rivalCue?match.q.id:match.p.id)):null),
      snapshot.roundResult&&!snapshot.result&&h('div',{className:'result'},h('h2',null,snapshot.roundResult==='Empate'?'Empate':roster[snapshot.roundResult==='Victoria'?match.p.id:match.q.id].name+' gana el round')),
      ending&&h(VictoryMovie,{src:ending,muted,onFinish:()=>setEndingSeen(true)}),
      snapshot.result&&!ending&&h('div',{className:'result'},h('h2',null,snapshot.result),h('button',{className:'primary',onClick:duel},'Revancha'),h('button',{className:'plain',onClick:rosterBack},'Elegir combatiente'))):
    h(Roster,{pick,rival,confirmed,rivalConfirmed,onMove:select,onChoose:i=>select(i,true),onLaunch:duel})),
  match&&h('footer',{className:'touch-controls'},[['A','Izquierda','a'],['D','Derecha','d'],['W / ↑','Saltar','arrowup'],['Espacio','Rodar',' '],['↓','Agacharse','arrowdown'],['U','Puño medio','u'],['I','Puño fuerte','i'],['O','Agarre','o'],['J','Patada media','j'],['K','Patada fuerte','k'],['L','Guardia','l']].filter(([,,code])=>match.p.id!==3||['a','d','l'].includes(code)).map(([key,label,code])=>
   h('button',{type:'button',key:code,disabled:!match||!!snapshot.result, className:'control',onPointerDown:e=>{e.currentTarget.setPointerCapture(e.pointerId);input.current.press(code);},onPointerUp:()=>input.current.release(code),onPointerCancel:()=>input.current.release(code),onLostPointerCapture:()=>input.current.release(code)},h('kbd',null,key),label))));
}
ReactDOM.render(h(App),document.getElementById('root'));
