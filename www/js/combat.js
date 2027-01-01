// Ground-plane simulation. All times are in seconds, yaw 0 points along +Z.
// No rendering or timers escape a Run, so pausing also suspends every attack.
import { createMomentum,registerDefeat,pacedFraction } from './momentum.js';
import { creatures } from './creatures.js';
import { classById } from './classes.js';
import { neutralGear } from './equipment.js';
import { bossAt, bossProfile, bossCycle, BOSS_BALANCE } from './bosses.js';
import { safeStage,biomeFor,progressionRegion,stopFor,isBossStage,stageRoster,stageDifficulty,stageSpeed } from './voyage.js';
import { activeElements, elementMask } from './elements.js';
import { ACTIVE_SKILLS, ActiveSkills } from './active-skills.js';
import { contactImpact, registerContact, advanceRecoil } from './impact.js';
import { ARENA_RADIUS, PLAYER_RADIUS, MAX_ENEMIES, MAX_SHOTS, MAX_DROPS, enemyLimit, muzzle } from './arena.js';

const TAU = 2 * Math.PI,
  sin = Math.sin,
  cos = Math.cos,
  hypot = Math.hypot;
const rnd = () => Math.random(),
  pick = (a) => a[Math.floor(rnd() * a.length)];
const distance = (a, b) => hypot(a.x - b.x, a.z - b.z);
const bearing = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const clamp = (x, min, max) => Math.max(min, Math.min(max, x));
const enemyTimers=['flash','slow','fire','burnTick','poison','poisonTick','frozen','cd','armorTime','specialCd'];
// A per-sweep broad phase. Index only enemy centers; expand the swept
// bounds by the largest radius, preserving the original exact intersection.
const shotGrid=new WeakMap(),cellSize=3,cellKey=(x,z)=>x*1024+z;
function indexTargets(run,grid){
  grid.cells.clear();grid.maxRadius=0;grid.dirty=false;
  for(let i=0;i<run.enemies.length;i++){
    const e=run.enemies[i];if(e.hp<=0||e.phaseHidden)continue;
    grid.maxRadius=Math.max(grid.maxRadius,e.r);
    const key=cellKey(Math.floor(e.x/cellSize),Math.floor(e.z/cellSize));
    let bucket=grid.cells.get(key);if(!bucket)grid.cells.set(key,bucket=[]);bucket.push(i);
  }
}
const decay = (o, names, dt) => {
  for (const key of names) if (o[key] > 0) o[key] = Math.max(0, o[key] - dt);
};
function inside(o, radius) {
  const d = hypot(o.x, o.z);
  if (d > radius) {
    o.x *= radius / d;
    o.z *= radius / d;
  }
}

export const weapons = [
  ['cannon', 'Güverte Topu', 'Hızlı ve isabetli tekli atış.', 19, 0.29],
  ['harpoon', 'Zıpkın', 'Bir sıradaki dört hedefi deler.', 30, 0.54],
  ['boomerang', 'Bumerang', 'Dönüş yolunda tekrar vurur.', 20, 0.5],
  ['bomb', 'Misket Bombası', 'Hedefte patlar, çevreye de hasar verir.', 36, 0.68],
  ['bubble', 'Köpük Atar', 'Üç baloncukla geniş bir alanı tarar.', 15, 0.40],
  ['ice', 'Kutup Nefesi', 'Temas ettiği düşmanları dondurur ve yavaşlatır.', 26, 0.32],
  ['scatter', 'Liman Saçması', 'Beş yakın menzil saçması yayılır.', 12, 0.58],
  ['rapid', 'Güverte Tarayıcı', 'Düşük hasarlı hızlı seri atış.', 9, 0.12],
  ['thunder', 'Fırtına Atar', 'Hedefler arasında elektrik sıçratır.', 22, 0.32],
  ['inferno', 'Alev Topu', 'Alevli, ağır ve güçlü enerji atışı.', 30, 0.38],
].map(([icon, name, desc, damage, period]) => ({ icon, name, desc, damage, period }));

// Rank caps also determine when an item leaves the draft pool.
export const upgrades = [
  ['punch', 'fist', 'Çelik Yumruk', 'Tüm silahların hasarı %25 artar.', 5],
  ['speed', 'boot', 'Rüzgâr Gibi', 'Hareket hızın %15 artar.', 3],
  ['haste', 'bolt', 'Seri Atış', 'Atış hızın %22 artar.', 4],
  ['life', 'heart', 'Can Simidi', 'Azami canın 25 artar, 40 can yenilersin.', 4],
  ['pull', 'magnet', 'Mıknatıs', 'Toplama alanın 1,4 metre genişler.', 3],
  ['shell', 'shield', 'Kalın Kabuk', 'Aldığın hasar %15 azalır.', 3],
  ['crit', 'star', 'Tam İsabet', 'Kritik vuruş ihtimalin 12 puan artar.', 4],
  ['luck', 'clover', 'Şans Yaprağı', 'Kalp, ıspanak ve altın bulma şansın artar.', 3],
  ['pierce', 'harpoon', 'Delici Atış', 'Atışların bir düşmanı daha deler.', 3],
  ['freeze', 'ice', 'Buz Kırığı', 'Vuruşların yavaşlatma ihtimali 28 puan artar.', 3],
  ['focus', 'compass', 'Keskin Nişan', 'Mermi hızı %20, hasar %15 artar.', 3],
  ['gold', 'coin', 'Ganimet', 'Şimdi 15 altın kazan. Düşen altınlar +1 verir.', 3],
  ['anchor', 'anchor', 'Döner Çapa', 'İlk seviyede karşılıklı iki çapa, sonraki seviyelerde birer ek çapa.', 4, 1],
  ['flame', 'fire', 'Köz', 'Vuruşların 3 saniye boyunca yakar.', 3, 1],
  ['wave', 'wave', 'Gelgit', 'Belirli aralıklarla isabet eden mermi düşmanın üzerinde itici gelgit patlaması yaratır.', 3, 1],
  ['watch', 'clock', 'Hızlı Saat', 'Ispanak gücü %35 hızlı dolar.', 3, 1],
  ['regain', 'regen-spinach', 'Taze Ispanak', 'Her 8 düşmanda 4 can yenilersin.', 3, 1],
  ['ricochet', 'boomerang', 'Sekme', 'Her rütbede bir ek hedefe seker (en çok 10 hedef); delme son sekmeden sonra başlar.', 9, 1],
  ['mine', 'bomb', 'Derinlik Mayını', 'Kalabalığa otomatik bomba atarsın. Her rütbede hızlanır.', 3, 1],
  ['fish', 'fish', 'Uçan Balık', 'Ek bir güdümlü balık düzenli olarak hedef arar.', 3, 1],
  ['guard', 'bubble', 'Köpük Kalkanı', 'Her 12 saniyede bir darbeyi engeller. Rütbeyle hızlanır.', 3, 1],
  ['double', 'parallel', 'Yan Yana Atış', 'Her rütbe yan yana bir ek atış açar (en çok 5).', 4, 1],
  ['gem', 'gem', 'Kristal Ustası', 'Topladığın kristaller %50 daha fazla deneyim verir.', 1, 2],
  ['blast', 'skull', 'Zincir Tepkisi', 'Düşen her düşman etrafına patlama hasarı verir.', 2, 2],
  ['fury', 'iron-will', 'Demir İrade', 'Ispanak gücün 2 saniye daha uzun sürer.', 2, 2],
  ['surge', 'burst-nova', 'Fırtına', 'Her dördüncü atışta çevrene 8/12/16 enerji mermisi yayılır.', 3, 2],
  ['dual', 'dual', 'Çift Silah', 'İki el ayrı düşmanları hedefler. Yakında tek hedef varsa ikisi de ona ateş eder.', 1, 1],
  ['burstfire', 'burstfire', 'Ardışık Yaylım', 'Her rütbe arka arkaya bir ek atış ekler.', 3, 1],
  ['fan', 'fan', 'Yelpaze Atışı', 'Öne doğru 3, 5, 7, 9 ve 11 mermilik yelpaze açar.', 5, 1],
  ['rear', 'rear', 'Arka Atış', 'Arkaya 1, 3 veya 5 mermilik yaylım yaparsın.', 3, 1],
  ['cross', 'cross', 'Dört Yöne Ateş', 'Normal ön atışa ek olarak sağa, sola ve arkaya ateş eder. Ön atışı artırmaz.', 3, 2],
  ['diagonal', 'scatter', 'Çapraz Yaylım', 'Dört çapraza ateş eder; ikinci rütbede çift yaylım.', 2, 1],
  ['crescent', 'rapid', 'Hilal Atışı', 'Her üçüncü atışta öne 5, 7 veya 9 ek enerji mermisi yayar.', 3, 1],
  ['firebrand', 'firebrand', 'Alev Mermileri', 'Alevli atışlar düşmanı yakar; rütbeler yanmayı güçlendirir.', 3],
  ['frostbite', 'frostbite', 'Kutup Mermileri', 'Buz atışları düşmanları dondurur ve yavaşlatır.', 3],
  ['stormshot', 'stormshot', 'Yıldırım Mermileri', 'Elektrik yakınındaki ek hedeflere sıçrar.', 3, 1],
  ['venom', 'venom', 'Zehir Mermileri', 'Zehir zamanla hasar verir ve iyileşene dek düşmanı zayıflatır.', 3],
  ['splash', 'splash', 'Patlayıcı Çekirdek', 'Vuruş, çevredeki hedeflere de hasar verir.', 3, 1],
  ['seek', 'seek', 'İz Sürücü', 'İlk hedefi takip eder; 2. seviyede hedef ölürse bir kez yakındaki başka düşmana yönelir.', 2, 1],
  ['heavy', 'heavy', 'Dev Mermi', 'Mermi boyutu ve hasarı %20 artar.', 3],
  ['range', 'range', 'Uzak Atış', 'Atış hızı ve menzil %25 artar.', 3],
  ['leech', 'leech', 'Can Çalan Mermi', 'Her 12 isabet rütbe başına 2 can yeniler.', 3, 1],
  ['breaker', 'breaker', 'Zırh Kırıcı', 'Kaptan ve ağır muhafıza %35 ek hasar.', 3],
  ['evolve', 'evolve', 'Amiral Silahı', 'Silahın evrilir: daha büyük, güçlü ve hızlı atış.', 2, 2],
  ['nova', 'nova', 'Buz Çemberi', 'Düzenli olarak çevrendekileri donduran bir dalga yayar.', 3, 1],
  ['ember', 'ember', 'Alev İzi', 'Yanan düşman yenilince etrafına alev yayar.', 2, 2],
  ['siphon', 'siphon', 'Girdap', 'Belirli aralıklarla düşmanları merkeze çekip hasar verir.', 3, 1],
  ['shatter', 'shatter', 'Buz Kırılması', 'Donmuş düşmana sonraki vuruş ek hasar verir.', 3, 1],
  ['precision', 'precision', 'Usta İsabet', 'Kritik vuruş hasarı rütbe başına %25 artar.', 3],
  ['reserve', 'reserve', 'Yedek Ispanak', 'Ispanak topladığında ek can ve güç dolumu.', 3],

].map(([id, icon, name, desc, cap, rarity = 0]) => ({ id, icon, name, desc, cap, rarity }));
export function baseClassStats(character,weapon=0){
  const w=weapons[character.weapon??weapon]||weapons[0];
  return {hp:Math.round(100*(character.hp||1)),hit:Math.round(w.damage*(character.attack||1)),rate:1/Math.max(w.icon==='rapid'?.065:.12,w.period/(character.rate||1))};
}

// The selection previews the offered rank; pause describes the acquired rank.
export function upgradeDescription(u,rank){
  if(u.id==='cross')return 'Öndeki normal atış değişmez. Sağa, sola ve arkaya '+rank+' ek mermi: toplam '+(rank*3)+' ek atış.';
  if(u.id==='anchor')return rank<=1?'Karşılıklı iki döner çapa açar.':'Bir çapa daha ekler; toplam '+(rank+1)+' çapa eşit aralıklarla döner.';
  if(u.id!=='seek')return u.desc;
  return rank>=2?'Tüm yönlerden atışlar hedefi takip eder. İlk hedef ölürse mermi bir kez daha gittiği yöndeki yakın bir düşmana yönelir.':'Her yönde atılan mermiler ilk hedefini takip eder. Hedef ölürse son yönünde düz ilerler.';
}


