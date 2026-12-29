// Classes are separate outfits, weapons and run traits, not color variants.
// Monetary items are not sold until a native store supplies verified purchases.
export const classes = [
  {id:'sailor',name:'Klasik Popeye',title:'Denizci',style:0,weapon:null,price:0,mode:'free',trait:'Tersanedeki mevcut silahları kullanır.',tint:0x2468a9},
  {id:'guard',name:'Liman Muhafızı',title:'Yakın mesafe',style:1,weapon:6,price:4200,mode:'gold',trait:'Beşli saçma; yakın menzilde güçlü. +%15 azami can.',hp:1.15,tint:0x995b2f},
  {id:'engineer',name:'Makineci Popeye',title:'Seri tarama',style:2,weapon:7,price:7200,mode:'gold',trait:'Düşük hasarlı çok hızlı seri atış; +%10 hareket.',speed:1.10,tint:0xe78b32},
  {id:'diver',name:'Derin Denizci',title:'Zıpkın ustası',style:3,weapon:1,price:5,mode:'ads',trait:'Zıpkın 4 düşmanı deler; +%20 toplama alanı.',magnet:1.2,tint:0x127e9a},
  {id:'pirate',name:'Korsan Popeye',title:'Patlayıcı',style:4,weapon:3,price:11500,mode:'gold',trait:'Güçlü patlayıcılar ve başlangıç Patlayıcı Çekirdek.',starter:{splash:1},tint:0xa5362b},
  {id:'frost',name:'Buzul Popeye',title:'Element ustası',style:5,weapon:5,price:18000,mode:'gold',trait:'İlk andan buz mermileri; düşmanları dondurur.',starter:{frostbite:1},hp:1.12,tint:0x5cccec},
  {id:'storm',name:'Yıldırım Popeye',title:'Efsanevi enerji',style:6,weapon:8,price:30000,mode:'gold',trait:'Her atış elektrikli, yakındaki düşmanlara sıçrar.',starter:{stormshot:1},tint:0xf4b72f},
  {id:'inferno',name:'Alev Amiral',title:'Premium ateş',style:7,weapon:9,price:45000,mode:'gold',premiumSku:'hero.costume.inferno',trait:'Her atış alevli; güçlü yanma ve alev izi.',starter:{firebrand:1,ember:1},tint:0xe83a21},
  {id:'cosmic',name:'Galaksi Kaptanı',title:'Premium teknoloji',style:8,weapon:4,price:60000,mode:'gold',premiumSku:'hero.costume.cosmic',trait:'Güdümlü enerji baloncukları; +%10 hareket.',starter:{seek:1,range:1},speed:1.10,tint:0x7643c6},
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
