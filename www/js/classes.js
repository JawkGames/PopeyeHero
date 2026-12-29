// Classes are separate outfits, weapons and run traits, not color variants.
// Monetary items are not sold until a native store supplies verified purchases.
export const classes = [
  {id:'sailor',name:'Klasik Popeye',title:'Denizci',style:0,weapon:null,price:0,mode:'free',trait:'Klasik güverte topu; dengeli bir başlangıç.',tint:0x2468a9},
  {id:'guard',name:'Liman Muhafızı',title:'Yakın mesafe',style:1,weapon:6,price:4200,mode:'gold',trait:'Beşli saçma; yakın menzilde güçlü. +%15 azami can.',hp:1.15,tint:0x995b2f},
  {id:'engineer',name:'Makineci Popeye',title:'Seri tarama',style:2,weapon:7,price:7200,mode:'gold',trait:'Düşük hasarlı çok hızlı seri atış; +%10 hareket.',speed:1.10,tint:0xe78b32},
  {id:'diver',name:'Derin Denizci',title:'Zıpkın ustası',style:3,weapon:1,price:5,mode:'ads',trait:'Zıpkın 4 düşmanı deler; +%20 toplama alanı.',magnet:1.2,tint:0x127e9a},
  {id:'pirate',name:'Korsan Popeye',title:'Patlayıcı',style:4,weapon:3,price:11500,mode:'gold',trait:'Güçlü patlayıcılar ve başlangıç Patlayıcı Çekirdek.',starter:{splash:1},tint:0xa5362b},
  {id:'frost',name:'Buzul Popeye',title:'Element ustası',style:5,weapon:5,price:18000,mode:'gold',trait:'İlk andan buz mermileri; düşmanları dondurur.',starter:{frostbite:1},hp:1.12,tint:0x5cccec},
  {id:'storm',name:'Yıldırım Popeye',title:'Efsanevi enerji',style:6,weapon:8,price:30000,mode:'gold',trait:'Her atış elektrikli, yakındaki düşmanlara sıçrar.',starter:{stormshot:1},tint:0xf4b72f},
  {id:'inferno',name:'Alev Amiral',title:'Premium ateş',style:7,weapon:9,price:45000,mode:'gold',premiumSku:'hero.costume.inferno',trait:'Her atış alevli; güçlü yanma ve alev izi.',starter:{firebrand:1,ember:1},tint:0xe83a21},
  {id:'cosmic',name:'Galaksi Kaptanı',title:'Premium teknoloji',style:8,weapon:4,price:60000,mode:'gold',premiumSku:'hero.costume.cosmic',trait:'Güdümlü enerji baloncukları; +%10 hareket.',starter:{seek:1,range:1},speed:1.10,tint:0x7643c6},
  {id:'berserker',name:'Öfkeli Barbar Popeye',title:'Son güç',style:9,weapon:6,price:9800,mode:'gold',trait:'Can azaldıkça hasar en fazla %65 artar. +%8 azami can.',rage:.65,hp:1.08,tint:0xa85b2b},
  {id:'vampire',name:'Gece Kaptanı Popeye',title:'Can emişi',style:10,weapon:2,price:12800,mode:'gold',trait:'İsabet hasarının %5’i kadar can emer; saniyelik iyileşme sınırı vardır.',lifesteal:.05,tint:0x571a34},
  {id:'ironclad',name:'Demir Zırh Popeye',title:'Ağır muhafız',style:11,weapon:0,price:14500,mode:'gold',trait:'+%35 can, +%14 hasar direnci; %12 daha yavaş hareket.',hp:1.35,armor:.14,speed:.88,tint:0x365775},
  {id:'treasurer',name:'Hazine Avcısı Popeye',title:'Ganimet ustası',style:12,weapon:1,price:11500,mode:'gold',trait:'Altın +%25, kristal XP +%8, ganimet çekim alanı +%50.',gold:.25,xp:.08,magnet:1.5,tint:0x3a9572},
  {id:'acrobat',name:'Akrobat Popeye',title:'Çevik kaçış',style:13,weapon:7,price:16500,mode:'gold',trait:'+%23 hareket; hareket ederken 7 saniyede bir darbeyi atlatır.',speed:1.23,evade:7,hp:.96,tint:0x7a49a6},
  {id:'tidekeeper',name:'Gelgit Bekçisi Popeye',title:'Deniz büyüsü',style:14,weapon:4,price:21800,mode:'gold',trait:'Her 9 saniyede yakındaki düşmanlara itici bir dalga gönderir.',tide:.85,starter:{seek:1},tint:0x218f9c},

];
export const classById=id=>classes.find(c=>c.id===id)||classes[0];
export function hydrateClasses(save){
  save.classOwned=Array.from(new Set(['sailor',...(Array.isArray(save.classOwned)?save.classOwned:[]).filter(x=>classes.some(c=>c.id===x))]));
  save.classId=save.classOwned.includes(save.classId)?save.classId:'sailor';
  save.classAdProgress=Math.max(0,Math.min(5,Math.floor(Number(save.classAdProgress)||0)));
  return save;
}
export function unlockClass(save,id){
  const c=classById(id);
  if(c.id!==id||save.classOwned.includes(id)||c.mode!=='gold'||save.coins<c.price)return false;
  save.coins-=c.price;save.classOwned.push(id);return true;
}
export function finishReward(save,id,completed){
  const c=classById(id);
  if(!completed||c.id!==id||c.mode!=='ads'||save.classOwned.includes(id))return false;
  save.classAdProgress=Math.min(c.price,save.classAdProgress+1);
  if(save.classAdProgress>=c.price)save.classOwned.push(id);
  return true;
}