// Preserve the advancement curve while requiring three times as much XP.
const XP_COST_MULTIPLIER = 3;
export const GEM_XP_MULTIPLIER = 1;
const heartCount=d=>Number.isFinite(d.heartCount)?Math.max(1,d.heartCount):Math.max(1,Math.round(d.value/13)||1);
export const DRAFT_SIZE=5;
const legendary = new Set(['dual','evolve','ricochet','seek','burstfire','double']);
const rare = new Set(['gem','nova','leech','guard','crescent','cross','surge']);
const uncommon = new Set(['pierce','fan','diagonal','fury','ember','focus','crit','heavy','range','splash','precision','breaker','shatter','anchor','wave','mine','fish','watch','flame','regain','reserve','firebrand','frostbite','stormshot','venom','siphon','blast']);
for(const u of upgrades)u.rarity=legendary.has(u.id)?3:rare.has(u.id)?2:uncommon.has(u.id)?1:0;
for(const skill of ACTIVE_SKILLS)upgrades.push({id:'active_'+skill.id,icon:skill.icon,name:skill.name+' +',desc:'Takılı yeteneğin etkisi ve süresi bu bölümde %10 artar.',cap:2,rarity:1,activeId:skill.id});
// Standalone legacy rarity roll; draft legends below use exact per-offer marginals.
export function rollTier(random,luck=0) {
  const bonus=Math.min(.02,Math.max(0,luck)*.001);
  return random < .02+bonus ? 3 : random < .12+bonus ? 2 : random < .40+bonus ? 1 : 0;
}
// Attack coverage is semantic, not rarity: purely defensive/economy cards do
// not satisfy the guaranteed offensive slot.
const OFFENSE=new Set('punch haste crit pierce freeze focus anchor flame wave ricochet mine fish double blast surge dual burstfire fan rear cross diagonal crescent firebrand frostbite stormshot venom splash seek heavy range breaker evolve nova ember siphon shatter precision active_wave active_whirl active_lightning active_firetrail active_poison active_mine active_boulder active_rage active_spinach active_roll active_grapple active_bubbletrap active_anchorquake active_turret active_rebound active_spectral'.split(' '));
export const offensiveCard=id=>OFFENSE.has(id);
export const pityWeight=miss=>Math.min(8,(10+(miss>0?2**Math.min(6,miss-1):0))/10);
// Literal per-five-card-offer marginal, not a relative lottery weight.
// Each eligible legend has its own drought: 1.2, 2.2, 3.2, 5.2, 9.2,
// 17.2, 33.2 percent, capped at 33.2%. Luck cannot change these odds.
export const legendaryOfferChance=miss=>.012+(miss>0?Math.pow(2,Math.min(5,Math.floor(miss)-1))/100:0);
// Pivotal dependent rounding preserves EACH input marginal in expectation,
// while the total number selected is floor/ceil(sum). Six capped legends sum
// to at most 1.992, so leave room in a five-card offer. A dummy completes an integer
// probability sum and is discarded. No duplicate and no capacity rerolls.
export function sampleLegendaryOffers(pool,pity,random=rnd){
 if(!pool.length)return [];
 const probs=pool.map(c=>legendaryOfferChance(pity[c.id]||0)),n=probs.length;
 const total=probs.reduce((a,b)=>a+b,0),dummy=Math.ceil(total-1e-10)-total;
 if(dummy>1e-10)probs.push(dummy);
 const eps=1e-10;
 for(let i=0;i<probs.length*2;i++){
   const fractional=probs.map((v,j)=>v>eps&&v<1-eps?j:-1).filter(j=>j>=0);
   if(fractional.length<2)break;
   const [a,b]=fractional,up=Math.min(1-probs[a],probs[b]),down=Math.min(probs[a],1-probs[b]);
   if(random()<down/(up+down)){probs[a]+=up;probs[b]-=up;}
   else{probs[a]-=down;probs[b]+=down;}
 }
 return pool.filter((_,i)=>i<n&&probs[i]>1-eps);
}
function weightedCard(pool,pity,luck){
 const bonus=Math.min(.02,Math.max(0,luck)*.001),tiers=[.60-bonus,.28,.10];
 // Preserve ordinary rarity and relative per-card pity, without leaking a
 // legendary into an unreserved slot.
 const counts=[0,0,0];for(const c of pool)counts[c.rarity]++;
 let total=0;const ranges=pool.map(c=>(total+=tiers[c.rarity]/Math.max(1,counts[c.rarity])*pityWeight(pity[c.id]||0)));
 const x=rnd()*total;return pool[ranges.findIndex(a=>x<a)]||pool.at(-1);
}
// Only used when a depleted pool cannot supply enough ordinary cards or
// ordinary attacks. Exact marginal and a mandatory attack cannot coexist in
// that exceptional case. Choose a remaining legend proportionally to its pity.
function forcedLegend(pool,pity){
 let total=0;const ranges=pool.map(c=>(total+=legendaryOfferChance(pity[c.id]||0)));
 const x=rnd()*total;return pool[ranges.findIndex(a=>x<a)]||pool.at(-1);
}


const roles = {
  chase: [1, 1.23, 1],
  dash: [0.88, 1.28, 0.92],
  shoot: [0.89, 1.08, 0.96],
  tank: [3.42, 0.78, 1.21],
  split: [1.28, 1.12, 1],
  orbit: [0.9, 1.47, 0.92],
  bomb: [1.16,3.09,1.02],
};

export const enemyAgeSpeed=age=>1+Math.floor(Math.max(0,age)/30+1e-8)*.01;
export const speciesSpeed=index=>.90+((index*37+13)%23)/100;
// Readable travelling shots do not need a ground warning. Keep telegraphs
// for rushes, fast beams, meteor/area effects and landings.
export const instantEnemyPattern=pattern=>['shot','fan','wheel','spiral','sidestep'].includes(pattern);
export function rangedInterval(jitter=rnd()){
 // Existing repeat interval; remove the additional wind-up, not attack speed.
 return 2.7+.85*jitter;
}
export function bossForStage(stage){return bossAt(Math.max(1,Math.floor(stage)));}
export const TIMED_WAVES=3,WAVE_DURATION_MULTIPLIER=2;
export function timedWaveSeconds(wave,local,region){return WAVE_DURATION_MULTIPLIER*(22+wave*3+local+Math.min(4,region));}
// Fixed, bounded primary-enemy quota for each timed wave. Calibrated against
// the former nominal spawn cadence (65% to account for live-cap congestion).
// The schedule distributes them over the doubled duration, with unspawned
// members carried forward instead of discarded whenever the arena is full.
export function plannedWaveQuota(stage,wave){
 const local=stopFor(stage),region=progressionRegion(stage),scale=stageSpeed(stage);
 const batch=3+(wave-1)+Number(local===1);
 const delay=Math.max(.31,(.88-wave*.12-(scale-1)*.15)*(local===1?1.15:1));
 return Math.max(batch,Math.min(650,Math.round(timedWaveSeconds(wave,local,region)*batch/delay*.65)));
}
export function enemyProgress(run){
 const planned=run.wavePlan.reduce((sum,w)=>sum+w.quota,0);
 const pending=run.wavePlan.reduce((sum,w)=>sum+Math.max(0,w.quota-w.spawned),0);
 const live=run.enemies.length,children=run.pendingChildren.length;
 const total=planned+run.extraTotal,remaining=pending+live+children,resolved=Math.max(0,total-remaining);
 // Captain encounter and summons have their own health/cleanup phase.
 // Pre-captain bar fills only once the real boss has arrived.
 const arrived=run.bossStage&&run.bossStarted;
 const fraction=run.result==='win'||arrived?1:Math.min(.995,total>0?resolved/total:0);
 return {planned,pending,live,children,total,remaining,resolved,fraction};
}
// Derived from exactly the same timed-wave schedule as the encounter director.
// Normal clearing and boss combat are distinct untimed/cleanup phases.
export function waveProgress(run){
 const durations=Array.from({length:TIMED_WAVES},(_,i)=>timedWaveSeconds(i+1,run.local,run.region));
 const total=durations.reduce((n,t)=>n+t,0);
 const current=clamp(run.wave,1,TIMED_WAVES),prior=durations.slice(0,current-1).reduce((n,t)=>n+t,0);
 const waveRemaining=clamp(run.timeLeft,0,durations[current-1]);
 const phase=run.result==='win'?'finished':run.defeatDelay>0?'defeat':run.bossIntro>0?'arrival':run.boss?'boss':run.clearing>0?'clearing':run.bossStage&&current===TIMED_WAVES&&waveRemaining===0?'arrival':'wave';
 const elapsed=phase==='wave'?clamp(prior+durations[current-1]-waveRemaining,0,total):total;
 return {phase,elapsed,total,remaining:total-elapsed,waveRemaining,fraction:elapsed/total,markers:durations.slice(0,-1).map((_,i)=>durations.slice(0,i+1).reduce((n,t)=>n+t,0)/total)};
}

export class Run {
  constructor(stage, stats = {}, weapon = 0, emit = () => {}, classId = 'sailor', activeSetup = {}, gear = null) {
    this.stage=safeStage(stage);
    this.biome=biomeFor(this.stage);this.region=progressionRegion(this.stage);this.local=stopFor(this.stage);
    this.bossStage=isBossStage(this.stage);this.bossCycle=bossCycle(this.stage);
    this.arenaRadius=ARENA_RADIUS*(this.bossStage?1.19:1);
    this.playerRadius=PLAYER_RADIUS*(this.bossStage?1.19:1);
    this.bossIntro=0;this.clearing=0;this.defeatDelay=0;this.defeatedBoss=null;this.bossStarted=false;this.bossDefeated=false;this.bossArrivalPrepared=false;
    this.wavePlan=Array.from({length:TIMED_WAVES},(_,i)=>({quota:plannedWaveQuota(this.stage,i+1),spawned:0,due:0}));
    this.pendingChildren=[];this.extraTotal=0;
    this.emit = emit;
    this.character = classById(classId);
    this.baseAttack=this.character.attack||1;this.baseRate=this.character.rate||1;
    this.gear={...neutralGear(),...(gear||{})};
    this.gearClock={ward:0,evade:0,tempest:0,tide:0,leechWindow:-1,leechUsed:0};
    this.weapon = this.character.weapon ?? (weapons[weapon] && weapon < 6 ? weapon : 0);
    this.stats = {};
    for (const key of ['damage', 'hp', 'speed', 'rate', 'magnet', 'armor', 'crit', 'luck'])
      this.stats[key] = clamp(Number(stats[key]) || 0, 0, 20);
    const hp = Math.round((100+this.stats.hp*8+this.gear.hp)*(this.character.hp||1));
    this.player = {
      x: 0,
      z: 0,
      yaw: 0,
      hp,
      maxHp: hp,
      flash: 0,
      invul: 0,
      power: 0,
      moving: false,
      firing: 0,
      firingLeft: 0,
      firingRight: 0,
      aimLeft: 0,
      aimRight: 0,
      guard: false,
    };
    this.enemies = [];
    this.shots = [];
    this.drops = [];
    this.warnings = [];
    this.zones = [];
    this.gold = 0;
    this.kills = 0;
    this.lastKillAt=-1e9;
    this.momentum=createMomentum(this.wavePlan.reduce((sum,w)=>sum+w.quota,0));
    this.wave = 1;
    this.level = 1;
    this.xp = 0;
    this.xpFactor=this.bossStage?1/1.5:1;
    this.nextXp=3*XP_COST_MULTIPLIER*this.xpFactor; // first meaningful choice sooner; later thresholds stay unchanged
    this.result = null;
    this.offers = null;this.draftPicks=1;this.draftBonus=false;this.pity={};this.offenseFallback=false;
    this.adBuff = { xp: 0, dmg: 0, rate: 0, magnet: 0, guard: 0 }; // ödüllü reklam güçleri (sn)
    this.revived = false;
    this.skillReady = 0;
    this.boss = null;
    this.ranks = Object.fromEntries(upgrades.map((u) => [u.id, 0]));
    Object.assign(this.ranks, this.character.starter || {});
    this.active=new ActiveSkills(this,activeSetup,this.arenaRadius,this.playerRadius);
    this.skillReady=this.active.equipped('spinach')?1:0;
    this.time = 0;
    this.attack = 0;
    this.spawn = 0.3;
    this.burst = 0;
    this.clock = { guard: 0, mine: 0, fish: 0, wave: 0, storm: 6, nova: 0, siphon: 0 };
    this.pendingVolleys = [];this.gemMergeAt=0;
    this.hitCount = 0;
    this.elementCycle = 0;
    this.volley = 0;
    this.setWave();
    // Each selected island advertises precisely the species it will spawn.
    this.roster=stageRoster(this.stage);
    this.rangedRoster=this.roster.filter(i=>creatures[i].role==='shoot');
    this.rangedCursor=0;this.spawnGroupCount=0;
    this.bossIndex=bossForStage(this.stage);
    this.difficulty=stageDifficulty(this.stage);
    this.scale=stageSpeed(this.stage);
  }

