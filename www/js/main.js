import { ImpactGate } from './impact.js';
import { hydrateMissions,recordMission,missionGoals,claimMission } from './missions.js';
import { PRODUCTS,SUBSCRIPTION,billingTest,isAdFree,subscribePreview,previewPurchase,previewHeroPurchase,billingCatalog,requestCatalog,nativeCheckoutReady,launchNativePurchase } from './billing.js';
import { chainCount,joystickVector } from './momentum.js';
import { outfits } from './hero.js';
import { hydrateEnergy,recoverEnergy,nextEnergySeconds,spendEnergy,grantEnergy,refillEnergy,MAX_ENERGY } from './energy.js';
import { captureRun,restoreRun,validCheckpoint } from './checkpoint.js';
import { classes, classById, hydrateClasses, unlockClass, finishReward,classProgress,classOrder } from './classes.js';
import { createPreviewUnlock } from './preview-unlock.js';
import { ACTIVE_SKILLS, skillDef, hydrateActive, skillLevel, skillGold, skillAdCount,
  skillValues, buySkillRank, rewardSkillRank, equipSkill, unequipSkill, moveSkillSlot, resizeSkillSlot, migrateSkillLayout, unpair, activeSetup, slotCapacity, SLOT_MILESTONES, SLOT_SPOTS, applySlotReward } from './active-skills.js';
import { World } from './world.js';
import { SLOTS, RARITIES, SETS, hydrateEquipment, gearBonuses, itemStats, itemIcon, itemName, setDef, equipItem, unequipItem, compareItem, findDuplicate, forgeCost, forgeItem, salvageValue, salvageItem, openChest, rerollChest, resolveChest, refreshDaily, dayKey, awardMilestone, dailyAdReward, CHEST_PRICE, CHEST_PITY, DAILY_ADS, CHESTS, chestDef, chestReady, chestProgress, chestOdds, applyAdChest } from './equipment.js';
import { GRAPHICS, graphicsLevel } from './graphics.js';
import { islands } from './islands.js';
import { creatures } from './creatures.js';
import { Run, weapons, upgrades, upgradeDescription,bossForStage, waveProgress, enemyProgress,offensiveCard,legendaryOfferChance,baseClassStats } from './combat.js';
import { CATALOG_ODDS,CATALOG_SAMPLE_COUNT } from './passive-catalog.js';
import { bossProfile, bossCycle, cycleName } from './bosses.js';
import { BIOMES,VOYAGE_ORDER,groupFor,biomeFor,cycleFor,stopFor,stageRoster,voyageBoss,isBossStage,groupStage,nextStage,stopName } from './voyage.js';
import * as audio from './audio.js';
import { initAds, adsNative, rewardReady, rewardSupported, rewardWait, rewardAd, interstitialAd, pickFieldOffer, FIELD, FIELD_OFFERS, DRAFT_OFFERS, RESULT_OFFERS, resultGold, REVIVE_OFFER } from './ads.js';

const $ = (s) => document.querySelector(s),
  ui = $('#ui'),
  world = new World(),
  key = billingTest?'popeye-hero-billing-preview-v1':'popeye-hero-v1';
const chapters = [
  'Turkuaz Sular',
  'Zümrüt Orman',
  'Altın Kumlar',
  'Kuzey Denizi',
  'Kızıl Kayalar',
  'Yıldız Okyanusu',
];
const modes = ['Açık güverte', 'İkili akın', 'Ani baskın', 'Seçkin tayfa', 'Gökten yağmur'];
const roles = {
  chase: ['Takipçi', 'Seni doğrudan takip eder. Açık alanda etrafında dön.'],
  dash: ['Hücumcu', 'Kırmızı çizgi belirdiğinde yana kaç.'],
  tank: ['Muhafız', 'Yavaş ve dayanıklı. Mesafeni koruyarak ateş et.'],
  shoot: ['Nişancı', 'Menzile girince beklemeden ateş eder. Mermi geldiğinde hareket ederek sıyrıl.'],
  orbit: ['Avcı', 'Çevrende dolanır. Yön değiştirerek sıkışmaktan kaçın.'],
  split: ['Bölünen', 'Yenildiğinde küçük parçalara ayrılır. Geri çekilmek için yer bırak.'],
  boss: ['Kaptan', 'Alan saldırılarından kaç ve kaptanın kendine özgü mermilerine dikkat et. Takılı yeteneklerini en tehlikeli ana sakla.'],
  bomb:['Patlayıcı','Yaklaşınca yarım saniye durur, sonra patlar. Hızla mesafe aç.'],
};
const save = {
  outfit: 0,
  cleared: 0,
  stars: {},
  coins: 0,
  stats: {},
  weapon: 0,
  owned: [0],
  kills: {},
  claimed: [],
  skills: 0,
  wins: 0,
  elims: 0,
  sound: 0,
  haptics:true,
  personalBest:{},
  graphicsTier: 0,
  tutorial: true,
  used: [],
  ...read(),
};
save.graphicsTier=graphicsLevel(save.graphicsTier);
hydrateClasses(save);
// Resolve the real safe-width region once so older layouts keep their
// screen position rather than jumping when switching to full-width placement.
function skillWidthRatio(){
 const probe=document.createElement('div');probe.className='battleLayout';probe.style.visibility='hidden';
 ui.appendChild(probe);const width=probe.getBoundingClientRect().width;probe.remove();
 return Math.max(1,width/Math.max(1,Math.min(innerWidth*.8225,parseFloat(getComputedStyle(document.documentElement).fontSize)*22.75)));
}
migrateSkillLayout(save,skillWidthRatio());hydrateActive(save);hydrateEquipment(save);hydrateEnergy(save);hydrateMissions(save);
if(!validCheckpoint(save.runCheckpoint))delete save.runCheckpoint;
const previewUnlock=createPreviewUnlock({hostname:location.hostname,native:!!window.Capacitor?.isNativePlatform?.(),storage:sessionStorage});
const hasClass=id=>previewUnlock.active||save.classOwned.includes(id);
const hasWeapon=i=>previewUnlock.active||save.owned.includes(i);
const hasColor=i=>previewUnlock.active||outfits[i][1]<=sumStars();
const equippedWeapon=()=>classById(save.classId).weapon??save.weapon;
const setHero=()=>{world.hero.userData.costume(classById(save.classId).style,save.outfit);world.previewWeapon=null;};
function read() {
  try {
    return JSON.parse(localStorage.getItem(key)) || {};
  } catch {
    return {};
  }
}
function store() {
  try {
    if(page==='play'&&run&&!res&&!previewUnlock.active)save.runCheckpoint=captureRun(run,run.savedOutfit??save.outfit,saveField(),false);
    // Test choices do not become owned products or leak into a real save.
    const persisted=previewUnlock.active?{...save,
      classId:save.classOwned.includes(save.classId)?save.classId:'sailor',
      weapon:save.owned.includes(save.weapon)?save.weapon:0,
      outfit:outfits[save.outfit]?.[1]<=sumStars()?save.outfit:0,
      activeSlots:save.activeSlots.filter(s=>save.activeLevels[s.id]>0),pendingActiveSlots:save.pendingActiveSlots.filter(s=>save.activeLevels[s.id]>0)}:save;
    localStorage.setItem(key, JSON.stringify(persisted));
    return true;
  } catch {
    toast('Cihazda kayıt alanı açılamadı.');
    return false;
  }
}
const energyPill=()=>btn('energy',img('bolt')+' <span data-energy-value>'+save.energy.value+'/'+MAX_ENERGY+'</span>','pill energyPill','aria-label="Enerji"');
const sumStars = () => Object.values(save.stars).reduce((n, x) => n + x, 0),
  next = () => nextStage(save.cleared);
const idx = biomeFor,chapter = s=>Math.floor(biomeFor(s)/5);
const img = (name, cls = '') => '<img class="art ' + cls + '" decoding="async" src="art/' + name + '.webp" alt="">';
const mob = (i) => i>=75?img('mob'+i,'mobIndividual'):
  '<span class="mob" style="background-image:url(art/page' +
  Math.floor(i / 10) +
  '.webp);background-position:' +
  (i % 5) * 25 +
  '% ' +
  (i % 10 < 5 ? 0 : 100) +
  '%"></span>';
const btn = (cmd, txt, cls = '', attr = '') => {
  // Shared generated navigation/control artwork (not emoji or CSS drawing).
  if(txt==='‹')txt=img('ui-left','uiGlyph');
  else if(txt==='›')txt=img('ui-right','uiGlyph');
  else if(cmd==='home'&&typeof txt==='string'&&!txt.includes('<img'))txt=img('ui-home','uiGlyph')+' '+txt;
  return '<button data-cmd="' + cmd + '" class="' + cls + '" ' + attr + '>' + txt + '</button>';
};
const pill = (ic, txt) => '<div class="pill">' + img(ic) + txt + '</div>';
const fmt=n=>Number(n||0).toLocaleString('tr-TR');
const gemIcon=()=>img('gem','premiumGem');
const gemWallet=()=>btn('billing',gemIcon()+' '+fmt(save.gems)+' +','pill gemPill','aria-label="Elmas ve abonelik"');
const walletMarkup=()=>'<div class="shopWallet">'+pill('coin',fmt(save.coins))+gemWallet()+'</div>';
const header = (title, back = 'home', right = pill('coin', save.coins)) =>
  '<div class="top">' + btn(back, img('ui-back','uiGlyph'), 'circle', 'aria-label="Geri"') + '<h2>' + title + '</h2>' + right + '</div>';
const stars = (n, c = 'award') =>
  '<span class="' + c + '">' + [1, 2, 3].map((i) => img('star', i > n ? 'empty' : '')).join('') + '</span>';
let page = '',
  stage = next(),
  isle = idx(stage),voyageGroup=groupFor(stage),voyagePage=cycleFor(stage),launchSailing=false,
  panel = '',
  run,
  tab = 0,
  spec = 0,
  scroll = 0,
  toastTimer,
  last = 0,
  gameTime = 0,
  pausedApp = false, lastCheckpoint=0, lastEnergyCheck=0;
const actions = {},
  held = new Set();
const impactGate=new ImpactGate();
let lastVibration=-1e9,lastLootSound=-1e9,decisionRewardUntil=0;
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
function vibrate(ms){const t=performance.now();if(!save.haptics||reducedMotion.matches||t-lastVibration<350)return;lastVibration=t;try{navigator.vibrate?.(ms);}catch{}}
function impact(type){const cue=impactGate.trigger(type,performance.now(),reducedMotion.matches);if(cue)world.kick=Math.max(world.kick||0,cue.kick);}
let stick,
  swipe,
  dx = 0,
  dz = 0;
