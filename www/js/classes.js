// Classes are separate outfits, weapons and run traits, not color variants.
// Monetary items are not sold until a native store supplies verified purchases.
export const classes = [
  {id:'sailor',name:'Klasik Popeye',title:'Denizci',style:0,weapon:null,price:0,mode:'free',trait:'Klasik güverte topu; dengeli bir başlangıç.',hp:1.00,attack:1.00,rate:1.00,tint:0x2468a9},
  {id:'guard',name:'Liman Muhafızı',title:'Yakın mesafe',style:1,weapon:6,price:4200,mode:'gold',trait:'Beşli saçma; yakın menzilde güçlü, dayanıklı liman muhafızı.',hp:1.15,attack:1.04,rate:0.98,tint:0x28585b},
  {id:'engineer',name:'Makineci Popeye',title:'Seri tarama',style:2,weapon:7,price:7200,mode:'gold',trait:'Düşük hasarlı çok hızlı seri atış; +%10 hareket.',speed:1.10,hp:0.96,attack:1.08,rate:1.08,tint:0xe78b32},
  {id:'diver',name:'Derin Denizci',title:'Zıpkın ustası',style:3,weapon:1,price:5,mode:'ads',trait:'Zıpkın 4 düşmanı deler; +%20 toplama alanı.',magnet:1.2,hp:1.08,attack:1.00,rate:1.04,tint:0x127e9a},
  {id:'pirate',name:'Korsan Popeye',title:'Patlayıcı',style:4,weapon:3,price:11500,mode:'gold',trait:'Güçlü patlayıcılar ve başlangıç Patlayıcı Çekirdek.',starter:{splash:1},hp:1.12,attack:1.04,rate:0.98,tint:0xa5362b},
  {id:'frost',name:'Buzul Popeye',title:'Element ustası',style:5,weapon:5,price:18000,mode:'gold',trait:'İlk andan buz mermileri; düşmanları dondurur.',starter:{frostbite:1},hp:1.16,attack:1.02,rate:1.03,tint:0x5cccec},
  {id:'storm',name:'Yıldırım Popeye',title:'Efsanevi enerji',style:6,weapon:8,price:420,mode:'gems',trait:'Her atış elektrikli, yakındaki düşmanlara sıçrar.',starter:{stormshot:1},hp:1.10,attack:1.08,rate:1.08,tint:0xf4b72f},
  {id:'inferno',name:'Alev Amiral',title:'Premium ateş',style:7,weapon:9,price:4.99,mode:'paid',premiumSku:'hero.costume.inferno',trait:'Her atış alevli; güçlü yanma ve alev izi.',starter:{firebrand:1,ember:1},hp:1.25,attack:1.16,rate:1.05,tint:0xe83a21},
  {id:'cosmic',name:'Galaksi Kaptanı',title:'Premium teknoloji',style:8,weapon:4,price:850,mode:'gems',trait:'Güdümlü enerji baloncukları; +%10 hareket.',starter:{seek:1,range:1},speed:1.10,hp:1.20,attack:1.12,rate:1.09,tint:0x7643c6},
  {id:'berserker',name:'Öfkeli Barbar Popeye',title:'Son güç',style:9,weapon:6,price:9800,mode:'gold',trait:'Can azaldıkça hasar en fazla %65 artar.',rage:.65,hp:1.08,attack:1.12,rate:0.99,tint:0xa85b2b},
  {id:'vampire',name:'Gece Kaptanı Popeye',title:'Can emişi',style:10,weapon:2,price:3.99,mode:'paid',premiumSku:'hero.costume.vampire',trait:'İsabet hasarının %8’ini can olarak emer. Saniyede azami canının %9’una kadar yeniler. Can azaldıkça hasar en fazla %22 artar.',lifesteal:.08,leechCap:.09,rage:.22,hp:1.22,attack:1.13,rate:1.15,tint:0x571a34},
  {id:'ironclad',name:'Demir Zırh Popeye',title:'Ağır muhafız',style:11,weapon:0,price:14500,mode:'gold',trait:'+%35 can, +%14 hasar direnci; %12 daha yavaş hareket.',armor:.14,speed:.88,hp:1.35,attack:1.06,rate:0.94,tint:0x365775},
  {id:'treasurer',name:'Hazine Avcısı Popeye',title:'Ganimet ustası',style:12,weapon:1,price:11500,mode:'gold',trait:'Altın +%25, kristal XP +%8, ganimet çekim alanı +%50.',gold:.25,xp:.08,magnet:1.5,hp:1.04,attack:1.01,rate:1.03,tint:0x3a9572},
  {id:'acrobat',name:'Akrobat Popeye',title:'Çevik kaçış',style:13,weapon:7,price:16500,mode:'gold',trait:'+%23 hareket; hareket ederken 7 saniyede bir darbeyi atlatır.',speed:1.23,evade:7,hp:0.96,attack:1.02,rate:1.13,tint:0x7a49a6},
  {id:'tidekeeper',name:'Gelgit Bekçisi Popeye',title:'Deniz büyüsü',style:14,weapon:4,price:21800,mode:'gold',trait:'Her 9 saniyede yakındaki düşmanlara itici bir dalga gönderir.',tide:.85,starter:{seek:1},hp:1.15,attack:1.05,rate:1.02,tint:0x218f9c},

  {id:'explorer',name:'Kâşif Popeye',title:'Keşif ve gelişim',style:15,weapon:1,price:5400,mode:'gold',trait:'Kristal XP +%12, toplama alanı +%25; başlangıç Mıknatıs.',xp:.12,magnet:1.25,starter:{pull:1},hp:1.03,attack:1.02,rate:1.01,tint:0x58683d},
  {id:'nomad',name:'Çöl Gezgini Popeye',title:'Uzun yol',style:16,weapon:2,price:6,mode:'ads',trait:'+%15 hareket; başlangıç Rüzgâr Gibi ve uzak atış.',speed:1.15,starter:{speed:1,range:1},hp:1.05,attack:1.04,rate:1.02,tint:0xd4b98f},
  {id:'clockwork',name:'Saatçi Amiral',title:'Saat mekanizması',style:17,weapon:7,price:25500,mode:'gold',trait:'Başlangıç Seri Atış ve Ardışık Yaylım; +%5 hareket.',speed:1.05,starter:{haste:1,burstfire:1},hp:1.08,attack:1.04,rate:1.10,tint:0xc59547},
  {id:'knight',name:'Kraliyet Şövalyesi',title:'Kalkan ve darbe',style:18,weapon:0,price:300,mode:'gems',trait:'Ağır zırh: %10 hasar direnci. Başlangıç Zırh Kırıcı.',armor:.10,starter:{breaker:1},speed:.94,hp:1.32,attack:1.08,rate:1.00,tint:0x8394ae},
  {id:'samurai',name:'Samuray Popeye',title:'Keskin seri vuruş',style:19,weapon:2,price:360,mode:'gems',trait:'Başlangıç Delici Atış yerine Sekme ve Tam İsabet; +%10 hareket.',speed:1.10,starter:{ricochet:1,crit:1},hp:1.10,attack:1.12,rate:1.05,tint:0x9c2525},
  {id:'wizard',name:'Okyanus Büyücüsü',title:'Element karışımı',style:20,weapon:4,price:640,mode:'gems',trait:'Buz ve zehir mermileriyle başlar; ikisi birlikte etkilidir.',starter:{frostbite:1,venom:1},hp:1.15,attack:1.11,rate:1.08,tint:0x56338a},
  {id:'coral',name:'Mercan Hükümdarı',title:'Dalış ve yenilenme',style:21,weapon:4,price:7,mode:'ads',trait:'İsabetten %3 can emişi; başlangıç Gelgit.',lifesteal:.03,starter:{wave:1},hp:1.18,attack:1.04,rate:1.04,tint:0xf58b5c},
  {id:'ranger',name:'Çöl Şerifi Popeye',title:'Çapraz ateş',style:22,weapon:6,price:19500,mode:'gold',trait:'Yelpaze Atışı ve Keskin Nişan ile başlar; yakın-orta mesafede etkili.',starter:{fan:1,focus:1},hp:1.11,attack:1.08,rate:1.03,tint:0x86573c},
  {id:'lumberjack',name:'Oduncu Popeye',title:'Dayanıklı ve kuvvetli',style:23,weapon:0,price:15500,mode:'gold',trait:'+%20 can, başlangıç Çelik Yumruk ve Kalın Kabuk.',starter:{punch:1,shell:1},hp:1.20,attack:1.07,rate:0.98,tint:0x842b28},
  {id:'jester',name:'Karnaval Soytarısı',title:'Şans ve kaçış',style:24,weapon:3,price:8,mode:'ads',trait:'Başlangıç Şans Yaprağı; hareket ederken 8 saniyede bir darbeyi atlatır.',evade:8,speed:1.12,starter:{luck:1},hp:1.07,attack:1.05,rate:1.04,tint:0x306d71},
  {id:'aurora',name:'Kuzey Işıkları',title:'Buz fırtınası',style:25,weapon:5,price:520,mode:'gems',trait:'Kutup Mermileri ve Buz Kırılması ile başlar.',starter:{frostbite:1,shatter:1},hp:1.20,attack:1.08,rate:1.05,tint:0x68c6bd},
  {id:'pharaoh',name:'Altın Firavun',title:'Hazine ve koruma',style:26,weapon:1,price:480,mode:'gems',trait:'Altın +%30; başlangıç Köpük Kalkanı.',gold:.30,starter:{guard:1},hp:1.24,attack:1.08,rate:1.03,tint:0xe6b746},
  {id:'smith',name:'Volkan Demircisi',title:'Ağır ateş',style:27,weapon:9,price:750,mode:'gems',trait:'Alev Mermileri ve Dev Mermi ile başlar.',starter:{firebrand:1,heavy:1},hp:1.25,attack:1.13,rate:1.01,tint:0xe77b40},
  {id:'astral',name:'Yıldız Muhafızı',title:'Göksel takip',style:28,weapon:8,price:5.99,mode:'paid',premiumSku:'hero.costume.astral',trait:'İz Sürücü ve Yıldırım Mermileriyle başlar; +%8 XP.',xp:.08,starter:{seek:1,stormshot:1},hp:1.32,attack:1.18,rate:1.10,tint:0x5cc6de},
  {id:'ringmaster',name:'Sirk Kaptanı',title:'Çoklu atış ustası',style:29,weapon:3,price:57000,mode:'gold',trait:'Başlangıç Yan Yana Atış ve Patlayıcı Çekirdek; +%8 hareket.',speed:1.08,starter:{double:1,splash:1},hp:1.13,attack:1.12,rate:1.05,tint:0x8f202a},

];
export const classById=id=>classes.find(c=>c.id===id)||classes[0];
export function hydrateClasses(save){
  save.classOwned=Array.from(new Set(['sailor',...(Array.isArray(save.classOwned)?save.classOwned:[]).filter(x=>classes.some(c=>c.id===x))]));
  save.classId=save.classOwned.includes(save.classId)?save.classId:'sailor';
  save.classAdProgress=Math.max(0,Math.min(5,Math.floor(Number(save.classAdProgress)||0)));
  save.classAds=Object.fromEntries(classes.filter(c=>c.mode==='ads').map(c=>[c.id,Math.max(0,Math.min(c.price,Math.floor(Number(c.id==='diver'?save.classAdProgress:save.classAds?.[c.id])||0)))]));
  return save;
}
export function unlockClass(save,id){
  const c=classById(id);
  const currency=c.mode==='gems'?'gems':c.mode==='gold'?'coins':null;
  if(c.id!==id||save.classOwned.includes(id)||!currency||!Number.isFinite(save[currency])||save[currency]<c.price)return false;
  save[currency]-=c.price;save.classOwned.push(id);return true;
}
export const classProgress=(save,id)=>id==='diver'?save.classAdProgress||0:save.classAds?.[id]||0;
export function finishReward(save,id,completed){
  const c=classById(id);
  if(!completed||c.id!==id||c.mode!=='ads'||save.classOwned.includes(id))return false;
  save.classAds??={};const n=Math.min(c.price,classProgress(save,id)+1);save.classAds[id]=n;
  if(id==='diver')save.classAdProgress=n;
  if(n>=c.price)save.classOwned.push(id);
  return true;
}

// Stable style indices remain unchanged; only the wardrobe's display order is sorted.
const MODE_ORDER={free:0,ads:1,gold:2,gems:3,paid:4};
export const classOrder=()=>classes.map((c,j)=>({c,j})).sort((a,b)=>MODE_ORDER[a.c.mode]-MODE_ORDER[b.c.mode]||a.c.price-b.c.price||a.j-b.j);
export const paidClasses=()=>classes.filter(c=>c.mode==='paid');
