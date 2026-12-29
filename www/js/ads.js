// Popeye Hero reklam sistemi: tek ortak göster / ödül akışı ve tüm reklam teklifleri tek tabloda.
// Android uygulamasında gerçek AdMob (MainActivity -> AdBridge, window.HeroAds),
// tarayıcıda reklam yok: ödüllü teklifler test için hemen ödül verir, geçiş reklamı atlanır.
export const AD_CONFIG = {
  appId: 'ca-app-pub-7983529419004158~6500007192',
  interstitial: 'ca-app-pub-7983529419004158/3488353556',
  rewardedInterstitial: 'ca-app-pub-7983529419004158/1165442543',
  interstitialFreeStages: 3, // ilk 3 bölümde geçiş reklamı yok
  interstitialGapMs: 60000, // iki geçiş reklamı arası en az 60 sn
  afterRewardGapMs: 45000, // ödüllü reklamdan hemen sonra geçiş reklamı yok
  showTimeoutMs: 150000, // kapanış haberi gelmezse güvenlik süresi
};

const bridge = () => (window.HeroAds && typeof window.HeroAds.show === 'function' ? window.HeroAds : null);
export const adsNative = () => !!bridge();
const pending = new Map();
let seq = 0,
  lastInterstitial = 0,
  lastReward = 0;

// Java tarafı reklam kapanınca çağırır: (istek no, gösterildi mi, ödül olayı geldi mi)
window.__heroAd = (id, shown, rewarded) => {
  const p = pending.get(+id);
  if (!p) return;
  pending.delete(+id);
  clearTimeout(p.timer);
  p.resolve({ shown: !!shown, rewarded: !!rewarded });
};

function show(type) {
  return new Promise((resolve) => {
    const id = ++seq;
    pending.set(id, { resolve, timer: setTimeout(() => window.__heroAd(id, false, false), AD_CONFIG.showTimeoutMs) });
    try {
      bridge().show(type, id);
    } catch (e) {
      window.__heroAd(id, false, false);
    }
  });
}

export function initAds() {
  const b = bridge();
  if (b && typeof b.init === 'function') b.init(AD_CONFIG.interstitial, AD_CONFIG.rewardedInterstitial);
  // Eski ödül akışları (kostüm, yetenek) aynı ortak sistemi kullanır.
  if (b) window.HeroRewardBridge = { request: () => rewardAd().then((rewarded) => ({ rewarded })) };
}

// Ödüllü teklif gösterilebilir mi (uygulamada reklam yüklü olmalı)
export function rewardReady() {
  const b = bridge();
  if (!b) return true;
  try {
    return !!b.ready('rewarded');
  } catch (e) {
    return false;
  }
}

// Ödüllü reklam: yalnız ödül olayı geldiyse true. Tarayıcıda test için hemen true.
export async function rewardAd() {
  if (!bridge()) return true;
  const r = await show('rewarded');
  lastReward = Date.now();
  return r.rewarded;
}

// Bölüm sonu geçiş reklamı: ilk 3 bölümde yok, sonra aralıklı.
export async function interstitialAd(stage) {
  const now = Date.now();
  if (!bridge() || stage <= AD_CONFIG.interstitialFreeStages) return false;
  if (now - lastInterstitial < AD_CONFIG.interstitialGapMs || now - lastReward < AD_CONFIG.afterRewardGapMs) return false;
  let ready = false;
  try {
    ready = !!bridge().ready('interstitial');
  } catch (e) {}
  if (!ready) return false;
  lastInterstitial = now;
  const r = await show('interstitial');
  lastInterstitial = Date.now();
  return r.shown;
}

// ---- Teklifler (tek tablo). ads: kaç ödüllü reklamla alınır ----
const goldGift = (run) => 40 + run.stage * 6;
const buff = (key, sec) => (run) => {
  run.adBuff[key] = Math.max(run.adBuff[key], sec);
};