function toast(txt, ms = 1800) {
  clearTimeout(toastTimer);
  let el = $('#toast');
  el.textContent = txt;
  el.classList.add('on');
  toastTimer = setTimeout(() => el.classList.remove('on'), ms);
}
function releaseStick() {
  dx = dz = 0;
  stick = null;
  $('#joystick').style.display = 'none';
}
function release() { held.clear(); releaseStick(); }
let hudNodes=null;
function display(id, body, cls = 'backdrop') {
  hudNodes=null;
  if(skillDrag){save.activeSlots=skillDrag.oldSlots;skillDrag=null;}
  listDrag=null;suppressListClick=false;cancelAnimationFrame(scrollMomentum);
  page = id;
  ui.classList.toggle('hubMenu',id==='shop'||id==='catalog');
  world.heroHub=id==='shop'&&hubMode==='hero'&&tab===0&&!gearCollection;
  world.showroom=id==='wardrobe'&&body.includes('className');
  panel = '';
  release();
  ui.classList.toggle('skillMarket',id==='shop'&&body.includes('class="skillShop"'));
  ui.innerHTML = '<section class="fill ' + cls + '">' + body + '</section>';
  if(world.showroom)world.layoutShowroom();
  if(id==='map')world.invalidateMapOverlay();
  $('#toast').classList.remove('on');
}
function modal(id, txt, cls = '') {
  listDrag=null;cancelAnimationFrame(scrollMomentum);
  close();
  panel = id;
  release();
  $('#toast').classList.remove('on');
  ui.insertAdjacentHTML(
    'beforeend',
    '<aside class="fill modal"><div class="panel ' + cls + '">' + txt + '</div></aside>',
  );
}
function close() {
  panel = '';
  $('aside')?.remove();
  last = performance.now();
}
function playfield(mode, i, s, dockStop) {
  world.show(mode, i, s, mode === 'play' ? (stage - 1) % 5 : 0,dockStop);
  last = performance.now();
}
function goHome() {
  if(page==='play'&&run&&!res){store();if(save.runCheckpoint&&!previewUnlock.active)save.runCheckpoint=JSON.parse(JSON.stringify(save.runCheckpoint));}
  if(recoverEnergy(save))store();
  setHero();
  run = null;
  stage = next();
  isle = idx(stage);voyageGroup=groupFor(stage);launchSailing=false;
  playfield('home', isle);
  audio.music(false);
  hubMode='hero';
  const logo =
    '<div class="logo" aria-label="Popeye Hero"><div class="brand">' +
    [...'POPEYE']
      .map(
        (l, i) =>
          '<b data-letter="' +
          l +
          '" style="--arc:' +
          (i - 2.5) ** 2 * 0.084 +
          'rem;--deg:' +
          (i - 2.5) * 3.5 +
          'deg">' +
          l +
          '</b>',
      )
      .join('') +
    '</div><div class="ribbon">' +
    img('star') +
    ' HERO ' +
    img('star') +
    '</div></div>';
  display(
    'home',
    '<div class="top">' +
      pill('coin', save.coins) +
      pill('star', sumStars()) + energyPill() + gemWallet() +
      '<div class="spacer"></div>' +
      btn('settings', img('wheel'), 'circle yellow', 'aria-label="Ayarlar"') +
      '</div>' +
      logo + '<div class="homeGear">'+gearSlots(true)+'</div>' +
      '<div class="col homeFoot">' +
      btn('map', img('map') + islands[isle].name + ' · Bölüm ' + stage + ' ›', 'place') +
      (save.runCheckpoint?btn('savedRunChoice',img('ui-play','uiGlyph')+' Bölüm '+save.runCheckpoint.stage+' · OYNA','action go'):btn('start', img('ui-play','uiGlyph')+(save.cleared ? 'DEVAM ET' : 'OYNA'), 'action go')) +
      '</div><nav class="dock">' +
      btn('regions', img('compass') + 'Harita') +
      btn('hero', img('equipment') + 'Hero') +
      btn('shop', img('harbor-market') + 'Tersane') +
      btn('book', img('book') + 'Günlük') +
      btn('tasks', img('chest') + 'Görevler', goals().some((g) => g.ready) ? 'notice' : '') +
      '</nav><small class="build-label">v1.8.21</small>',
    'home',
  );
}
function regions(v=voyagePage){
  voyagePage=Math.max(0,Math.min(cycleFor(next()),Math.floor(v)||0));
  display('regions',header('Deniz haritası')+
    '<div class="row voyageNav">'+btn('voyage:-1','‹','small',voyagePage===0?'disabled':'')+
      '<div class="pill">Sefer '+(voyagePage+1)+' · '+save.cleared+' bölüm tamamlandı</div>'+
      btn('voyage:1','›','small',voyagePage>=cycleFor(next())?'disabled':'')+'</div>'+
    '<div class="scroll voyageRegions">'+VOYAGE_ORDER.map((i,position)=>{
      const b=BIOMES[i],g=voyagePage*30+position,first=groupStage(g),last=first+4,cleared=Math.max(0,Math.min(5,save.cleared-first+1));
      return btn('region:'+g,'<img src="art/land'+i+'.webp" alt=""><div><small>'+chapters[Math.floor(i/5)]+'</small><h3>'+b.title+'</h3><span>Bölüm '+first+' – '+last+'</span><b>'+cleared+'/5 ada</b></div>','box worldTile '+(first>next()?'lockedSea':''));
    }).join('')+'</div>');
  const el=$('.voyageRegions');if(el&&voyagePage===cycleFor(next())){const i=groupFor(next())%30;const tiles=el.querySelectorAll('.worldTile');if(tiles[i])el.scrollTop=Math.max(0,tiles[i].offsetTop-el.offsetTop-100);}
}
function map(g=voyageGroup,n){
  g=Math.max(0,Math.min((cycleFor(next())+1)*30-1,Math.floor(g)||0));
  const change=page!=='map'||voyageGroup!==g||world.voyage?.group!==g;
  voyageGroup=g;voyagePage=Math.floor(g/30);isle=idx(groupStage(g));
  stage=n||Math.max(groupStage(g),Math.min(next(),groupStage(g,4)));
  if(groupFor(stage)!==g)stage=groupStage(g);
  launchSailing=false;run=null;audio.music(false);
  if(change)playfield('map',isle,g,save.cleared>0&&groupFor(save.cleared)===g?stopFor(save.cleared):undefined);
  const locked=stage>next(),stop=stopFor(stage),boss=voyageBoss(stage),b=BIOMES[isle],roster=stageRoster(stage),bossIsland=stop===4;
  if(!locked)world.selectVoyage(stop);
  const route=Array.from({length:5},(_,j)=>{
    const k=groupStage(g,j),won=save.stars[k],disabled=k>next(),icon=j===4?'♛':'⚓';
    return btn('stage:'+k,'<span class="voyageBadge">'+(disabled?img('lock'):icon)+' '+k+(won?stars(won,'tiny'):'')+'</span>',
      'voyageTarget '+(disabled?'lockedVoyage':won?'doneVoyage':'openVoyage')+(k===stage?' selectedVoyage':'')+(j===4?' captainVoyage':''),
      'data-stop="'+j+'" aria-label="Bölüm '+k+' '+stopName(k)+(disabled?' kilitli':'')+'"');
  }).join('');
  display('map',header(b.title,'regions','<div class="row energyMap">'+energyPill()+btn('home','Ana ekran','small')+'</div>')+
    '<div class="voyageHeading"><small>'+chapters[Math.floor(isle/5)]+' · Sefer '+(voyagePage+1)+'</small><div class="row">'+
       btn('isle:-1','‹','circle yellow',g===0?'disabled':'')+'<h2>'+b.title+'</h2>'+btn('isle:1','›','circle yellow',g>=(cycleFor(next())+1)*30-1?'disabled':'')+
    '</div><small>4 kıyı adası · 1 kaptan kalesi</small></div>'+
    '<div class="voyageRoute">'+route+'</div>'+
    '<div class="voyageFoot"><div class="voyageCard"><div class="voyageStage"><div><h3>Bölüm '+stage+' · '+stopName(stage)+'</h3><small>'+(bossIsland?'Kaptan adası · '+roster.length+' destek türü':'Hayatta kal · '+roster.length+' düşman türü')+'</small></div>'+btn('loadout',img('harbor-market'),'circle','aria-label="Yetenek seç"')+'</div>'+
      (bossIsland?'<div class="captainCard">'+mob(boss)+'<div><b>'+creatures[boss].name+'</b><small>XP 1,5× hızlı · özel savaş senaryosu</small></div></div>':'')+
      '<div class="voyageEnemies">'+roster.map(i=>'<span title="'+creatures[i].name+'">'+mob(i)+'<small>'+creatures[i].name+'</small></span>').join('')+'</div></div>'+
      (locked?btn('latest',img('lock')+' Açık bölüme dön','action yellow'):btn('start',save.runCheckpoint?.stage===stage?'DEVAM ET / BAŞTAN BAŞLA':world.voyage?.arrived?'ADAYA ÇIK · 1 ENERJİ':'YELKEN AÇ','action go','id="sailAction"'))+
      '<div class="sailStatus" id="sailStatus">'+(locked?'Bu ada henüz kilitli':world.voyage?.arrived?'Gemi limanda':'Gemi ada yolunda…')+'</div></div>','voyageScreen');
}
let shoppingFromMap = false, hubMode='hero', wardrobeMode='hero';
let fitting = 0, oldFitting=0, adPending=false;
const testAds=location.protocol!=='file:' && location.hostname!=='appassets.androidplatform.net' && new URLSearchParams(location.search).get('testads')==='1';
function wardrobe(i=classes.findIndex(c=>c.id===save.classId)){
  const choices=classOrder().filter(({c})=>wardrobeMode==='shop'||hasClass(c.id));
  fitting=(i+classes.length)%classes.length;
  if(wardrobeMode==='hero'&&!hasClass(classes[fitting].id))fitting=choices[0].j;
  const c=classes[fitting],owned=hasClass(c.id),w=weapons[c.weapon??save.weapon],base=baseClassStats(c,save.weapon);
  const paidPrice=billingCatalog().products.find(p=>p.id===c.premiumSku)?.price?.replace(/&/g,'&amp;').replace(/</g,'&lt;');
  const paidReady=billingTest||nativeCheckoutReady()&&!!paidPrice;
  if(page!=='wardrobe')playfield('home',isle);
  world.hero.userData.costume(c.style,save.outfit);
  world.previewWeapon=c.weapon??save.weapon;
  const unlock=owned?(wardrobeMode==='shop'?btn('heroWardrobe','Sahip olundu · Hero’da kuşan','action go'):btn('wear',save.classId===c.id?'Kuşanıldı':'Kuşan','action go',save.classId===c.id?'disabled':'')):
    c.mode==='ads'?btn('rewardSuit',img('chest')+(isAdFree()?'Abonelikle aç':(testAds?'TEST · ':'')+'Reklam izle ('+classProgress(save,c.id)+'/'+c.price+')'),'action yellow',adPending?'disabled':''):
    c.mode==='paid'?btn('buyPaidSuit',(billingTest?'TEST · ':'')+(paidPrice||'≈ $'+c.price.toFixed(2))+(paidReady?' · Satın al':' · Yakında'),'action yellow',paidReady?'':'disabled'):
    btn('buySuit',img(c.mode==='gems'?'gem':'coin')+fmt(c.price)+(c.mode==='gems'?' elmas':' altın'),'action yellow');
  display('wardrobe',header(wardrobeMode==='hero'?'Hero · Kostümler':'Tersane · Kostümler','backShop',walletMarkup())+
    '<div class="col className"><h1>'+c.name+'</h1><div class="pill">'+c.title+' · '+(choices.findIndex(q=>q.j===fitting)+1)+'/'+choices.length+'</div></div>'+
    '<div class="mapNav">'+btn('suit:-1',img('ui-left','uiGlyph'),'circle yellow')+btn('suit:1',img('ui-right','uiGlyph'),'circle yellow')+'</div>'+
    '<div class="classCloset col"><div class="classRail">'+choices.map(({c:q,j})=>btn('try:'+j,img('class-'+q.id).replace('<img ','<img loading="lazy" ')+(hasClass(q.id)?'': '<span>'+img(q.mode==='gems'?'gem':q.mode==='paid'?'coin':'lock')+'</span>'),'classTile '+(j===fitting?'chosen':''),'aria-label="'+q.name+'"')).join('')+'</div>'+
    '<div class="classInfo"><div>'+img(w.icon)+'<div><h3>'+w.name+'</h3><small>'+w.desc+'</small></div></div><div class="classBaseStats"><span><small>Temel can</small><b>'+base.hp+'</b></span><span><small>Temel hasar</small><b>'+base.hit+'</b></span><span><small>Atış/sn</small><b>'+base.rate.toLocaleString('tr-TR',{maximumFractionDigits:2})+'</b></span></div><small>Hasar mermi başına · ekipman ve pasifler hariç</small><p class="classTrait"><b>Kişisel özellik:</b> '+c.trait+'</p>'+
    (c.mode==='ads'&&!owned?'<small>'+(testAds?'Yalnız tarayıcı test reklamı.':'Gerçek reklam mobil bağlantı hazır olduğunda açılır.')+'</small>':'')+
    (c.mode==='paid'&&!owned&&!billingTest&&!paidReady?'<small>Google Play güvenli ödeme bağlantısı hazırlanıyor.</small>':'')+'</div>'+unlock+
    (wardrobeMode==='hero'&&c.id==='sailor'&&(previewUnlock.active||save.owned.length>1)?'<div class="legacyWeapons">'+weapons.slice(0,6).map((w,j)=>hasWeapon(j)?btn('gun:'+j,img(w.icon),'small '+(save.weapon===j?'yellow':''),'aria-label="'+w.name+'"'):'').join('')+'</div>':'')+
    (wardrobeMode==='hero'?btn('colors','Klasik renkler','small')+btn('marketWardrobe','Yeni kostüm al ›','small yellow'):btn('heroWardrobe','Hero · Kostüm seç','small'))+'</div>','shade');
  const el=$('.classRail .chosen');if(el)el.scrollIntoView({block:'nearest',inline:'center'});
  if(c.mode==='paid'&&!billingTest&&billingCatalog().state!=='ready'&&billingCatalog().state!=='loading'&&window.HeroBilling?.queryCatalog)requestCatalog(()=>{if(page==='wardrobe'&&classes[fitting].id===c.id&&billingCatalog().state==='ready')wardrobe(fitting);});
}
function colors(i=save.outfit) {
  oldFitting=(i+outfits.length)%outfits.length;
  const [name, need] = outfits[oldFitting],
    open = hasColor(oldFitting);
  if (page !== 'wardrobe') playfield('home', isle);
  world.hero.userData.costume(0,oldFitting);
  world.previewWeapon=null;
  display(
    'wardrobe',
    header('Üniformalar', 'wardrobe', pill('star', sumStars())) +
      '<div class="col mapName"><h1>' +
      name +
      '</h1><div class="pill">' +
      (oldFitting + 1) +
      ' / ' +
      outfits.length +
      '</div></div>' +
      '<div class="mapNav">' +
      btn('suitColor:-1', '‹', 'circle yellow') +
      btn('suitColor:1', '›', 'circle yellow') +
      '</div><div class="closet col"><div class="row">' +
      outfits
        .map(([n, , , color, , hat], j) =>
          btn(
            'tryColor:' + j,
            '',
            'swatch ' + (j === oldFitting ? 'chosen' : ''),
            'aria-label="' +
              n +
              '" style="background:linear-gradient(135deg,#' +
              hat.toString(16).padStart(6, '0') +
              ' 50%,#' +
              color.toString(16).padStart(6, '0') +
              ' 50%)"',
          ),
        )
        .join('') +
      '</div>' +
      (open
        ? btn('wearColor', save.outfit === oldFitting ? 'Kuşanıldı' : 'Giy', 'action go')
        : btn('tryColor:' + oldFitting, img('lock') + need + ' yıldız', 'action yellow', 'disabled')) +
      '</div>',
    'shade',
  );
}
let selectedSkill='dash', skillDrag=null, listDrag=null, scrollMomentum=0, suppressListClick=false, pendingSkillReward=null, pendingReplace=null,selectedLayout=null,layoutScroll=0;
const activeLevel=id=>skillLevel(save,id,previewUnlock.active);
const slotPosition=(x,y,size=1)=>'--slot-x:'+x*100+'%;--slot-y:'+y*100+'%;--slot-size:'+size;
function slotGeometry(box,node=box.querySelector('.editorSkill')){
 const r=box.getBoundingClientRect(),style=getComputedStyle(box);
 const size=Number(node?.style.getPropertyValue('--slot-size'))||1;
 return {width:r.width,height:r.height,diameter:node?node.getBoundingClientRect().width/size:Math.min(innerWidth*.141,parseFloat(getComputedStyle(document.documentElement).fontSize)*3.9),padding:parseFloat(style.getPropertyValue('--skill-pad'))||8};
}
function slotMarkup(slots,editor=false){
  return slots.map((slot,i)=>{
    const skill=skillDef(slot.id),level=editor?activeLevel(slot.id):run.active.levels[slot.id];
    const linked=!!slot.link, label=skill.name+' · '+level+'/5'+(linked?' · Birlikte çalışır':'');
    return '<button class="activeSlot '+(editor?'editorSkill':'battleSkill')+(linked?' linked':'')+(editor&&selectedLayout===slot.id?' chosenSlot':'')+'" data-slot="'+slot.id+'" '+
      (editor?'':'data-cmd="skillUse:'+slot.id+'"')+' style="'+slotPosition(slot.x,slot.y,slot.size||1)+';--charge:100%" aria-label="'+label+'" title="'+label+'">'+
      img(skill.icon)+'<b>'+(editor?level:'')+'</b>'+(linked?'<em>↔</em>':'')+'</button>';
  }).join('');
}
const capacity=()=>slotCapacity(save,previewUnlock.active);
function slotGhosts(){
 const labels=['Başlangıç',...SLOT_MILESTONES.map(n=>String(n)), 'Reklam'];
 return SLOT_SPOTS.map(([x,y],i)=>{const open=previewUnlock.active||i===0||(i===6?save.slotAdProgress>=3:save.cleared>=SLOT_MILESTONES[i-1]);if(open)return '';const style='style="'+slotPosition(x,y)+'"';return i===6?btn('marketSlot',img('chest')+'<small>'+save.slotAdProgress+'/3</small>','slotGhost adGhost',style+' aria-label="Üç ödüllü reklam ile ek tuş"'):'<div class="slotGhost" '+style+' title="'+labels[i]+'. bölümü tamamla">'+img('lock')+'<small>'+labels[i]+'</small></div>';}).join('');
}
function skillShopMarkup(){
  const market=hubMode==='shop';
  const def=skillDef(selectedSkill)||ACTIVE_SKILLS[0], lv=activeLevel(def.id),own=lv>0,equipped=save.activeSlots.some(s=>s.id===def.id),max=lv>=5,pending=save.pendingActiveSlots.some(s=>s.id===def.id);
  const cur=own?skillValues(def.id,lv):null,up=skillValues(def.id,Math.min(5,lv+1));
  const selected='<div class="skillDetail"><div class="skillDetailHead">'+img(def.icon)+'<div><h3>'+def.name+'</h3><small>'+def.kind+' · '+lv+'/5</small></div></div>'+
    '<p>'+def.desc+'</p><small>Etki '+Math.round((cur?.factor||1)*100)+'%'+(max?'':' → '+Math.round(up.factor*100)+'%')+' · Bekleme '+(cur||up).cooldown.toFixed(1)+' sn'+(up.duration?' · Süre '+(cur||up).duration.toFixed(1)+' sn':'')+'</small>'+
    (max?'<p class="skillMax">Azami seviye</p>':market?
      '<div class="skillBuy">'+btn('skillGold:'+def.id,img('coin')+skillGold(def.id,lv).toLocaleString('tr-TR'),'small yellow',adPending?'disabled':'')+
      btn('skillAd:'+def.id,img('chest')+(isAdFree()?'Abonelikle geliştir':(testAds?'TEST ':'')+(save.activeAds[def.id]||0)+'/'+skillAdCount(lv)+' reklam'),'small',adPending?'disabled':'')+'</div>':btn('marketSkill:'+def.id,own?'Tersanede geliştir ›':'Tersanede satın al ›','small yellow'))+
    (!market&&own?btn((equipped?'skillRemove:':'skillEquip:')+def.id,equipped?'Çıkar':pending?'Kayıtlı yere tak':'Tuşlara tak','small '+(equipped?'':'green')):'')+'</div>';
  return '<div class="skillShop"><div class="skillList scroll"><div class="skillGrid">'+ACTIVE_SKILLS.map(k=>{
    const n=activeLevel(k.id),on=save.activeSlots.some(s=>s.id===k.id);
    return btn('skillSelect:'+k.id,img(k.icon)+'<small>'+k.name+'</small><b>'+n+'/5'+(on?' ✓':'')+'</b>','skillCard '+(k.id===def.id?'chosen ':'')+(n?'':'lockedSkill'));
  }).join('')+'</div></div><div class="skillSide">'+(market?'<div class="skillTools"><h3>Aktif yetenek mağazası</h3><small class="layoutHint">Satın al veya geliştir. Kuşanma ve tuş düzeni Hero bölümünde.</small>'+btn('heroSkills','Hero · Yeteneklerim ›','small')+(save.slotAdProgress<3&&!previewUnlock.active?btn('slotAd',img('chest')+' Ek tuş · '+save.slotAdProgress+'/3','small yellow'):'')+'</div>':'<div class="skillTools"><div class="layoutTitle">Oyun tuşları · '+save.activeSlots.length+'/'+capacity()+' · Azami 7</div>'+
    btn('layout',img('wheel')+' Tuşları düzenle','action layoutOpen')+
    (save.slotAdProgress<3&&!previewUnlock.active?btn('marketSlot',img('chest')+' Ek tuş · '+save.slotAdProgress+'/3','small yellow'):'')+
    (save.pendingActiveSlots.length?'<small class="layoutHint">'+save.pendingActiveSlots.length+' sahip olunan yetenek yerleriyle yedekte saklı.</small>':'')+
    '<small class="layoutHint">Oyun ekranında gerçek boyut ve konum. Sürükle, birleştir veya büyüt.</small></div>')+selected+'</div></div>';
}
function layoutEditor(open=true){
  if(open){layoutScroll=$('.skillList')?.scrollTop||0;selectedLayout=save.activeSlots.some(s=>s.id===selectedLayout)?selectedLayout:save.activeSlots[0]?.id;playfield('play',isle,equippedWeapon());world.hero.position.set(0,.012,0);world.hero.scale.setScalar(.56);world.hero.rotation.y=0;}
  const selected=save.activeSlots.find(s=>s.id===selectedLayout);
  const handles=selected?'<div class="slotHandles" style="'+slotPosition(selected.x,selected.y,selected.size||1)+'">'+
    btn('sizeSkill:-1',img('ui-minus','uiGlyph'),'sizeHandle minus','aria-label="Seçili yeteneği küçült"')+
    btn('sizeSkill:1',img('ui-plus','uiGlyph'),'sizeHandle plus','aria-label="Seçili yeteneği büyüt"')+'</div>':'';
  display('layout',header('Tuş yerleşimi','layoutDone',btn('layoutDone',img('ui-check','uiGlyph')+' Tamam','small yellow'))+
     '<div class="layoutInstruction"><h2>Tuşları istediğiniz gibi ayarlayın</h2><p>Bir tuşu seç ve + / − ile boyutunu ayarla. Alt alanın tamamında basılı tutup sürükle. İki tuşu üst üste getirerek birlikte çalıştır.</p>'+
     (selected?'<b>'+skillDef(selected.id).name+' · '+Math.round((selected.size||1)*100)+'%</b>':'<b>Önce Hero’da bir yetenek tak.</b>')+'</div>'+
     '<div id="skillEditor" class="skillLayout battleLayout fullEditor">'+slotGhosts()+slotMarkup(save.activeSlots,true)+handles+'</div>','layoutScreen');
}
function endLayout(){playfield('home',isle);hubMode='hero';shop(1,layoutScroll);}
let gearFilter=null,gearSelected=null,gearPage=0,gearCollection=false,gearScroll=0,salvagePending=null;
const gearStatLabels={damage:'Hasar',hp:'Azami can',armor:'Zırh',speed:'Hız',rate:'Atış hızı',magnet:'Çekim',crit:'Kritik',luck:'Şans',gold:'Altın',xp:'XP',lifesteal:'Can emişi',killHeal:'Yenilende can',rage:'Düşük can hasarı',tempest:'Fırtına gücü',tide:'Gelgit gücü',ward:'Muhafız',cooldown:'Bekleme indirimi'};
const statText=(key,n)=>{const sign=n>0?'+':'−',a=Math.abs(n);return sign+(['hp','magnet','killHeal','tempest','tide','ward'].includes(key)?(Math.round(a*100)/100).toLocaleString('tr-TR')+(key==='magnet'?' m':''):Math.round(a*1000)/10+'%');};
const gearLines=(stats,compare=false)=>Object.entries(stats).filter(([k,v])=>gearStatLabels[k]&&Math.abs(v)>.0001).map(([k,v])=>'<span class="'+(compare?(v>=0?'gain':'loss'):'')+'">'+gearStatLabels[k]+' '+statText(k,v)+'</span>').join('');
const gearItem=(i,cls='',cmd='gearSelect:'+i.uid)=>btn(cmd,img(itemIcon(i.set,i.slot))+'<small>'+itemName(i)+'</small><b>R'+i.rank+' · '+RARITIES[i.tier].name.split(' · ')[1]+'</b>','gearItem rarity'+i.tier+' '+cls,'style="--rare:'+RARITIES[i.tier].color+'"');
function gearSetSummary(b){
 return SETS.filter(set=>b.setCounts[set.id]).map(set=>'<div class="gearSetBadge '+(b.setBonuses[set.id]?'setActive':'')+'">'+img(itemIcon(set.id,'brooch'))+'<div><b>'+set.name+' '+b.setCounts[set.id]+'/6</b><small>'+ (b.setBonuses[set.id]===6?'6 set · 2,1× etkili':b.setBonuses[set.id]===3?'3 set aktif':'3 parçayı tamamla')+'</small></div></div>').join('')||'<small>Üç aynı setten parçayla bonus; altı parçada 2,1× güçlü bonus. 3+3 iki farklı bonus çalışır.</small>';
}
function gearSlots(home=false){const e=save.equipment;return SLOTS.map(sl=>{const item=e.inventory.find(i=>i.uid===e.equipped[sl.id]);return btn((home?'homeGear:':'gearSlot:')+sl.id,item?img(itemIcon(item.set,item.slot))+'<small>'+sl.name+'</small><b>R'+item.rank+'</b>':img(itemIcon('guardian',sl.id),'emptyGearIcon')+'<small>'+sl.name+'</small>','gearSlot '+(item?'rarity'+item.tier:'vacantGear')+' slot-'+sl.id+(gearFilter===sl.id?' chosenGear':''),item?'style="--rare:'+RARITIES[item.tier].color+'"':'');}).join('');}
function heroPowerMarkup(){
 const c=classById(save.classId),b=gearBonuses(save),hp=Math.round((100+(save.stats.hp||0)*8+b.hp)*(c.hp||1));
 const damage=(1+(save.stats.damage||0)*.08)*(1+b.damage)*16;
 return '<div>'+img('fist')+' <b>'+Math.round(damage)+'</b> ATK</div><div>'+img('heart')+' <b>'+hp+'</b> CAN</div>';
}
function equipmentShopMarkup(){
 const e=save.equipment,bonuses=gearBonuses(save);
 if(gearCollection)return '<div class="gearShop scroll"><div class="row">'+btn('gearCollection','Envanter','small')+'<h3>Koleksiyon · '+Object.keys(e.discovered).length+'/'+(SETS.length*SLOTS.length)+'</h3></div>'+
   SETS.map(s=>'<div class="collectionSet"><div><h3>'+s.name+'</h3><small>'+s.desc+' · 3 ve 6 parça bonusu</small><div class="gearStatGrid">'+gearLines(s.bonus)+'</div></div><div class="collectionPieces">'+SLOTS.map(sl=>'<span class="'+(e.discovered[s.id+':'+sl.id]?'':'unfound')+'" title="'+sl.name+'">'+img(itemIcon(s.id,sl.id))+'</span>').join('')+'</div></div>').join('')+'</div>';
 const selected=e.inventory.find(i=>i.uid===gearSelected),equipped=selected&&e.equipped[selected.slot]===selected.uid;
 const entries=e.inventory.filter(i=>!gearFilter||i.slot===gearFilter).sort((a,b)=>b.tier-a.tier||b.rank-a.rank||itemName(a).localeCompare(itemName(b)));
 gearPage=Math.max(0,Math.min(Math.max(0,Math.ceil(entries.length/36)-1),gearPage));
 const pageItems=entries.slice(gearPage*36,(gearPage+1)*36);
 const compare=selected?compareItem(save,selected.uid):null;
 const detail=selected?'<div class="gearDetail"><div class="gearDetailTitle rarity'+selected.tier+'" style="--rare:'+RARITIES[selected.tier].color+'">'+img(itemIcon(selected.set,selected.slot))+'<div><h3>'+itemName(selected)+'</h3><small>'+RARITIES[selected.tier].name+' · Rütbe '+selected.rank+'/5</small><small>'+setDef(selected.set).name+' seti · '+SLOTS.find(s=>s.id===selected.slot).name+'</small></div></div><div class="gearStatGrid">'+gearLines(itemStats(selected))+'</div>'+
   (equipped?'': '<b>Takılı parçayla fark</b><div class="gearStatGrid">'+(gearLines(compare?.delta||{},true)||'Aynı etki')+'</div>')+
   '<small>'+setDef(selected.set).desc+'</small><div class="gearDetailActions">'+btn(equipped?'gearUnequip:'+selected.slot:'gearEquip:'+selected.uid,equipped?'Çıkar':'Kuşan','action '+(equipped?'yellow':'go'))+
   (selected.rank<5?btn('forgeDuplicate:'+selected.uid,img('forge')+' Aynı parçayla yükselt','small',findDuplicate(save,selected.uid)?'':'disabled')+btn('forgeEssence:'+selected.uid,img('forge')+' '+forgeCost(selected)+' öz ile yükselt','small',e.essence>=forgeCost(selected)?'':'disabled'):'<small>Azami rütbe</small>')+
   btn('salvage:'+selected.uid,'Ayır · '+salvageValue(selected)+' öz','small red',equipped?'disabled':'')+'</div></div>':
   '<div class="gearDetail emptyGear"><h3>Tılsım seç</h3><p>Sandıktan tılsım al, altı yuvaya kuşan. Görünüş değişmez; beceriler ve set bonusları gerçekten savaşta etkilidir.</p>'+btn('marketChests',img('loot-chest')+' Sandıklar','action go')+'</div>';
 return '<div class="gearShop heroGearShop scroll"><div class="gearTop"><div class="heroModelStage"> <div class="heroModelName">'+classById(save.classId).name+'</div><div class="gearBody">'+gearSlots()+'</div><div class="heroPower">'+heroPowerMarkup()+'</div></div>'+'<div class="gearOverview"><b>Takılı tılsım · '+Object.keys(e.equipped).length+'/6</b><div class="gearSets">'+gearSetSummary(bonuses)+'</div><div class="gearStatGrid">'+(gearLines(bonuses)||'<small>Henüz etkin tılsım yok</small>')+'</div>'+
   (Object.values(save.stats).some(n=>n>0)?'<small>Önceki kalıcı eğitimlerin de eksiksiz korunuyor.</small>':'')+'</div></div>'+
   '<div class="gearTools row">'+btn('gearAll','Tümü · '+e.inventory.length,'small '+(!gearFilter?'yellow':''))+btn('gearCollection','Koleksiyon '+Object.keys(e.discovered).length+'/'+(SETS.length*SLOTS.length)+'','small')+pill('forge',e.essence)+'</div>'+
   '<div class="gearLower"><div class="gearInventory">'+(pageItems.length?pageItems.map(i=>gearItem(i,(i.uid===gearSelected?'chosenGear ':'')+(Object.values(e.equipped).includes(i.uid)?'equippedGear':''))).join(''):'<p class="emptyGearMessage">Bu yuvada tılsım yok. Sandık açarak toplamaya başla.</p>')+
   (entries.length>36?'<div class="gearPaging">'+btn('gearPage:-1','‹','small',gearPage===0?'disabled':'')+' '+(gearPage+1)+' / '+Math.ceil(entries.length/36)+' '+btn('gearPage:1','›','small',gearPage>=Math.ceil(entries.length/36)-1?'disabled':'')+'</div>':'')+'</div>'+(pageItems.length?'':'<div class="emptyInventoryCTA">'+btn('marketChests',img('loot-chest')+' Sandıklara git','small yellow')+'</div>')+'<template id="gearDetailTemplate">'+detail+'</template></div></div>';
}
let chestScroll=0,chestConfirmId=null,lootRevealTimer=0,lootRevealTicks=[];
const chestGroupNames={special:'Kaptanın hediyeleri',gold:'Altın sandıkları',gems:'Elmas hazineleri',ads:'Reklam / abonelik ödülleri'};
const chestGroupIcons={special:'chest-token',gold:'coin',gems:'gem',ads:'ui-video'};
const chestGroupSub={special:'İlerle ve ücretsiz ödüllerini topla',gold:'Oynayarak kazandığın altınlarla al',gems:'Görevlerle elmas kazan · Elmas marketini incele',ads:'İsteğe bağlı reklamlarla biriktir; bekleme yok'};
const chestPriceMarkup=c=>c.kind==='gold'?img('coin')+fmt(c.price)+' altın':c.kind==='gems'?gemIcon()+fmt(c.price)+' elmas':c.kind==='ads'?(isAdFree()?'Abonelik ödülü':img('ui-video')+c.ads+' reklam'):c.id==='token'?img('chest-token','tokenMini')+' 1 kaptan hakkı':'Ücretsiz';
const chestOddsMarkup=(c,pity=save.equipment.pity,compact=false)=>{
 const odds=chestOdds(c.id,pity,false),bonus=chestOdds(c.id,pity,true);
 const names=['Beyaz','Mavi','Mor','Sarı','Turuncu'];
 const row=(values,cls='')=>'<div class="chestOddsRow '+cls+'">'+values.map((v,i)=>'<span style="--rare:'+RARITIES[i].color+'" title="'+RARITIES[i].name+' %'+v+'"><small>'+names[i]+'</small><b>%'+v+'</b></span>').join('')+'</div>';
 return '<div class="chestRateTable">'+(!compact?'<b>Her seçenek için temel olasılık</b>':'')+row(odds)+(bonus.some((v,i)=>v!==odds[i])&&!compact?'<b>İlk seçenekte etkin Mor+ garantisi</b>'+row(bonus,'pityOdds'):'')+'</div>';
};
function chestShopMarkup(){
 const e=save.equipment,d=e.daily;
 const card=c=>{
   const ready=chestReady(save,c.id),progress=c.kind==='ads'?chestProgress(save,c.id):null;
   const locked=!!e.pending,canWatch=progress&&!locked&&rewardSupported('regular');
   let status=locked?'<div class="chestStatus noFunds">Önce açık sandığı tamamla</div>':c.kind==='ads'?'<div class="chestAdProgress"><div class="chestAdMeter">'+Array.from({length:c.ads},(_,i)=>'<i class="'+(i<progress.completed%c.ads?'done':'')+'"></i>').join('')+'</div><span>'+(progress.completed%c.ads)+'/'+c.ads+' · '+fmt(progress.tokens)+' hazır</span></div>':
    c.kind==='special'?'<div class="chestStatus">'+(c.id==='token'?fmt(e.tokens)+' açma hakkı hazır':d.free?'Bugünkü hediye alındı':'Bugünkü hediye hazır')+'</div>':
    '<div class="chestStatus '+(ready?'':'noFunds')+'">'+(ready?'Satın alınabilir':(c.kind==='gold'?'Eksik '+fmt(Math.max(0,c.price-save.coins))+' altın':'Eksik '+fmt(Math.max(0,c.price-save.gems))+' elmas'))+'</div>';
   const buyText=c.kind==='ads'?(ready?'Hazır sandığı aç':chestPriceMarkup(c)):c.kind==='special'?(c.id==='token'?'1 hakla aç':'ÜCRETSİZ AÇ'):chestPriceMarkup(c);
   return '<article class="marketChest chestKind-'+c.kind+' chestId-'+c.id+'"><button data-cmd="chestInfo:'+c.id+'" class="chestPreview" aria-label="'+c.name+' bilgileri"><span class="chestAura"></span>'+img(c.icon)+'<span class="chestInfoBadge">i</span></button><h3>'+c.name+'</h3><p>'+c.caption+'</p>'+chestOddsMarkup(c,e.pity,true)+status+
     (progress&&!ready?btn(c.id==='dailyReward'?'dailyAd':'chestAd:'+c.id,(isAdFree()?'Hakkı al':(testAds?'TEST · ':'')+buyText+' · İzle'),'chestPrice adPrice',canWatch?'':'disabled'):
      btn('chestOpen:'+c.id,buyText,'chestPrice '+(c.kind==='gems'?'gemPrice':c.kind==='ads'?'adPrice':c.kind==='special'?'giftPrice':'goldPrice'),ready?'':'disabled'))+
     (progress&&ready?btn(c.id==='dailyReward'?'dailyAd':'chestAd:'+c.id,img('ui-video')+' Daha fazla biriktir','small extraAd',canWatch?'':'disabled'):'')+'</article>';
 };
 return '<div class="chestShop scroll richChestShop"><div class="chestWelcome"><div>'+img('chest-goldAdmiral')+'<div><h2>Tersane Hazineleri</h2><p>Üç tılsım belirir, birini seç. Bir reklamla üçünü alabilir veya seçenekleri bir kez değiştirebilirsin.</p></div></div><div class="chestPity"><b>Mor+ garantisi</b><span>'+e.pity+'/'+CHEST_PITY+'</span><div class="chestPityBar"><i style="width:'+Math.min(100,e.pity/CHEST_PITY*100)+'%"></i></div><small>'+(e.pity>=CHEST_PITY?'Sıradaki ilk seçenek Mor veya daha iyi!':CHEST_PITY+' sandık boyunca Mor+ görünmezse sıradaki ilk seçenek garantili.')+'</small></div></div>'+
   (e.pending?'<div class="chestPending">'+img(chestDef(e.pending.origin)?.icon||'chest-token')+'<div><b>'+ (chestDef(e.pending.origin)?.name||'Sandık')+' açıldı</b><p>Ödüllerin kaydedildi. Tekrar ücret ödemeden devam et.</p></div>'+btn('chestResume','Seçime dön','action go')+'</div>':'')+
   Object.keys(chestGroupNames).map(kind=>'<section class="chestGroup group-'+kind+'"><div class="chestSectionTitle">'+img(chestGroupIcons[kind],kind==='gems'?'premiumGem':'')+'<div><h2>'+chestGroupNames[kind]+'</h2><small>'+chestGroupSub[kind]+'</small></div></div><div class="marketChestGrid">'+CHESTS.filter(c=>c.kind===kind).map(card).join('')+'</div></section>').join('')+
   btn('billing',gemIcon()+' Elmas marketi ve reklamsız abonelik','action yellow')+'<small class="marketNote">Sandıklar oyun içi varlıklarla açılır. Görevlerin her 10. ödülü elmas verir. Olasılıklar temel üç ayrı seçeneğin her biri içindir.</small></div>';
}
function currentChestScroll(){chestScroll=$('.richChestShop')?.scrollTop??chestScroll;return chestScroll;}
function returnChests(){hubMode='shop';shop(2,chestScroll);}
function chestInfo(id,confirm=false){
 const c=chestDef(id);if(!c)return;
 currentChestScroll();chestConfirmId=confirm?id:null;
 const balance=c.kind==='gold'?save.coins:c.kind==='gems'?save.gems:null,unit=c.kind==='gold'?'altın':'elmas';
 const can=chestReady(save,id);
 modal(confirm?'chestConfirm':'chestInfo','<div class="chestDetailHero">'+img(c.icon)+'<h2>'+c.name+'</h2><p>'+c.caption+'</p></div>'+
   '<div class="chestDetailPrice">'+chestPriceMarkup(c)+'</div>'+
   chestOddsMarkup(c,save.equipment.pity,false)+
   (balance!==null?'<div class="balanceCheck"><div>Mevcut '+unit+' <b>'+fmt(balance)+'</b></div><div>Sandık fiyatı <b>'+fmt(c.price)+'</b></div>'+(can?'<div class="afterBalance">Satın alınca kalan <b>'+fmt(balance-c.price)+'</b></div>':'<div class="noFunds">Yetersiz '+unit+' · '+fmt(Math.max(0,c.price-balance))+' eksik</div>')+'</div>':'')+
   '<small>Üç farklı tılsımdan birini seçersin. Ücret yalnız açılış onayında düşer; seçenekler kaydedilir.</small>'+
   (confirm?btn('chestConfirmBuy:'+id,'Satın al · '+chestPriceMarkup(c),'action yellow',can?'':'disabled'):btn('chestInfoClose','Tamam','action go'))+
   (confirm?btn('chestInfoClose','Vazgeç','option'):''),
   'chestDetailPanel');
}
function clearLootTimers(){clearTimeout(lootRevealTimer);lootRevealTimer=0;lootRevealTicks.forEach(clearTimeout);lootRevealTicks=[];}
function lootReveal(){
 const p=save.equipment.pending;if(!p){returnChests();return;}
 clearLootTimers();
 const c=chestDef(p.origin)||chestDef('token'),id=p.id, rerolls=p.rerolls;
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){lootChoices();return;}
 // These preview icons are decorative only. Winning items are already sampled
 // and persisted by openChest; timing, skipping and reload cannot affect them.
 const seed=Array.from(id).reduce((a,v)=>a+v.charCodeAt(0),p.rerolls*177);
 const lanes=p.candidates.map((winner,i)=>{
   const count=8+i*2,lead=7,tail=7,winnerIndex=lead+count;
   // Decorative padding fills both sides even after the committed winner stops.
   // The pending reward is always inserted at the exact center index.
   const previews=Array.from({length:winnerIndex+tail+1},(_,j)=>{
     if(j===winnerIndex)return winner;
     const set=SETS[(seed+j*7+i*3)%SETS.length],slot=SLOTS[(seed+j*5+i)%SLOTS.length],tier=(seed+j*3+i)%5;
     return {set:set.id,slot:slot.id,tier};
   });
   return '<div class="lootReel"><div class="reelTrack" style="--lead:'+lead+';--steps:'+winnerIndex+';--spin:'+ (1.35+i*.39)+'s">'+previews.map((item,j)=>'<span class="reelCell rarity'+item.tier+' '+(j===winnerIndex?'reelWinner':'')+'" data-tier="'+item.tier+'" style="--rare:'+RARITIES[item.tier].color+'" aria-label="'+RARITIES[item.tier].name+'">'+img(itemIcon(item.set,item.slot))+'<small class="reelTier">'+RARITIES[item.tier].name.split(' · ')[1]+'</small></span>').join('')+'</div><div class="reelMarker"></div></div>';
 }).join('');
 modal('lootReveal','<div class="openingChest">'+img(c.icon)+'</div><h2>'+c.name+'</h2><p>Üç tılsım ortaya çıkıyor…</p><div class="lootReels">'+lanes+'</div>'+btn('skipLootReveal','Sonucu göster','small yellow')+'<small>Ödüller kaydedildi. Animasyonu atlamak sonucu değiştirmez.</small>','lootRevealPanel');
 const isCurrent=()=>panel==='lootReveal'&&save.equipment.pending?.id===id&&save.equipment.pending?.rerolls===rerolls;
 [1350,1740,2130].forEach(ms=>lootRevealTicks.push(setTimeout(()=>{if(isCurrent())audio.fx('pickup');},ms)));
 lootRevealTimer=setTimeout(()=>{if(isCurrent())lootChoices();},2400);
}
function lootChoices(){
 clearLootTimers();
 const p=save.equipment.pending;if(!p){returnChests();return;}
 const c=chestDef(p.origin)||chestDef('token');
 modal('loot','<div class="lootChoiceTitle">'+img(c.icon)+'<div><h2>'+c.name+'</h2><p>Üç tılsımdan birini seç</p></div></div><div class="lootChoices">'+p.candidates.map((raw,i)=>gearItem({...raw,rank:1,uid:'loot'+i},'', 'chestChoose:'+i)).join('')+'</div>'+
    btn('chestAll',img(c.icon)+(isAdFree()?' Üçünü al':' 1 ödüllü reklam · Üçünü al'),'action yellow',rewardSupported('regular')?'':'disabled')+
    btn('chestReroll',img('ui-shuffle')+(isAdFree()?' Yeniden karıştır':' 1 ödüllü geçiş · Yeniden karıştır'),'option',!p.rerolls&&rewardSupported('rewarded')?'':'disabled')+
    '<small>'+(p.rerolls?'Bu sandık bir kez yenilendi.':'Yeniden karıştırma bu sandıkta en fazla bir kez.')+' Seçenekler kaydedildi.</small>'+
    btn('closeLoot','Daha sonra','small'),'lootPanel');
}
function performChestOpen(id){
 const snapshot={coins:save.coins,gems:save.gems,equipment:JSON.parse(JSON.stringify(save.equipment))};
 const p=openChest(save,id);if(!p){toast('Bu sandık şu an açılamıyor.');return;}
 if(!store()){Object.assign(save,snapshot);toast('Kayıt başarısız; ücret alınmadı.');return;}
 chestConfirmId=null;audio.fx('level');returnChests();lootReveal();
}
function rewardChest(id){
 const c=chestDef(id);if(c?.kind!=='ads'||save.equipment.pending||!rewardSupported('regular')){toast('Reklam hazır değil veya açık sandığın var.');return;}
 currentChestScroll();
 const p=chestProgress(save,id),base=p.completed-p.completed%c.ads;
 adOffer({id:'rewardChest:'+id,kind:'regular',name:c.name,icon:c.icon,ads:c.ads,extra:()=>chestOddsMarkup(c,save.equipment.pity,false),desc:()=>c.ads+' tamamlanan isteğe bağlı ödüllü reklam karşılığında bir '+c.name+'. İlerleme saklanır; iptal edebilirsin. Her tamamlanan reklam +1. '},{start:p.completed%c.ads,progress:n=>{if(applyAdChest(save,id,true,base+n-1))store();},give:()=>{returnChests();toast('Sandık hazır!');},cancel:returnChests});
}
function claimLoot(id,choice,rewarded=false){const previous=JSON.parse(JSON.stringify(save.equipment));const items=resolveChest(save,id,choice,rewarded);if(!items)return null;const count=save.missions.counts.chests;recordMission(save,'chests');if(!store()){save.missions.counts.chests=count;save.equipment=previous;toast('Ödül kaydedilemedi; sandığın korunuyor.');lootChoices();return null;}return items;}
function finishLoot(items){if(!items)return;audio.fx('level');returnChests();modal('lootResult','<h2>Tılsımlar kasanda!</h2><div class="lootResultItems">'+items.map(i=>'<div class="rarity'+i.tier+'" style="--rare:'+RARITIES[i.tier].color+'">'+img(itemIcon(i.set,i.slot))+'<small>'+itemName(i)+'</small></div>').join('')+'</div>'+btn('lootInventory','Envantere git','action go')+btn('closeLoot','Sandıklara dön','option'),'lootPanel');}
function refreshGear(){gearScroll=$('.gearShop')?.scrollTop||gearScroll;hubMode='hero';shop(0,gearScroll);}
function shop(which=tab,offset=0){
  tab=hubMode==='shop'?(which===1?1:2):(which===1?1:0);
  if(tab===2&&refreshDaily(save))store();
  if(world.mode!=='home')playfield('home',isle);
  setHero();if(hubMode==='hero'&&tab===0)world.previewWeapon=equippedWeapon();
  const hero=hubMode==='hero';
  display('shop',header(hero?'Hero · Kahramanım':'Tersane Marketi',shoppingFromMap?'mapBack':'home',hero?pill('coin',fmt(save.coins)):walletMarkup())+
    '<div class="tabs marketTabs">'+(hero?btn('tab:0',img('equipment')+' Kuşan','small '+(tab===0?'yellow':''))+btn('tab:1','Yeteneklerim','small '+(tab===1?'yellow':''))+btn('heroWardrobe','Kostümler','small')+btn('catalog','Pasifler','small'):btn('tab:2',img('loot-chest')+' Sandıklar','small '+(tab===2?'yellow':''))+btn('tab:1','Aktif yetenek','small '+(tab===1?'yellow':''))+btn('marketWardrobe','Kostümler','small'))+'</div>'+
    (tab===1?skillShopMarkup():tab===2?chestShopMarkup():equipmentShopMarkup())+
    '<nav class="dock hubDock">'+btn('shop',img('harbor-market')+' Tersane',hero?'':'selectedDock')+btn('hero',img('equipment')+' Hero',hero?'selectedDock':'')+btn('home',img('ui-play')+' Oyun')+btn('catalog',img('book')+' Pasifler')+'</nav>',hero&&tab===0&&!gearCollection?'heroHubScreen':'backdrop hubScreen');
  const el=$('.scroll');if(el)el.scrollTop=tab===2?offset||chestScroll:offset;
}
function openMarket(which=2){hubMode='shop';shop(which,which===2?chestScroll:0);}
function openHero(which=0){hubMode='hero';shop(which);}
function passiveCatalog(){
 const labels=['Klasik','Ender','Nadir','Efsane'];
 display('catalog',header('Pasif Yetenekler','hero')+
  '<div class="scroll passiveCatalog"><div class="catalogIntro"><h2>Güç rehberi · '+upgrades.filter(u=>!u.activeId).length+' kart</h2><p>Her seviye atlamada 5 seçenek; mümkünse en az bir saldırı kartı. Oranlar beş seçenekten en az birinde görünmeyi anlatır, yerde düşme olasılığı değildir.</p><p>Referans: Klasik Popeye, seviye 6, tüm pasifler uygun, Ispanak takılı, tam can, rütbe ve kaçırma bonusu yok. Efsaneler kart başına %1,2 ile başlar; gelmedikçe %2,2 / 3,2 / 5,2 / 9,2 / 17,2 / 33,2. Diğer kartların şansı da kaçırıldıkça artar; görünen kart kendi tabanına döner.</p><small>Normal kartların ağırlıkları Klasik 60, Ender 28, Nadir 10. Aşağıdaki normal oranlar '+CATALOG_SAMPLE_COUNT.toLocaleString('tr-TR')+' gerçek seçim simülasyonunun yaklaşık sonucudur. Efsane oranı uygun havuzda kesin marjinaldir.</small></div>'+
  labels.map((label,t)=>'<h2 class="catalogTier tier'+t+'">'+label+' · '+upgrades.filter(u=>u.rarity===t&&!u.activeId).length+'</h2><div class="catalogGrid">'+upgrades.filter(u=>u.rarity===t&&!u.activeId).map(u=>'<article class="catalogCard tier'+t+'">'+img(u.icon)+'<div><b>'+u.name+'</b><small>'+label+' · Azami '+u.cap+' · '+(offensiveCard(u.id)?'Saldırı':'Destek')+'</small><p>'+upgradeDescription(u,1)+(upgradeDescription(u,1)!==upgradeDescription(u,u.cap)?'<br>Son rütbe: '+upgradeDescription(u,u.cap):'')+'</p>'+(['watch','fury','reserve','regain'].includes(u.id)?'<small>Ispanak takılı olmalı</small>':u.id==='dual'?'<small>Seviye 3+</small>':u.id==='evolve'?'<small>Seviye 5+</small>':'')+'</div><strong>%'+(t===3?1.2:(CATALOG_ODDS[u.id]||0)).toLocaleString('tr-TR',{minimumFractionDigits:1,maximumFractionDigits:2})+'</strong></article>').join('')+'</div>').join('')+
  '<h2>Yerden düşenler</h2><div class="catalogDrops">'+[['gem','XP kristali','Normal düşman %100; küçük yavru %55.'],['heart','Kalp','%2,8 (Ispanak takılı) veya %5,2. Azami canın %10’unu yeniler.'],['spinach','Ispanak','%2,4; Ispanak takılıysa güç dolumu.'],['coin','Altın','%18,3; taban 2 altın.']].map(([icon,name,desc])=>'<article>'+img(icon)+'<div><b>'+name+'</b><p>'+desc+'</p></div></article>').join('')+'</div><small>Düşüşler şans ve düşman türüne göre değişir. Takılı aktif yeteneklerin + kartları bu pasif kartlardan ayrıdır.</small></div>','backdrop');
}
const refreshSkills=()=>shop(1,$('.skillList')?.scrollTop||0);
function equipOrPrompt(id){
  if(save.activeSlots.some(s=>s.id===id)){refreshSkills();return;}
  if(equipSkill(save,id,null,previewUnlock.active)){store();refreshSkills();return;}
  pendingReplace=id;
  modal('replaceSkill','<h2>'+capacity()+' tuş dolu</h2><p>'+skillDef(id).name+' için hangisini çıkaralım?</p>'+
    save.activeSlots.map(s=>btn('skillReplace:'+s.id,img(skillDef(s.id).icon)+skillDef(s.id).name,'option')).join('')+
    btn('replaceCancel','Daha sonra','small'));
}
function finishSkillAd(){
  const req=pendingSkillReward;if(!req)return;
  let result=rewardSkillRank(save,req.id,true,req.rank);
  if(isAdFree())while(result.accepted&&!result.rankUp)result=rewardSkillRank(save,req.id,true,req.rank);
  if(result.accepted){store();audio.fx('level');if(result.rankUp&&page==='shop'&&tab===1){toast('Yetenek geliştirildi · Hero’da kuşan.');}}
  if(page==='shop'&&tab===1)refreshSkills();
}
function book(offset = 0) {
  display(
    'book',
    header('Kaptanın günlüğü', 'home', pill('skull', Object.keys(save.kills).length + '/'+creatures.length)) +
      '<div class="scroll"><p class="intro">Bir modele dokun, çevir ve taktiğini öğren.</p>' +
      [...chapters,'Yeni Kaptanlar','Efsanevi Kaptanlar','Sefer Canavarları']
        .map((c,k)=>'<h2>'+c+'</h2><div class="grid book">'+creatures.slice(10*k,10*k+10)
          .map((e,j)=>{const i=k*10+j;return btn('mob:'+i,mob(i)+'<small>'+e.name+'</small>',
            'box '+(e.boss?'yellow ':'')+(save.kills[i]?'':'unseen'));}).join('')+'</div>')
        .join('') +
      '</div>',
  );
  $('.scroll').scrollTop = offset;
}
function specimen(i) {
  spec = (i + creatures.length) % creatures.length;
  const region=BIOMES.findIndex(b=>b.pool.includes(spec)||b.boss===spec||b.alternate===spec);
  playfield('mob',Math.max(0,region),spec);
  let e = creatures[spec],
    r = e.boss?['Kaptan',bossProfile(spec).desc]:roles[e.role];
  display(
    'mob',
    header(e.name, 'returnBook', pill('skull', save.kills[spec] || 0)) +
      '<div class="mapNav">' +
      btn('mobStep:-1', '‹', 'circle') +
      btn('mobStep:1', '›', 'circle') +
      '</div><div class="panel info"><h1>' +
      r[0] +
      '</h1><p>' +
      r[1] +
      '</p><small>' +
      (spec<60?chapters[Math.floor(spec/10)]:'Kaptan Koleksiyonu') +
      ' · ' +
      (spec + 1) +
      ' / '+creatures.length+'</small></div>',
    'shade',
  );
}
const goals=()=>missionGoals(save);
function tasks(offset=0) {
  const m=save.missions,steps=m.total%10,nextGem=10-steps,all=goals(),ready=all.filter(g=>g.ready).length;
  display('tasks',header('Görevler','home',walletMarkup())+
    '<div class="scroll missionScroll"><div class="missionBanner"><div>'+img('chest-gemAmethyst')+'<div><h2>Elmas yolculuğu</h2><p>Her 10. görev ödülü: zorluğuna göre 5 veya 10 elmas. Diğer görevler altın verir.</p><b>'+steps+'/10 · '+fmt(m.total)+' görev tamamlandı</b></div></div><div class="missionMeter"><i style="width:'+steps*10+'%"></i></div><small>'+nextGem+' görev sonra elmas · '+ready+' ödül hazır</small></div>'+
    '<p class="intro">Hedefleri tamamla, ödülü al ve yeni basamağa ilerle. Savaş görevleri tekrar tekrar büyür; koleksiyon görevleri gerçek sınırında tamamlanır.</p>'+
    all.sort((a,b)=>Number(b.ready)-Number(a.ready)||Number(a.done)-Number(b.done)).map(g=>{
      const pct=g.done?100:Math.max(0,Math.min(100,100*(g.val-g.previous)/Math.max(1,g.n-g.previous)));
      return '<article class="card missionCard '+(g.ready?'missionReady':'')+'">'+img(g.ic)+'<div class="missionInfo"><h3>'+g.title+'</h3><small>Basamak '+(g.done?g.rank:g.rank+1)+(g.hard?' · Zorlu':'')+'</small><p>'+ (g.done?'Koleksiyon tamamlandı':fmt(Math.min(g.n,g.val))+' / '+fmt(g.n))+'</p><div class="missionMeter"><i style="width:'+pct+'%"></i></div></div>'+
      btn('claim:'+g.i,g.done?'Bitti':img(g.currency==='gems'?'gem':'coin')+' '+fmt(g.cost),'small '+(g.ready?'green':'yellow'),g.ready?'':'disabled')+'</article>';
    }).join('')+'</div>','backdrop');
  $('.missionScroll').scrollTop=offset;
}
let billingBack='home';
function billingPage(query=false){
  const c=billingCatalog(),prices=Object.fromEntries(c.products.map(x=>[x.id,x.price]));
  const checkout=id=>nativeCheckoutReady()&&!!prices[id];
  const price=p=>prices[p.id]?prices[p.id].replace(/[&<>\"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":'&#39;'}[c])):'≈ $'+p.usd.toFixed(2);
  display('billing',header('Elmas Marketi','billingBack',walletMarkup())+
   '<div class="scroll billingScroll"><div class="premiumBanner">'+img('chest-gemMythic')+'<div><h2>Reklamsız Kaptan</h2><p>Tüm geçiş reklamları kapanır. Ödüllü seçeneklere bastığında aynı ödül beklemeden açılır.</p><b>'+price(SUBSCRIPTION)+' / ay</b><small>Otomatik yenilenen aylık abonelik. İptal ve ödeme Google Play üzerinden yönetilir.</small></div></div>'+
   (billingTest?'<div class="billingTestNotice">TEST ÖNİZLEME · Gerçek ödeme yok. Ayrı test kaydı kullanılıyor.</div>'+btn('subPreview',isAdFree()?'Test aboneliğini kapat':'Test aboneliğini etkinleştir','action '+(isAdFree()?'yellow':'go')):btn(checkout(SUBSCRIPTION.id)?'subBuy':'subUnavailable',isAdFree()?'Abonelik etkin':checkout(SUBSCRIPTION.id)?'Abone ol':'Henüz satışa açık değil','action yellow',checkout(SUBSCRIPTION.id)&&!isAdFree()?'':'disabled'))+
   '<h2>Elmas paketleri</h2><p class="intro">Başlangıç paketi yaklaşık 1 USD = 1.000 elmas. Büyük paketlerde artan bonus. Kesin yerel fiyat Google Play bağlantısı tamamlanınca gösterilir.</p><div class="billingGrid">'+PRODUCTS.map(p=>'<article class="marketChest billingPack">'+img('gem')+'<h3>'+fmt(p.gems)+' elmas</h3>'+(p.bonus?'<span class="gemBonus">+'+p.bonus+'% bonus · '+fmt(p.gems-p.base)+' ekstra</span>':'<span class="gemBonus base">Başlangıç paketi</span>')+'<b>'+price(p)+'</b>'+btn('gemBuy:'+p.id,billingTest?'TEST satın al':checkout(p.id)?'Satın al':'Yakında','small yellow',billingTest||checkout(p.id)?'':'disabled')+'</article>').join('')+'</div>'+
   (!billingTest?'<small class="intro">'+(c.state==='loading'?'Google Play ürünleri sorgulanıyor…':c.state==='ready'?'Google Play fiyatları alındı. Güvenli satın alma doğrulaması bağlanana kadar ödeme kapalı.':'Gerçek ödeme altyapısı hazırlanıyor. Şimdilik görevlerle elmas kazanabilirsin.')+'</small>':'')+
   btn('tasks','Görevlerle elmas kazan','action go')+'</div>','backdrop');
  if(query)requestCatalog(()=>{if(page==='billing'){const y=$('.billingScroll')?.scrollTop||0;billingPage();$('.billingScroll').scrollTop=y;}});
}
function toggleFullscreen(){
 const full=document.fullscreenElement||document.webkitFullscreenElement;
 try{
  const op=full?(document.exitFullscreen||document.webkitExitFullscreen)?.call(document):
    (document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen)?.call(document.documentElement);
  if(op?.catch)op.catch(()=>toast('Tam ekran bu tarayıcıda açılamadı.'));
 }catch{toast('Tam ekran bu tarayıcıda açılamadı.');}
}
let selectedGraphics=0, settingsReturn=null;
function settings() {
  if(panel==='pause')settingsReturn='pause';
  else if(panel!=='settings')settingsReturn=null;
  selectedGraphics=save.graphicsTier;
  renderSettings();
}
function renderSettings(){
  modal(
    'settings',
    '<h1>Ayarlar</h1>' +
      btn('sound', img(['ui-music','ui-effects','ui-mute'][save.sound],'uiGlyph')+' Ses · ' + ['Müzik ve efekt', 'Yalnız efekt', 'Kapalı'][save.sound], 'option') +
      btn('haptics','Titreşim · '+(save.haptics?'Açık':'Kapalı'),'option','aria-pressed="'+!!save.haptics+'"') +
      '<div class="graphicsPicker"><small>Grafik kalitesi</small><div class="graphicsOptions">'+GRAPHICS.map((q,i)=>btn('qualitySelect:'+i,q.name,'small '+(selectedGraphics===i?'yellow':'')+' graphicsChoice','aria-pressed="'+(selectedGraphics===i)+'"')).join('')+'</div><p>'+GRAPHICS[selectedGraphics].desc+'</p><small>Uygulamak için Tamam’a bas; gölge, ışık, çözünürlük ve efektler sırayla geçer.</small></div>' +
      (!adsNative()&&location.hostname!=='appassets.androidplatform.net'&&location.protocol!=='file:'?btn('fullscreen',img('ui-fullscreen','uiGlyph')+' Tam ekran · O','option'):'')+
      btn('help', 'Nasıl oynanır?', 'option yellow') +
      btn('applySettings', img('ui-check','uiGlyph')+' Tamam', 'action go') +
      btn('cancelSettings',img('ui-back','uiGlyph')+' Geri','option')+'<small>Jawk · Popeye Hero 1.8.18</small>',
  );
}
function help() {
  modal(
    'help',
    '<h1>Nasıl oynanır?</h1>' +
      img('spinach', 'giant') +
      '<p>Hareket için parmağını sürükle. Popeye en yakın hedefe ateş eder. Yeşil kristalleri topla ve bu bölüme özel güçlerini seç.</p><p>Dört kıyı adasında üç dalgayı atlat; beşinci adada kaptanı yen. Tersanede aldığın aktif yeteneklerden açık tuşların kadar tak. Sağ alttaki simgelere veya 1–7 tuşlarına bas. Ispanak da satın alınabilir.</p><p>Zafer bir yıldız getirir. Canının en az %40’ını ve %75’ini korursan ek yıldızlar kazanırsın.</p>' +
      btn('settings', 'Anladım', 'action go'),
  );
}
function introCaptain(index){
  $('.captainIntro')?.remove();
  const el=document.createElement('div');el.className='captainIntro';
  el.innerHTML='<div class="captainFlash"></div><div class="captainPortrait">'+mob(index)+'</div><small>KAPTAN GELİYOR</small><h1>'+creatures[index].name+'</h1><p>'+bossProfile(index).desc+'</p>';
  ui.querySelector('.battle')?.append(el);release();
}
const countdown=seconds=>{const n=Math.max(0,Math.ceil(seconds-1e-8));return Math.floor(n/60)+':'+String(n%60).padStart(2,'0');};
function waveProgressMarkup(run){
 const w=waveProgress(run),portrait=run.bossStage&&Number.isInteger(run.bossIndex)?'<span class="waveEndpoint" role="img" aria-label="Kaptan: '+creatures[run.bossIndex].name+'" data-boss-index="'+run.bossIndex+'">'+mob(run.bossIndex)+'</span>':'';
 return '<div class="waveProgress" id="waveProgress" data-phase="'+w.phase+'"><div class="waveLine"><small id="waveProgressLabel"></small><div class="waveTrack" role="progressbar" aria-label="Düşmanları temizleme ilerlemesi" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i id="waveProgressFill"></i></div></div>'+portrait+'</div>';
}
function saveField(){
 if(!field)return null;
 const {offer,...rest}=field;return {...rest,offerId:offer?.id||null};
}
function energyPanel(){
 if(recoverEnergy(save))store();
 const n=save.energy.value,seconds=nextEnergySeconds(save);
 const available=kind=>rewardSupported(kind)&&n<MAX_ENERGY;
 modal('energy','<h1>Enerji</h1>'+img('bolt','giant')+
  '<div class="energyCells" aria-label="Enerji '+n+'/'+MAX_ENERGY+'">'+Array.from({length:MAX_ENERGY},(_,i)=>'<i class="'+(i<n?'filled':'')+'"></i>').join('')+'</div>'+
  '<h2 data-energy-value>'+n+'/'+MAX_ENERGY+'</h2><p>Yeni bölüme giriş: 1 enerji. Kaldığın bölüme dönmek ücretsiz. Kaptanı yenince enerjin tamamen dolar.</p>'+
  '<small id="energyTimer">'+(seconds?'Ücretsiz +1 enerji: '+countdown(seconds):'Enerjin dolu!')+'</small>'+
  (n<MAX_ENERGY?btn('energyAd:1',img('ui-video')+(isAdFree()?' +1 enerji al':' +1 enerji · Ödüllü geçiş'),'action yellow',available('rewarded')?'':'disabled')+btn('energyAd:5',img('ui-video')+(isAdFree()?' Enerjiyi doldur':' 5/5 enerji · Ödüllü reklam'),'action go',available('regular')?'':'disabled'):'')+
  (n<MAX_ENERGY&&!rewardSupported('rewarded')?'<small>Reklam kullanılamıyor; enerji zamanla ücretsiz yenilenir.</small>':'')+
  btn('close','Geri','option'),'energyPanel');
}
function savedRunChoice(){
 const snapshot=save.runCheckpoint;
 if(!validCheckpoint(snapshot)){delete save.runCheckpoint;store();goHome();return;}
 const price=previewUnlock.active?'TEST · ücretsiz':'1 enerji';
 modal('savedRunChoice','<h2>Bölüm '+snapshot.stage+' kaydedildi</h2><p>Nasıl başlamak istersin?</p><small>Devam et ücretsizdir. Baştan başlamak yalnız bu denemeyi sıfırlar; hesabın, altınların, ekipmanların ve açtığın bölümler korunur.</small>'+
  btn('resumeRun','Devam et · ücretsiz','action go')+
  btn('restartSaved','Baştan başla · '+price,'action yellow')+
  btn('close','Vazgeç','option'));
}
function confirmRestart(){
 if(!run||res||page!=='play')return;
 const price=previewUnlock.active?'TEST · ücretsiz':'1 enerji';
 modal('restartRun','<h2>Bu bölüme baştan başla?</h2><p>Bu denemedeki dalga, can ve geçici yetenekler sıfırlanır. Kalıcı hesabın korunur.</p>'+
  btn('restartRunConfirm','Baştan başla · '+price,'action yellow')+btn('cancelRestart','Vazgeç','option'));
}
function requestLaunch(){
 if(save.runCheckpoint){
  if(save.runCheckpoint.stage===stage){savedRunChoice();return;}
  modal('replaceRun','<h2>Yarım kalan bölüm var</h2><p>Bölüm '+save.runCheckpoint.stage+' kaydedildi. Yeni bölüme başlarsan o deneme silinir ve 1 enerji harcanır.</p>'+btn('resumeRun','Kaldığın yerden devam et','action go')+btn('replaceRunConfirm','Yeni bölüm başlat','option red')+btn('close','Vazgeç','option'));return;
 }
 launch();
}
function launch(resuming=false,replace=false) {
  const snapshot=resuming?save.runCheckpoint:null;
  if(resuming&&!validCheckpoint(snapshot)){delete save.runCheckpoint;store();goHome();return;}
  if(snapshot)stage=snapshot.stage;
  const s = stage;
  if(!snapshot&&save.runCheckpoint&&!replace){requestLaunch();return;}
  const previousEnergy={...save.energy},previousCheckpoint=save.runCheckpoint;
  if(!snapshot&&!previewUnlock.active&&!spendEnergy(save)){
   if(page==='play')map(groupFor(s),s);
   energyPanel();return;
  }

  isle = idx(s);voyageGroup=groupFor(s);launchSailing=false;
  setHero();
  impactGate.reset();lastLootSound=-1e9;decisionRewardUntil=0;
  const emit=(type, x, z, v, detail) => {
    if(type==='bossDefeat'){audio.fx('boom');audio.fx('win');impact(type);vibrate([28,70,40]);}
    else if(type==='crit'){audio.impact(detail,true);impact(type);vibrate(12);}
    else if(type==='killChain'){audio.fx('combo',v);impact(type);vibrate(20);}
    else if(type==='objective'||type==='waveReward'){audio.fx('reward',v.mark||v.wave);vibrate([15,35,18]);}
    else if(type==='lootFeedback'){if(performance.now()-lastLootSound>160){audio.fx(v.kind==='coin'?'coin':'reward');lastLootSound=performance.now();}}
    else if(type==='upgrade'){audio.fx('upgrade');vibrate(15);}
    else if(type==='hurt'){audio.fx('hurt');impact(type);vibrate(32);}
    else if(type==='level'){audio.fx('level');vibrate([16,30,16]);}
    else if(type==='hit')audio.impact(detail);
    else if(type!=='boss')audio.fx(type==='enemyShoot'?'shoot':type==='activeSkill'?(v.id==='spinach'?'click':'skill'):type);
    world.effect(type, x, z, v, detail);
    if (type === 'wave' && Number.isInteger(v)&&v===run?.wave&&!run.boss) toast('Dalga ' + v + ' / 3 · Yeni akın geliyor!');
    if(type==='boss'){audio.bossMusic();introCaptain(v);}
    if (type === 'hurt'&&!reducedMotion.matches)
      ui.animate([{ boxShadow: 'inset 0 0 3rem #ff2355' }, { boxShadow: 'inset 0 0 0 transparent' }], 360);
    if (type === 'kill') {
      save.kills[v] = (save.kills[v] || 0) + 1;
      save.elims++;
    }
    if (type === 'skill') save.skills++;
    if(!previewUnlock.active){if(type==='level')recordMission(save,'levels');else if(type==='waveReward')recordMission(save,'waves');else if(type==='killChain')recordMission(save,'combo',v);}
    if(type==='killChain'||type==='objective'||type==='upgrade'||type==='waveReward'){
      const banner=$('#momentumNotice');
      if(banner){
        banner.textContent=type==='killChain'?v+' KOMBO!':type==='objective'?'Hedef '+v.mark+'/4 · +'+v.gold+' altın · +'+v.xp+' XP':type==='waveReward'?'Dalga atlatıldı · +'+v.xp+' XP':v.name+' · Rütbe '+v.rank;
        banner.dataset.type=type;banner.classList.remove('pop');void banner.offsetWidth;banner.classList.add('pop');decisionRewardUntil=performance.now()+1600;
      }
    }
  };
  run=snapshot?restoreRun(snapshot,emit):new Run(s,save.stats,save.weapon,emit,save.classId,activeSetup(save,previewUnlock.active),gearBonuses(save));
  // An already-running legacy encounter resumes with its original biome,
  // population and captain. All newly launched levels use the new route.
  isle=run.biome;audio.music(true,Math.floor(isle/5));
  run.savedOutfit=snapshot?.outfit??save.outfit;
  if(snapshot)world.hero.userData.costume(run.character.style,run.savedOutfit);
  run.adUses??={};
  res = null;
  adFlow = null;
  field = { offer: null, left: 0, next: FIELD.firstDelay, side: 0, recent: {}, shown: -1e9, pct: -1 };
  if(snapshot?.field){const {offerId,...rest}=snapshot.field;Object.assign(field,rest);field.offer=FIELD_OFFERS.find(o=>o.id===offerId)||null;}
  if (save.tutorial && !snapshot) {
    for (let i = 0; i < 3; i++) {
      let a = [-0.73, 1.19, 3.29][i];
      let e = run.spawnEnemy(run.roster[i === 1 ? 1 : 0], Math.sin(a) * 4.8, Math.cos(a) * 4.8,false,false,0);
      e.age = 0.2;
    }
    run.spawn = 1.64;
  }
  playfield('play', isle, run.weapon);
  gameTime = 0;
  display(
    'play',
    '<div class="hud"><img class="face" src="art/app.png" alt=""><div class="meters"><div class="bar"><i id="hp"></i><b id="hpTxt"></b></div><div class="bar xp"><i id="xp"></i></div></div><div class="col hudTime"><small id="wave"></small><span id="clock"></span></div>' +
      btn('pause', img('ui-pause','uiGlyph'), 'circle', 'aria-label="Duraklat"') +
      '</div><div class="counts">' +
      pill('gem', '<span id="lv"></span>') +
      '<span class="stroke">Bölüm ' +
      s +
      '</span><div class="row">' +
      pill('coin', '<b id="gold"></b>') +
      '</div></div>' +
      '<div id="boss" class="bar"><i></i><b></b></div>'+
      '<div class="momentumHud"><span id="momentumChain" hidden></span><span id="momentumTarget"></span><div id="momentumNotice" class="momentumNotice" role="status" aria-live="polite"></div></div>' +
      '<div id="activeSkills" class="skillLayout battleLayout">'+slotMarkup(run.active.slots,false)+'</div>'+waveProgressMarkup(run)+
      (save.tutorial
        ? '<div class="tutorial">Hareket etmek için sürükle<p>Atış otomatik · Yeşil kristalleri topla</p></div>'
        : ''),
    'battle',
  );
  updateHud();
  release();
  if(!store()){
    save.energy=previousEnergy;
    if(previousCheckpoint)save.runCheckpoint=previousCheckpoint;else delete save.runCheckpoint;
    run=null;goHome();toast('Kayıt yapılamadı. Enerjin harcanmadı.');return;
  }
  lastCheckpoint=performance.now();
  if(snapshot){
    if(run.boss||run.bossIntro)audio.bossMusic();
    if(run.bossIntro)introCaptain(run.bossIndex);
    if(field.offer)showFieldBubble();
    world.tick(.016,run);
    if(run.result)finish();else if(run.offers)offers();else pause();
    return;
  }
  if (!save.tutorial) {
    ui.querySelector('.battle').insertAdjacentHTML(
      'beforeend',
      '<div class="arrival"><small>' +
        chapters[chapter(s)] +
        ' · ' +
        stage +
        '</small><h2>' +
        islands[isle].name +
        '</h2></div>',
    );
    let badge = $('.arrival');
    setTimeout(() => badge.remove(), 1850);
  }
}
function updateHud() {
  const { player: p } = run;
  const node=id=>{if(!hudNodes)hudNodes=new Map();if(!hudNodes.has(id))hudNodes.set(id,$(id));return hudNodes.get(id);};
  const width=(el,v)=>{if(el.style.width!==v)el.style.width=v;};
  const txt = (id, x) => {
    let el = node(id);
    if (el.textContent !== String(x)) el.textContent = x;
  };
  width(node('#hp'),(100*p.hp)/p.maxHp+'%');
  txt('#hpTxt', Math.ceil(p.hp) + ' / ' + p.maxHp);
  width(node('#xp'),Math.min(100,(100*run.xp)/run.nextXp)+'%');
  txt('#lv', 'Sv. ' + run.level);
  txt('#gold', run.gold);
  const chain=chainCount(run.momentum,run.time),chainEl=node('#momentumChain');
  chainEl.hidden=chain<2;if(chain>=2){txt('#momentumChain',chain+' KOMBO');chainEl.style.setProperty('--chain',Math.max(0,(4.5-(run.time-run.momentum.last))/4.5)*100+'%');}
  const target=run.momentum.targets[run.momentum.rewards];
  const goalEl=node('#momentumTarget'),previous=run.momentum.targets[run.momentum.rewards-1]||0;
  txt('#momentumTarget',target?'Ganimet hedefi '+(run.momentum.rewards+1)+'/4':'Ganimet hedefleri tamamlandı');
  goalEl.style.setProperty('--goal',target?Math.max(0,Math.min(1,(run.kills-previous)/(target-previous)))*100+'%':'100%');
  const banner=node('#momentumNotice');if(decisionRewardUntil&&performance.now()>decisionRewardUntil){banner.classList.remove('pop');decisionRewardUntil=0;}
  txt('#wave',run.boss?'KAPTAN':run.clearing?'SON DÜŞMANLAR':'DALGA '+run.wave+'/3');
  txt('#clock',run.boss?'VS':run.clearing?'—':countdown(run.timeLeft));
  const w=waveProgress(run),g=enemyProgress(run),progress=node('#waveProgress');
  if(progress){
    if(progress.dataset.phase!==w.phase)progress.dataset.phase=w.phase;
    width(node('#waveProgressFill'),(g.fraction*100)+'%');
    const track=node('#waveProgress .waveTrack'),val=(g.fraction*100).toFixed(2);if(track.getAttribute('aria-valuenow')!==val)track.setAttribute('aria-valuenow',val);
    const label=w.phase==='finished'?'Bölüm tamamlandı':w.phase==='defeat'?'Kaptan yenildi!':w.phase==='arrival'?'Kaptan geliyor!':w.phase==='boss'?'Kaptan savaşı':w.phase==='clearing'?(run.bossDefeated?'Kaptan yenildi · Son düşmanları temizle':'Son düşmanları temizle'):run.bossStage?'Kaptana doğru':'Düşmanları temizle';
    txt('#waveProgressLabel',label);
  }
  if(!run.bossIntro)$('.captainIntro')?.remove();
  if (!run.boss&&node('#boss').style.display!=='none') node('#boss').style.display='none';
  if (run.boss) {
    if(node('#boss').style.display!=='block')node('#boss').style.display='block';
    width(node('#boss i'),(100*run.boss.hp)/run.boss.maxHp+'%');
    txt('#boss b', creatures[run.boss.index].name+(run.bossCycle?' · '+cycleName(stage)+' '+(run.bossCycle+1):''));
  }
  for(const s of run.active.slots){
    const el=$('#activeSkills [data-slot="'+s.id+'"]');if(!el)continue;
    const remaining=run.active.left(s.id),effect=run.active.buff(s.id);
    el.style.setProperty('--charge',100*run.active.fraction(s.id)+'%');
    el.classList.toggle('ready',run.active.ready(s.id));el.classList.toggle('running',!!effect);
    const label=effect?Math.ceil(effect.left)+'s':remaining>0?Math.ceil(remaining)+'s':String(run.active.slots.indexOf(s)+1);
    if(el.querySelector('b').textContent!==label)el.querySelector('b').textContent=label;
  }
  if (p.moving || run.time > 6) {
    $('.tutorial')?.remove();
    save.tutorial = false;
  }
}
function offers() {
  store();
  modal(
    'draft',
    '<h1>'+(run.draftBonus?'Kalan '+run.draftPicks+' gücü seç':'Güç seç')+'</h1><h3>Seviye ' +
      run.level +
      '</h3>' +
      '<div class="draftGrid">'+run.offers
        .map((u, i) =>
          btn(
            'choose:' + i,
            img(u.icon) +
              '<div><small>' +
              ['Klasik', 'Ender', 'Nadir', 'Efsane'][u.rarity] +
              ' · ' +
              u.rank +
              '/' +
              u.cap +
              '</small><h3>' +
              u.name +
              '</h3><p>' +
              upgradeDescription(u,u.rank) +
              '</p></div>',
            'card rare' + u.rarity,
          ),
        )
        .join('') + '</div>' +
      (run.draftBonus?'<small>Kalan seçim hakkın: '+run.draftPicks+'</small>':'')+
      (rewardSupported()
        ? '<div class="row adRow">' +
          DRAFT_OFFERS.map((o, i) =>
            (run.adUses[o.id] || 0) < o.limit && rewardSupported(o.kind) && !run.draftBonus && (o.id!=='two'||run.offers.length>1) ? btn('draftAd:' + i, img(o.icon) + (adsNative()||isAdFree() ? '' : 'TEST · ') + o.name, 'small yellow') : '',
          ).join('') +
          '</div>'
        : '') +
      (run.offenseFallback?'<small>Tüm uygun saldırı güçleri dolu; diğer güçlerden seçim yap.</small>':'<small>Her seçimde en az bir saldırı gücü bulunur.</small>')+(run.legendaryForced?'<small>Kart havuzu tükendiği için bir efsanevi kart zorunlu olarak eklendi.</small>':'')+
      '<small>Bu güçler bölüm sonuna kadar sende.</small>',
    'choices',
  );
}
function pause() {
  if(run&&!res)store();
  if (run && !panel)
    modal(
      'pause',
      '<h1>Mola</h1><h3>' +
        islands[isle].name +
        ' · ' +
        stage +
        '</h3><p>' +
        weapons[run.weapon].name +
        ' · Dalga ' +
        run.wave +
        ' / 3</p>' +
        (upgrades.some(u=>run.ranks[u.id]) ? '<div class="build-list" aria-label="Etkin güçler">'+upgrades.filter(u=>run.ranks[u.id]).map(u=>btn('pauseSkill:'+u.id,img(u.icon)+'<b>'+run.ranks[u.id]+'</b><small>'+u.name+'</small>','pauseSkillCard','aria-label="'+u.name+' açıklaması"')).join('')+'</div>':'') +
        (run.active.slots.length?'<small>Takılı aktif yetenekler</small><div class="build-list">'+run.active.slots.map(s=>{const d=skillDef(s.id);return btn('pauseActive:'+s.id,img(d.icon)+'<b>'+run.active.levels[s.id]+'</b><small>'+d.name+'</small>','pauseSkillCard');}).join('')+'</div>':'')+
        '<div id="pauseSkillDetail" class="pauseSkillDetail" hidden></div>'+
        btn('close', 'Devam et', 'action go') +
        btn('restartRun','Baştan başla','option') +
        btn('sound', img(['ui-music','ui-effects','ui-mute'][save.sound],'uiGlyph')+' '+['Müzik ve efekt', 'Yalnız efekt', 'Ses kapalı'][save.sound], 'option') +
        btn('settings','Ayarlar','option') +
        btn('quit', 'Limana dön', 'option red'),
      'pausePanel'
    );
}
// ---- Reklam teklifleri: tek ortak akış (ads.js tabloları) ----
let adFlow = null, res = null, field = null;
function adOffer(o, opt = {}) {
  const key=opt.progress?null:o.ads>1&&run?o.id:null;
  if(key)run.adBundles??={};
  adFlow={o,kind:o.kind||'rewarded',done:opt.start??(key?run.adBundles[key]||0:0),busy:false,give:opt.give,cancel:opt.cancel,progress:opt.progress,key};

  if(isAdFree()){
    const f=adFlow;adFlow=null;
    // Use the existing completion handlers, without an ad or fabricated SDK event.
    while(f.done<f.o.ads){f.done++;f.progress?.(f.done);}
    if(f.key)delete run.adBundles[f.key];
    close();f.give?.();store();return;
  }
  adModal();
}
function adModal() {
  const f=adFlow,o=f.o,off=f.busy?'disabled':'',blocked=f.busy||!rewardReady(f.kind)?'disabled':'',wait=rewardWait();
  modal(
    'adOffer',
    '<h2>' + o.name + '</h2>' + img(o.icon, 'giant') + '<p>' + (o.desc ? o.desc(run) : '') + '</p>' + (o.extra?'<div class="adChestOdds">'+o.extra()+'</div>':'') +
      (o.ads > 1
        ? '<div class="adSteps">' + Array.from({ length: o.ads }, (_, i) => '<i class="' + (i < f.done ? 'on' : '') + '"></i>').join('') +
          '</div><small>' + f.done + ' / ' + o.ads + ' reklam izlendi</small>'
        : '') +
      '<small id="adCountdown">'+(wait?'Sonraki reklam '+wait+' sn sonra':!rewardSupported(f.kind)?'Reklam bu cihazda hazır değil.':'Reklam izlemek isteğe bağlıdır.')+'</small>'+
      btn('adWatch', img('ui-video')+(testAds?'TEST · ':'')+(f.kind==='regular'?'Ödüllü reklam izle':'Ödüllü geçiş izle'), 'action go', blocked) +
      btn('adSkip', 'Vazgeç', 'option', off),
    'adPanel',
  );
}
let testAdResolve=null,testAdTimer=0;
function endTestAd(completed){
 if(!testAdResolve||panel!=='testAd')return;
 if(completed&&$('[data-cmd="testAdComplete"]')?.disabled)return;
 clearTimeout(testAdTimer);const resolve=testAdResolve;testAdResolve=null;resolve({shown:true,rewarded:!!completed});
}
window.HeroTestRewardPrompt=(kind)=>new Promise(resolve=>{
 if(!testAds){resolve({shown:false,rewarded:false});return;}
 testAdResolve=resolve;
 modal('testAd','<h2>TEST REKLAMI</h2><p>'+(kind==='regular'?'Ödüllü reklam':'Ödüllü geçiş')+' · Gerçek reklam değildir. Tamamla veya hiçbir ödül almadan iptal et.</p>'+
    btn('testAdComplete','Tamamla','action go','disabled')+btn('testAdCancel','İptal','option'));
 testAdTimer=setTimeout(()=>{const b=$('[data-cmd="testAdComplete"]');if(b)b.disabled=false;},1500);
});
function updateAdWait(){
 if(panel!=='adOffer'||!adFlow)return;
 const s=rewardWait(),n=$('#adCountdown'),b=$('[data-cmd="adWatch"]');
 const ready=rewardReady(adFlow.kind),line=s?'Sonraki reklam '+s+' sn sonra':ready?'Reklam izlemek isteğe bağlıdır.':'Reklam şu an hazır değil.';
 if(n&&n.textContent!==line)n.textContent=line;
 if(b&&b.disabled!==(adFlow.busy||!ready))b.disabled=adFlow.busy||!ready;
}
function fieldTick(dt) {
  const f = field;
  if (f.offer) {
    f.left -= dt;
    const el = $('#adBubble');
    if (!el || f.left <= 0) {
      el?.remove();
      f.offer = null;
      f.next = run.time + FIELD.gap[0] + Math.random() * (FIELD.gap[1] - FIELD.gap[0]);
      return;
    }
    const pct = Math.ceil((100 * f.left) / FIELD.life);
    if (pct !== f.pct) el.style.setProperty('--t', (f.pct = pct) + '%');
    return;
  }
  if (run.time < FIELD.firstDelay) return;
  const low = run.player.hp < run.player.maxHp * 0.35 && run.time - f.shown >= FIELD.lowHpGap;
  if (run.time < f.next && !low) return;
  if (!rewardReady()) { f.next = run.time + 5; return; }
  const o = pickFieldOffer(run, f.recent);
  if (!o) { f.next = run.time + 8; return; }
  f.offer = o; f.left = FIELD.life; f.recent[o.id] = f.shown = run.time; f.side ^= 1; f.pct = -1;
  showFieldBubble();
}
function showFieldBubble(){
 const f=field,o=f?.offer;if(!o)return;
 $('#adBubble')?.remove();
 ui.querySelector('.battle')?.insertAdjacentHTML('beforeend',
 '<button id="adBubble" class="adBubble '+(f.side?'right':'left')+'" data-cmd="fieldOffer">'+img(o.icon)+
 '<span><small>'+(isAdFree()?'Hemen al':(adsNative()?'':'TEST · ')+'Reklam izle')+'</small>'+o.name+'</span></button>');
}
function finish(skipRevive) {
  if (!res && run.result === 'lose' && !run.revived && !skipRevive && rewardReady()) {
    adOffer(REVIVE_OFFER, {
      give: () => { run.revive(); audio.fx('level'); last = performance.now(); },
      cancel: () => finish(true),
    });
    return;
  }
  if (!res) commitResult();
  showResult();
}
function commitResult() {
  const win = run.result === 'win',
    hp = run.player.hp / run.player.maxHp,
    n = 1 + (hp >= 0.4) + (hp >= 0.75);
  const beforeSlots=slotCapacity(save);
  save.personalBest??={};const prior=save.personalBest[stage]||{kills:0,combo:0,level:0};
  const record=run.kills>prior.kills||run.momentum.best>prior.combo||run.level>prior.level;
  res = { win, hp, n, gold: run.gold, mult: 1,slotReward:false,chestReward:0,record };
  if(!previewUnlock.active)save.personalBest[stage]={kills:Math.max(run.kills,prior.kills||0),combo:Math.max(run.momentum.best,prior.combo||0),level:Math.max(run.level,prior.level||0)};
  if (win) {
    save.cleared = Math.max(stage, save.cleared);
    res.slotReward=isBossStage(stage)&&slotCapacity(save)>beforeSlots;
    res.chestReward=awardMilestone(save,stage);
    save.stars[stage] = Math.max(n, save.stars[stage] || 0);
    save.wins++;
    if(!previewUnlock.active&&isBossStage(stage))recordMission(save,'captains');
    if (!save.used.includes(run.weapon)) save.used.push(run.weapon);
  }
  save.coins += run.gold;
  if(win&&isBossStage(stage)&&!run.energyRefilled&&!previewUnlock.active){refillEnergy(save);run.energyRefilled=true;}
  if(!previewUnlock.active)delete save.runCheckpoint;
  store();
  audio.music(false);
}
function showResult() {
  const { win, hp, n } = res;
  modal(
    'result',
    '<h1>' +
      (win ? 'Zafer!' : 'Tekrar dene') +
      '</h1>' +
      (win ? stars(n) : img('anchor', 'giant')) +
      '<h3>' +
      islands[isle].name +
      ' · ' +
      stage +
      '</h3><div class="row">' +
      pill('skull', run.kills) +
      pill('coin', '+' + resultGold(res.gold,res.mult)) +
      '</div>' +
      (win&&isBossStage(stage)?'<div class="bossLootSummary"><b>Kaptan ganimeti · Enerji 5/5!</b><small>Seviye '+run.level+' · '+run.kills+' düşman · '+res.gold+' altın</small></div>':'')+
      '<div class="runMilestones"><span>En iyi kombo <b>'+run.momentum.best+'</b></span><span>Ganimet hedefi <b>'+run.momentum.rewards+'/4</b></span><span>Bonus <b>+'+run.momentum.bonus+' altın</b></span></div>'+
      (res.record?'<div class="newRecord">Yeni kişisel bölüm rekoru!</div>':'')+
      (goals().some(g=>g.ready)?'<div class="nextGoal">'+goals().filter(g=>g.ready).length+' görev ödülü hazır · Limanda Görevler</div>':'')+
      (res.chestReward?'<div class="slotReward">'+img('loot-chest')+'<div><b>'+res.chestReward+' kaptan sandığı kazandın</b><small>Tersane Sandıklar sekmesine eklendi.</small></div></div>':'')+
      (res.slotReward?'<div class="slotReward">'+img('star')+'<div><b>Yeni yetenek tuşu açıldı!</b><small>Kalıcı '+slotCapacity(save)+'/7 tuş · Tersanede seç</small></div></div>':'')+
      '<p>' +
      (win
        ? isBossStage(stage) ? 'Yeni deniz açıldı · '+BIOMES[idx(stage+1)].title+(cycleFor(stage+1)>cycleFor(stage)?' · Yeni sefer!':'')
          : 'Kalan can %'+Math.ceil(hp*100)+' · Seviye '+run.level
        : 'Kristalleri topla ve kırmızı alanlardan uzak dur.') +
      '</p>' +
      (res.mult === 1 && res.gold > 0 && RESULT_OFFERS.some(o=>rewardSupported(o.kind))
        ? RESULT_OFFERS.map((o, i) => rewardSupported(o.kind)?btn('resultAd:' + i, img(o.icon) + (adsNative()||isAdFree() ? '' : 'TEST · ') + o.name + (isAdFree()?' · Abonelik':o.kind==='regular'?' · Ödüllü reklam':' · Ödüllü geçiş'), 'action yellow'):'').join('')
        : '') +
      btn(win?'leave:next':'leave:start',win?(isBossStage(stage)?'Devam et':'Sonraki ada'):'Tekrar oyna','action go') +
      (win?'<small class="nextGoal">Sonraki kaptan ganimeti · Bölüm '+(Math.floor(stage/5)*5+5)+'</small>':'')+
      (save.equipment.tokens>0?btn('resultChest',img('chest-token','uiGlyph')+' Hazır kaptan sandığı · '+save.equipment.tokens,'small yellow'):'')+
      '<div class="row">' +
      btn('leave:home', 'Ana ekran', 'small') +
      btn('leave:mapBack', 'Harita', 'small yellow') +
      '</div>','resultPanel',
  );
}
Object.assign(actions, {
  fieldOffer: () => {
    const o = field?.offer;
    if (!o || page !== 'play' || panel || run.result) return;
    $('#adBubble')?.remove();
    field.offer = null;
    field.next = run.time + FIELD.gap[0];
    adOffer(o, { give: () => { o.give(run); toast(o.name + ' alındı!'); audio.fx('level'); } });
  },
  draftAd: (i) => {
    const o = DRAFT_OFFERS[i];
    if (!o || panel !== 'draft' || !run.offers || (run.adUses[o.id] || 0) >= o.limit || run.draftBonus || (o.id==='two'&&run.offers.length<2)) return;
    adOffer(o, { give: () => { run.adUses[o.id] = (run.adUses[o.id] || 0) + 1; o.give(run); audio.fx('level'); if(run.offers)offers(); },cancel:offers });
  },
  resultChest:()=>{if(panel==='result'){close();openMarket(2);}},
  resultAd: (i) => {
    const o = RESULT_OFFERS[i];
    if (!o || panel !== 'result' || !res || res.mult !== 1||!rewardSupported(o.kind)) return;
    adOffer(
      { ...o, desc: () => 'Bu bölümde kazandığın ' + res.gold + ' altın toplam '+resultGold(res.gold,o.mult)+' olur (+'+(resultGold(res.gold,o.mult)-res.gold)+'). Bir tamamlanan '+(o.kind==='regular'?'ödüllü reklam':'ödüllü geçiş')+'.' },
      { give: () => { save.coins += resultGold(res.gold,o.mult)-res.gold; res.mult = o.mult; store(); audio.fx('level'); showResult(); }, cancel: showResult },
    );
  },
  adWatch: async () => {
    const f = adFlow;
    if (!f || f.busy || panel !== 'adOffer'||!rewardReady(f.kind)) return;
    f.busy = true;
    adModal();
    audio.suspend(true);
    let ok = false;
    try { ok=await rewardAd(f.kind); } catch (e) {}
    audio.suspend(pausedApp);
    if (adFlow !== f) return;
    f.busy = false;
    if (!ok) { toast('Reklam tamamlanmadı, ödül verilmedi.'); adModal(); return; }
    f.done++;if(f.progress)f.progress(f.done);if(f.key)run.adBundles[f.key]=f.done;
    if(f.done<f.o.ads){store();adModal();return;}
    if(f.key)delete run.adBundles[f.key];
    adFlow=null;
    close();
    f.give?.();
    store();
  },
  adSkip: () => {
    const f = adFlow;
    if (!f || f.busy) return;
    adFlow = null;
    close();
    f.cancel?.();
  },
  // Bölüm sonu: ilk 3 bölümde geçiş reklamı yok, sonra en az 60 sn arayla
  leave: (name) => {
    if (panel !== 'result' || !actions[name]) return;
    const go = () => { close(); actions[name](); };
    if (isAdFree()||!adsNative()||name==='start'&&!res.win) { go(); return; }
    modal('adWait', '<h2>Bir saniye…</h2>');
    audio.suspend(true);
    interstitialAd(stage).catch(() => false).finally(() => { audio.suspend(pausedApp); go(); });
  },
  home: goHome,
  regions:()=>regions(cycleFor(stage)),
  voyage:k=>regions(voyagePage+k),
  region:k=>map(k),
  map:()=>map(groupFor(stage),stage),
  mapBack:()=>map(groupFor(stage),stage),
  latest:()=>map(groupFor(next()),next()),
  isle:k=>map(voyageGroup+k),
  stage:k=>map(groupFor(k),k),
  start:()=>{
    if(stage>next())return;
    if(save.runCheckpoint?.stage===stage){savedRunChoice();return;}
    if(page==='home'){map(groupFor(stage),stage);return;}
    if(page==='map'&&!world.voyage?.arrived){launchSailing=true;$('#sailStatus').textContent='Gemi limana yaklaşınca bölüm başlayacak.';return;}
    requestLaunch();
  },
  savedRunChoice,
  resumeRun:()=>{if(save.runCheckpoint)launch(true);},
  restartSaved:()=>{
    if(panel!=='savedRunChoice'||!validCheckpoint(save.runCheckpoint))return;
    stage=save.runCheckpoint.stage;
    // A new attempt costs energy, but the previous checkpoint remains
    // intact when payment or the replacement profile write cannot succeed.
    launch(false,true);
  },
  restartRun:confirmRestart,
  restartRunConfirm:()=>{if(panel==='restartRun'&&run&&!res){stage=run.stage;launch(false,true);}},
  cancelRestart:()=>{if(panel==='restartRun'){close();pause();}},
  replaceRunConfirm:()=>{close();launch(false,true);},
  energy:energyPanel,
  energyAd:n=>{
    if(panel!=='energy'||save.energy.value>=MAX_ENERGY)return;
    const full=n===5,kind=full?'regular':'rewarded';if(!rewardSupported(kind))return;
    adOffer({id:full?'energyFull':'energyOne',kind,name:full?'Enerjiyi tamamen doldur':'1 enerji kazan',icon:'bolt',ads:1,desc:()=>full?'Bir tamamlanan ödüllü reklam ile enerjin 5/5 olur.':'Bir tamamlanan ödüllü geçiş reklamı ile +1 enerji. Reklamın süresi ağ tarafından belirlenir.'},{give:()=>{grantEnergy(save,full?5:1);store();energyPanel();},cancel:energyPanel});
  },
  next:()=>{stage++;map(groupFor(stage),stage);},
  wardrobe: () => {wardrobeMode=hubMode;wardrobe();},
  heroWardrobe:()=>{hubMode=wardrobeMode='hero';wardrobe();},
  marketWardrobe:()=>{hubMode=wardrobeMode='shop';wardrobe(classOrder().find(({c})=>!hasClass(c.id))?.j??0);},
  suit: (k) => {const list=classOrder().filter(({c})=>wardrobeMode==='shop'||hasClass(c.id)).map(({j})=>j);wardrobe(list[(list.indexOf(fitting)+k+list.length)%list.length]);},
  try: wardrobe,
  wear: () => {
    const c=classes[fitting];
    if(wardrobeMode==='hero'&&hasClass(c.id)){save.classId=c.id;store();audio.fx('level');actions.backShop();}
  },
  buySuit: () => {
    const c=classes[fitting];
    if(wardrobeMode!=='shop'||!['gold','gems'].includes(c.mode))return;
    const before={coins:save.coins,gems:save.gems,owned:[...save.classOwned]};
    if(!unlockClass(save,c.id)){toast(c.mode==='gems'?'Yeterli elmas yok.':'Yeterli altın yok.');return;}
    if(!store()){save.coins=before.coins;save.gems=before.gems;save.classOwned=before.owned;return;}
    audio.fx('level');wardrobe(fitting);toast('Kostüm açıldı · Hero’da kuşan.');
  },
  buyPaidSuit:()=>{
    const c=classes[fitting];if(wardrobeMode!=='shop'||c.mode!=='paid'||hasClass(c.id))return;
    if(!billingTest){launchNativePurchase(c.premiumSku);return;}
    const prev=[...save.classOwned];if(!previewHeroPurchase(save,c.id))return;
    if(!store()){save.classOwned=prev;return;}audio.fx('reward');wardrobe(fitting);toast('TEST kostümü açıldı. Gerçek ödeme yok.');
  },
  rewardSuit:()=>{
    const c=classes[fitting],at=fitting;if(c.mode!=='ads'||save.classOwned.includes(c.id)||!rewardSupported())return toast('Reklam hazır değil.');
    adOffer({name:c.name,icon:'chest',ads:1,desc:()=>c.price+' tamamlanan reklam ile kostüm kalıcı olarak açılır. Şu an '+classProgress(save,c.id)+'/'+c.price+'. Bu reklam +1 ilerleme sağlar.'},
      {give:()=>{finishReward(save,c.id,true);if(isAdFree()){while(!save.classOwned.includes(c.id)&&classProgress(save,c.id)<c.price){if(!finishReward(save,c.id,true))break;}}store();audio.fx('level');wardrobe(at);},cancel:()=>wardrobe(at)});
  },
  colors: () => colors(),
  suitColor: k=>colors(oldFitting+k),
  tryColor: colors,
  wearColor: () => {
    if(hasColor(oldFitting)){
      save.outfit=oldFitting;save.classId='sailor';store();audio.fx('level');wardrobe(0);
    }
  },
  backShop: () => {
    setHero();
    shop(wardrobeMode==='shop'?2:0);
  },
  shop: () => {shoppingFromMap=false;openMarket(2);},
  hero:()=>{shoppingFromMap=false;gearFilter=null;gearCollection=false;openHero(0);},
  heroSkills:()=>openHero(1),
  marketSkill:id=>{selectedSkill=id;openMarket(1);},
  marketChests:()=>openMarket(2),
  marketSlot:()=>{openMarket(1);},
  catalog:passiveCatalog,
  homeGear:id=>{shoppingFromMap=false;hubMode='hero';actions.gearSlot(id);},
  loadout: () => {
    shoppingFromMap = true;
    openHero(1);
  },
  tab: (k) => shop(k),
  gun: (k) => {
    if(!Number.isInteger(k)||k<0||k>=6||!hasWeapon(k))return;
    save.weapon=k;store();audio.fx('pickup');if(page==='wardrobe')wardrobe(0);
  },
  layout:()=>layoutEditor(true),
  layoutDone:endLayout,
  sizeSkill:k=>{if(selectedLayout){resizeSkillSlot(save.activeSlots,selectedLayout,k*.1,slotGeometry($('#skillEditor'),document.querySelector('.chosenSlot')));store();layoutEditor(false);}},
  skillSelect:id=>{if(skillDef(id)){selectedSkill=id;refreshSkills();}},
  skillGold:id=>{
    if(adPending||previewUnlock.active||hubMode!=='shop')return;
    if(!buySkillRank(save,id)){toast('Yeterli altın yok veya azami seviye.');return;}
    store();audio.fx('level');refreshSkills();toast('Yetenek geliştirildi · Hero’da kuşan.');
  },
  skillAd:id=>{
    const rank=skillLevel(save,id);if(hubMode!=='shop'||previewUnlock.active||rank>=5||!skillDef(id)||!rewardSupported())return toast('Reklam hazır değil.');
    adOffer({name:skillDef(id).name,icon:skillDef(id).icon,ads:1,desc:()=>skillAdCount(rank)+' tamamlanan reklam ile bir seviye açılır. '+(save.activeAds[id]||0)+'/'+skillAdCount(rank)+' · Bu reklam +1.'},
      {give:()=>{pendingSkillReward={id,rank};finishSkillAd();pendingSkillReward=null;},cancel:refreshSkills});
  },
  slotAd:()=>{
    if(previewUnlock.active||save.slotAdProgress>=3)return;
    if(!rewardSupported()){toast('Reklam bu cihazda hazır değil.');return;}
    const from=page,refresh=()=>from==='layout'?layoutEditor(false):refreshSkills();
    adOffer({name:'Kalıcı ek tuş',icon:'chest',ads:3,desc:()=> 'Toplam 3 tamamlanan ödüllü reklam ile bir ek yetenek tuşu kalıcı açılır. İlerleme saklanır; istediğiniz zaman vazgeçebilirsiniz.'},
      {start:save.slotAdProgress,progress:n=>{if(applySlotReward(save,true,n-1))store();},give:()=>{toast('Ek yetenek tuşu açıldı!');audio.fx('level');refresh();},cancel:refresh});
  },
  testAdComplete:()=>endTestAd(true),
  testAdCancel:()=>endTestAd(false),
  skillEquip:id=>{if(hubMode==='hero')equipOrPrompt(id);},
  skillRemove:id=>{unequipSkill(save,id);store();refreshSkills();},
  skillReplace:id=>{
    if(pendingReplace&&equipSkill(save,pendingReplace,id,previewUnlock.active)){store();pendingReplace=null;close();refreshSkills();}
  },
  replaceCancel:()=>{pendingReplace=null;close();refreshSkills();},
  gearSlot:id=>{gearFilter=id;gearCollection=false;gearPage=0;const uid=save.equipment.equipped[id];gearSelected=uid||save.equipment.inventory.find(i=>i.slot===id)?.uid||null;refreshGear();},
  gearAll:()=>{gearFilter=null;gearCollection=false;gearPage=0;refreshGear();},
  gearSelect:id=>{gearSelected=id;gearCollection=false;refreshGear();const content=$('#gearDetailTemplate')?.innerHTML;if(content)modal('gearItemDetail',content+btn('gearDetailClose','Kapat','small'),'gearModal');},
  gearDetailClose:()=>close(),
  gearPage:k=>{gearPage+=k;refreshGear();},
  gearCollection:()=>{gearCollection=!gearCollection;gearScroll=0;shop(0);},
  gearEquip:id=>{if(equipItem(save,id)){store();audio.fx('click');refreshGear();}},
  gearUnequip:id=>{if(unequipItem(save,id)){store();refreshGear();}},
  forgeDuplicate:id=>{if(forgeItem(save,id,true)){recordMission(save,'forge');store();audio.fx('level');refreshGear();}},
  forgeEssence:id=>{if(forgeItem(save,id,false)){recordMission(save,'forge');store();audio.fx('level');refreshGear();}},
  salvage:id=>{salvagePending=id;const item=save.equipment.inventory.find(x=>x.uid===id);if(!item)return;modal('salvage','<h2>Tılsımı ayır?</h2><p>'+itemName(item)+' kalıcı olarak '+salvageValue(item)+' öze dönüşür.</p>'+btn('salvageConfirm','Ayır','action red')+btn('salvageCancel','Vazgeç','option'));},
  salvageConfirm:()=>{if(salvagePending&&salvageItem(save,salvagePending)){if(gearSelected===salvagePending)gearSelected=null;store();audio.fx('pickup');}salvagePending=null;close();refreshGear();},
  salvageCancel:()=>{salvagePending=null;close();if(gearSelected)actions.gearSelect(gearSelected);else refreshGear();},
  chestOpen:origin=>{const c=chestDef(origin);if(!c||!chestReady(save,origin))return toast('Bu sandık şu an açılamıyor.');currentChestScroll();if(c.kind==='gold'||c.kind==='gems')chestInfo(origin,true);else performChestOpen(origin);},
  chestConfirmBuy:id=>{if(panel!=='chestConfirm'||chestConfirmId!==id)return;performChestOpen(id);},
  chestInfo:id=>chestInfo(id,false),
  chestInfoClose:()=>{chestConfirmId=null;close();},
  chestResume:lootChoices,
  skipLootReveal:()=>{if(panel==='lootReveal')lootChoices();},
  chestChoose:i=>{const p=save.equipment.pending;if(panel!=='loot'||!p)return;finishLoot(claimLoot(p.id,i));},
  chestAll:()=>{const p=save.equipment.pending;if(panel!=='loot'||!p||!rewardSupported('regular'))return;adOffer({id:'lootAll',kind:'regular',name:'Üç tılsımı da kazan',icon:chestDef(p.origin)?.icon||'chest-token',ads:1,desc:()=> 'Bir tamamlanan normal ödüllü reklam karşılığında gösterilen üç tılsımın tamamı. İptal edersen birini ücretsiz seçebilirsin.'},{give:()=>finishLoot(claimLoot(p.id,'all',true)),cancel:lootChoices});},
  chestReroll:()=>{const p=save.equipment.pending;if(panel!=='loot'||!p||p.rerolls||!rewardSupported('rewarded'))return;adOffer({id:'lootReroll',kind:'rewarded',name:'Sandığı bir kez karıştır',icon:'wheel',ads:1,desc:()=> 'Bir tamamlanan ödüllü geçiş reklamı karşılığında üç yeni seçenek. Sandıkta bu hak yalnız bir kez kullanılabilir.'},{give:()=>{const previous=JSON.parse(JSON.stringify(p));if(rerollChest(save,p.id,true)){if(store())lootReveal();else{save.equipment.pending=previous;lootChoices();}}else lootChoices();},cancel:lootChoices});},
  closeLoot:()=>{clearLootTimers();close();returnChests();},
  lootInventory:()=>{close();gearFilter=null;gearCollection=false;gearPage=0;openHero(0);},
  dailyAd:()=>rewardChest('dailyReward'),
  chestAd:id=>rewardChest(id),

  book: () => book(),
  mob: (i) => {
    scroll = $('.scroll').scrollTop;
    specimen(i);
  },
  mobStep: (k) => specimen(spec + k),
  returnBook: () => {
    playfield('home', isle);
    book(scroll);
  },
  billing:()=>{if(page==='billing')return;billingBack=page;if(page==='shop')currentChestScroll();billingPage(true);},
  billingBack:()=>{if(billingBack==='shop')returnChests();else if(billingBack==='tasks')tasks();else if(billingBack==='wardrobe')wardrobe(fitting);else goHome();},
  subPreview:()=>{if(page==='billing'&&billingTest){subscribePreview(!isAdFree());billingPage();}},
  subBuy:()=>{if(page==='billing'&&!isAdFree())launchNativePurchase(SUBSCRIPTION.id);},
  gemBuy:id=>{if(page!=='billing')return;if(!billingTest){launchNativePurchase(id);return;}const prev=save.gems;if(!previewPurchase(save,id))return;if(!store()){save.gems=prev;return;}audio.fx('reward');billingPage();toast('TEST elmasları eklendi.');},
  tasks:()=>tasks(),
  claim: (i) => {
    if(page!=='tasks')return;
    const prev=JSON.parse(JSON.stringify(save.missions)),coins=save.coins,gems=save.gems,offset=$('.missionScroll')?.scrollTop||0;
    const g=claimMission(save,i);if(!g)return;
    if(!store()){save.missions=prev;save.coins=coins;save.gems=gems;return;}
    audio.fx('reward');tasks(offset);toast('+'+g.cost+(g.currency==='gems'?' elmas':' altın'));
  },
  settings,
  fullscreen:toggleFullscreen,
  help,
  close,
  pause,
  pauseSkill:id=>{
    if(panel!=='pause'||!run)return;
    const u=upgrades.find(q=>q.id===id),detail=$('#pauseSkillDetail');if(!u||!run.ranks[id]||!detail)return;
    if(!detail.hidden&&detail.dataset.id===id){detail.hidden=true;return;}
    detail.dataset.id=id;detail.hidden=false;
    detail.innerHTML=img(u.icon)+'<div><h3>'+u.name+'</h3><small>'+['Klasik','Ender','Nadir','Efsane'][u.rarity]+' · Rütbe '+run.ranks[id]+'/'+u.cap+'</small><p>'+upgradeDescription(u,run.ranks[id])+'</p></div>';
    detail.scrollIntoView({block:'nearest',behavior:'smooth'});
  },
  pauseActive:id=>{
    if(panel!=='pause'||!run)return;
    const d=skillDef(id),detail=$('#pauseSkillDetail'),rank=run.active.levels[id];if(!d||!rank||!detail)return;
    if(!detail.hidden&&detail.dataset.id==='active:'+id){detail.hidden=true;return;}
    detail.dataset.id='active:'+id;detail.hidden=false;
    detail.innerHTML=img(d.icon)+'<div><h3>'+d.name+'</h3><small>Aktif · Rütbe '+rank+'/5</small><p>'+d.desc+'</p></div>';
    detail.scrollIntoView({block:'nearest',behavior:'smooth'});
  },
  quit: () =>
    modal(
      'quit',
      '<h1>Limana dön?</h1><p>Kaydedip daha sonra ücretsiz devam edebilir veya denemeyi tamamen silebilirsin. Harcanan enerji geri verilmez.</p>' +
        btn('close', 'Oyuna dön', 'action go') +
        btn('saveAndHome','Kaydet ve limana dön','action go')+btn('discardRun', 'Denemeyi sil ve çık', 'option red'),
    ),
  saveAndHome:()=>{if(panel!=='quit')return;store();goHome();},
  discardRun:()=>{if(panel!=='quit')return;if(!previewUnlock.active)delete save.runCheckpoint;run=null;store();goHome();},
  sound: () => {
    save.sound = (save.sound + 1) % 3;
    audio.mute(save.sound);
    store();
    if (panel === 'pause') {
      close();
      pause();
    } else if(panel==='settings')renderSettings();
    else settings();
  },
  haptics:()=>{save.haptics=!save.haptics;store();renderSettings();},
  qualitySelect: i=>{selectedGraphics=graphicsLevel(i);renderSettings();},
  applySettings:()=>{save.graphicsTier=selectedGraphics;store();close();world.changeGraphics(selectedGraphics);},
  cancelSettings:()=>{const prior=settingsReturn;close();if(prior==='pause')pause();},
  choose: (i) => {
    const card=run.offers?.[i];
    if (run.choose(i)) {
      close();
      if(card)run.emit('upgrade',run.player.x,run.player.z,{name:card.name,rank:run.ranks[card.id]});
      updateHud();store();if(run.offers)offers();
    }
  },
  skillUse:id=>{if(page==='play'&&!panel&&run&&!run.bossIntro&&!run.defeatDelay){const used=run.useActive(id);if(!used.length)toast('Yetenek doluyor.',650);else{if(!previewUnlock.active)recordMission(save,'casts',used.length);save.tutorial=false;$('.tutorial')?.remove();updateHud();store();}}},
  skill:()=>{if(run&&!panel){const id=run.active.equipped('spinach')?'spinach':run.active.slots[0]?.id;if(id)actions.skillUse(id);}},

});
function back() {
  if(panel==='testAd'){endTestAd(false);return;}
  if (panel === 'adOffer') { actions.adSkip(); return; }
  if (panel === 'adWait') return;

  if(panel==='restartRun'){actions.cancelRestart();return;}
  if(panel==='energy'||panel==='replaceRun'||panel==='savedRunChoice'){close();return;}
  if(panel==='settings'){actions.cancelSettings();return;}
  if(panel==='lootReveal'){actions.skipLootReveal();return;}
  if(panel==='chestConfirm'||panel==='chestInfo'){actions.chestInfoClose();return;}
  if(panel==='loot'||panel==='lootResult'){actions.closeLoot();return;}
  if(panel==='salvage'){actions.salvageCancel();return;}
  if(panel==='replaceSkill'){actions.replaceCancel();return;}
  if (panel === 'draft') return;
  if (panel === 'result') {
    goHome();
    return;
  }
  if (panel) {
    close();
    return;
  }
  if (page === 'play') pause();
  else if(page==='billing')actions.billingBack();
  else if (page === 'mob') actions.returnBook();
  else if (page === 'wardrobe') actions.backShop();
  else if(page==='layout')endLayout();
  else if (page === 'shop' && shoppingFromMap) actions.mapBack();
  else if (page === 'map') regions();
  else if (page !== 'home') goHome();
  else settings();
}
function move(e) {
  if (stick?.id === e.pointerId) {
    [dx,dz]=joystickVector(e.clientX-stick.x,e.clientY-stick.y);
    $('#joystick i').style.transform = 'translate(' + dx * 42 + 'px,' + dz * 42 + 'px)';
  }
  if (swipe?.id === e.pointerId && page === 'mob') {
    world.turn += (e.clientX - swipe.x) * 0.019;
    swipe.x = e.clientX;
  }
}
function bind() {
  ui.addEventListener('click', (e) => {
    let b = e.target.closest('[data-cmd]');
    if (!b || b.disabled) return;
    if(suppressListClick&&e.detail>0&&b.closest('.skillList,.skillSide,.richChestShop,.missionScroll,.billingScroll')){suppressListClick=false;return;}
    let [name, v] = b.dataset.cmd.split(':');
    // Battle abilities are consumed on pointerdown, and keyboard/programmatic
    // activation still arrives as a detail=0 click. Never cast twice.
    if(name==='skillUse' && e.detail>0)return;
    audio.unlock();
    audio.fx('click');
    actions[name]?.(Number.isFinite(Number(v)) ? Number(v) : v);
  });
  addEventListener('pointerdown', (e) => {
    audio.unlock();
    if (e.button!==0 && e.pointerType!=='touch') return;
    const battleButton=e.target.closest?.('.battleSkill');
    if(battleButton && page==='play'&&!panel){
      e.preventDefault();e.stopPropagation();
      audio.fx('click');actions.skillUse(battleButton.dataset.slot);
      // A skill's pointer is never a movement joystick; another touch may
      // still own that joystick. Pointer capture also prevents a stray drag.
      try{battleButton.setPointerCapture(e.pointerId);}catch{}
      return;
    }
    const node=e.target.closest('.editorSkill');
    if(node&&!panel&&page==='layout'){
      const slot=save.activeSlots.find(s=>s.id===node.dataset.slot),box=$('#skillEditor');
      if(!slot||!box||skillDrag)return;
      e.preventDefault();try{node.setPointerCapture(e.pointerId);}catch{}
      const rect=node.getBoundingClientRect();
      selectedLayout=slot.id;skillDrag={id:e.pointerId,slot:slot.id,node,box,x:e.clientX,y:e.clientY,dx:e.clientX-(rect.left+rect.width/2),dy:e.clientY-(rect.top+rect.height/2),g:slotGeometry(box,node),moved:false,original:slot.link,oldSlots:save.activeSlots.map(s=>({...s}))};return;
    }
    const list=e.target.closest('.skillList,.skillSide,.richChestShop,.missionScroll,.billingScroll');
    if(list&&!panel&&((page==='shop'&&(tab===1||tab===2&&list.matches('.richChestShop')))||page==='tasks'||page==='billing')){
      if(listDrag)return;
      cancelAnimationFrame(scrollMomentum);suppressListClick=false;
      listDrag={id:e.pointerId,list,y:e.clientY,top:list.scrollTop,moved:false,touch:e.pointerType==='touch',lastY:e.clientY,lastTime:performance.now(),velocity:0};return;
    }
    if (e.target.closest('button') || panel) return;
    if (page === 'play' && !stick) {
      stick = { x: e.clientX, y: e.clientY, id: e.pointerId };
      try{e.target.setPointerCapture?.(e.pointerId);}catch{}
      Object.assign($('#joystick').style, { display: 'block', left: stick.x + 'px', top: stick.y + 'px' });
      move(e);
    } else if (['map', 'mob'].includes(page)) swipe = { x: e.clientX, id: e.pointerId };
  });
  const dragSlot=(e,d)=>{
    const rect=d.box.getBoundingClientRect();
    if(!d.moved&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<3)return;
    if(!d.moved){d.moved=true;unpair(save.activeSlots,d.slot);d.box.classList.add('draggingSlot');}
    moveSkillSlot(save.activeSlots,d.slot,(e.clientX-d.dx-rect.left)/rect.width,(e.clientY-d.dy-rect.top)/rect.height,false,d.g);
    const slot=save.activeSlots.find(s=>s.id===d.slot);
    d.node.style.setProperty('--slot-x',slot.x*100+'%');d.node.style.setProperty('--slot-y',slot.y*100+'%');d.node.style.zIndex=10;
  };
  addEventListener('pointermove',e=>{
    if(skillDrag?.id===e.pointerId){dragSlot(e,skillDrag);return;}
    if(listDrag?.id===e.pointerId){
      const d=listDrag;
      if(!d.moved&&Math.abs(e.clientY-d.y)<5)return;
      if(!d.moved){d.moved=true;suppressListClick=true;try{d.list.setPointerCapture(e.pointerId);}catch{}}
      const now=performance.now(),elapsed=Math.max(8,now-d.lastTime);
      d.velocity=.45*d.velocity+.55*(d.lastY-e.clientY)/elapsed;d.lastY=e.clientY;d.lastTime=now;
      d.list.scrollTop=d.top+d.y-e.clientY;e.preventDefault();return;
    }
    move(e);
  });
  for (let name of ['pointerup', 'pointercancel','lostpointercapture'])
    addEventListener(name, (e) => {
      if(skillDrag?.id===e.pointerId){
        const d=skillDrag;skillDrag=null;
        if(name!=='pointerup'){save.activeSlots=d.oldSlots;layoutEditor(false);return;}
        dragSlot(e,d);
        if(d.moved){
          const slot=save.activeSlots.find(s=>s.id===d.slot);
          const result=moveSkillSlot(save.activeSlots,d.slot,slot.x,slot.y,true,d.g);
          store();layoutEditor(false);
          if(result.link)toast('Bu iki tuş artık birlikte çalışır.');
          else if(d.original)toast('Tuşlar ayrıldı.');
        }else layoutEditor(false);
        return;
      }
      if(listDrag?.id===e.pointerId){
        const d=listDrag;
        // Transferring implicit touch capture from a card to its scroll panel
        // emits lostpointercapture on the CARD; that does not end the drag.
        if(name==='lostpointercapture'&&e.target!==d.list)return;
        listDrag=null;
        if(name==='pointerup'&&d.moved&&d.touch&&performance.now()-d.lastTime<100){
          let speed=Math.max(-1.8,Math.min(1.8,d.velocity)),last=performance.now();
          const coast=now=>{if(!d.list.isConnected||listDrag)return;const dt=Math.min(34,now-last);last=now;const before=d.list.scrollTop;d.list.scrollTop+=speed*dt;speed*=Math.pow(.90,dt/16);if(Math.abs(speed)>.035&&Math.abs(d.list.scrollTop-before)>.1)scrollMomentum=requestAnimationFrame(coast);};
          scrollMomentum=requestAnimationFrame(coast);
        }
        return;
      }
      if(name==='lostpointercapture')return;
      if (stick?.id === e.pointerId) releaseStick();
      if (swipe?.id === e.pointerId) {
        if (page === 'map' && name === 'pointerup' && Math.abs(e.clientX - swipe.x) > 55)
          map(voyageGroup + Math.sign(swipe.x - e.clientX));
        swipe = null;
      }
    });
  addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const unlock=previewUnlock.key(e);
    if(unlock){
      e.preventDefault();
      if(unlock==='unlocked'){
        if(page==='wardrobe')wardrobe(fitting);
        else if(page==='shop')shop(tab,$('.scroll')?.scrollTop||0);
        else if(page==='layout')layoutEditor(false);
        toast('TEST: Tüm kostümler, silahlar ve yetenekler açık!',2500);
      }
      return;
    }
    if(e.code==='KeyO'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!['INPUT','TEXTAREA','SELECT'].includes(e.target?.tagName)&&!e.target?.isContentEditable){
      e.preventDefault();
      toggleFullscreen();
      return;
    }
    audio.unlock();
    held.add(e.code);
    if (e.code === 'Escape' || e.code === 'KeyP') back();
    if (e.code === 'Space' && page === 'play' && !panel) {
      e.preventDefault();
      actions.skill();
    }
    if (panel === 'draft' && /^Digit[12345]$/.test(e.code)) actions.choose(+e.key - 1);
    else if(page==='play'&&!panel&&/^Digit[1-7]$/.test(e.code)){const id=run.active.slots[+e.key-1]?.id;if(id)actions.skillUse(id);}
  });
  addEventListener('keyup', (e) => held.delete(e.code));
  let resizeFrame;
  addEventListener('resize', () => {
    cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(()=>{world.resize();world.invalidateMapOverlay();world.tick(0,page==='play'?run:undefined);});
  });
  addEventListener('androidback', back);
  function background(hidden) {
    pausedApp = hidden;
    audio.suspend(hidden);
    last = performance.now();
    if (hidden) {
      release();
      if (page === 'play') pause();
      store();
    }
  }
  addEventListener('blur', () => {
    release();
    if (page === 'play') pause();
  });
  document.addEventListener('visibilitychange', () => background(document.hidden));
  addEventListener('pagehide',()=>{if(page==='play'&&run&&!res)store();});
  addEventListener('androidpause', () => background(true));
  addEventListener('androidresume', () => background(false));
  document.addEventListener('contextmenu', (e) => e.preventDefault());
}
function frame(now) {
  requestAnimationFrame(frame);
  if (pausedApp) return;
  world.updateGraphics(now);updateAdWait();
  if(now-lastEnergyCheck>1000){
    lastEnergyCheck=now;
    if(recoverEnergy(save)){store();if(panel==='energy')energyPanel();}
    for(const el of document.querySelectorAll('[data-energy-value]'))el.textContent=save.energy.value+'/'+MAX_ENERGY;
    const timer=$('#energyTimer');if(timer)timer.textContent=save.energy.value<MAX_ENERGY?'Ücretsiz +1 enerji: '+countdown(nextEnergySeconds(save)):'Enerjin dolu!';
  }
  if (panel || !['home', 'map', 'play', 'mob', 'wardrobe','layout'].includes(page)&&!(page==='shop'&&world.heroHub)) return;
  const elapsed = (now - last) * 0.001;
  if (elapsed < (page === 'play' ? 0.006 : 0.031)) return;
  last = now;
  const dt = Math.min(0.12, elapsed);
  if (page === 'play') {
    const down = (a, b) => +(held.has(a) || held.has(b));
    let x = dx + down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft'),
      z = dz + down('KeyS', 'ArrowDown') - down('KeyW', 'ArrowUp');
    // Hit-stop runs on wall-clock time, never consumes enemy timers.
    // One bounded pause per 450ms; stronger cues share the same gate.
    world.reducedMotion=reducedMotion.matches;
    const simDt=impactGate.delta(dt,now,reducedMotion.matches);
    if (simDt&&(run.time > 0 || x || z || !save.tutorial)) run.step(simDt, x, z);
    gameTime += dt;
    if (gameTime > 0.061 || run.result || run.offers) {
      updateHud();
      gameTime = 0;
    }
    if (!run.result && !run.offers) fieldTick(simDt);
    world.tick(dt, run);
    if(run.bossDefeated&&!run.energyRefilled&&!previewUnlock.active){
      refillEnergy(save);run.energyRefilled=true;store();toast('Kaptan yenildi! Enerji 5/5!');
    }
    if(!res&&!previewUnlock.active&&now-lastCheckpoint>=1000){lastCheckpoint=now;store();}
    if (run.result) finish();
    else if (run.offers) offers();
  }else{
    world.tick(dt);
    if(page==='map'&&world.voyage){
      if(world.voyage.arrived&&launchSailing){launchSailing=false;requestLaunch();return;}
      if(world.voyage.arrived&&stage<=next()){
        const label=$('#sailAction'),status=$('#sailStatus');
        const caption=save.runCheckpoint?.stage===stage?'DEVAM ET / BAŞTAN BAŞLA':'ADAYA ÇIK · 1 ENERJİ';
        if(label&&label.textContent!==caption)label.textContent=caption;
        if(status&&status.textContent!=='Gemi limanda')status.textContent='Gemi limanda';
      }
    }
  }
}
async function start() {
  await world.init();
  world.changeGraphics(save.graphicsTier);
  audio.mute(save.sound);
  initAds();
  bind();
  goHome();
  requestAnimationFrame(frame);
}
start().catch((e) => {
  console.error(e.stack);
  ui.innerHTML =
    '<div class="loading"><h2>3B görünüm açılamadı.</h2><p>WebGL ve Android System WebView ayarlarını kontrol et.</p><button class="action" onclick="location.reload()">Tekrar dene</button></div>';
});