  setWave() {
    this.duration = timedWaveSeconds(this.wave,this.local,this.region);
    this.timeLeft = this.duration;
  }
  skill(){return this.active.use('spinach');}
  useActive(id){return this.active.useGroup(id);}
  damage() {
    const r = this.ranks;
    return (
      this.baseAttack*(1+this.stats.damage*.08)*(1+this.gear.damage)*(1+Math.min(1.05,this.gear.rage+(this.character.rage||0))*(1-this.player.hp/this.player.maxHp))*(1+r.punch*.25+r.focus*.15) * (this.player.power > 0 ? 1.45 : 1) * this.active.damage() * (this.adBuff.dmg > 0 ? 2 : 1) * 16
    );
  }

  draft() {
    const p = this.player,
      st = this.stats;
    if (this.xp < this.nextXp || this.result || this.offers) return;
    this.xp -= this.nextXp;
    this.nextXp += XP_COST_MULTIPLIER * (3 + Math.floor(this.level / 6)+(this.level===1?2:0))*this.xpFactor;
    this.level++;
    this.rollOffers();
  }
  rollOffers() {
    const p = this.player,
      st = this.stats;
    const pool = upgrades.filter((u) => {
      if (this.ranks[u.id] >= u.cap) return false;
      if(u.activeId&&!this.active.equipped(u.activeId))return false;
      if(['watch','fury','reserve','regain'].includes(u.id)&&!this.active.equipped('spinach'))return false;
      if (u.id === 'shell' && this.stats.armor * 0.025 + this.ranks.shell * 0.15 >= 0.65) return false;
      if (u.id === 'freeze' && this.weapon === 5) return false;
      if (u.id === 'evolve' && this.level < 5) return false;
      if (u.id === 'dual' && this.level < 3) return false;
      // Returning blades already pierce; bombs detonate rather than pierce.
      if (u.id === 'pierce' && (this.weapon === 2 || this.weapon === 3)) return false;
      return true;
    });
    if (!pool.length) {
      this.heal(20);
      return;
    }
    const eligible=pool.slice();this.offers=[];this.draftPicks=1;this.draftBonus=false;this.legendaryForced=false;
    this.offenseFallback=!eligible.some(c=>offensiveCard(c.id));
    const add=card=>{pool.splice(pool.indexOf(card),1);this.offers.push({...card,rank:this.ranks[card.id]+1});};
    for(const card of sampleLegendaryOffers(pool.filter(c=>c.rarity===3),this.pity))add(card);
    while(this.offers.length<DRAFT_SIZE&&pool.length){
      const i=this.offers.length,needOffense=i===Math.min(DRAFT_SIZE,eligible.length)-1&&!this.offers.some(c=>offensiveCard(c.id))&&!this.offenseFallback;
      const ordinary=pool.filter(c=>c.rarity<3);
      let group=needOffense?ordinary.filter(c=>offensiveCard(c.id)):ordinary;
      let card;
      if(group.length){
        card=weightedCard(group,this.pity,st.luck+this.ranks.luck*3);
        // At low health, help only if the last slot isn't the mandated attack.
        if(!needOffense&&i===Math.min(DRAFT_SIZE,eligible.length)-1&&p.hp<p.maxHp*.32&&card.rarity===0)card=group.find(u=>u.id==='life')||card;
      }else{
        const exceptional=needOffense?pool.filter(c=>offensiveCard(c.id)&&c.rarity===3):pool.filter(c=>c.rarity===3);
        if(exceptional.length){card=forcedLegend(exceptional,this.pity);this.legendaryForced=true;}
        else if(ordinary.length)card=weightedCard(ordinary,this.pity,st.luck+this.ranks.luck*3);
        else break;
      }
      add(card);
    }
    // Reserved legendary choices are not always put in the same visual slot.
    for(let i=this.offers.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[this.offers[i],this.offers[j]]=[this.offers[j],this.offers[i]];}
    const displayed=new Set(this.offers.map(c=>c.id));
    for(const c of eligible)this.pity[c.id]=displayed.has(c.id)?0:Math.min(c.rarity===3?6:7,(this.pity[c.id]||0)+1);
    if(!this.offers.length){this.offers=null;this.heal(20);return;}
    this.emit('level', p.x, p.z, this.level);
  }
  choose(i) {
    const u = this.offers?.[i];
    if (!u || this.result) return false;
    this.offers.splice(i,1);
    this.draftPicks=Math.max(0,(this.draftPicks||1)-1);
    if(!this.draftPicks||!this.offers.length){this.offers=null;this.draftPicks=1;}
    this.ranks[u.id]++;
    if (u.id === 'life') {
      this.player.maxHp += 25;
      this.heal(40);
    }
    if (u.id === 'anchor') this.addAnchor();
    if (u.id === 'gold') this.gold += 15;
    this.player.invul = Math.max(this.player.invul, 0.48);
    return true;
  }
  // Ödüllü reklam ödülleri
  chooseAll() {
    if (!this.offers || this.result) return false;
    this.draftPicks=this.offers.length;
    while(this.offers)this.choose(0);
    return true;
  }
  chooseTwo(){
    if(this.result||!this.offers||this.offers.length<2||this.draftBonus)return false;
    this.draftPicks=2;this.draftBonus=true;return true;
  }
  reroll() {
    if (!this.offers || this.result) return false;
    this.offers = null;
    this.rollOffers();
    return !!this.offers;
  }
  extraCard() {
    if (this.offers || this.result) return false;
    this.level++;
    this.rollOffers();
    return !!this.offers;
  }
  adBomb() {
    const p = this.player;
    for (const e of this.enemies) {
      if (e.boss) e.hp = Math.max(1, e.hp - e.maxHp * 0.1);
      else e.hp = 0;
    }
    this.emit('splash', p.x, p.z, 6);
    this.reap();
  }
  revive() {
    const p = this.player;
    this.result = null;
    this.revived = true;
    p.hp = Math.round(p.maxHp * 0.6);
    p.invul = 1;
    this.adBuff.guard = Math.max(this.adBuff.guard, 4);
    this.emit('heal', p.x, p.z, p.hp);
  }

