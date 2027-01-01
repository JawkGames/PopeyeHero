// Common skills for every costume. Permanent upgrades are separate from small
// improvements drafted during a run; no starting spinach is granted.
const s=(id,name,desc,price,cooldown,duration=0,kind='power')=>({id,name,desc,price:price*2,cooldown,duration,kind,icon:'active-'+id});
export const ACTIVE_SKILLS=[
 s('dash','Rüzgâr Atılışı','Baktığın yöne hızla atıl; kısa süre darbelerden korun.',240,9,.28,'hareket'),
 s('roll','Denizci Taklası','5,6 metre öne yuvarlan; takla boyunca dokunulmaz ol ve küçük düşmanları it.',300,12,.48,'hareket'),
 s('spinach','Ispanak Gücü','Güçlen, bağışıklık kazan ve düşmanları it.',480,20,4,'güç'),
 s('sprint','Yelken Koşusu','Kısa süre hareketin hızlanır; atılış mesafesi artar.',280,14,4,'hareket'),
 s('stealth','Sis Pelerini','Görünmez ol; düşmanlar durup seni arar.',520,24,2.8,'savunma'),
 s('shield','Kabarcık Kalkanı','Koruyucu küre, gelen hasarın çoğunu emer.',380,19,4,'savunma'),
 s('invincible','Demir Deri','Geçici tam dokunulmazlık; mermiler hasar vermez.',650,30,2.4,'savunma'),
 s('rage','Öfkeli Kaptan','Bir süre daha hızlı ve güçlü ateş et.',420,20,4.6,'güç'),
 s('wave','Güverte Dalgası','Etrafında kuvvetli bir dalga, hasar verir ve iter.',330,14,0,'saldırı'),
 s('whirl','Çapa Kasırgası','Çevrende dönerek düzenli vurabilen çapa dalgası.',460,19,5,'saldırı'),
 s('heal','Can Simidi','Azami canının bir bölümünü geri kazan.',340,26,0,'savunma'),
 s('freeze','Kutup Nefesi','Yakındaki düşmanları dondur, kaptanları yavaşlat.',500,22,2.3,'element'),
 s('lightning','Yıldırım Çağrısı','En yakın düşmanlara zincir şimşek çaktır.',520,18,0,'element'),
 s('firetrail','Alev İzi','Hareket ederken yerde yanan izler bırak.',410,18,5,'element'),
 s('poison','Zehir Bulutu','Bulunduğun yerde zehirli bir bulut oluştur.',390,17,5,'element'),
 s('decoy','Denizci Tuzağı','Sahte denizciyle yakın düşmanların dikkatini dağıt.',450,23,4.5,'savunma'),
 s('mine','Mayın Tarlası','Yakınına üç patlayan deniz mayını yerleştir.',360,18,8,'saldırı'),
 s('boulder','Kaya Atışı','İleri doğru düşmanları delen iri bir kaya yuvarla.',320,13,0,'saldırı'),
 s('magnet','Hazine Mıknatısı','Bir süre bütün kristal ve ganimetleri kendine çek.',270,22,4,'güç'),
 s('time','Zaman Çapası','Düşmanların ve düşman mermilerinin hızını düşür.',600,28,4,'savunma'),
 s('grapple','Halat Kancası','En yakın düşmanları halatla çekip hasar verir; kaptan yalnız yavaşlar.',410,14,0,'saldırı'),
 s('bubbletrap','Köpük Zindanı','Hedef bölgede köpük tuzağı kurar; düşmanları dondurup hasar verir.',530,21,5,'savunma'),
 s('anchorquake','Çapa Sarsıntısı','Çapayı yere vur, geniş halkada hasar, itme ve kısa sersemletme yarat.',480,17,0,'saldırı'),
 s('turret','Küçük Güverte Nöbetçisi','Sabit yardımcı top bir süre yakındaki düşmanlara ateş eder.',620,25,7,'saldırı'),
 s('rebound','Bumerang Fırtınası','Üç bumerang hedefler arasında seker ve geri döner.',500,18,0,'saldırı'),
 s('spectral','Hayalet Denizci','Yanında dolaşan hayalet yardımcı bir süre güdümlü atış yapar.',660,27,7,'saldırı'),

];
export const SKILL_LIMIT=7,SKILL_MAX=5;
export const SLOT_MILESTONES=[5,10,15,20,25];
export const SLOT_REWARDED_ADS=3;
export function slotCapacity(save,test=false){return test?7:1+SLOT_MILESTONES.filter(n=>(+save.cleared||0)>=n).length+Number((+save.slotAdProgress||0)>=SLOT_REWARDED_ADS);}
export function applySlotReward(save,completed,expected){const p=clamp(Math.floor(+save.slotAdProgress||0),0,3);if(!completed||p>=3||p!==expected)return false;save.slotAdProgress=p+1;return true;}
const ids=new Set(ACTIVE_SKILLS.map(x=>x.id));
export const skillDef=id=>ACTIVE_SKILLS.find(x=>x.id===id);
export const skillGold=(id,level)=>Math.round((skillDef(id)?.price||0)*2**Math.max(0,level));
export const skillAdCount=level=>2**Math.max(0,level);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
// v3 spans the full safe width. v1→v2 was a right-anchored 1.75×
// expansion; preserve the old right-anchored position when expanding again.
export const SKILL_REGION_SCALE=1.75, SKILL_LAYOUT_VERSION=3;
export function migrateSkillLayout(save,widthRatio=1){
 const version=+save.skillLayoutVersion||0;
 if(version>=SKILL_LAYOUT_VERSION)return false;
 const migrate=list=>Array.isArray(list)?list.map(s=>s&&typeof s==='object'?{...s,
   x:Number.isFinite(s.x)?1-(1-s.x)/(version<2?SKILL_REGION_SCALE:1)/widthRatio:s.x,
   y:Number.isFinite(s.y)?1-(1-s.y)/(version<2?SKILL_REGION_SCALE:1):s.y
 }:s):list;
 for(const key of ['activeSlots','pendingActiveSlots'])save[key]=migrate(save[key]);
 if(save.runCheckpoint?.active?.slots)save.runCheckpoint.active.slots=migrate(save.runCheckpoint.active.slots);
 save.skillLayoutVersion=SKILL_LAYOUT_VERSION;return true;
}
export const SLOT_SPOTS=[[.86,.84],[.64,.67],[.86,.48],[.64,.29],[.86,.14],[.42,.84],[.42,.46]];
const SLOT_EDGE=.15/SKILL_REGION_SCALE;
const spots=SLOT_SPOTS;
const scaleOf=s=>clamp(Number.isFinite(+s.size)?+s.size:1,.5,2);
// The viewport's physical dimensions are used for collision/snap distance,
// never the stretched normalized coordinate plane.
const defaultGeometry={width:1,height:1,diameter:2*SLOT_EDGE,padding:0};
const edges=(s,g)=>[Math.min(.49,(g.diameter*scaleOf(s)/2+g.padding)/g.width),Math.min(.49,(g.diameter*scaleOf(s)/2+g.padding)/g.height)];
function positionSlot(s,x=s.x,y=s.y,g=null){
 s.size=scaleOf(s);const [mx,my]=g?edges(s,g):[0,0];
 s.x=clamp(x,mx,1-mx);s.y=clamp(y,my,1-my);return s;
}
const separation=(a,b,g)=>Math.hypot((a.x-b.x)*g.width,(a.y-b.y)*g.height);
function placePair(a,b,g=defaultGeometry){
 const offset=g.diameter*.47*(scaleOf(a)+scaleOf(b))/2/g.width;
 const [mx]=edges(a,g);
 const roomL=b.x-mx,roomR=1-mx-b.x;
 const sign=a.x<b.x&&roomL>=offset?-1:a.x>b.x&&roomR>=offset?1:roomR>=roomL?1:-1;
 positionSlot(a,b.x+sign*offset,b.y,g);
}
export function resizeSkillSlot(slots,id,delta,g=defaultGeometry){
 const s=slots.find(x=>x.id===id);if(!s)return false;
 s.size=clamp(Math.round((scaleOf(s)+delta)*100)/100,.5,2);positionSlot(s,s.x,s.y,g);
 const other=slots.find(a=>a.id===s.link&&a.link===s.id);
 if(other){positionSlot(other,other.x,other.y,g);placePair(s,other,g);}
 return s.size;
}