// Oyun sırasında ekranın sağından / solundan kayan, dokunulabilir teklifler
export const FIELD_OFFERS = [
  { id: 'heal', icon: 'heart', name: 'Tam Can', desc: () => 'Canın hemen %100 dolar.', ads: 1,
    when: (r) => r.player.hp < r.player.maxHp * 0.6, weight: (r) => (r.player.hp < r.player.maxHp * 0.35 ? 8 : 3),
    give: (r) => r.heal(r.player.maxHp) },
  { id: 'xp', icon: 'gem', name: '2 Kat XP', desc: () => '60 sn boyunca kristaller 2 kat XP verir.', ads: 1, give: buff('xp', 60) },
  { id: 'dmg', icon: 'fist', name: '2 Kat Hasar', desc: () => '45 sn boyunca 2 kat hasar vurursun.', ads: 1, give: buff('dmg', 45) },
  { id: 'rate', icon: 'rapid', name: 'Seri Ateş', desc: () => '30 sn boyunca 2 kat hızlı ateş edersin.', ads: 1, give: buff('rate', 30) },
  { id: 'magnet', icon: 'magnet', name: 'Süper Mıknatıs', desc: () => '60 sn boyunca tüm kristal ve altınlar sana gelir.', ads: 1, give: buff('magnet', 60) },
  { id: 'guard', icon: 'shield', name: 'Ispanak Kalkanı', desc: () => '15 sn hiç hasar almazsın.', ads: 1, give: buff('guard', 15),
    weight: (r) => (r.boss ? 4 : 1) },
  { id: 'bomb', icon: 'bomb', name: 'Ispanak Bombası', desc: () => 'Ekrandaki düşmanların hepsi yok olur, kaptan %10 can kaybeder.', ads: 1,
    when: (r) => r.enemies.length >= 8 || !!r.boss, weight: (r) => (r.enemies.length >= 18 ? 4 : 2), give: (r) => r.adBomb() },
  { id: 'gold', icon: 'coin', name: 'Altın Kesesi', desc: (r) => '+' + goldGift(r) + ' altın hemen kesene.', ads: 1,
    give: (r) => { r.gold += goldGift(r); } },
  { id: 'card', icon: 'star', name: 'Ekstra Güç', desc: () => 'Hemen fazladan 1 güç kartı seç.', ads: 1, give: (r) => r.extraCard() },
  { id: 'pack', icon: 'chest', name: 'Kaptan Paketi', desc: () => '2 kısa reklam: 45 sn boyunca 2 kat XP, 2 kat hasar, seri ateş ve mıknatıs birden.', ads: 2,
    weight: () => 1.5, give: (r) => ['xp', 'dmg', 'rate', 'magnet'].forEach((k) => buff(k, 45)(r)) },
];

// Güç seçimi ekranındaki teklifler (bölüm başına sınırlı)
export const DRAFT_OFFERS = [
  { id: 'reroll', icon: 'wheel', name: 'Kartları yenile', desc: () => 'Yeni 3 güç kartı gelir.', ads: 1, limit: 3, give: (r) => r.reroll() },
  { id: 'all', icon: 'chest', name: 'Üçünü de al', desc: () => 'Gösterilen 3 gücün hepsini birden alırsın.', ads: 1, limit: 1, give: (r) => r.chooseAll() },
];

// Bölüm sonu teklifleri. mult: kazanılan altının toplam katı
export const RESULT_OFFERS = [
  { id: 'gold2', icon: 'coin', name: 'Altını 2 kat al', ads: 1, mult: 2 },
  { id: 'gold5', icon: 'chest', name: 'Toplu ödül: altını 5 kat al', ads: 3, mult: 5 },
];
export const REVIVE_OFFER = { id: 'revive', icon: 'heart', name: 'Kaldığın yerden devam et', desc: () => 'Canın %60 dolar ve 4 sn korunursun. Bölüm başına 1 kez.', ads: 1 };

export const FIELD = {
  firstDelay: 20, // bölümün ilk 20 sn'si teklif yok
  gap: [24, 38], // iki teklif arası (sn)
  lowHpGap: 10, // can %35 altındaysa can teklifi için kısa bekleme
  life: 9, // teklifin ekranda kalma süresi (sn)
  repeat: 60, // aynı teklif en erken 60 sn sonra tekrar
};

export function pickFieldOffer(run, recent) {
  const list = FIELD_OFFERS.filter((o) => (!o.when || o.when(run)) && !(run.time - (recent[o.id] ?? -1e9) < FIELD.repeat));
  let total = 0;
  const w = list.map((o) => (total += o.weight ? o.weight(run) : 2));
  const x = Math.random() * total;
  return list[w.findIndex((v) => x < v)] || null;
}
