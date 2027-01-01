// Decoded mono clips, seven looping cues and a single small foley bank.
const clips = {
  click: [12.88, 0.165, 0.36, 1.18],
  shoot: [10.52, 0.14, 0.165, 1.25],
  hit: [12.89, 0.135, 0.23, 0.94],
  heavyHit: [12.89,.135,.33,.65],
  armorHit: [10.52,.085,.25,1.55],
  hurt: [3.8, 0.53, 0.92, 0.68],
  kill: [3.85, 0.41, 0.49, 1.22],
  pickup: [5.87, 0.39, 0.55, 1.39],
  skill: [7.7, 1.79, 0.58, 1],
  boom: [3.85, 0.49, 0.83, 0.52],
  wave: [5.88, 0.39, 0.76, 0.86],
  boss: [0.99, 1.4, 0.24, 0.73],
  lose: [7.69, 2.07, 0.49, 0.62],
  win: [7.68, 2.34, 0.64, 1.25],
  level: [0.99, 1.3, 0.27, 1.28],
  electric: [12.89, 0.135, 0.08, 1.55],
  splash: [3.85, 0.26, 0.20, 0.96],
  vortex: [7.7, 0.78, 0.25, 1.25],
  slow: [5.87, 0.24, 0.12, 1.65],
  crit: [12.89,.135,.33,1.34],
  combo: [5.87,.39,.62,1.42],
  coin: [5.87,.17,.42,1.86],
  reward: [.99,.70,.42,1.40],
  upgrade: [7.7,.65,.30,1.18],
};
let ctx,
  buffers = {},
  mode = 0,
  track = 'harbor',
  playing,
  last = {},
  sleep = false;
function playMusic() {
  if (playing?.name === track && mode === 0) return;
  if (playing) {
    playing.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
    playing.src.stop(ctx.currentTime + 0.35);
    playing = null;
  }
  if (!ctx || mode !== 0 || !buffers[track]) return;
  let src = ctx.createBufferSource(),
    gain = ctx.createGain();
  src.buffer = buffers[track];
  src.loop = true;
  gain.gain.value = 0;
  gain.gain.setTargetAtTime(track==='harbor'?.44:track==='captain-battle'?.39:.33,ctx.currentTime,.32);
  src.connect(gain).connect(ctx.destination);
  src.start();
  playing = { src, gain, name: track };
}
const themes = ['rush', 'wood', 'sand', 'snow', 'lava', 'sky'];
const pending = new Set();
async function load(id) {
  if (!ctx || buffers[id] || pending.has(id)) return;
  pending.add(id);
  try {
    let response = await fetch('./audio/' + id + '.ogg');
    if (!response.ok) throw Error('Missing sound ' + id);
    const buf = await ctx.decodeAudioData(await response.arrayBuffer());
    if(id==='fx'||id==='harbor'||id==='captain-battle'||id==='captain-entry'||track===id)buffers[id]=buf;
    playMusic();
  } catch (e) {
    console.warn(e);
  } finally {
    pending.delete(id);
  }
}
export function unlock() {
  if (!ctx) {
    ctx = new AudioContext();
    load('fx');load('captain-entry');
    load(track);
  }
  if (!sleep && ctx.state === 'suspended') ctx.resume();
}
export function mute(n) {
  mode = n;
  playMusic();
}
export function music(battle, chapter = 0) {
  track = battle ? themes[chapter] : 'harbor';
  if (battle){for(let id of themes)if(id!==track)delete buffers[id];load('captain-battle');}
  load(track);
  playMusic();
}
export function bossMusic(){
  track='captain-battle';load(track);playMusic();
  if(!ctx||mode===2||sleep)return;
  if(!buffers['captain-entry']){fx('boss');return;}
  const src=ctx.createBufferSource(),gain=ctx.createGain();
  src.buffer=buffers['captain-entry'];gain.gain.value=.79;src.connect(gain).connect(ctx.destination);src.start();
}
export function suspend(value) {
  sleep = value;
  if (ctx) value ? ctx.suspend() : ctx.resume();
}
export function fx(type,step=0) {
  if (!buffers.fx || mode === 2 || !clips[type] || sleep) return;
  let t = ctx.currentTime;
  if (t - (last[type] ?? -1) < (type === 'shoot' ? 0.083 : 0.054)) return;
  last[type] = t;
  let [offset, len, vol, pitch] = clips[type];
  let src = ctx.createBufferSource(),
    gain = ctx.createGain();
  src.buffer = buffers.fx;
  let rate = pitch * (0.96 + 0.08 * Math.random()) *(type==='combo'?1+Math.min(.26,Math.log2(Math.max(1,step))*.033):type==='reward'?1+Math.min(.18,step*.04):1);
  src.playbackRate.value = rate;
  src.connect(gain).connect(ctx.destination);
  gain.gain.value = vol;
  gain.gain.setValueAtTime(vol, t + (len * 0.68) / rate);
  gain.gain.linearRampToValueAtTime(0, t + len / rate);
  src.start(t, offset, len);
}

// Separate contact foley from firing, with one shared budget across the
// entire barrage (including criticals, armor and damage-over-time).
let lastImpactSound=-Infinity;
export function impact(detail,critical=false){
 if(!ctx||mode===2||sleep||!buffers.fx)return;
 if(detail?.dot)return; // damage numbers/status already communicate ticking damage
 const t=ctx.currentTime;
 if(t-lastImpactSound<.065)return;
 lastImpactSound=t;
 fx(critical?'crit':detail?.armor?'armorHit':detail?.heavy?'heavyHit':'hit');
 // A short original low-frequency transient reinforces the existing dry
 // foley only on heavy contact. At most two 75ms voices can overlap.
 if((critical||detail?.heavy)&&!detail?.armor){
   const osc=ctx.createOscillator(),g=ctx.createGain();
   osc.type='triangle';osc.frequency.setValueAtTime(critical?148:112,t);
   osc.frequency.exponentialRampToValueAtTime(48,t+.07);
   g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(critical?.075:.055,t+.004);
   g.gain.exponentialRampToValueAtTime(.0001,t+.074);
   osc.connect(g).connect(ctx.destination);osc.start(t);osc.stop(t+.076);
 }
}