export function hydrateActive(save,capacityOverride=null){
 const levels={};for(const k of ACTIVE_SKILLS)levels[k.id]=clamp(Math.floor(Number(save.activeLevels?.[k.id])||0),0,5);
 save.activeLevels=levels;save.slotAdProgress=clamp(Math.floor(+save.slotAdProgress||0),0,3);
 const seen=new Set(),capacity=capacityOverride??slotCapacity(save);
 const clean=(list)=> (Array.isArray(list)?list:[]).filter(x=>x&&ids.has(x.id)&&levels[x.id]>0&&!seen.has(x.id)&&seen.add(x.id)).map((x,i)=>({
   id:x.id,x:Number.isFinite(x.x)?x.x:spots[i%7][0],y:Number.isFinite(x.y)?x.y:spots[i%7][1],size:scaleOf(x),link:ids.has(x.link)?x.link:null
 })).map(s=>positionSlot(s));
 const active=clean(save.activeSlots),pending=clean(save.pendingActiveSlots);
 save.activeSlots=active.slice(0,capacity);save.pendingActiveSlots=[...active.slice(capacity),...pending];
 normalizeLinks(save.activeSlots);for(const s of save.pendingActiveSlots)s.link=null;
 const ads={};for(const k of ACTIVE_SKILLS){const l=levels[k.id];ads[k.id]=l<5?clamp(Math.floor(Number(save.activeAds?.[k.id])||0),0,skillAdCount(l)-1):0;}
 save.activeAds=ads;return save;
}
function normalizeLinks(slots){
 for(const a of slots){const b=slots.find(x=>x.id===a.link);if(!b||a.id===b.id||b.link!==a.id)a.link=null;}
}
export function skillLevel(save,id,test=false){return test&&ids.has(id)?5:save.activeLevels[id]||0;}
export function buySkillRank(save,id){
 if(!ids.has(id))return false;const level=skillLevel(save,id);
 if(level>=5||save.coins<skillGold(id,level))return false;
 save.coins-=skillGold(id,level);save.activeLevels[id]=level+1;save.activeAds[id]=0;return true;
}
export function rewardSkillRank(save,id,completed,expectedRank){
 if(!completed||!ids.has(id))return {accepted:false,rankUp:false};
 const level=skillLevel(save,id);if(level>=5||level!==expectedRank)return {accepted:false,rankUp:false};
 const next=(save.activeAds[id]||0)+1;
 if(next>=skillAdCount(level)){save.activeLevels[id]=level+1;save.activeAds[id]=0;return {accepted:true,rankUp:true};}
 save.activeAds[id]=next;return {accepted:true,rankUp:false};
}
export function unpair(slots,id){
 const a=slots.find(x=>x.id===id);if(!a)return false;
 const old=a.link;a.link=null;const b=slots.find(x=>x.id===old);if(b&&b.link===id)b.link=null;
 return !!old;
}
export function equipSkill(save,id,replace=null,test=false){
 if(!ids.has(id)||!skillLevel(save,id,test))return false;
 if(save.activeSlots.some(a=>a.id===id))return true;
 const cap=slotCapacity(save,test),pending=save.pendingActiveSlots??=([]);
 const oldPending=pending.find(a=>a.id===id);
 function take(p){const s=oldPending?{...oldPending,link:null}:p;save.pendingActiveSlots=pending.filter(a=>a.id!==id);return positionSlot(s);}
 if(save.activeSlots.length>=cap){
   const idx=save.activeSlots.findIndex(a=>a.id===replace);if(idx<0)return false;
   const old=save.activeSlots[idx];unpair(save.activeSlots,old.id);
   pending.push({...old,link:null});
   save.activeSlots[idx]=take({id,x:old.x,y:old.y,size:1,link:null});return true;
 }
 const spot=spots.find(([x,y])=>!save.activeSlots.some(s=>Math.hypot(s.x-x,s.y-y)<.15/SKILL_REGION_SCALE))||spots[save.activeSlots.length%spots.length];
 save.activeSlots.push(take({id,x:spot[0],y:spot[1],size:1,link:null}));return true;
}
export function unequipSkill(save,id){
 const slot=save.activeSlots.find(s=>s.id===id);if(!slot)return;
 unpair(save.activeSlots,id);
 save.pendingActiveSlots=[...(save.pendingActiveSlots||[]).filter(s=>s.id!==id),{...slot,link:null}];
 save.activeSlots=save.activeSlots.filter(s=>s.id!==id);
}
export function moveSkillSlot(slots,id,x,y,snap=true,g=defaultGeometry){
 const a=slots.find(s=>s.id===id);if(!a)return {link:null};
 const was=unpair(slots,id);positionSlot(a,x,y,g);
 if(snap){const candidate=slots.filter(s=>s!==a).map(s=>({slot:s,at:positionSlot({...s},s.x,s.y,g)})).sort((b,c)=>separation(b.at,a,g)-separation(c.at,a,g))[0];
   if(candidate&&separation(candidate.at,a,g)<g.diameter*.53*(scaleOf(a)+scaleOf(candidate.slot))/2){
     const target=candidate.slot;positionSlot(target,target.x,target.y,g);unpair(slots,target.id);placePair(a,target,g);a.link=target.id;target.link=a.id;
   }
 }
 return {link:a.link,unlinked:was&&!a.link};
}
export const skillGroup=(slots,id)=>{
 const a=slots.find(x=>x.id===id);if(!a)return [];
 return a.link&&slots.some(x=>x.id===a.link&&x.link===id)?[a.id,a.link]:[a.id];
};
export function activeSetup(save,test=false){
 return {levels:Object.fromEntries(ACTIVE_SKILLS.map(s=>[s.id,skillLevel(save,s.id,test)])),slots:save.activeSlots.slice(0,slotCapacity(save,test)).map(s=>({...s})),capacity:slotCapacity(save,test)};
}
export function skillValues(id,level,boost=0){
 const def=skillDef(id);if(!def)return null;
 const n=clamp(level,1,5),factor=(1+(n-1)*.19)*(1+clamp(boost,0,2)*.10);
 return {factor,cooldown:Math.max(5,def.cooldown*(1-(n-1)*.055)),duration:def.duration*(1+(n-1)*.11)*(1+clamp(boost,0,2)*.10)};
}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const angle=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
const boundary=(o,r)=>{const d=Math.hypot(o.x,o.z);if(d>r){o.x*=r/d;o.z*=r/d;}};
export class ActiveSkills {
 constructor(run,setup={},arenaRadius,playerRadius){
   this.run=run;this.arenaRadius=arenaRadius;this.playerRadius=playerRadius;
   const clean=hydrateActive({activeLevels:setup?.levels,activeSlots:setup?.slots},setup?.capacity??Math.min(7,setup?.slots?.length||1));
   this.slots=clean.activeSlots;this.levels=clean.activeLevels;
   this.cooldowns=Object.fromEntries(this.slots.map(s=>[s.id,0]));this.maxCooldown={};
   this.effects={};this.zones=[];this.motion=null;this.decoy=null;this.turret=null;this.spectral=null;this.clock={};
 }
 equipped(id){return this.slots.some(s=>s.id===id);}
 ready(id){return this.equipped(id)&&(this.cooldowns[id]||0)<=1e-4;}
 left(id){return this.cooldowns[id]||0;}
 fraction(id){return 1-clamp(this.left(id)/(this.maxCooldown[id]||1),0,1);}
 value(id){const v=skillValues(id,this.levels[id]||1,this.run.ranks['active_'+id]||0);v.cooldown=Math.max(4,v.cooldown*(1-(this.run.gear?.cooldown||0)));return v;}
 buff(id){return this.effects[id]?.left>0?this.effects[id]:null;}
 rate(){return this.buff('rage')?1+.53*this.buff('rage').factor:1;}
 damage(){return this.buff('rage')?1+.20*this.buff('rage').factor:1;}
 speed(){return this.buff('sprint')?1+.30*this.buff('sprint').factor:1;}
 enemySpeed(){return this.buff('time')?Math.max(.40,1-.30*this.buff('time').factor):1;}
 invisible(){return !!this.buff('stealth');}
 protected(){return !!this.buff('invincible');}
 shield(){return this.buff('shield')?Math.min(.82,.48*this.buff('shield').factor):0;}
 target(p){return this.decoy&&this.buff('decoy')?this.decoy:p;}
 set(id,v){this.effects[id]={left:v.duration,total:v.duration,factor:v.factor};this.clock[id]=0;}
 motionStart(id,distance,duration){
   const p=this.run.player;
   if(this.motion){this.motion.remaining+=distance*.72;this.motion.distance+=distance*.72;this.motion.total+=duration;this.motion.roll=this.motion.roll||id==='roll';}
   else this.motion={remaining:distance,distance,elapsed:0,total:duration,yaw:p.moveYaw??p.yaw,roll:id==='roll'};
 }
 zone(kind,x,z,r,life,damage){
   if(this.zones.length>=36)this.zones.shift();
   const o={kind,x,z,r,life,damage,tick:0};boundary(o,this.arenaRadius-.22);this.zones.push(o);
 }
 useGroup(id){
   if(this.run.result||this.run.offers||this.run.bossIntro||this.run.defeatDelay)return [];
   // Each ready member executes exactly once, the other can still be cooling.
   return skillGroup(this.slots,id).filter(k=>this.use(k));
 }
 use(id){
   const r=this.run,p=r.player;if(!this.ready(id)||r.result||r.offers)return false;
   const v=this.value(id),f=v.factor,damage=r.damage();
   if(id==='spinach'&&p.power>0)return false;
   this.cooldowns[id]=v.cooldown;this.maxCooldown[id]=v.cooldown;
   if(v.duration>0)this.set(id,v);
   r.emit('activeSkill',p.x,p.z,{id,rank:this.levels[id]});
   switch(id){
    case 'dash':this.motionStart(id,2.3*f,v.duration);p.invul=Math.max(p.invul,v.duration+.10);break;
    case 'roll':this.motionStart(id,5.6*f,v.duration);p.invul=Math.max(p.invul,v.duration+.10);r.explode(p.x,p.z,1.4*f,damage*.55,true,'blast');break;
    case 'spinach':
      p.power=v.duration+(r.ranks.fury||0)*2;p.invul=Math.max(p.invul,p.power);
      r.emit('skill',p.x,p.z,p.power);r.explode(p.x,p.z,3.5*f,damage*2.2*f,true);
      for(const s of r.shots)if(s.enemy)s.life=0;break;
    case 'sprint':case 'stealth':case 'shield':case 'invincible':case 'rage':case 'time':break;
    case 'wave':r.explode(p.x,p.z,3.0*f,damage*2.0*f,true,'blast');break;
    case 'whirl':break;
    case 'heal':r.heal(Math.round(p.maxHp*Math.min(.65,.27*f)));break;
    case 'freeze':
      for(const e of r.enemies)if(dist(p,e)<3.8*f){e.slow=Math.max(e.slow,v.duration*1.25);if(!e.boss)e.frozen=Math.max(e.frozen||0,v.duration);}
      r.emit('slow',p.x,p.z,3.8*f);break;
    case 'lightning':{
      const nearby=r.enemies.filter(e=>e.hp>0&&dist(e,p)<9*f).sort((a,b)=>dist(a,p)-dist(b,p)).slice(0,Math.min(9,Math.round(3*f)));
      let from=p;for(const e of nearby){r.strike(e,damage*2.7*f,'blast');r.emit('chain',from.x,from.z,{x:e.x,z:e.z});r.emit('electric',e.x,e.z,e.r);from=e;}break;
    }
    case 'firetrail':this.zone('fire',p.x,p.z,.87*f,2.7,damage*1.25*f);break;
    case 'poison':this.zone('poison',p.x,p.z,2.25*f,v.duration,damage*.72*f);break;
    case 'decoy':this.decoy={x:p.x+Math.sin(p.yaw)*2.8,z:p.z+Math.cos(p.yaw)*2.8};boundary(this.decoy,this.playerRadius);break;
    case 'mine':for(let i=0;i<3;i++){const a=p.yaw+(i-1)*.9;this.zone('mine',p.x+Math.sin(a)*1.8,p.z+Math.cos(a)*1.8,.55*f,v.duration,damage*3.3*f);}break;
    case 'boulder':r.shot({x:p.x+Math.sin(p.yaw)*.65,z:p.z+Math.cos(p.yaw)*.65,y:.35},'boulder',p.yaw,6.6,damage*2.4*f,.40*f,{pierce:Math.round(3*f),life:1.8*f});break;
    case 'magnet':for(const d of r.drops)d.pull=true;break;
    case 'grapple':{
      const near=r.enemies.filter(e=>e.hp>0&&dist(e,p)<7.5*f).sort((a,b)=>dist(a,p)-dist(b,p)).slice(0,Math.min(6,Math.ceil(2.4*f)));
      for(const e of near){r.emit('grappleLink',p.x,p.z,{x:e.x,z:e.z});if(!e.boss){const a=angle(e,p),d=Math.min(dist(e,p)-e.r-1.2,3.2*f);if(d>0){e.x+=Math.sin(a)*d;e.z+=Math.cos(a)*d;}}e.slow=Math.max(e.slow,1.2);r.strike(e,damage*1.65*f,'blast',p,false);}
      break;
    }
    case 'bubbletrap':{
      const near=r.nearest(p),a=near?angle(p,near):p.yaw,d=near?Math.min(3.3,dist(p,near)):2.6;
      this.zone('bubble',p.x+Math.sin(a)*d,p.z+Math.cos(a)*d,1.75*f,v.duration,damage*.46*f);break;}
    case 'anchorquake':
      r.explode(p.x,p.z,3.15*f,damage*2.15*f,true,'blast');
      for(const e of r.enemies)if(e.hp>0&&dist(e,p)<3.4*f){e.slow=Math.max(e.slow,1.2);if(!e.boss)e.frozen=Math.max(e.frozen||0,.6);}
      break;
    case 'turret':this.turret={x:p.x+Math.sin(p.yaw)*1.25,z:p.z+Math.cos(p.yaw)*1.25,yaw:p.yaw};boundary(this.turret,this.playerRadius);break;
    case 'rebound':for(let j=-1;j<=1;j++)r.shot({x:p.x,z:p.z,y:.72},'boomerang',p.yaw+j*.55,12,damage*.92*f,.24,{bounce:Math.round(2*f),pierce:0,life:2.6,range:9*f});break;
    case 'spectral':this.spectral={x:p.x+.8,z:p.z-.8,yaw:p.yaw};break;

   }
   return true;
 }
 spinachPickup(value){
   if(this.equipped('spinach')){
     this.cooldowns.spinach=Math.max(0,this.left('spinach')-(this.maxCooldown.spinach||this.value('spinach').cooldown)*(value+.08*(this.run.ranks.reserve||0)));
     if(this.run.ranks.reserve)this.run.heal(4*this.run.ranks.reserve);
   }
 }
 step(dt){
   const r=this.run,p=r.player;
   for(const id of Object.keys(this.cooldowns)){
     const fast=id==='spinach'?1+(r.ranks.watch||0)*.35:1;
     this.cooldowns[id]=Math.max(0,this.cooldowns[id]-dt*fast);
   }
   for(const [k,v] of Object.entries(this.effects)){v.left=Math.max(0,v.left-dt);if(!v.left)delete this.effects[k];}
   if(!this.buff('decoy'))this.decoy=null;
   if(!this.buff('turret'))this.turret=null;if(!this.buff('spectral'))this.spectral=null;
   const m=this.motion;
   if(m){
     const speed=(m.distance/m.total)*(m.roll?1.1:1)*this.speed();
     const travel=Math.min(m.remaining,dt*Math.max(5,speed));
     p.x+=Math.sin(m.yaw)*travel;p.z+=Math.cos(m.yaw)*travel;boundary(p,this.playerRadius);
     m.remaining-=travel;m.elapsed+=dt;p.invul=Math.max(p.invul,.10);p.moving=true;
     p.yaw=m.yaw;
     if(m.roll){for(const e of r.enemies)if(dist(p,e)<e.r+.55&&!e.boss)e.slow=Math.max(e.slow,.6);}
     if(m.remaining<=.001)this.motion=null;
   }
   if(this.buff('magnet'))for(const d of r.drops)d.pull=true;
   if(this.buff('whirl')){
     this.clock.whirl=(this.clock.whirl||0)-dt;
     if(this.clock.whirl<=0){this.clock.whirl=.60;r.explode(p.x,p.z,2.1*this.buff('whirl').factor,r.damage()*.66*this.buff('whirl').factor,false,'blast');}
   }
   if(this.buff('firetrail')){
     this.clock.firetrail=(this.clock.firetrail||0)-dt;
     if(this.clock.firetrail<=0){this.clock.firetrail=.38;const f=this.buff('firetrail').factor;this.zone('fire',p.x,p.z,.75*f,2.6,r.damage()*.84*f);}
   }
   for(const id of ['turret','spectral']){
     const q=this[id],v=this.buff(id);if(!q||!v)continue;
     if(id==='spectral'){const a=r.time*2.6;q.x+=(p.x+Math.sin(a)*1.65-q.x)*Math.min(1,dt*6);q.z+=(p.z+Math.cos(a)*1.65-q.z)*Math.min(1,dt*6);}
     this.clock[id]=(this.clock[id]||0)-dt;
     const target=r.nearest(q);
     if(target&&dist(q,target)<10){q.yaw=angle(q,target);if(this.clock[id]<=0){this.clock[id]=Math.max(.30,(id==='turret'?.60:.72)/Math.sqrt(v.factor));r.shot({x:q.x+Math.sin(q.yaw)*.4,z:q.z+Math.cos(q.yaw)*.4,y:.61},id==='turret'?'cannon':'fish',q.yaw,10,r.damage()*.73*v.factor,.16,{life:1.4,homing:id==='spectral',homingTarget:target});r.emit('activeSkill',q.x,q.z,{id,rank:this.levels[id]});}}
   }
   this.zones=this.zones.filter(z=>{
     z.life-=dt;z.tick-=dt;if(z.life<=0)return false;
     const targets=r.enemies.filter(e=>e.hp>0&&dist(e,z)<z.r+e.r);
     if(z.kind==='mine'&&targets.length){r.explode(z.x,z.z,1.65*z.r+.65,z.damage,true,'blast');return false;}
     if(z.kind!=='mine'&&z.tick<=0){
       z.tick=.75;for(const e of targets){r.strike(e,z.damage,'blast',z,false);if(z.kind==='poison'){e.poison=1.7;e.poisonPower=Math.max(e.poisonPower,z.damage*.23);}else if(z.kind==='bubble'){e.slow=Math.max(e.slow,1.2);if(!e.boss)e.frozen=Math.max(e.frozen||0,.50);}else{e.fire=1.5;e.burnPower=Math.max(e.burnPower,z.damage*.25);}}
     }return true;
   });
   r.skillReady=this.equipped('spinach')?this.fraction('spinach'):0;
 }
}
