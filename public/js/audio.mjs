export function playSound(ctx,name){
 if(!ctx||ctx.state!=='running')return;
 const now=ctx.currentTime;
 const tone=(from,to,len,vol,type='sine',delay=0)=>{
  const t=now+delay,o=ctx.createOscillator(),g=ctx.createGain();
  o.type=type;o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+len);
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.009);
  g.gain.exponentialRampToValueAtTime(.0001,t+len);
  o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+len);
 };
 const noise=(len,vol,high)=>{
  const buf=ctx.createBuffer(1,Math.round(ctx.sampleRate*len),ctx.sampleRate), samples=buf.getChannelData(0);
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
  const src=ctx.createBufferSource(), filter=ctx.createBiquadFilter(), gain=ctx.createGain();
  src.buffer=buf;filter.type='lowpass';filter.frequency.value=high;
  gain.gain.setValueAtTime(vol,now);gain.gain.exponentialRampToValueAtTime(.0001,now+len);
  src.connect(filter).connect(gain).connect(ctx.destination);src.start(now);
 };
 switch(name){
  case 'menuMove': tone(560,760,.075,.105,'triangle');tone(1040,810,.065,.045,'sine',.018);break;
  case 'menuConfirm': tone(440,660,.12,.115,'triangle');tone(740,910,.18,.1,'triangle',.06);tone(1110,1110,.21,.065,'sine',.096);break;
  case 'moonShot': tone(530,890,.24,.085,'sine');tone(790,1380,.16,.05,'triangle',.04);break;
  case 'shadowShot': tone(1260,240,.1,.10,'triangle');break;
  case 'fireShot': noise(.27,.19,1600);tone(130,49,.22,.10);break;
  case 'dash': noise(.14,.12,1800);break;
  case 'roll': noise(.25,.17,920);tone(155,63,.22,.08,'triangle');break;
  case 'jump': tone(156,460,.15,.07,'triangle');break;
  case 'glass': noise(.14,.12,4200);tone(1830,970,.11,.065,'sine');tone(2680,1740,.17,.045,'sine',.042);break;
  case 'land': noise(.13,.13,390);tone(108,54,.12,.095);break;
  case 'punch': noise(.11,.24,1450);tone(141,59,.13,.15,'triangle');break;
  case 'kick': noise(.2,.27,1850);tone(112,37,.2,.21,'triangle');break;
  case 'punchAir': noise(.10,.13,2700);break;
  case 'kickAir': noise(.15,.15,1600);break;
  case 'parry': tone(810,1330,.16,.11,'triangle');tone(1540,1220,.21,.07,'sine',.03);break;
  case 'dizzy': tone(680,235,.34,.135,'triangle');tone(320,172,.35,.09,'sine',.12);break;
  case 'block': noise(.09,.12,3300);tone(760,440,.13,.08,'triangle');break;
  case 'motor': tone(45,90,.71,.16,'sawtooth');tone(90,49,.58,.085,'triangle',.58);break;
  case 'round': tone(330,330,.18,.10,'triangle');tone(440,440,.19,.10,'triangle',.17);break;
  case 'fight': tone(523,523,.22,.12,'triangle');tone(784,660,.35,.09,'triangle',.05);break;
  case 'finish': tone(390,190,.32,.11,'triangle');tone(230,130,.5,.085,'triangle',.11);break;
 }
}


export function chooseBattleFighter(player,rival,random=Math.random){
 return random()<.5?player:rival;
}
