// Permanent six-slot talismans. No visual attachment to the Popeye rig.
// The inventory owns individual instances; all combat bonuses are derived from
// the equipped validated IDs. Chest transactions survive a reload.
export const SLOT_MIGRATION=Object.freeze({head:'brooch',rightarm:'ring',leftarm:'bracelet',torso:'necklace',rightfoot:'medallion',leftfoot:'charm'});
const adaptSlot=slot=>SLOT_MIGRATION[slot]||slot;
const adaptItem=i=>i?{...i,slot:adaptSlot(i.slot)}:i;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const int=(n,min,max)=>clamp(Math.floor(Number(n)||0),min,max);
export const SLOTS=Object.freeze([
 {id:'brooch',name:'Broş',stat:'crit',amount:.012},
 {id:'ring',name:'Yüzük',stat:'damage',amount:.022},
 {id:'bracelet',name:'Bileklik',stat:'armor',amount:.012},
 {id:'necklace',name:'Kolye',stat:'hp',amount:5},
 {id:'medallion',name:'Madalyon',stat:'speed',amount:.018},
 {id:'charm',name:'Tılsım',stat:'magnet',amount:.12},
]);
export const RARITIES=Object.freeze([
 {id:'white',name:'Beyaz · Yaygın',weight:25,odds:50,color:'#eaf2f8',factor:1},
 {id:'blue',name:'Mavi · Ender',weight:15,odds:30,color:'#69caff',factor:1.35},
 {id:'purple',name:'Mor · Nadir',weight:6,odds:12,color:'#c292ff',factor:1.82},
 {id:'yellow',name:'Sarı · Efsane',weight:3,odds:6,color:'#ffe568',factor:2.32},
 {id:'orange',name:'Turuncu · Mitik',weight:1,odds:2,color:'#ff9a4d',factor:2.95},
]);
const set=(id,name,stats,bonus,desc,names)=>Object.freeze({id,name,stats,bonus,desc,names});
export const SETS=Object.freeze([
 set('vampire','Vampir',{'lifesteal':.004,crit:.005},{lifesteal:.025,killHeal:1.1},'Can emişi ve yenilen düşmandan iyileşme',['Kan tacı','Kızıl mühür','Gölge tokası','Gece kalbi','Yarasa pençesi','Kızıl çizme']),
 set('tank','Demir Tank',{hp:4,armor:.007},{hp:24,armor:.050},'Azami can ve zırh',['Demir dümen','Kalkan mührü','Çelik bağ','Zırh kalbi','Demir topuk','Zincir taban']),
 set('speed','Rüzgâr',{speed:.012,rate:.012},{speed:.082,rate:.060},'Hareket ve seri atış',['Rüzgâr tacı','Hız mührü','Yelken düğümü','Rüzgâr kalbi','Rüzgâr kanadı','Hız çivisi']),
 set('tempest','Fırtına',{rate:.014,crit:.007},{tempest:1,crit:.036},'Vuruşlar ara sıra yakına yıldırım sıçratır',['Fırtına tacı','Şimşek mührü','Elektrik halkası','Fırtına çekirdeği','Voltaj ayaklığı','Gökgürültüsü']),
 set('treasure','Hazine',{gold:.020,magnet:.060},{gold:.090,magnet:.38,xp:.035},'Altın, XP ve ganimet çekimi',['Hazine tacı','Altın mühür','Pusula bağı','Hazine kalbi','Altın çapa','Ganimet çizmesi']),
 set('guardian','Muhafız',{hp:3,armor:.008},{ward:1,hp:12},'Belirli aralıkta bir darbeyi tamamen durdurur',['Muhafız tacı','Kalkan mührü','Korumalı halka','Muhafız çekirdeği','Kaya tabanı','Kalkan adımı']),
 set('berserker','Öfke',{damage:.020,rage:.008},{damage:.045,rage:.30},'Can azaldıkça gerçek vuruş hasarı artar',['Öfke tacı','Kanatlı yumruk','Alev mührü','Öfke kalbi','Köz adımı','Öfke pençesi']),
 set('tide','Gelgit',{cooldown:.009,magnet:.052},{tide:1,cooldown:.045},'Mermi isabetinde periyodik gelgit darbesi',['Gelgit tacı','Dalga mührü','Mercan bağı','Okyanus kalbi','Köpük izleri','Deniz akıntısı']),
 set('frost','Buzul',{armor:.010,crit:.006},{armor:.040,crit:.055},'Soğukkanlı savunma ve kritik isabet',['Buzul tacı','Kristal mühür','Don halkası','Buz çekirdeği','Kırağı kanadı','Buz tabanı']),
 set('volcano','Volkan',{damage:.017,rate:.010},{damage:.073,rate:.047},'Kesintisiz güçlü ve seri ateş',['Lav tacı','Volkan mührü','Obsidyen halka','Magma kalbi','Köz kanadı','Lav tabanı']),
 set('verdant','Zümrüt',{hp:3,killHeal:.07},{hp:18,killHeal:.85,lifesteal:.012},'Yenilen düşmanlarla ayakta kalma',['Yeşim tacı','Filiz mührü','Sarmaşık halkası','Orman kalbi','Yaprak kanadı','Yeşim tabanı']),
 set('sun','Güneş',{xp:.009,damage:.012},{xp:.048,damage:.050},'Daha hızlı deneyim ve güçlü saldırı',['Güneş tacı','Şafak mührü','Gün ışığı halkası','Güneş çekirdeği','Şafak kanadı','Altın ışık']),
 set('moon','Ay Işığı',{cooldown:.012,crit:.006},{cooldown:.060,crit:.047},'Daha sık aktif yetenek ve kritik vuruş',['Ay tacı','Hilal mührü','Ay taşı halkası','Ay kalbi','Gece kanadı','Ay izi']),
 set('engineer','Mühendis',{rate:.012,cooldown:.006},{rate:.071,cooldown:.040},'Seri atış ve daha kısa yetenek bekleme süresi',['Dişli tacı','Piston mührü','Pirinç halka','Makine çekirdeği','Türbin kanadı','Dişli taban']),
 set('coral','Mercan',{magnet:.085,gold:.012},{magnet:.46,gold:.065,armor:.018},'Geniş toplama alanı, altın ve hafif koruma',['Mercan tacı','İnci mührü','Kabuk halkası','Mercan kalbi','İnci kanadı','Deniz kabuğu']),
 set('specter','Hayalet',{speed:.010,rage:.012},{speed:.048,rage:.24,lifesteal:.012},'Hızlı hareket ve azalan canla güçlenme',['Oniks tacı','Ruh mührü','Sis halkası','Hayalet çekirdeği','Gölge kanadı','Gece izi']),

]);
const mapSet=new Map(SETS.map(s=>[s.id,s])),mapSlot=new Map(SLOTS.map(s=>[s.id,s]));
export const itemIcon=(set,slot)=>'equip-'+set+'-'+adaptSlot(slot);
export const itemName=item=>{const set=mapSet.get(item.set),slot=mapSlot.get(item.slot);return set&&slot?set.name+' · '+slot.name:'Bilinmeyen tılsım';};
export const setDef=id=>mapSet.get(id);
export const CHEST_PRICE=900, CHEST_PITY=7, DAILY_ADS=3;
// Every chest has its own explicit currency, price, icon and exact tier distribution.
// Gem balance is deliberately only a wallet: no grants, drops, or payment hooks.
const chest=(id,name,kind,price,odds,caption,ads=0)=>Object.freeze({id,name,kind,price,odds:Object.freeze(odds),caption,ads,icon:'chest-'+id});
export const CHESTS=Object.freeze([
 chest('token','Kaptan Sandığı','special',0,[50,30,12,6,2],'İlk zafer ve her yeni kaptan zaferi'),
 chest('dailyFree','Günlük Hediye','special',0,[50,30,12,6,2],'Günde bir ücretsiz sandık'),
 chest('gold','Bakır Sandık','gold',900,[50,30,12,6,2],'Temel tılsım sandığı'),
 chest('goldSilver','Gümüş Sandık','gold',1800,[32,39,20,7,2],'Mavi ve mor şansı artar'),
 chest('goldRoyal','Kraliyet Sandığı','gold',4500,[15,35,34,13,3],'Nadir tılsımlar için'),
 chest('goldAdmiral','Amiral Sandığı','gold',10500,[0,25,43,25,7],'En az mavi; yüksek efsane şansı'),
 chest('gemPearl','İnci Elmas Sandığı','gems',144,[0,38,42,16,4],'En az mavi tılsım'),
 chest('gemAmethyst','Ametist Elmas Sandığı','gems',396,[0,0,63,29,8],'En az mor tılsım'),
 chest('gemMythic','Mitik Elmas Sandığı','gems',900,[0,0,35,45,20],'Yüksek efsane ve mitik şansı'),
 chest('adQuick','Denizci Reklam Sandığı','ads',1,[72,22,5,1,0],'Bir tamamlanan ödüllü reklam',1),
 chest('dailyReward','Hazine Reklam Sandığı','ads',3,[50,30,12,6,2],'Üç tamamlanan ödüllü reklam',3),
 chest('adGrand','Kaptanın Reklam Kasası','ads',6,[25,40,25,8,2],'Altı tamamlanan ödüllü reklam',6),
]);
const chestMap=new Map(CHESTS.map(c=>[c.id,c]));
export const chestDef=id=>chestMap.get(id);
export function chestProgress(save,id){
 const e=save.equipment,c=chestDef(id);if(c?.kind!=='ads')return {completed:0,tokens:0};
 return id==='dailyReward'?{completed:e.daily.ads,tokens:e.rewardTokens}:e.adChest[id]||{completed:0,tokens:0};
}
export function chestReady(save,id){
 const e=save.equipment,c=chestDef(id);if(!c||e.pending)return false;
 if(c.kind==='gold')return save.coins>=c.price;
 if(c.kind==='gems')return save.gems>=c.price;
 if(c.kind==='ads')return chestProgress(save,id).tokens>0;
 return id==='token'?e.tokens>0:id==='dailyFree'&&!e.daily.free;
}
export function chestOdds(id,pity=0,first=false){
 const c=chestDef(id)||chestDef('gold'),odds=[...c.odds];
 if(first&&pity>=CHEST_PITY){odds[2]+=odds[0]+odds[1];odds[0]=odds[1]=0;}
 return odds;
}
export const dayKey=(date=new Date())=>date.toISOString().slice(0,10);
export const milestoneCount=cleared=>Number(cleared>=1)+Math.floor(Math.max(0,+cleared||0)/5);
const validDay=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v);
const validTemplate=x=>x&&mapSet.has(x.set)&&mapSlot.has(x.slot)&&Number.isInteger(x.tier)&&x.tier>=0&&x.tier<5;
export function rollRarity(random=Math.random){
 let n=random()*50;for(let i=0;i<RARITIES.length;i++){n-=RARITIES[i].weight;if(n<0)return i;}return 4;
}
export function itemStats(item){
 if(!validTemplate(item))return {};
 const slot=mapSlot.get(item.slot),set=mapSet.get(item.set),factor=RARITIES[item.tier].factor*(1+.19*(int(item.rank,1,5)-1));
 const out={...set.stats};out[slot.stat]=(out[slot.stat]||0)+slot.amount;
 for(const k of Object.keys(out))out[k]=out[k]*factor;
 return out;
}
const zero=()=>({damage:0,hp:0,armor:0,speed:0,rate:0,magnet:0,crit:0,luck:0,gold:0,xp:0,lifesteal:0,killHeal:0,rage:0,tempest:0,tide:0,ward:0,cooldown:0});
const CAP={damage:.65,hp:160,armor:.35,speed:.36,rate:.65,magnet:2.6,crit:.25,luck:.30,gold:.45,xp:.25,lifesteal:.08,killHeal:3.5,rage:.80,tempest:2.2,tide:2.2,ward:2.2,cooldown:.25};
export const neutralGear=()=>({...zero(),setCounts:{},setBonuses:{}});
export function gearBonuses(save){
 const e=save.equipment;if(!e)return neutralGear();
 const totals=neutralGear(),seen=new Set(),byId=new Map(e.inventory.map(x=>[x.uid,x]));
 const add=(stats,f=1)=>{for(const [key,n] of Object.entries(stats))if(Object.hasOwn(CAP,key)&&Number.isFinite(n))totals[key]+=n*f;};
 for(const {id} of SLOTS){const uid=e.equipped[id],i=byId.get(uid);if(!i||i.slot!==id||seen.has(uid))continue;seen.add(uid);add(itemStats(i));totals.setCounts[i.set]=(totals.setCounts[i.set]||0)+1;}
 for(const s of SETS){const n=totals.setCounts[s.id]||0;if(n>=3){const strength=n>=6?2.1:1;totals.setBonuses[s.id]=n>=6?6:3;add(s.bonus,strength);}}
 for(const [k,v] of Object.entries(CAP))totals[k]=clamp(totals[k],0,v);
 return totals;
}
export function hydrateEquipment(save,day=dayKey()){
 const old=save.equipment&&typeof save.equipment==='object'?save.equipment:null;
 const seen=new Set(),inventory=[],legacyMilestone=milestoneCount(save.cleared),newVersion=!old;
 let serial=Math.max(1,int(old?.serial,1,1e9));
 for(const raw of Array.isArray(old?.inventory)?old.inventory:[]){
  const i=adaptItem(raw);
  if(!validTemplate(i))continue;
  let uid=String(i.uid??'');if(!/^e\d+$/.test(uid)||seen.has(uid)){while(seen.has('e'+serial))serial++;uid='e'+serial++;}
  seen.add(uid);serial=Math.max(serial,Number(uid.slice(1))+1);
  inventory.push({uid,set:i.set,slot:i.slot,tier:i.tier,rank:int(i.rank,1,5)});
 }
 const byId=new Map(inventory.map(i=>[i.uid,i])),equipped={};
 for(const s of SLOTS){const legacy=Object.keys(SLOT_MIGRATION).find(k=>SLOT_MIGRATION[k]===s.id);const uid=old?.equipped?.[s.id]??old?.equipped?.[legacy],i=byId.get(uid);if(i&&i.slot===s.id)equipped[s.id]=uid;}
 const discovered={};for(const [k,v] of Object.entries(old?.discovered||{})){const [set,oldSlot]=k.split(':');const slot=adaptSlot(oldSlot);if(v&&mapSet.has(set)&&mapSlot.has(slot))discovered[set+':'+slot]=true;}
 for(const i of inventory)discovered[i.set+':'+i.slot]=true;
 const daily=old?.daily||{},pending=old?.pending?{...old.pending,candidates:Array.isArray(old.pending.candidates)?old.pending.candidates.map(adaptItem):old.pending.candidates}:null;
 save.gems=int(save.gems,0,1e9);
 const adChest={};for(const id of ['adQuick','adGrand']){const raw=old?.adChest?.[id];adChest[id]={completed:int(raw?.completed,0,1e9),tokens:int(raw?.tokens,0,1e9)};}
 const e={version:3,adChest,serial,sequence:Math.max(1,int(old?.sequence,1,1e9)),inventory,equipped,discovered,essence:int(old?.essence,0,1e9),
   tokens:newVersion?1+legacyMilestone:int(old.tokens,0,1e9),milestone:newVersion?legacyMilestone:int(old?.milestone,0,1e9),rewardTokens:int(old?.rewardTokens,0,1e9),
   opened:int(old?.opened,0,1e9),pity:int(old?.pity,0,CHEST_PITY),daily:{day:validDay(daily.day)?daily.day:day,free:!!daily.free,ads:int(daily.ads,0,1e9),adIssued:!!daily.adIssued||daily.ads>=DAILY_ADS},
   pending:null
 };
 if(pending&&typeof pending.id==='string'&&Array.isArray(pending.candidates)&&pending.candidates.length===3&&pending.candidates.every(validTemplate)){
   e.pending={id:pending.id,origin:chestDef(pending.origin)?pending.origin:'token',candidates:pending.candidates.map(({set,slot,tier})=>({set,slot,tier})),rerolls:int(pending.rerolls,0,1)};
 }
 // Old purchased training remains exactly in save.stats and is applied once by Run.
 save.equipment=e;refreshDaily(save,day);return save;
}
export function refreshDaily(save,day=dayKey()){
 const e=save.equipment;if(!validDay(day))return false;
 // Local clock rollback never reclaims an earlier daily box.
 if(day>e.daily.day){e.daily={day,free:false,ads:e.daily.ads,adIssued:e.daily.adIssued};return true;}return false;
}
export function awardMilestone(save,stage){
 const e=save.equipment,n=milestoneCount(stage);if(n<=e.milestone)return 0;
 const gain=n-e.milestone;e.milestone=n;e.tokens+=gain;return gain;
}
export function dailyAdReward(save,rewarded,expectedDay,expectedProgress){
 const e=save.equipment,d=e.daily;
 if(!rewarded||d.day!==expectedDay||d.ads!==expectedProgress )return false;
 d.ads++;
 if(d.ads%DAILY_ADS===0){d.adIssued=true;e.rewardTokens++;}
 return true;
}
export function applyAdChest(save,id,rewarded,expected){
 const c=chestDef(id);if(!rewarded||c?.kind!=='ads'||save.equipment.pending)return false;
 if(id==='dailyReward')return dailyAdReward(save,true,save.equipment.daily.day,expected);
 const state=save.equipment.adChest[id];if(state.completed!==expected)return false;
 state.completed++;if(state.completed%c.ads===0)state.tokens++;
 return true;
}
function sampleOdds(odds,random){let n=Math.max(0,Math.min(.999999999,random()))*100;for(let i=0;i<5;i++){n-=odds[i];if(n<0)return i;}return 4;}
export function candidates(pity,random=Math.random,origin='gold'){
 const out=[],seen=new Set();
 for(let i=0;i<3;i++){
   const tier=sampleOdds(chestOdds(origin,pity,i===0),random);
   // Draw each rarity exactly once. A duplicate item at the same tier is
   // selected from remaining items at THAT tier, never by rerolling odds.
   const eligible=SETS.flatMap(s=>SLOTS.map(sl=>({set:s.id,slot:sl.id,tier}))).filter(x=>!seen.has(x.set+':'+x.slot+':'+tier));
   const x=eligible[Math.min(eligible.length-1,Math.floor(Math.max(0,random())*eligible.length))];
   seen.add(x.set+':'+x.slot+':'+tier);out.push(x);
 }
 return out;
}
export function openChest(save,origin,day=dayKey(),random=Math.random){
 const e=save.equipment,c=chestDef(origin);if(e.pending||!c)return null;
 refreshDaily(save,day);if(!chestReady(save,origin))return null;
 // Pick first, then debit synchronously and persist the exact offers.
 const items=candidates(e.pity,random,origin);
 if(c.kind==='gold')save.coins-=c.price;
 else if(c.kind==='gems')save.gems-=c.price;
 else if(origin==='token')e.tokens--;
 else if(origin==='dailyFree')e.daily.free=true;
 else if(origin==='dailyReward')e.rewardTokens--;
 else if(c.kind==='ads')e.adChest[origin].tokens--;
 e.pending={id:'c'+e.sequence++,origin,rerolls:0,candidates:items};return e.pending;
}
export function rerollChest(save,id,rewarded,random=Math.random){
 const e=save.equipment,p=e.pending;if(!rewarded||!p||p.id!==id||p.rerolls)return false;
 p.rerolls=1;p.candidates=candidates(e.pity,random,p.origin);return true;
}
function awardItem(e,t){
 const item={uid:'e'+e.serial++,set:t.set,slot:t.slot,tier:t.tier,rank:1};
 e.inventory.push(item);e.discovered[item.set+':'+item.slot]=true;return item;
}
export function resolveChest(save,id,choice,rewarded=false){
 const e=save.equipment,p=e.pending;if(!p||p.id!==id)return null;
 if(choice==='all'&&!rewarded)return null;
 if(choice!=='all'&&(!Number.isInteger(choice)||choice<0||choice>=3))return null;
 // Clear before awarding; repeated callbacks cannot grant duplicates.
 e.pending=null;e.opened++;e.pity=p.candidates.some(i=>i.tier>=2)?0:Math.min(CHEST_PITY,e.pity+1);
 const items=(choice==='all'?p.candidates:[p.candidates[choice]]).map(t=>awardItem(e,t));return items;
}
export function equipItem(save,uid){
 const e=save.equipment,i=e.inventory.find(x=>x.uid===uid);if(!i)return false;e.equipped[i.slot]=uid;return true;
}
export function unequipItem(save,slot){if(!mapSlot.has(slot)||!save.equipment.equipped[slot])return false;delete save.equipment.equipped[slot];return true;}
export function compareItem(save,uid){
 const item=save.equipment.inventory.find(i=>i.uid===uid);if(!item)return null;
 const before=gearBonuses(save),after=gearBonuses({...save,equipment:{...save.equipment,equipped:{...save.equipment.equipped,[item.slot]:uid}}}),delta={};
 for(const k of Object.keys(CAP))if(Math.abs(after[k]-before[k])>1e-5)delta[k]=after[k]-before[k];return {before,after,delta};
}
export function findDuplicate(save,uid){
 const e=save.equipment,a=e.inventory.find(i=>i.uid===uid);return a&&e.inventory.find(i=>i.uid!==uid&&i.set===a.set&&i.slot===a.slot&&i.tier===a.tier&&i.rank===1&&!Object.values(e.equipped).includes(i.uid));
}
export const forgeCost=item=>8*(item.tier+1)*item.rank;
export function forgeItem(save,uid,useDuplicate){
 const e=save.equipment,item=e.inventory.find(i=>i.uid===uid);if(!item||item.rank>=5)return false;
 if(useDuplicate){const duplicate=findDuplicate(save,uid);if(!duplicate)return false;e.inventory=e.inventory.filter(i=>i.uid!==duplicate.uid);}
 else {const cost=forgeCost(item);if(e.essence<cost)return false;e.essence-=cost;}
 item.rank++;return true;
}
export function salvageValue(item){return [5,9,15,25,42][item.tier]+(item.rank-1)*3*(item.tier+1);}
export function salvageItem(save,uid){
 const e=save.equipment;if(Object.values(e.equipped).includes(uid))return false;const item=e.inventory.find(i=>i.uid===uid);if(!item)return false;
 e.essence+=salvageValue(item);e.inventory=e.inventory.filter(i=>i.uid!==uid);return true;
}
