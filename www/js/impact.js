// Arcade combat feel: deterministic bounded impulses, local reaction, and
// shared accessibility-aware camera/time feedback. No damage or hitbox modifiers.
import {ELEMENT_COLORS} from './elements.js';
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
export const REACTION_TIME=.155;
export const MAX_RECOIL=.42;
export const RECOIL_TIME=.14;
const elementPalettes=Array.from({length:16},(_,mask)=>Object.freeze(ELEMENT_COLORS.filter((_,i)=>mask&(1<<i))));
const weighty=new Set(['cannon','bomb','boulder','anchor','inferno','harpoon']);
export function contactImpact(e,kind,critical,damage,source,player,heavyRank=0){
 const dot=kind==='dot',heavy=!dot&&(critical||weighty.has(kind)||(source&&heavyRank>0)||kind==='blast');
 const yaw=Number.isFinite(source?.yaw)?source.yaw-(source.orbit?Math.PI/2:0):Math.atan2(e.x-(source?.x??player.x),e.z-(source?.z??player.z));
 const r=e.r||.3;
 const elementColors=elementPalettes[(source?.elementMask||0)&15];
 const pos=source&&Number.isFinite(source.x)&&Number.isFinite(source.z)&&Math.hypot(source.x-e.x,source.z-e.z)<r+.5;
 const x=pos?source.x:e.x-Math.sin(yaw)*r*.65,z=pos?source.z:e.z-Math.cos(yaw)*r*.65;
 const y=clamp(Number.isFinite(source?.y)?source.y:e.scale*.62,.18,e.scale*1.20+.15)+(e.air||0);
 return {x,y,z,yaw,heavy,critical,dot,armor:e.armorTime>0,boss:!!e.boss,kind,colors:elementColors,
   power:dot?.25:clamp(Math.sqrt(damage/Math.max(1,e.maxHp))*1.6,.38,1.1)};
}
export function canRecoil(e){
 return !e.boss&&!e.phaseHidden&&!e.wind&&!e.charge&&!e.motion&&!e.frozen&&!(e.air>.1)&&!(e.armorTime>0);
}
export function registerContact(e,impact,allowPush=true){
 e.flash=impact.dot?.065:REACTION_TIME;
 e.impactYaw=impact.yaw;
 e.impactPower=impact.power;
 e.impactHeavy=impact.heavy;
 e.impactDot=impact.dot;
 if(!allowPush||!impact.heavy||e.hp<=0||!canRecoil(e))return;
 // Shots inside one sweep must not move the target until the next enemy step.
 // Repeated volley hits never accumulate more than a single small impulse.
 const mass=e.role==='tank'?.27:e.elite?.62:1;
 const strength=(impact.kind==='blast'||impact.kind==='bomb'?.36:impact.critical?.30:.22)*mass;
 if((e.recoilWait||0)>0)return;
 e.recoilX=Math.sin(impact.yaw)*strength;
 e.recoilZ=Math.cos(impact.yaw)*strength;
 e.recoilRemaining=RECOIL_TIME;
 e.recoilWait=.38;
}
export function advanceRecoil(e,dt,radius){
 if(e.recoilWait>0)e.recoilWait=Math.max(0,e.recoilWait-dt);
 const remaining=Number.isFinite(e.recoilRemaining)?clamp(e.recoilRemaining,0,RECOIL_TIME):0;
 if(!remaining)return;
 if(!canRecoil(e)){e.recoilRemaining=0;return;}
 // Integrate an ease-out curve exactly, independent of frame/substep size.
 const next=Math.max(0,remaining-dt),f=(remaining**2-next**2)/(RECOIL_TIME**2);
 let x=Number.isFinite(e.recoilX)?e.recoilX:0,z=Number.isFinite(e.recoilZ)?e.recoilZ:0;
 const n=Math.hypot(x,z);if(n>MAX_RECOIL){x*=MAX_RECOIL/n;z*=MAX_RECOIL/n;}
 e.x+=x*f;e.z+=z*f;e.recoilRemaining=next;
 const d=Math.hypot(e.x,e.z);if(d>radius){e.x*=radius/d;e.z*=radius/d;}
}
const STILL=Object.freeze({squash:0,pitch:0,roll:0});
export function reactionPose(e,yaw=e.yaw){
 const u=clamp((e.flash||0)/REACTION_TIME,0,1);
 if(!u)return STILL;
 const strength=(e.impactPower??.55)*(e.impactHeavy?1:.56)*(e.boss?.58:1)*(e.impactDot?.25:1);
 const v=Math.sin(Math.PI*u*.83)*strength,angle=(e.impactYaw??yaw)-yaw;
 // The source hits a readable body-local lean, never turning the enemy's aim.
 return {squash:v*.15,pitch:v*Math.cos(angle)*.24,roll:-v*Math.sin(angle)*.27};
}
export const IMPACT_CUES=Object.freeze({
 crit:{ms:25,kick:.075,priority:1},killChain:{ms:26,kick:.085,priority:1},
 hurt:{ms:32,kick:.13,priority:2},bossDefeat:{ms:42,kick:.16,priority:3}
});
export class ImpactGate{
 constructor(){this.reset();}
 reset(){this.until=0;this.last=-Infinity;this.priority=0;}
 trigger(type,now,reduced=false){
  if(reduced){this.reset();return null;}
  const cue=IMPACT_CUES[type];if(!cue)return null;
  if(now-this.last<450){
   // A hit on the player or the final captain impact may outrank a crit,
   // but cannot extend an ongoing freeze or repeatedly restart it.
   if(cue.priority<=this.priority)return null;
   this.priority=cue.priority;
   return {kick:cue.kick,ms:0};
  }
  this.last=now;this.priority=cue.priority;this.until=now+cue.ms;
  return cue;
 }
 delta(dt,now,reduced=false){if(reduced){this.reset();return dt;}return Math.max(0,Math.min(dt,(now-this.until)*.001));}
}