  spawnEnemy(index, x, z, boss = false, baby = false, plannedWave = null, countedExtra = false) {
    const role = baby ? 'chase' : creatures[index].role;
    const [hp, move, size] = roles[role] || roles.chase;
    const elite = !baby && !boss && this.local === 3 && rnd() < 0.19;
    const maxHp = (boss ? 11.2*BOSS_BALANCE.health : 1) * Math.round(
      (boss ? 660 + this.local * 50 : (15 + this.wave * 3) * hp * (elite ? 1.8 : baby ? 0.38 : 1)) * this.difficulty,
    );
    const o = {
      x,
      z,
      index,
      role: boss ? 'boss' : role,
      boss,
      baby,
      elite,
      cycle: boss ? this.bossCycle : 0,
      scale: boss ? (2.18+Math.min(.22,this.bossCycle*.035)) : size * (baby ? 0.6 : elite ? 1.3 : 1),
      maxHp:Math.round(maxHp),
      hp:Math.round(maxHp),
      yaw: 0,
      aim: 0,
      tell: 0,
      speed: (boss ? 1.55*bossProfile(index).tempo*(1+.14*(1-Math.exp(-this.bossCycle*.2))) : move * speciesSpeed(index) * (baby ? 1.28 : 1)) * (1.12 + 0.6 * (this.scale - 1) + 0.11 * this.wave),
      flash: 0,
      slow: 0,
      fire: 0,
      burnTick: 0,
      burnPower: 0,
      poison: 0,
      poisonTick: 0,
      poisonPower: 0,
      wind: 0,
      charge: 0,
      pattern: 0,
      cd: boss ? 1.9/BOSS_BALANCE.attack : role==='shoot' ? 0 : 1.3 + rnd() * 1.6,
      armorTime:0,
      side: rnd() < 0.5 ? -1 : 1,
      age: 0,specialCd:2.8+rnd()*2.4,motion:null,air:0,rollPose:0,phaseHidden:false,
    };
    o.r = o.scale * 0.45;
    inside(o, this.arenaRadius - o.r);
    o.yaw = bearing(o, this.player);
    this.enemies.push(o);
    if(boss)this.bossStarted=true;
    const plan=Number.isInteger(plannedWave)?this.wavePlan[plannedWave]:null;
    if(plan&&plan.spawned<plan.quota){plan.spawned++;o.plannedWave=plannedWave;}
    else if(!countedExtra)this.extraTotal++;
    return o;
  }
  spawnGroup(boss = false, scheduled = false) {
    const p = this.player;
    if(!boss)this.spawnGroupCount++;
    const cap = boss ? MAX_ENEMIES : enemyLimit(this.wave, this.region, !!this.boss);
    const eligible=w=>scheduled?w.due:w.quota;
    const available=this.wavePlan.reduce((sum,w)=>sum+Math.max(0,eligible(w)-w.spawned),0);
    const amount = boss ? 1 : Math.min(Math.max(0,cap - this.enemies.length), available, 3 + (this.wave - 1) + Number(this.local === 1) + Number(this.burst > 0));
    // All advertised species take turns; never spawn an unlisted ranged enemy.
    const n=this.roster.length;
    const a = rnd() * TAU;
    for (let i = 0; i < amount; i++) {
      const ranged=this.rangedRoster;
      const liveRanged=this.enemies.filter(e=>e.hp>0&&e.role==='shoot').length;
      const rangedLimit=Math.max(2,Math.ceil(cap*.28));
      const wantRanged=!boss && ranged.length && liveRanged<rangedLimit && (i===1 || (amount===1 && this.spawnGroupCount%3===0));
      const choices=this.roster.slice(0,n).filter(i=>creatures[i].role!=='shoot');
      const index=boss?this.bossIndex:wantRanged?ranged[this.rangedCursor++%ranged.length]:(i===0?this.roster[(this.spawnGroupCount-1)%n]:pick(choices.length?choices:this.roster));
      let pos, score = -Infinity;
      // Search a broad ring around the player. At the shoreline, select a point
      // on land rather than teleporting the enemy nearby or into the ocean.
      for (let t = 0; t < 18; t++) {
        const ang = a + i * 2.39996 + t * 2.39996;
        const d = boss ? 7.5 + rnd() * 2 : 7.8 + rnd() * (this.time < 4 ? 3.8 : 7.4);
        const candidate = { x: p.x + sin(ang) * d, z: p.z + cos(ang) * d };
        if (hypot(candidate.x, candidate.z) > this.arenaRadius - 1.55) continue;
        let clearance = 3;
        for (const e of this.enemies) clearance = Math.min(clearance, distance(candidate, e));
        if (clearance > score) { pos = candidate; score = clearance; }
        if (clearance > 1.25) break;
      }
      // Deterministic rescue search on land avoids a stuck queue at a shore
      // or unlucky random ring. Never spawn inside the player or another tank.
      if(!pos||score<.75){
        for(let ring=1;ring<=3;ring++)for(let j=0;j<24;j++){
          const rad=(this.arenaRadius-2)*ring/3,ang=a+j*TAU/24;
          const candidate={x:sin(ang)*rad,z:cos(ang)*rad};
          if(distance(candidate,p)<5)continue;
          let clearance=3;for(const e of this.enemies)clearance=Math.min(clearance,distance(candidate,e));
          if(clearance>score){score=clearance;pos=candidate;}
        }
      }
      if (!pos || score < 0.75) continue;
      const planned=boss?null:this.wavePlan.findIndex(w=>w.spawned<eligible(w));
      if(!boss&&planned<0)continue;
      const e = this.spawnEnemy(index, pos.x, pos.z, boss,false,planned);
      if (boss) {
        this.boss=e;this.bossIntro=2.35;e.cd=1.5/BOSS_BALANCE.attack;
        this.emit('boss',e.x,e.z,index);
      }
    }
  }
  clearHazards(){
    this.shots=this.shots.filter(s=>!s.enemy);this.zones.length=0;this.warnings.length=0;
    for(const d of this.drops)d.pull=true;
  }
  clearThreats(){
    // Captain's explicit arrival is the only permitted ordinary-body purge.
    // Existing live bodies receive a visible effect but no kill/loot credit.
    // Undeployed planned members and unborn split offspring are cancelled.
    for(const e of this.enemies)if(!e.boss&&e.hp>0)this.emit('purge',e.x,e.z,e.r);
    this.enemies=this.enemies.filter(e=>e.boss&&e.hp>0);
    this.extraTotal=Math.max(0,this.extraTotal-this.pendingChildren.length);this.pendingChildren.length=0;
    for(const w of this.wavePlan){w.quota=w.spawned;w.due=w.spawned;}
    this.clearHazards();
  }
  flushChildren(){
    const cap=enemyLimit(this.wave,this.region,false);
    while(this.pendingChildren.length&&this.enemies.length<cap){
      const child=this.pendingChildren.shift();
      this.spawnEnemy(child.index,child.x,child.z,false,true,null,true);
    }
  }
  updateSpawnDue(){
    const index=this.wave-1;
    for(let i=0;i<this.wavePlan.length;i++){
      const w=this.wavePlan[i];
      if(i<index||this.clearing)w.due=w.quota;
      else if(i===index)w.due=Math.min(w.quota,Math.max(w.due,Math.ceil(w.quota*pacedFraction(1-this.timeLeft/this.duration,this.wave))));
    }
  }
  spawnPace(){
    // Do not accelerate a fresh opening, a stale/idle encounter, or a captain.
    // Use actual recent kills and current live bodies, not player skill stats.
    if(this.boss||!this.kills||this.time-this.lastKillAt>5)return 1;
    const crowd=this.enemies.reduce((n,e)=>n+Number(e.hp>0),0)+this.pendingChildren.length;
    const threshold=Math.max(10,Math.min(22,Math.round(enemyLimit(this.wave,this.region,false)*.30)));
    return 1+1.5*clamp((threshold-crowd)/(threshold-2),0,1);
  }
  scheduledSpawns(dt){
    this.flushChildren();
    this.spawn-=dt;this.burst-=dt;
    if(this.spawn<=0){
      const limit=enemyLimit(this.wave,this.region,false);
      if(this.enemies.length<limit)this.spawnGroup(false,true);
      const delay=Math.max(.31,(.88-this.wave*.12-(this.scale-1)*.15)*(this.local===1?1.15:1));
      this.spawn=delay*(.92+rnd()*.16);
    }
  }
  completeStage(){
    // No victory while a dead body still needs reap (it may split), while a
    // live enemy remains, or while any ordinary quota/child is still queued.
    if(this.result||this.player.hp<=0||this.defeatDelay>0||this.bossIntro>0||!this.clearing||this.enemies.length||this.pendingChildren.length||this.wavePlan.some(w=>w.spawned<w.quota)||this.bossStage&&!this.bossDefeated)return false;
    for(const d of this.drops)if(d.kind==='coin')this.gold+=d.value;
    this.drops.length=0;this.clearHazards();this.boss=null;
    this.gold+=Math.round(((this.bossStage?45:22)+this.stage*(this.bossStage?1.15:.72))*(1+Math.min(.60,this.gear.gold+(this.character.gold||0))));
    this.finish('win');return true;
  }
  director(dt) {
    if(this.boss)return;
    if(this.clearing){
      // Unlimited final cleanup. All scheduled enemies and split offspring
      // eventually spawn under the cap, then only true field clearance wins.
      if(!this.bossStage){this.updateSpawnDue();this.scheduledSpawns(dt*this.spawnPace());}
      else this.flushChildren();
      this.completeStage();return;
    }
    // Faster deployment also consumes the same planned wave clock; never
    // fabricate progress or expand the fixed quotas. No cooldown or movement
    // timer outside the director is accelerated.
    const pacedDt=dt*this.spawnPace();
    const overflow=Math.max(0,pacedDt-this.timeLeft);
    this.timeLeft=Math.max(0,this.timeLeft-pacedDt);
    this.updateSpawnDue();
    if(!this.timeLeft){
      if(this.wave===TIMED_WAVES){
        if(this.bossStage){
          if(!this.bossArrivalPrepared){this.clearThreats();this.bossArrivalPrepared=true;}
          this.spawnGroup(true);
          if(this.boss)this.player.invul=Math.max(this.player.invul,2.85);
          return;
        }else{this.clearing=1;this.updateSpawnDue();this.scheduledSpawns(pacedDt);this.completeStage();return;}
      }else{
        this.wave++;this.setWave();this.timeLeft=Math.max(0,this.timeLeft-overflow);this.spawn=1.3;this.heal(6);
        this.updateSpawnDue();
        // Reward surviving a real wave transition without vacuuming the field.
        const xp=Math.max(1,Math.round(this.nextXp*.18));this.xp+=xp;
        this.emit('waveReward',this.player.x,this.player.z,{xp,wave:this.wave});
        this.emit('wave',this.player.x,this.player.z,this.wave);
      }
    }
    if(this.local===2&&this.timeLeft%9<2)this.burst=.3;
    this.scheduledSpawns(pacedDt);
    if(this.bossStage&&this.clock.storm===0){this.clock.storm=6;this.addZone(this.player.x,this.player.z,1.4,1.4);}
  }
  nearest(pos, exclude = null) {
    let best = null,
      d = Infinity;
    for (const e of this.enemies) {
      if (e.hp <= 0 || e.phaseHidden || exclude?.has(e)) continue;
      const dist = distance(pos, e) - e.r;
      if (dist < d) {
        best = e;
        d = dist;
      }
    }
    return best;
  }
  shot(src, kind, yaw, speed, damage, size, extra = {}) {
    if (this.shots.length >= MAX_SHOTS) return;
    const elements=extra.enemy||extra.orbit?[]:Array.from(new Set([...activeElements(this.ranks),...(extra.element?[extra.element]:[])]));
    const seek=!!this.ranks.seek&&!extra.enemy&&!extra.orbit&&speed>0;
    const homing=seek||!!extra.homing;
    const target=homing?(Object.hasOwn(extra,'homingTarget')?extra.homingTarget:this.nearest(src)):null;
    const life=extra.life??1.5;
    this.shots.push({
      kind,
      x: src.x,
      z: src.z,
      y: src.y ?? 0.66,
      originY: src.y ?? 0.66,
      yaw,
      speed,
      damage,
      size,
      life: 1.5,
      age: 0,
      enemy: false,
      pierce: extra.enemy || extra.orbit || kind === 'bomb' || kind === 'boomerang' ? 0 : this.ranks.pierce,
      bounce: extra.enemy || extra.orbit ? 0 : this.ranks.ricochet,
      hits: new Set(),
      ...extra,
      homing,homingTarget:target,
      // Enough travel time for a visibly curved side/rear launch; no target switching at rank 1.
      life:seek&&target?Math.max(life,distance(src,target)/Math.max(.1,speed)+.55):life,
      seekRemaining:homing&&!extra.enemy&&!extra.orbit&&this.ranks.seek>=2?1:0,
      elements,elementMask:elementMask(elements),element:elements[0]||'',
    });
  }
  addAnchor() {
    const count=this.ranks.anchor?this.ranks.anchor+1:0;
    const existing=this.shots.filter(s=>s.orbit);
    for(let i=existing.length;i<count;i++){
      if(this.shots.length>=MAX_SHOTS){const index=this.shots.findIndex(s=>!s.orbit&&!s.enemy);if(index<0)break;this.shots.splice(index,1);}
      this.shot(this.player,'anchor',0,0,0,.27,{life:Infinity,orbit:i+1});
    }
    for(const [i,s] of this.shots.filter(s=>s.orbit).entries())s.orbit=i+1;
  }
  fireVolley(target, power = 1) {
    const p = this.player, r = this.ranks, w = weapons[this.weapon], dmg = this.damage() / 16;
    const a = bearing(p, target);
    const speed = (this.weapon === 1 ? 16 : this.weapon === 3 ? 11 : this.weapon === 7 ? 19 : this.weapon === 6 ? 14 : 12) * (1 + 0.2 * r.focus + 0.25 * r.range + 0.13 * r.evolve);
    const lifetime=(this.weapon===6?.52:2.25)*(1+.25*r.range);
    // Preserve the primary target (including captain priority). The other
    // hand prefers a separate reachable enemy; give angular spread a modest
    // preference without ignoring a nearby threat. No extra projectiles.
    let other=null,best=Infinity;
    if(r.dual){
      const reach=Math.min((this.weapon===2?speed*.79*(1+.15*r.range):speed*lifetime)+.4,12*(1+.25*r.range));
      for(const e of this.enemies){
        if(e===target||e.hp<=0||e.phaseHidden)continue;
        const d=Math.max(0,distance(p,e)-e.r);
        if(d>reach)continue;
        const offset=bearing(p,e)-a, separation=Math.abs(Math.atan2(sin(offset),cos(offset)));
        const score=d*(1-.25*separation/Math.PI);
        if(score<best){best=score;other=e;}
      }
    }
    const delta=other?Math.atan2(sin(bearing(p,other)-a),cos(bearing(p,other)-a)):0;
    p.yaw=a+delta*.5;
    // Body bisects the targets; assign each arm to its own side, not crossed.
    const leftTarget=other&&delta<0?other:target;
    const rightTarget=other&&delta>=0?other:target;
    const handAim=(hand,enemy)=>{
      if(!other)return a;
      const shoulder=muzzle(p,hand,0,p.yaw,0);
      return bearing(shoulder,enemy);
    };
    p.aimLeft=handAim(-1,leftTarget);p.aimRight=handAim(1,rightTarget);
    p.firing = p.firingRight = 0.16;
    if (r.dual) p.firingLeft = 0.16;
    this.emit('shoot', p.x, p.z, this.weapon);
    const hands = r.dual ? [-1, 1] : [1];
    const primaryHand=other&&leftTarget===target?-1:1;
    const base={x:p.x,z:p.z,yaw:a};
    const emit = (hand, yaw, lane, strength, enemy=target, independent=false) => {
      const aim=hand===-1?p.aimLeft:p.aimRight;
      const shoulder=independent?muzzle(p,hand,0,p.yaw,0):null;
      const ahead=independent?Math.min(1.07,distance(shoulder,enemy)*.65):1.07;
      const src = independent?muzzle(p,hand,lane,aim,ahead):muzzle(base, hand, lane);
      this.shot(src, w.icon, yaw, speed, w.damage * dmg * strength * power * (1 + 0.2 * r.heavy + 0.38 * r.evolve),
        (this.weapon === 3 ? 0.26 : 0.19) * (1 + 0.2 * r.heavy + 0.12 * r.evolve), {
          life: lifetime,
          pierce: this.weapon === 2 || this.weapon === 3 ? 0 : (this.weapon === 1 ? 3 : 0) + r.pierce,
          bounce: r.ricochet,
          homing: Boolean(r.seek),
          homingTarget:enemy,
          turnRate: 2.2 + 1.7 * r.seek,
          range: Math.max(1, distance(enemy, src)),
        });
    };
    const volleyNumber=++this.volley;
    for (const hand of hands) {
      const factor = r.dual ? 0.76 : 1;
      const n = 1 + r.double;
      const enemy=hand===-1?leftTarget:rightTarget, aim=hand===-1?p.aimLeft:p.aimRight;
      // Parallel projectiles differ in position, not heading.
      for (let i = 0; i < n; i++) emit(hand, aim, (i - (n - 1) / 2) * 0.22, factor * (i === 0 ? 1 : 0.67),enemy,!!other);
      const fan = r.fan + (this.weapon===6?2:Number(this.weapon===4));
      for (let i = 1; i <= fan; i++) for (const side of [-1, 1]) emit(hand, aim + side * i * Math.min(.23,1.32/Math.max(1,fan)), 0, factor * 0.63,enemy,!!other);
    }
    const extra=(yaw,lane,strength)=>emit(primaryHand,yaw,lane,strength,target,!!other);
    if (r.rear) for(let i=1-r.rear;i<r.rear;i++)extra(a+Math.PI+i*.24,0,.66);
    if (r.cross) for (const direction of [-Math.PI/2,Math.PI/2,Math.PI])for(let j=0;j<r.cross;j++)extra(a+direction,(j-(r.cross-1)/2)*.23,.64);
    if(r.diagonal)for(let k=0;k<4;k++)for(let j=0;j<r.diagonal;j++)extra(a+Math.PI/4+k*Math.PI/2,(j-(r.diagonal-1)/2)*.22,.58);
    if(r.crescent&&volleyNumber%3===0){const count=3+2*r.crescent;for(let i=0;i<count;i++)extra(a+(i-(count-1)/2)*Math.PI*.88/(count-1),0,.54);}
    if (r.surge && volleyNumber % 4 === 0){const count=4+4*r.surge;
      for (let i = 0; i < count; i++) this.shot(p, 'fire', a + i * TAU / count, 13, 19 * dmg, 0.16, { element: 'firebrand', life: 2.25, homingTarget:target });
    }
  }
  attackPlayer() {
    const p=this.player,r=this.ranks;
    const nearest=this.nearest(p);
    // The captain is a real combat objective, not an invulnerable bystander
    // behind endless small enemies. Close threats still take priority.
    const bossRange=this.weapon===6?6.5:11;
    const target=this.boss?.hp>0&&distance(p,this.boss)<bossRange&&(!nearest||nearest===this.boss||distance(p,nearest)>2.65)?this.boss:nearest;
    if (!target) { this.pendingVolleys.length = 0; return; }
    const w = weapons[this.weapon], a = bearing(p, target), dmg = this.damage() / 16;
    if (!p.firing && !r.dual) p.yaw = a;
    while (this.pendingVolleys.length && this.pendingVolleys[0] <= this.time) {
      this.pendingVolleys.shift();
      this.fireVolley(target, 0.61);
    }
    if (!this.attack) {
      this.fireVolley(target);
      for (let i = 1; i <= r.burstfire; i++) this.pendingVolleys.push(this.time + i * 0.105);
      this.pendingVolleys.sort((a,b) => a-b);
      this.attack = Math.max(this.weapon===7?.065:.12, w.period / this.baseRate / (1 + this.stats.rate * 0.04) / (1 + r.haste * 0.22 + r.evolve * 0.16) / (p.power > 0 ? 1.55 : 1) / this.active.rate() / (1+this.gear.rate) / (this.adBuff.rate > 0 ? 2 : 1));
    }
    if (r.nova && !this.clock.nova) {
      this.clock.nova = 6.4 - r.nova * 0.75;
      this.emit('slow', p.x, p.z, 3 + r.nova * 0.65);
      for (const e of this.enemies) if (distance(e,p) < 3 + r.nova * 0.65) { e.slow = 1.8 + 0.35*r.nova; this.strike(e, 14*dmg*r.nova, 'ice'); }
    }
    if (r.siphon && !this.clock.siphon) {
      this.clock.siphon = 7 - r.siphon;
      this.emit('vortex', target.x, target.z, 3);
      for (const e of this.enemies) if (distance(e,target) < 3.8) {
        if (!e.boss) { e.x += (target.x-e.x)*0.32; e.z += (target.z-e.z)*0.32; }
        this.strike(e, 12*dmg*r.siphon, 'blast');
      }
    }
    if (r.mine && !this.clock.mine) {
      this.clock.mine = 4.2 / r.mine;
      let best = target,
        n = 0;
      for (const e of this.enemies) {
        let hits = 0;
        for (const b of this.enemies) if (distance(e, b) < 2.3) hits++;
        if (hits > n) {
          best = e;
          n = hits;
        }
      }
      this.shot(p, 'bomb', bearing(p, best), 8, 37 * dmg, 0.26, { range: distance(p, best),homingTarget:best });
    }
    if (r.fish && !this.clock.fish) {
      this.clock.fish = 2;
      for (let i = 0; i < r.fish; i++) this.shot(p, 'fish', a + (i - 1) * 0.8, 8, dmg * 25, 0.24, { homing: true,homingTarget:target });
    }
  }
  impactTide(e,s){
    if(s.enemy||s.orbit)return;
    const r=this.ranks,x=e.x,z=e.z;
    const waveDamage=r.wave&&!this.clock.wave?this.damage()/16:0;
    const tideStrength=Math.min(2.65,this.gear.tide+(this.character.tide||0));
    if(tideStrength>0&&this.time>=this.gearClock.tide){
      this.gearClock.tide=this.time+Math.max(3.8,9/Math.max(.85,tideStrength));
      this.explode(x,z,2.35+tideStrength*.40,this.damage()*.72*tideStrength,true,'blast');
    }
    if(r.wave&&!this.clock.wave){
      this.clock.wave=6-r.wave*.6;
      this.explode(x,z,2.5+r.wave*.4,waveDamage*22*r.wave,true);
    }
  }
  heal(amount) {
    const p = this.player,
      n = Math.min(amount, p.maxHp - p.hp);
    if (!Number.isFinite(n) || n <= 0 || p.hp <= 0) return;
    p.hp += n;
    this.emit('heal', p.x, p.z, n);
  }
  gearHeal(amount){
    const window=Math.floor(this.time);
    if(this.gearClock.leechWindow!==window){this.gearClock.leechWindow=window;this.gearClock.leechUsed=0;}
    const p=this.player,allowed=Math.min(Math.max(0,amount),Math.max(0,p.maxHp*(this.character.leechCap||.065)-this.gearClock.leechUsed),Math.max(0,p.maxHp-p.hp));
    if(allowed>0){this.heal(allowed);this.gearClock.leechUsed+=allowed;}
  }
  hurt(base) {
    const p = this.player;
    if (p.invul > 0 || p.hp <= 0 || this.adBuff.guard > 0 || this.active.protected()) return;
    if(this.character.evade&&p.moving&&this.time>=this.gearClock.evade){this.gearClock.evade=this.time+this.character.evade;p.invul=.45;this.emit('activeSkill',p.x,p.z,{id:'roll',rank:1});return;}
    if(this.gear.ward>0&&this.time>=this.gearClock.ward){this.gearClock.ward=this.time+Math.max(6,14/this.gear.ward);p.invul=.55;this.emit('activeSkill',p.x,p.z,{id:'shield',rank:1});return;}
    if (p.guard) {
      p.guard = false;
      p.invul = 0.85;
      this.clock.guard = 12 / this.ranks.guard;
      this.emit('slow', p.x, p.z, 1.35);
      return;
    }
    const dmg = Math.max(
      1,
      Math.round(
        base *
          (1 + 0.017 * (this.stage - 1)) *
          (1-Math.min((this.gear.armor>0||this.character.armor) ? .73 : .65,this.stats.armor*.025+this.ranks.shell*.15+this.gear.armor+(this.character.armor||0))) * (1-this.active.shield()),
      ),
    );
    p.hp = Math.max(0, p.hp - dmg);
    p.flash = 0.24;
    p.invul = 0.78;
    this.emit('hurt', p.x, p.z, dmg);
  }
  strike(e, amount, kind = '', source = null, allowPush = true) {
    if (e.hp <= 0) return;
    const r = this.ranks,
      proc = kind !== 'dot' && kind !== 'blast' && kind !== 'gear';
    const crit=proc&&rnd()<Math.min(.95,.05+.02*this.stats.crit+.12*r.crit+this.gear.crit);
    const dmg = Math.max(1, Math.round(amount * (e.armorTime>0?.62:1) * (crit ? 2 + r.precision * 0.25 : 1) * (proc && (e.boss || e.role === 'tank') ? 1 + r.breaker * 0.35 : 1) * (proc && e.slow ? 1 + r.shatter * 0.16 : 1)));
    const inflicted=Math.min(e.hp,dmg);
    e.hp -= dmg;
    if(proc){
      this.gearHeal(inflicted*Math.min(.11,this.gear.lifesteal+(this.character.lifesteal||0)));
      if(this.gear.tempest>0&&this.time>=this.gearClock.tempest){
        this.gearClock.tempest=this.time+Math.max(1.4,4.5/this.gear.tempest);
        let other=null,best=4.4;for(const x of this.enemies)if(x!==e&&x.hp>0){const d=distance(e,x);if(d<best){best=d;other=x;}}
        if(other){this.emit('chain',e.x,e.z,{x:other.x,z:other.z});this.strike(other,this.damage()*.55*this.gear.tempest,'gear');this.emit('electric',other.x,other.z,other.r);}
      }
    }
    const impact=contactImpact(e,kind,crit,dmg,source,this.player,r.heavy);
    registerContact(e,impact,allowPush&&kind!=='gear');
    this.emit(crit ? 'crit' : 'hit', e.x, e.z, dmg,impact);
    if (!proc || e.hp <= 0) return;
    if (kind === 'ice' || rnd() < r.freeze * 0.28) {
      if (e.slow <= 0) this.emit('slow', e.x, e.z, e.r);
      e.slow = 1.7;
      if (kind === 'ice' && !e.boss) e.frozen = Math.max(e.frozen || 0, 0.21);
    }
    if (r.flame) { e.fire = 3; e.burnPower = Math.max(e.burnPower, this.damage() * 0.21 * r.flame); }
  }
  applyShotEffects(e,s) {
    const all=s.elements?.length?s.elements:(s.element?[s.element]:[]);
    for(const element of all)this.applyElement(e,s,element);
    const r=this.ranks;
    if (r.splash && !s.orbit && s.kind !== 'bomb') {
      const radius = 0.85 + r.splash * 0.28;
      this.emit('splash', e.x, e.z, radius);
      for (const f of this.enemies) if (f !== e && f.hp > 0 && distance(e, f) < radius + f.r)
        this.strike(f, s.damage * (0.24 + r.splash * 0.11), 'blast');
    }
    if (r.leech && ++this.hitCount % 12 === 0) this.heal(2 * r.leech);
  }
  applyElement(e, s, element=s.element) {
    const r = this.ranks;
    if (element === 'firebrand') {
      e.fire = 2.6 + r.firebrand * 0.4;
      e.burnPower = Math.max(e.burnPower, s.damage * (0.13 + r.firebrand * 0.10));
    }
    if (element === 'frostbite') {
      e.slow = 1.5 + r.frostbite * 0.6;
      if (!e.boss) e.frozen = Math.max(e.frozen || 0, 0.18 + r.frostbite * 0.15);
      this.emit('slow', e.x, e.z, 0.8);
    }
    if (element === 'venom') {
      e.poison = 3 + r.venom;
      e.poisonPower = Math.max(e.poisonPower, s.damage * (0.10 + 0.08 * r.venom));
    }
    if (element === 'stormshot') {
      const near = this.enemies.filter(f => f !== e && f.hp > 0 && distance(e, f) < 3.8)
        .sort((a,b) => distance(e,a)-distance(e,b)).slice(0,r.stormshot+1);
      for (const f of near) {
        this.strike(f, s.damage * 0.48, 'blast');
        this.emit('electric', f.x, f.z, f.r);
        this.emit('chain', e.x, e.z, { x: f.x, z: f.z });
      }
      this.emit('electric', e.x, e.z, e.r);
    }
  }
  explode(x, z, r, damage, push = false, kind = 'bomb', shot = null) {
    this.emit('boom', x, z, r);
    if(push){const grid=shotGrid.get(this);if(grid)grid.dirty=true;}
    for (const e of this.enemies) {
      if (e.hp <= 0 || hypot(e.x - x, e.z - z) > r + e.r) continue;
      this.strike(e, damage, kind, {x,z,elementMask:shot?.elementMask},!push);
      if (shot) this.applyShotEffects(e, shot);
      if (push && !e.boss) {
        const a = Math.atan2(e.x - x, e.z - z);
        e.x += sin(a) * 1.7;
        e.z += cos(a) * 1.7;
        inside(e, this.arenaRadius - e.r);
        e.slow = 1.2;
      }
    }
  }
  aimBounce(s, target) {
    s.bounceTarget = target;
    s.yaw = bearing(s, target);
    const travel = distance(s, target) / Math.max(0.1, s.speed);
    s.life = Math.max(s.life, travel + 1.0);
    if (s.kind === 'bomb') {
      s.age = 0;
      s.originY = s.y;
      s.range = Math.max(0.01, distance(s, target));
    }
  }
  ricochet(s) {
    if (s.bounce <= 0 || s.orbit) return false;
    const next = this.nearest(s, s.hits);
    if (!next) return false;
    s.bounce--;
    s.didBounce = true;
    s.homingTarget=null;
    this.aimBounce(s, next);
    return true;
  }
  transferSeek(s,fallen){
    if(!s.homing||s.didBounce||!s.seekRemaining||!fallen||fallen.hp>0)return false;
    // Spend the single transfer opportunity even when no eligible enemy exists.
    s.seekRemaining=0;
    let next=null,best=Infinity;
    for(const e of this.enemies){
      if(e===fallen||e.hp<=0||e.phaseHidden||s.hits.has(e))continue;
      const d=distance(fallen,e)-e.r;
      if(d>6||cos(bearing(s,e)-s.yaw)<.25)continue;
      const score=Math.max(0,d)+distance(s,e)*.15+(1-cos(bearing(s,e)-s.yaw))*2;
      if(score<best){next=e;best=score;}
    }
    if(!next)return false;
    s.homingTarget=next;
    const travel=distance(s,next)/Math.max(.1,s.speed);
    s.life=Math.max(s.life,travel+.55);
    if(s.kind==='bomb'){
      s.age=0;s.originY=s.y;s.range=Math.max(.01,distance(s,next));
    }
    return true;
  }
  impactBomb(s, e = null) {
    // The bomb still explodes on every landing. Chain only to untouched living targets.
    if (!e) {
      const nearest = this.nearest(s, s.hits);
      if (nearest && distance(s, nearest) <= 1.8 + this.ranks.splash * 0.25 + nearest.r) e = nearest;
    }
    if (e){s.hits.add(e);this.impactTide(e,s);}
    this.explode(s.x, s.z, 1.8 + this.ranks.splash * 0.25, s.damage, false, 'bomb', s);
    s.bounceTarget = null;
    if(e&&this.ricochet(s))return;
    if(s.homingTarget?.hp<=0&&this.transferSeek(s,s.homingTarget))return;
    s.life=0;
  }
  moveShots(dt) {
    const p = this.player, crowded=this.enemies.length>=18&&this.shots.length>=24;
    let grid=shotGrid.get(this);
    if(crowded){if(!grid)shotGrid.set(this,grid={cells:new Map(),candidates:[],dirty:true,maxRadius:0});indexTargets(this,grid);}
    const impacts=[];
    for (const s of this.shots) {
      if (s.life <= 0) continue;
      const oldX = s.x, oldZ = s.z;
      s.age += dt;
      s.life -= dt;
      if (s.orbit) {
        const a = 3.75 * this.time + (TAU * (s.orbit-1)) / (this.ranks.anchor+1);
        s.x = p.x + sin(a) * 1.8;
        s.z = p.z + cos(a) * 1.8;
        s.yaw = a+Math.PI;
        s.damage = this.damage() * 0.87;
        if (s.age > 0.36) {
          s.age = 0;
          s.hits.clear();
        }
      } else {
        if (s.bounceTarget && (s.bounceTarget.hp <= 0 || s.hits.has(s.bounceTarget) || !this.enemies.includes(s.bounceTarget))) {
          const next = this.nearest(s, s.hits);
          s.bounceTarget = null;
          if (next) this.aimBounce(s, next);
        }
        if (s.bounceTarget) {
          s.yaw = bearing(s, s.bounceTarget);
        } else if (s.homing && s.age > (this.ranks.seek ? .04 : .14) && !s.didBounce && !s.returning) {
          // Rank 1 retains its heading on target death. Rank 2 gets one
          // forward, local transfer; ordinary ricochet remains independent.
          const target = s.homingTarget;
          if(target&&(target.hp<=0||s.hits.has(target)||!this.enemies.includes(target))){
            s.homingTarget=null;
            if(target.hp<=0)this.transferSeek(s,target);
          }
          if(s.homingTarget){
            const lock=s.homingTarget,delta=bearing(s,lock)-s.yaw;
            const turn=this.ranks.seek?Math.max(19,s.turnRate||0,2.4*s.speed/Math.max(.15,distance(s,lock))):s.turnRate||9;
            s.yaw += clamp(Math.atan2(sin(delta), cos(delta)), -dt*turn, dt*turn);
          }
        }
        if (s.kind === 'boomerang' && !s.bounceTarget && (s.returning || s.age >= 0.79 * (1 + 0.15 * this.ranks.range) && !(this.ranks.seek&&s.homingTarget?.hp>0&&!s.hits.has(s.homingTarget)&&s.life>.45) || hypot(s.x, s.z) > this.arenaRadius + 0.5)) {
          if (!s.returning) {
            s.hits.clear();
            s.returning = true;
          }
          s.yaw = bearing(s, p);
          if (distance(s, p) < 0.42) {
            s.life = 0;
            continue;
          }
        }
        const pace=s.enemy?this.active.enemySpeed():1;
        s.x += sin(s.yaw) * s.speed * dt * pace;
        s.z += cos(s.yaw) * s.speed * dt * pace;
        if (s.kind === 'bomb') {
          const f = Math.min(1, (s.age * s.speed) / Math.max(0.01, s.range));
          s.y = (1-f)*s.originY + 0.25*f + sin(f * Math.PI) * 1.3;
          if (f === 1 && !s.bounceTarget && !(this.ranks.seek&&s.homingTarget?.hp>0&&!s.hits.has(s.homingTarget)&&s.life>dt)) {
            this.impactBomb(s);
            continue;
          }
        }
        if (hypot(s.x, s.z) > this.arenaRadius + 1) {
          s.life = 0;
          continue;
        }
      }
      if (s.enemy) {
        const radius=.39+s.size;
        let hit=distance(s,p)<radius;
        if(!hit&&creatures[s.sourceSpecies]?.boss){
          // Fast captain volleys must not skip a player between two simulation steps.
          const dx=s.x-oldX,dz=s.z-oldZ,len=dx*dx+dz*dz;
          if(len>0){
            const t=clamp(((p.x-oldX)*dx+(p.z-oldZ)*dz)/len,0,1);
            hit=hypot(oldX+t*dx-p.x,oldZ+t*dz-p.z)<radius;
          }
        }
        if(hit) {
          this.hurt(s.damage);
          s.life = 0;
        }
        continue;
      }
      const endX = s.x, endZ = s.z, dx = endX - oldX, dz = endZ - oldZ;
      const length2 = dx * dx + dz * dz;
      impacts.length=0;
      const minX=s.orbit?endX:Math.min(oldX,endX), maxX=s.orbit?endX:Math.max(oldX,endX);
      const minZ=s.orbit?endZ:Math.min(oldZ,endZ), maxZ=s.orbit?endZ:Math.max(oldZ,endZ);
      let candidates=null;
      if(crowded){
        if(grid.dirty)indexTargets(this,grid);
        const m=s.size+grid.maxRadius+1e-9,x0=Math.floor((minX-m)/cellSize),x1=Math.floor((maxX+m)/cellSize),z0=Math.floor((minZ-m)/cellSize),z1=Math.floor((maxZ+m)/cellSize);
        if((x1-x0+1)*(z1-z0+1)<this.enemies.length){
          candidates=grid.candidates;candidates.length=0;
          for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){const bucket=grid.cells.get(cellKey(x,z));if(bucket)for(const idx of bucket)candidates.push(idx);}
        }
      }
      for (let j=0,n=candidates?candidates.length:this.enemies.length;j<n;j++) {
        const order=candidates?candidates[j]:j,e=this.enemies[order];
        if (e.hp <= 0 || e.phaseHidden || s.hits.has(e)) continue;
        const radius = s.size + e.r, ox = oldX - e.x, oz = oldZ - e.z;
        if(e.x<minX-radius-1e-9||e.x>maxX+radius+1e-9||e.z<minZ-radius-1e-9||e.z>maxZ+radius+1e-9)continue;
        // Sweep the travelling projectile, but not the teleporting orbiting anchor.
        let entry = 0;
        if (s.orbit || length2 < 1e-12) {
          if (distance(s, e) > radius) continue;
        } else {
          const c = ox * ox + oz * oz - radius * radius;
          if (c > 0) {
            const b = ox * dx + oz * dz;
            const disc = b * b - length2 * c;
            if (disc < 0) continue;
            entry = (-b - Math.sqrt(disc)) / length2;
            if (entry < 0 || entry > 1) continue;
          }
        }
        impacts.push({ e, entry, order });
      }
      impacts.sort((a,b)=>a.entry-b.entry||a.order-b.order);
      for (const { e, entry } of impacts) {
        if (e.hp <= 0 || e.phaseHidden || s.hits.has(e)) continue;
        if (!s.orbit) { s.x = oldX + dx * entry; s.z = oldZ + dz * entry; }
        if (s.kind === 'bomb') {
          this.impactBomb(s, e);
          break;
        }
        this.strike(e, s.damage, s.kind, s);
        this.impactTide(e,s);
        this.applyShotEffects(e, s);
        s.hits.add(e);
        s.bounceTarget = null;
        if (s.orbit) continue;
        // A hit spends a bounce before any penetration, even with both cards active.
        if (this.ricochet(s)) break;
        // Killing its locked target can continue the same projectile once,
        // without consuming an unrelated penetration charge.
        if(s.homingTarget===e&&e.hp<=0){
          s.homingTarget=null;
          if(this.transferSeek(s,e))break;
        }
        if (s.kind === 'boomerang') { s.x = endX; s.z = endZ; continue; }
        if (s.pierce > 0) {
          s.pierce--;
          s.life = Math.max(s.life, s.didBounce ? 1.5 : 0);
          s.x = endX; s.z = endZ;
          continue;
        }
        s.life = 0;
        break;
      }
    }
    this.shots = this.shots.filter((s) => s.life > 0);
  }
  addZone(x, z, r, period, damage=13,kind='zone') {
    const zone = { x, z, r, period, remaining: period,damage,kind };
    inside(zone, this.arenaRadius);
    this.zones.push(zone);
  }
  hazards(dt) {
    this.warnings.length = 0;
    for (const zone of this.zones) {
      zone.remaining -= dt;
      const { x, z, r, period, remaining } = zone;
      if (remaining > 0) {
        this.warnings.push({ x, z, r, yaw: 0, length: 0, progress: 1 - remaining / period });
      } else {
        this.emit('boom', x, z, r);
        if (distance(zone, this.player) < r + 0.18) this.hurt(zone.damage??13);
      }
    }
    this.zones = this.zones.filter((z) => z.remaining > 0);
  }
  windUp(e, pattern, duration) {
    const castTime=e.boss?duration/BOSS_BALANCE.attack:duration;
    e.wind = castTime;
    e.windTotal = castTime;
    e.move = pattern;
    e.aim = e.yaw = bearing(e, e.boss?this.player:this.active.target(this.player));
    e.length = (pattern === 'rush'||pattern==='stampede') ? Math.min(e.boss ? 12 : 11.8, distance(this.player, e) + 1.2) : e.role==='shoot'?9.2:6;
    if(['pounce','rollrush','blinkdash','sidestep'].includes(pattern)){
      const p=this.player,reach=e.boss?13.5:5.8,d=Math.min(reach,distance(e,p)),side=pattern==='sidestep'?e.side*Math.PI/2:0;
      const end={x:e.x+sin(e.aim+side)*d,z:e.z+cos(e.aim+side)*d};
      if(pattern==='blinkdash'){end.x=p.x+sin(e.aim+e.side*Math.PI/2)*(e.boss?3.5:2.5);end.z=p.z+cos(e.aim+e.side*Math.PI/2)*(e.boss?3.5:2.5);}
      inside(end,this.arenaRadius-e.r);e.landX=end.x;e.landZ=end.z;e.length=distance(e,end);
    }
    if(instantEnemyPattern(pattern)){
      e.wind=0;e.windTotal=0;e.tell=0;
      this.release(e);
    }
  }
  startEnemyMotion(e,type){
    const to={x:Number.isFinite(e.landX)?e.landX:e.x+sin(e.aim)*e.length,z:Number.isFinite(e.landZ)?e.landZ:e.z+cos(e.aim)*e.length};inside(to,this.arenaRadius-e.r);
    const d=distance(e,to),speed=type==='rollrush'?(e.boss?12:8.5):type==='pounce'?(e.boss?11:7.2):12;
    e.motion={type,fromX:e.x,fromZ:e.z,toX:to.x,toZ:to.z,t:0,duration:clamp(d/speed,.35,1.32)/(e.boss?BOSS_BALANCE.attack:1),height:type==='pounce'?(e.boss?2.6:1.1):0};
    e.aim=bearing(e,to);e.yaw=e.aim;this.emit(type==='blinkdash'?'purge':'splash',e.x,e.z,e.r*.8);
  }
  advanceEnemyMotion(e,dt){
    const m=e.motion;if(!m)return false;
    m.t=Math.min(m.duration,m.t+dt*this.active.enemySpeed()*enemyAgeSpeed(e.age)*(e.slow>0?.62:1));const u=m.t/m.duration;
    const f=m.type==='blinkdash'?(u<.48?0:1):u;
    e.x=m.fromX+(m.toX-m.fromX)*f;e.z=m.fromZ+(m.toZ-m.fromZ)*f;
    e.air=m.height*sin(u*Math.PI);e.rollPose=m.type==='rollrush'?u*Math.PI*4:0;e.phaseHidden=m.type==='blinkdash'&&u>.16&&u<.72;
    if(u<1&&m.type==='pounce')this.warnings.push({x:m.toX,z:m.toZ,r:e.boss?2.45:1.02,yaw:e.yaw,length:0,progress:u});
    if(u>=1){
      e.motion=null;e.air=0;e.rollPose=0;e.phaseHidden=false;
      if(m.type!=='sidestep'){
        const radius=e.boss?2.45:1.02;
        this.emit('boom',e.x,e.z,radius);
        if(!this.active.invisible()&&distance(e,this.player)<radius+.2)this.hurt(e.boss?20*BOSS_BALANCE.damage:11);
      }
    }return true;
  }
  release(e) {
    const p = this.player,
      boss = e.boss;
    if(boss)e.cd=Math.max(.64,(1.38-this.region*.08)/bossProfile(e.index).tempo)/BOSS_BALANCE.attack;
    else if(e.role==='shoot'){
      // A harmless sidestep does not restart the firing timer.
      if(e.move==='shot')e.cd=rangedInterval();
    }else e.cd=3.25+rnd()*.8;
    const profile = e.index<60?Math.floor(e.index/6):(e.index-60)%10;
    const volley = (count, step, offset = 0, velocity = 3.7) => {
      for (let i = 0; i < count; i++) {
        const a = e.aim + (i - (count - 1) * 0.5) * step + offset;
        this.shot(e, boss ? (Math.floor(this.biome/5)===3?'ice':Math.floor(this.biome/5)===5?'stormshot':'fire') : 'fish', a, velocity*(boss?1.14*BOSS_BALANCE.attack:1), boss ? 17*BOSS_BALANCE.damage : 9, boss ? 0.28 : 0.19, {
          enemy: true,sourceSpecies:e.index,sourceCycle:e.cycle||0,visual:e.index+e.pattern,
          life: boss?4/BOSS_BALANCE.attack:4,
        });
      }
    };
    const zone=(x,z,r,delay,kind='zone')=>this.addZone(x,z,r,boss?delay/BOSS_BALANCE.attack:delay,boss?16*BOSS_BALANCE.damage:13,kind);
    const zoneRing=(x,z,n,rad,delay=1.05,size=.9,spin=0)=>{
      for(let i=0;i<n;i++){const a=spin+i*TAU/n;zone(x+sin(a)*rad,z+cos(a)*rad,size,delay+i*.045);}
    };
    const ray=(a,n=5,offset=1.5,delay=.9,size=.65)=>{
      for(let i=0;i<n;i++)zone(e.x+sin(a)*(offset+i*1.05),e.z+cos(a)*(offset+i*1.05),size,delay+i*.085);
    };
    switch (e.move) {
      case 'pounce':case 'rollrush':case 'blinkdash':case 'sidestep':
        this.startEnemyMotion(e,e.move);if(boss&&e.move==='rollrush')volley(3,.24,Math.PI,4.5);break;
      case 'brace':
        e.armorTime=2.6;this.emit('slow',e.x,e.z,e.r);break;
      case 'meteor':
        for(let i=0;i<8;i++){const a=e.pattern*.6+i*TAU/8,rad=1.1+(i%3)*1.3;zone(p.x+sin(a)*rad,p.z+cos(a)*rad,.86,.95+i*.14,'meteor');}break;
      case 'shockwave':
        this.emit('wave',e.x,e.z,5.2);zoneRing(e.x,e.z,10,3.3,.85,.92,e.pattern*.24);zoneRing(e.x,e.z,12,5.2,1.15,.95,e.pattern*.24+.1);volley(8,TAU/8,.13,4.4);break;
      case 'explode':
        this.emit('boom',e.x,e.z,1.95);
        if(distance(e,p)<2.1)this.hurt(17);
        e.exploded=true;e.hp=0;break;
      case 'slam':
        ray(e.aim-.28,5,1.1,.95,.87);ray(e.aim+.28,5,1.1,1.12,.87);break;
      case 'beam':
        for(const offset of [-.42,0,.42])ray(e.aim+offset,6,1.4,.86,.57);
        break;
      case 'garden':
        zoneRing(p.x,p.z,5,2.65,1.05,.78,e.aim);zoneRing(p.x,p.z,7,4.1,1.28,.82,e.aim+.3);break;
      case 'cross':
        volley(4,TAU/4,e.pattern*.19,4.5);for(let i=0;i<4;i++)ray(e.aim+i*TAU/4,4,1.4,1.1,.68);break;
      case 'spiral':
        volley(9,TAU/9,e.pattern*.55,4.4);volley(9,TAU/9,e.pattern*.55+.25,2.8);break;
      case 'stampede':
        e.charge=e.length;zoneRing(p.x,p.z,5,2.1,1.15,.85,e.aim);break;
      case 'venom':
        volley(5,.19,0,4.8);zone(p.x,p.z,1.25,1);zoneRing(p.x,p.z,3,2.1,1.35,.85,e.aim);break;
      case 'tail':
        for(let j=0;j<4;j++)zone(p.x+sin(e.aim+j*1.6)*j*.75,p.z+cos(e.aim+j*1.6)*j*.75,1.0,.95+.20*j);
        break;
      case 'magma':
        ray(e.aim,6,1.2,.85,.80);volley(5,.24,0,4.8);break;
      case 'clock':
        for(let j=0;j<8;j++){const a=e.aim+j*TAU/8;zone(p.x+sin(a)*2.60,p.z+cos(a)*2.60,.95,.8+j*.20);}break;
      case 'eclipse':
        volley(5,.19,0,5.0);volley(5,.19,Math.PI,3.8);zoneRing(e.x,e.z,6,3,1.12,.84,e.aim);break;
      case 'voltage':
        zoneRing(e.x,e.z,8,3.4,1.00,.8,e.aim);ray(e.aim,6,1.1,.82,.64);volley(6,TAU/6,.15,4);break;
      case 'phantom': {
        zone(e.x,e.z,1.5,.95);
        const a=e.aim + (e.pattern%2?Math.PI/2:-Math.PI/2);
        const dest={x:p.x+sin(a)*4.6,z:p.z+cos(a)*4.6};inside(dest,this.arenaRadius-e.r);
        e.x=dest.x;e.z=dest.z;e.aim=bearing(e,p);e.yaw=e.aim;
        zone(e.x,e.z,1.18,1.08);volley(3,.3,0,4.7);break;
      }
      case 'armor':
        e.armorTime=2.2;zoneRing(e.x,e.z,8,2.5,.90,.82,e.aim);volley(4,TAU/4,.3,3.6);break;
      case 'cosmic':
        zoneRing(p.x,p.z,5,2.4,.95,.85,e.aim);zoneRing(p.x,p.z,5,3.9,1.32,.95,e.aim+Math.PI/5);volley(10,TAU/10,e.pattern*.2,3.9);break;
      case 'rush':
        e.charge = e.length;
        if (boss && profile >= 4) volley(4, 0.58, Math.PI);
        break;
      case 'rain': {
        const n = 2 + (profile % 4);
        zone(p.x, p.z, 1.56, 1.25);
        for (let i = 0; i < n; i++) {
          const a = e.aim + (i * TAU) / n,
            r = 2.65 + (i % 2) * 0.6;
          zone(p.x + sin(a) * r, p.z + cos(a) * r, 1.24, 1.43 + i * 0.08);
        }
        break;
      }
      case 'wheel':
        volley(8 + profile, TAU / (8 + profile), e.pattern * 0.25, 3.4);
        if (profile >= 6) volley(6, TAU / 6, 0, 2.2);
        break;
      case 'roar':
        zone(e.x, e.z, 3.4, 1);
        for (let i = 0; i < 2 && this.enemies.length < 13; i++) {
          const a = e.aim + Math.PI + (i - 0.5);
          this.spawnEnemy(pick(this.roster), e.x + sin(a) * 1.4, e.z + cos(a) * 1.4, false, true);
        }
        break;
      case 'fan':
        volley(3 + 2 * (profile % 3), 0.235, 0, 4.4);
        if (profile >= 3) volley(2, 0.36, 0, 3.1);
        break;
      case 'shot': {
        // Energy emerges from the actual front/mouth rather than the enemy centre.
        const spit=creatures[e.index].ranged==='spit';
        const count=spit?1:(this.stage<10?2:3);
        const size=spit?.24:.16, reach=e.r*(spit?1.08:.9), y=e.scale*(spit?.60:.83);
        const src={x:e.x+sin(e.aim)*reach,z:e.z+cos(e.aim)*reach,y};
        for(let i=0;i<count;i++){
          const a=e.aim+(i-(count-1)/2)*.14;
          this.shot(src,spit?'enemySpit':'enemyBolt',a,spit?4.8:6.8,spit?9:7,size,{enemy:true,sourceSpecies:e.index,sourceCycle:0,visual:e.index+e.pattern,life:3.6});
        }
        this.emit('enemyShoot',src.x,src.z,{y,spit,species:e.index});
        break;
      }
      default:
        volley(1, 0);
    }
    e.pattern++;
  }

  advanceEnemies(dt) {
    const p = this.player;
    for (const e of this.enemies) {
      if (e.hp <= 0) continue;
      e.age += dt;
      decay(e, enemyTimers, dt);
      if(this.active.invisible())e.recoilRemaining=0;else advanceRecoil(e,dt,this.arenaRadius-e.r);
      if (e.fire && !e.burnTick) {
        this.strike(e, Math.max(1, e.burnPower), 'dot');
        e.burnTick = 0.56;
        if (e.hp <= 0) continue;
      }
      if (e.poison && !e.poisonTick) { this.strike(e, e.poisonPower, 'dot'); e.poisonTick = 0.65; if (e.hp <= 0) continue; }
      if(this.active.invisible()){
        if(e.searchYaw===undefined){e.searchYaw=e.yaw;e.wind=0;e.charge=0;e.motion=null;e.air=0;e.phaseHidden=false;e.rollPose=0;e.cd=Math.max(e.cd,.65);}
        e.yaw=e.searchYaw+Math.sin(this.time*3+e.side)*.72;e.tell=0;continue;
      }
      e.searchYaw=undefined;
      const target=e.boss?p:this.active.target(p);
      const a = bearing(e, target),
        d = distance(e, target);
      let move = a,
        speed = e.speed * (e.boss?BOSS_BALANCE.move:1) * enemyAgeSpeed(e.age) * this.active.enemySpeed() * (e.poison ? 0.83 : 1) * (e.slow > 0 ? (e.boss ? 0.68 : 0.42) : 1);
      e.tell = 0;
      if (e.frozen > 0) continue;
      if(this.advanceEnemyMotion(e,dt))continue;
      // Old checkpoints can contain an ordinary shot already winding up.
      // Release it immediately in the current direction, without red marks.
      if(e.wind>0&&instantEnemyPattern(e.move)){this.windUp(e,e.move,0);if(e.motion)continue;}
      if (e.wind > 0) {
        speed = 0;
        e.wind = Math.max(0, e.wind - dt);
        if (e.wind === 0) this.release(e);
        else {
          e.tell = clamp(1 - e.wind / e.windTotal, 0.01, 1);
          const line = ['rush','stampede','beam','slam','magma'].includes(e.move);
          const landing=['pounce','blinkdash','rollrush','sidestep'].includes(e.move);
          if(e.move==='rollrush')this.warnings.push({x:e.x,z:e.z,yaw:bearing(e,{x:e.landX,z:e.landZ}),length:e.length,r:e.r*.85,progress:e.tell});
          this.warnings.push({
            x: landing?e.landX:e.x,
            z: landing?e.landZ:e.z,
            yaw: e.aim,
            length: line ? e.length : 0,
            r: landing?(e.boss?2.45:1.02):e.move==='shockwave'?e.r*2.5:e.move==='explode'?1.95:['rush','stampede'].includes(e.move) ? e.r : line ? 0.14 : e.r * 1.5,
            progress: e.tell,
          });
        }
      } else if (e.charge > 0) {
        move = e.aim;
        speed = Math.min((e.boss ? 12.0*BOSS_BALANCE.attack : creatures[e.index].surprise?9.7:8)*enemyAgeSpeed(e.age), e.charge / dt)*this.active.enemySpeed();
        e.charge = Math.max(0, e.charge - speed * dt);
      } else {
        e.yaw = a;
        if (e.boss) {
          if (!e.cd && d < 14.0) {
            // Each captain has a unique sequence; below half health the cycle accelerates.
            const book=bossProfile(e.index).patterns;
            const pattern=book[e.pattern%book.length];
            this.windUp(e,pattern,['rush','stampede','slam','pounce','rollrush','blinkdash'].includes(pattern)?.76:.59);
            speed = 0;
          } else {
            const close=d<5.8;
            if(close){move=a+e.side*(e.hp<e.maxHp*.5?1.42:1.08);speed*=1.18;}
            if(e.hp<e.maxHp*.5){e.cd=Math.max(0,e.cd-dt*.40);speed*=1.25;}
          }
        } else if(!e.baby&&creatures[e.index].special&&!e.specialCd&&d>1.8&&d<(e.role==='shoot'?8.5:6.1)&&!(e.role==='shoot'&&!e.cd&&d<9)){
          const special=creatures[e.index].special;e.specialCd=5.8+(e.index%4)*.7;
          this.windUp(e,special,special==='brace'?.38:.55);speed=0;
        } else if (e.role === 'shoot') {
          if (!e.cd && d < 9.0) {
            // Both mouth spit and normal spread bolt fire at the current aim
            // instantly, rather than freezing and painting a target line.
            this.windUp(e,'shot',0);
          }
          if (d < 7.0) {
            move = a + e.side * (d < 4.7 ? 2.55 : 1.57);
            speed *= 0.76;
          }
        } else if(e.role==='bomb'&&e.age>.35&&d<1.8){
          this.windUp(e,'explode',.50);speed=0;
        } else if (e.role === 'dash' && !e.cd && d < 10.6) {
          if(creatures[e.index].surprise){e.aim=a;e.move='rush';e.length=Math.min(11.2,d+1);this.release(e);}
          else {this.windUp(e,'rush',.80);speed=0;}
        } else if (e.role === 'orbit' && d > 1.8) {
          move += e.side * (0.8 + 0.32 * sin(e.age * 2.4));
        }
      }
      e.x += sin(move) * speed * dt;
      e.z += cos(move) * speed * dt;
      inside(e, this.arenaRadius - e.r);
    }
    // Spatial buckets avoid checking all pairs in dense waves.
    if(this.active.invisible())return;
    const cells = new Map(), cellSize = 3.0, key = (x,z) => x*1024+z;
    for (const e of this.enemies) {
      if (e.hp <= 0||e.phaseHidden||e.air>.35) continue;
      const x = Math.floor(e.x/cellSize), z = Math.floor(e.z/cellSize);
      for (let dx=-1;dx<=1;dx++) for (let dz=-1;dz<=1;dz++) {
        const bucket=cells.get(key(x+dx,z+dz));if(!bucket)continue;
        for (const f of bucket) {
          const u=e.x-f.x, v=e.z-f.z, min=e.r+f.r;
          if (Math.abs(u)>=min || Math.abs(v)>=min) continue;
          const d=hypot(u,v);
          if (d>=min) continue;
          const angle = d < 0.001 ? e.side : Math.atan2(u,v);
          const n=(min-d)*Math.min(1,dt*20), push=e.wind?0:f.wind?1:f.r/(e.r+f.r);
          e.x+=sin(angle)*n*push; e.z+=cos(angle)*n*push;
          if (!f.wind) { f.x-=sin(angle)*n*(1-push); f.z-=cos(angle)*n*(1-push); inside(f,this.arenaRadius-f.r); }
        }
      }
      inside(e, this.arenaRadius-e.r);
      const k=key(x,z); if(!cells.has(k)) cells.set(k,[]); cells.get(k).push(e);
      if (e.role!=='bomb' && distance(e,p)<e.r+0.36 && e.age>0.36) this.hurt(e.boss?19*BOSS_BALANCE.damage:e.role==='tank'?15:9);
    }
  }

  drop(e, kind, value) {
    const a = rnd() * TAU,
      r = kind === 'gem' ? 0 : 0.55;
    const d = { kind, ...(kind==='heart'?{heartCount:1}:{}), x: e.x + sin(a) * r, z: e.z + cos(a) * r, value, pull: false, age: 0 };
    inside(d, this.arenaRadius - 0.4);
    if (this.drops.length >= MAX_DROPS) {
      // Compact nearby same-kind loot without teleporting it to the player.
      let same=null,best=Infinity;for(const q of this.drops)if(q.kind===kind){const dist=distance(q,d);if(dist<best){best=dist;same=q;}}
      if(same){if(kind==='heart')same.heartCount=heartCount(same)+1;same.value+=value;return;}
      // All supported types can still spawn at capacity: merge one existing pair.
      const first=this.drops.find(q=>this.drops.some(t=>t!==q&&t.kind===q.kind));
      if(first){const other=this.drops.filter(q=>q!==first&&q.kind===first.kind).sort((a,b)=>distance(a,first)-distance(b,first))[0];if(first.kind==='heart')first.heartCount=heartCount(first)+heartCount(other);first.value+=other.value;this.drops.splice(this.drops.indexOf(other),1);}
      else return;
    }
    this.drops.push(d);
  }
  reap() {
    // Resolve chains once per body, even if one explosion fells another enemy.
    let defeatedCaptain=null,dead;
    do {
      dead = this.enemies.filter((e) => e.hp <= 0);
      if (dead.length === 0) break;
      this.enemies = this.enemies.filter((e) => e.hp > 0);
      for (const e of dead) {
        this.kills++;
        this.lastKillAt=this.time;
        this.emit('kill', e.x, e.z, e.index);
        const progress=registerDefeat(this.momentum,this.time,this.kills);
        if(progress.announcement)this.emit('killChain',e.x,e.z,progress.streak);
        if(progress.gold){
          this.gold+=progress.gold;
          const xp=Math.max(2,Math.round(this.nextXp*.25*progress.cleared));
          this.xp+=xp;
          this.emit('objective',this.player.x,this.player.z,{gold:progress.gold,xp,mark:this.momentum.rewards});
        }
        if (this.ranks.regain && this.kills % 8 === 0) this.heal(4 * this.ranks.regain);
        if(this.gear.killHeal>0&&!e.baby&&!e.exploded)this.gearHeal(this.gear.killHeal);
        if (e.boss) {
          defeatedCaptain=e;
          continue;
        }
        if (e.exploded) continue;
        if (e.role === 'split' && !e.baby) {
          for (const dir of [-1, 1]){this.pendingChildren.push({index:e.index,x:e.x+dir*.5,z:e.z});this.extraTotal++;}
        }
        const luck=1+this.stats.luck*.02+this.ranks.luck*.35+this.gear.luck;
        if (!e.baby || rnd() < 0.55) this.drop(e, 'gem', e.elite ? 3 : 1);
        const chance = rnd() / luck;
        if (chance < 0.024 && this.active.equipped('spinach')) this.drop(e, 'spinach', 0.35);
        else if (chance < 0.052) this.drop(e, 'heart', .10);
        else if (chance < 0.235) this.drop(e,'coin',Math.round((2+this.ranks.gold+Math.floor(this.stage/28))*(1+Math.min(.60,this.gear.gold+(this.character.gold||0)))));
        if (this.ranks.ember && e.fire && !e.baby) {
          this.emit('splash', e.x, e.z, 1.65);
          for (const f of this.enemies) if (f.hp > 0 && distance(e,f) < 1.65) {
            f.fire = 3; f.burnPower = Math.max(f.burnPower, this.damage() * this.ranks.ember * 0.26);
          }
        }
        if (this.ranks.blast && !e.baby)
          this.explode(e.x, e.z, 1.55, this.damage() * 0.65 * this.ranks.blast, false, 'blast');
      }
    } while (true);
    this.flushChildren();
    if(defeatedCaptain&&!this.bossDefeated){
      const captain=defeatedCaptain;this.bossDefeated=true;this.clearing=1;this.boss=null;
      // Keep all living summoned adds; resume play after the cinematic and
      // require the player to defeat them. No residual captain hazards.
      this.clearHazards();
      if(this.player.hp>0){this.defeatedBoss={index:captain.index,cycle:captain.cycle,x:captain.x,z:captain.z,yaw:captain.yaw,scale:captain.scale};this.defeatDelay=1.7;this.emit('bossDefeat',captain.x,captain.z,captain.index);}
      else{this.defeatedBoss=null;this.defeatDelay=0;}
    }
  }
  mergeGems(){
    // Only stationary, older crystals in the same local patch combine.
    // Merge whole XP value, never auto-attract or move distant pickups.
    const gems=this.drops.filter(d=>d.kind==='gem'&&!d.pull&&d.age>=12).sort((a,b)=>b.age-a.age);
    const removed=new Set();
    for(const main of gems){
      if(removed.has(main))continue;
      const target=main.value<5?5:main.value<10?10:50;
      const neighbors=[];for(const q of gems)if(q!==main&&!removed.has(q)){const d=distance(q,main);if(d<2.25)neighbors.push({q,d});}neighbors.sort((a,b)=>a.d-b.d);
      let value=main.value;const group=[];
      for(const {q} of neighbors){group.push(q);value+=q.value;if(value>=target&&group.length)break;}
      if(!group.length||value<target)continue;
      for(const q of group)removed.add(q);
      main.value=value;main.age=0;
      this.emit('mergeGem',main.x,main.z,value);
    }
    if(removed.size)this.drops=this.drops.filter(d=>!removed.has(d));
  }
  collect(dt) {
    const p = this.player;
    const radius=(1.8+this.stats.magnet*.15+this.ranks.pull*1.4+this.gear.magnet)*(this.character.magnet||1);
    this.drops = this.drops.filter((d) => {
      d.age += dt;
      const r = distance(d, p);
      if (r < radius || this.adBuff.magnet > 0) d.pull = true;
      if (!d.pull) return true;
      if (r > 0.52) {
        const f = Math.min(1, (dt * (11 + Math.min(12, r))) / r);
        d.x += (p.x - d.x) * f;
        d.z += (p.z - d.z) * f;
        return true;
      }
      if (d.kind === 'heart') this.heal(p.maxHp*.10*heartCount(d));
      if (d.kind === 'spinach') this.active.spinachPickup(d.value);
      if (d.kind === 'coin') this.gold += d.value;
      const xpBefore=this.xp;
      if (d.kind === 'gem') this.xp = Math.round((this.xp + d.value * GEM_XP_MULTIPLIER*(1+Math.min(.30,this.gear.xp+(this.character.xp||0)))*(1+.5*this.ranks.gem) * (this.adBuff.xp > 0 ? 2 : 1))*1000)/1000;
      this.emit('pickup', d.x, d.z, d.kind);
      if(d.kind==='coin'||(d.kind==='gem'&&d.value>=5))this.emit('lootFeedback',p.x,p.z,{kind:d.kind,value:d.kind==='gem'?Math.round((this.xp-xpBefore)*1000)/1000:d.value});
      return false;
    });
    if(this.time>=(this.gemMergeAt||0)){this.gemMergeAt=this.time+2;this.mergeGems();}
  }
  finish(result) {
    if (this.result) return;
    if(result==='win'&&(this.player.hp<=0||this.defeatDelay>0||this.bossIntro>0||!this.clearing||this.enemies.length||this.pendingChildren.length||this.wavePlan.some(w=>w.spawned<w.quota)||this.bossStage&&!this.bossDefeated))return;
    this.result = result;
    this.offers = null;
    this.emit(result, this.player.x, this.player.z, this.gold);
  }
  step(dt, dx = 0, dz = 0) {
    if (this.result || this.offers || !Number.isFinite(dt) || dt <= 0) return;
    const p = this.player,
      r = this.ranks;
    const speed = 4.1 * (1 + 0.02 * this.stats.speed) * (1 + 0.15 * r.speed) *(this.character.speed||1)*(1+this.gear.speed)*this.active.speed();
    const len = hypot(dx, dz);
    p.moving = len > 0.03;
    // Prevent tunnelling even if the display falls below 30 frames per second.
    const steps = Math.ceil(Math.min(dt, 0.25) * 60);
    dt = Math.min(dt, 0.25) / steps;
    for (let i = 0; i < steps; i++) {
      if(this.defeatDelay>0){this.defeatDelay=Math.max(0,this.defeatDelay-dt);p.moving=false;if(this.defeatDelay<=0){this.defeatedBoss=null;if(this.completeStage())return;}continue;}
      if(this.bossIntro>0){this.bossIntro=Math.max(0,this.bossIntro-dt);p.moving=false;continue;}
      this.time += dt;
      decay(p, ['flash', 'invul', 'power', 'firing', 'firingLeft', 'firingRight'], dt);
      decay(this.clock, ['mine', 'wave', 'guard', 'fish', 'storm', 'nova', 'siphon'], dt);
      decay(this.adBuff, ['xp', 'dmg', 'rate', 'magnet', 'guard'], dt);
      this.attack = Math.max(0, this.attack - dt);
      if (r.guard && !this.clock.guard) p.guard = true;
      const motion=!!this.active.motion;
      this.active.step(dt);
      if (len>0.03&&!motion&&!this.active.motion) {
        p.x += (dx * speed * dt) / Math.max(1, len);
        p.z += (dz * speed * dt) / Math.max(1, len);
        inside(p, this.playerRadius);
        p.moveYaw=Math.atan2(dx,dz);
        if (!p.firing) p.yaw = p.moveYaw;
      }
      this.director(dt);
      if(this.result)return;
      if(this.bossIntro>0)continue;
      this.hazards(dt);
      this.advanceEnemies(dt);
      this.attackPlayer();
      this.moveShots(dt);
      this.reap();
      if (p.hp <= 0) this.finish('lose');
      if (this.result) return;
      if(this.defeatDelay>0)continue;
      if(this.clearing&&this.completeStage())return;
      this.collect(dt);
      this.draft();
      if (this.offers) return;
    }
  }
}
