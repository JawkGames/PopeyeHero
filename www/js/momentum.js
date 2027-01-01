// Kill-chain and expedition milestones. Rewards are run-local, saved with
// checkpoints, and granted only once per milestone. No ads or timers needed.
export const CHAIN_WINDOW=4.5;
export const MILESTONES=[.025,.15,.40,.70];
const coins=[5,8,12,18];
export function milestoneTargets(total){
  return MILESTONES.map((part,i)=>Math.max(i+1,i===0?Math.min(15,Math.ceil(total*part)):Math.ceil(total*part)));
}
export function createMomentum(total,kills=0){
  const targets=milestoneTargets(total);
  return {streak:0,best:0,last:-1e9,rewards:targets.filter(t=>t<=kills).length,bonus:0,targets};
}
export function chainCount(m,time){return time-m.last<=CHAIN_WINDOW?m.streak:0;}
export function registerDefeat(m,time,kills){
  m.streak=chainCount(m,time)+1;m.last=time;m.best=Math.max(m.best,m.streak);
  let gold=0,cleared=0;
  while(m.rewards<m.targets.length && kills>=m.targets[m.rewards]){
    gold+=coins[m.rewards++];cleared++;
  }
  m.bonus+=gold;
  return {gold,cleared,streak:m.streak,announcement:[5,10,20,35,50,75,100].includes(m.streak)||m.streak>100&&m.streak%50===0};
}
// A short opening burst, a readable ebb, and a peak at the end of every
// wave. Integral of the density curve is exactly 1, so quotas, bosses,
// elapsed wave semantics and eventual enemy clearance remain unchanged.
export function pacedFraction(t,wave){
  t=Math.max(0,Math.min(1,t));
  const intensity=[.18,.23,.28][Math.max(0,Math.min(2,wave-1))];
  // zero at both endpoints; bounded derivative (positive at all times).
  return Math.max(0,Math.min(1,t+intensity*Math.sin(2*Math.PI*t)/(2*Math.PI)+.10*Math.sin(4*Math.PI*t)/(4*Math.PI)));
}
export function joystickVector(x,y){
  const d=Math.hypot(x,y);if(d<3)return [0,0];
  const strength=Math.min(1,(d-3)/28);
  return [x/d*strength,y/d*strength];
}
