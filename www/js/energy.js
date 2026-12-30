// Energy and its active expedition checkpoint live in the SAME profile write.
// A new attempt costs one; resuming never spends. Free recovery prevents an
// unavailable ad or offline device from permanently blocking play.
export const MAX_ENERGY=5, ENERGY_INTERVAL=20*60*1000;
const count=n=>Math.max(0,Math.min(MAX_ENERGY,Math.floor(Number(n)||0)));
export function hydrateEnergy(save,now=Date.now()){
 const old=save.energy;
 save.energy={value:old&&typeof old==='object'?count(old.value):MAX_ENERGY,
   since:Number.isFinite(old?.since)?Math.max(0,old.since):now};
 recoverEnergy(save,now);return save.energy;
}
export function recoverEnergy(save,now=Date.now()){
 const e=save.energy;if(!e)return false;
 if(e.value>=MAX_ENERGY){e.value=MAX_ENERGY;return false;}
 if(now<e.since)return false; // rollback cannot create energy
 const n=Math.floor((now-e.since)/ENERGY_INTERVAL);
 if(!n)return false;
 e.value=Math.min(MAX_ENERGY,e.value+n);
 e.since=e.value===MAX_ENERGY?now:e.since+n*ENERGY_INTERVAL;return true;
}
export function nextEnergySeconds(save,now=Date.now()){
 const e=save.energy;if(e.value>=MAX_ENERGY)return 0;
 return Math.max(0,Math.ceil((e.since+ENERGY_INTERVAL-now)/1000));
}
export function spendEnergy(save,now=Date.now()){
 recoverEnergy(save,now);const e=save.energy;if(e.value<=0)return false;
 if(e.value===MAX_ENERGY)e.since=now;
 e.value--;return true;
}
export function grantEnergy(save,amount,now=Date.now()){
 recoverEnergy(save,now);const e=save.energy;
 e.value=Math.min(MAX_ENERGY,e.value+count(amount));if(e.value===MAX_ENERGY)e.since=now;return e.value;
}
export function refillEnergy(save,now=Date.now()){return grantEnergy(save,MAX_ENERGY,now);}
