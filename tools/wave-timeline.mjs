import assert from 'node:assert/strict';
import {Run,timedWaveSeconds,waveProgress,bossForStage} from '../www/js/combat.js';
import {healPopupLabel,World} from '../www/js/world.js';
// All distinct themed groups and endless wraps: each exact original formula ×2.
for(const stage of [1,2,5,26,50,75,100,150,151,155,300,100000]){
 const r=new Run(stage);const total=Array.from({length:3},(_,i)=>2*(22+(i+1)*3+r.local+Math.min(4,r.region))).reduce((a,b)=>a+b);
 assert.equal(waveProgress(r).total,total);assert.equal(waveProgress(r).fraction,0);
 let elapsed=0;for(let w=1;w<=3;w++){
  const d=timedWaveSeconds(w,r.local,r.region);assert.equal(r.duration,d);assert.equal(r.timeLeft,d);
  // Ignore combat spawns in the timing-only unit, while preserving the real director.
  r.spawn=1e9;r.director(d-0.125);elapsed+=d-.125;
  assert(Math.abs(waveProgress(r).elapsed-elapsed)<1e-6);
  r.director(.125);elapsed+=.125;
  assert.equal(Math.round(waveProgress(r).elapsed*1000),Math.round(elapsed*1000));
  if(w<3){assert.equal(r.wave,w+1);assert.equal(r.timeLeft,timedWaveSeconds(w+1,r.local,r.region));}
 }
 assert.equal(waveProgress(r).fraction,1);assert.equal(waveProgress(r).remaining,0);
 if(r.bossStage){assert.equal(r.boss.index,bossForStage(stage));assert.equal(r.bossIntro,2.35);assert.equal(waveProgress(r).phase,'arrival');const hp=r.boss.hp;r.director(60);assert.equal(r.boss.hp,hp);assert.equal(r.wave,3);}
 else{assert.equal(r.clearing,1);assert.equal(r.result,null);}
}
const r=new Run(1);r.director(r.duration+.04);assert(Math.abs(r.timeLeft-(r.duration-.04))<1e-8);
assert.equal(waveProgress(r).markers.length,2);assert(waveProgress(r).markers[0]<waveProgress(r).markers[1]);
let emitted=[];const vamp=new Run(1,{},0,(type,x,z,v)=>{if(type==='heal')emitted.push(v)},'vampire',{}, {lifesteal:.004});
vamp.player.hp=vamp.player.maxHp-1.35;
const e=vamp.spawnEnemy(vamp.roster[0],0,3);e.hp=e.maxHp=1000;vamp.strike(e,1,'cannon');assert(vamp.player.hp>vamp.player.maxHp-1.35);assert(emitted.at(-1)>0&&emitted.at(-1)<.5);
vamp.gearHeal(.004);assert(emitted.at(-1)>0);vamp.heal(100);assert.equal(vamp.player.hp,vamp.player.maxHp);const count=emitted.length;vamp.gearHeal(100);vamp.heal(0);assert.equal(emitted.length,count);
for(const v of [.00001,.004,.054,.3,1,12.43]){const label=healPopupLabel(v);assert(label.startsWith('+'));assert.notEqual(label,'+0');assert.notEqual(label,'+0,00');}
assert.equal(healPopupLabel(0),'');assert.equal(healPopupLabel(.3),'+0,3');assert.equal(healPopupLabel(1),'+1');
const oldDocument=globalThis.document;globalThis.document={createElement:()=>({className:'',textContent:'',remove(){}})};
const mock={texts:[],fx:{event(){}},fxNode:{append(){}},arcs:[]};
for(let i=0;i<12;i++)World.prototype.effect.call(mock,'heal',0,0,.03);
assert.equal(mock.texts.length,1);assert.equal(mock.texts[0].e.textContent,'+0,36');World.prototype.effect.call(mock,'heal',0,0,0);assert.equal(mock.texts.length,1);mock.texts[0].t=.41;World.prototype.effect.call(mock,'heal',0,0,.21);assert.equal(mock.texts.length,2);assert.equal(mock.texts[1].e.textContent,'+0,21');globalThis.document=oldDocument;
console.log('Exact doubled 3-wave schedules, cumulative markers, real boss arrival and cleanup, fractional lifesteal/capped HP and coalesced positive heal feedback passed.');
