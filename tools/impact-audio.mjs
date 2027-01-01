import assert from 'node:assert/strict';
// Offline WebAudio contract test; no external audio or actual speaker needed.
const events=[];
let ctx;
const param=()=>({value:0,setValueAtTime(){},setTargetAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}});
const audioNode=kind=>({kind,connect(n){return n},start(...a){events.push([kind,'start',...a])},stop(...a){events.push([kind,'stop',...a])}});
globalThis.AudioContext=class{
 constructor(){ctx=this;this.currentTime=1;this.state='running';this.destination={};}
 async decodeAudioData(){return {duration:20};}
 createBufferSource(){return {...audioNode('clip'),playbackRate:param()};}
 createGain(){return {...audioNode('gain'),gain:param()};}
 createOscillator(){return {...audioNode('transient'),frequency:param()};}
 resume(){this.state='running';}suspend(){this.state='suspended';}
};
globalThis.fetch=async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(1)});
const audio=await import('../www/js/audio.js');
audio.mute(1);audio.unlock();await new Promise(r=>setImmediate(r));
const starts=kind=>events.filter(e=>e[0]===kind&&e[1]==='start').length;
audio.impact({heavy:false});assert.equal(starts('clip'),1);assert.equal(starts('transient'),0);
for(let i=0;i<100;i++)audio.impact({heavy:true},true);
assert.equal(starts('clip'),1);
ctx.currentTime=1.1;audio.impact({heavy:true});assert.equal(starts('clip'),2);assert.equal(starts('transient'),1);
assert(events.some(e=>e[0]==='transient'&&e[1]==='stop'&&Math.abs(e[2]-1.176)<1e-9));
ctx.currentTime=1.2;audio.impact({armor:true,heavy:true});assert.equal(starts('clip'),3);assert.equal(starts('transient'),1);
ctx.currentTime=1.3;audio.impact({dot:true});assert.equal(starts('clip'),3);
audio.mute(2);ctx.currentTime=1.4;audio.impact({heavy:true},true);assert.equal(starts('clip'),3);
audio.mute(1);audio.suspend(true);ctx.currentTime=1.5;audio.impact({heavy:true},true);assert.equal(starts('clip'),3);
audio.suspend(false);ctx.currentTime=1.6;audio.impact({heavy:true},true);assert.equal(starts('clip'),4);assert.equal(starts('transient'),2);
console.log('Contact sound: normal/heavy/armor/crit, 100-event barrage limit, one 76ms transient, silent/suspend/resume passed (WebAudio mock).');
