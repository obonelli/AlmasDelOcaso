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
  case 'jump': tone(156,460,.15,.07,'triangle');break;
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


const cast=[
 {lang:'es-MX',voices:/sabina|paulina/i,rate:.94,pitch:1.16,lines:{intro:'A ver si alcanzas a la luna.',attack:'¡Ahora!',hurt:'¡Ah!',win:'La luna sigue en pie.'}},
 {lang:'es-MX',voices:/raul|jorge|pablo|diego|álvaro/i,rate:.88,pitch:.76,lines:{intro:'Cuando quieras.',attack:'¡Va!',hurt:'¡Uf!',win:'Buen duelo.'}},
 {lang:'es-MX',voices:/helena|laura|monica|mónica/i,rate:1.13,pitch:1.36,lines:{intro:'¡Vamos, que ya calenté!',attack:'¡Toma!',hurt:'¡Ay!',win:'¡Eso estuvo bueno!'}}
];

export const fighterLines=cast.map(profile=>profile.lines.intro);

export function createVoicePlayer(ctx){
 const speech=globalThis.speechSynthesis, Speech=globalThis.SpeechSynthesisUtterance;
 let voices=speech?.getVoices()??[], last=-10;
 function play(id,cue){
  const profile=cast[id];
  if(!speech||!Speech||!profile?.lines[cue])return;
  const combat=cue==='attack'||cue==='hurt';
  if(combat&&(speech.speaking||speech.pending||ctx.currentTime-last<1.15))return;
  if(combat)last=ctx.currentTime;
  else speech.cancel();
  if(!voices.length)voices=speech.getVoices();
  const spanish=voices.filter(v=>v.lang.toLowerCase().startsWith('es'));
  const matching=spanish.find(v=>profile.voices.test(v.name));
  const utterance=new Speech(profile.lines[cue]);
  const voice=matching??spanish[id]??spanish[0];
  if(voice)utterance.voice=voice;
  utterance.lang=voice?.lang??profile.lang;
  utterance.rate=profile.rate;
  utterance.pitch=profile.pitch;
  utterance.volume=combat?.48:.86;
  speech.speak(utterance);
 }
 function stop(){speech?.cancel();last=-10;}
 return {play,stop};
}
