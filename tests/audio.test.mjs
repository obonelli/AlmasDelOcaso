import assert from 'node:assert/strict';
import {createVoicePlayer,fighterLines} from '../public/js/audio.mjs';

const voices=[{name:'Sabina',lang:'es-MX'},{name:'Raul',lang:'es-MX'},{name:'Helena',lang:'es-ES'}];
const spoken=[];
let stopped=0;
globalThis.speechSynthesis={
 getVoices:()=>voices,
 speak:utterance=>spoken.push(utterance),
 cancel:()=>{stopped++;},
 speaking:false,pending:false
};
globalThis.SpeechSynthesisUtterance=class {constructor(text){this.text=text;}};
const clock={currentTime:1};
const player=createVoicePlayer(clock);
for(let i=0;i<3;i++)player.play(i,'intro');
assert.deepEqual(spoken.map(x=>x.text),fighterLines);
assert.deepEqual(spoken.map(x=>x.voice),voices);
assert.equal(new Set(spoken.map(x=>x.pitch)).size,3);
player.play(1,'attack');
player.play(2,'hurt');
assert.equal(spoken.length,4);
clock.currentTime+=1.2;
player.play(2,'hurt');
assert.equal(spoken.length,5);
player.stop();
assert.equal(stopped,4);
console.log('Spanish voice selection, cues, rate limit and cancellation passed.');
