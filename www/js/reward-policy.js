// Only one ad can be in flight; each completed request can earn its reward once.
// No artificial wait for voluntary rewarded ads, including older cooldown saves.
export const REWARD_GAP_MS=0;
export class RewardGate{
 constructor(storage,now=()=>Date.now(),gap=REWARD_GAP_MS){
  this.storage=storage;this.now=now;this.gap=gap;this.key='popeye-hero-ad-display-v1';this.serial=0;this.active=null;this.next=0;
  try{const v=+storage?.getItem(this.key);if(gap>0&&Number.isFinite(v))this.next=Math.min(v,now()+gap);}catch{}
 }
 seconds(){return Math.max(0,Math.ceil((this.next-this.now())/1000));}
 begin(){if(this.active!==null||this.seconds()>0)return null;this.active=++this.serial;return this.active;}
 record(){this.next=this.now()+this.gap;try{this.storage?.setItem(this.key,String(this.next));}catch{}}
 finish(token,{shown=false,rewarded=false}={}){if(this.active!==token||token===null)return false;this.active=null;if(shown)this.record();return !!shown&&!!rewarded;}
}
