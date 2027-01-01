# Popeye Hero — elmas ve Reklamsız Kaptan (hazırlık)
Paket: `com.jawk.popeyehero`. Play Billing Library 8.3.0; katalog bağlantısı
yalnız native Gradle sürümünde. Henüz Play ürünleri oluşturulmadı, ödeme
başlatılmaz, canlı abonelik hakkı veya gerçek ödeme doğrulaması yoktur.

| Tekrar satın alınabilir INAPP ürün | Elmas | ABD referans fiyatı |
|---|---:|---:|
| hero_gems_1000 | 1000 | $0.99 |
| hero_gems_2000 | 2200 (+%10) | $1.99 |
| hero_gems_5000 | 6000 (+%20) | $4.99 |
| hero_gems_10000 | 13200 (+%32) | $9.99 |
| hero_gems_20000 | 28800 (+%44) | $19.99 |
| hero_gems_50000 | 80000 (+%60) | $49.99 |

SUBS: `hero_no_ads_monthly`, otomatik yenilemeli `monthly` temel plan,
P1M, $4.99/ay. Gerçek fiyat Play ProductDetails üzerinden, USD referansı
ödeme teklifi değildir. İptal: Google Play abonelik yönetimi.

## Yayından önce zorunlu adımlar
1. Kullanıcı başvuru/ürün fiyatlandırması onayıyla Play Console ürünlerini oluştur,
   bölgesel fiyatları ayarla. Şimdiki web ve native sürüm hiçbir ödeme açmaz.
2. Kalıcı oyuncu hesabı ve güvenli sunucu cüzdanı kur. Yerel kaydın gerçek para
   bakiyesi otorite olmamalı. Mevcut görev elmaslarını ayrı migration ile koru.
3. Hazır, kapalı `launchPurchase` (ProductDetails ve offerToken) yolunu güvenli
   `VerifiedCommerce` adaptörüyle bağla.
   Hazırlanan PurchaseUpdatedListener ve foreground queryPurchasesAsync (INAPP/SUBS) işlemlerini
   backend'e ilet. Tokenları JS, log veya public kaynak koduna koyma.
4. Google Play Developer API ile paket, ürün, durum, kullanıcı eşleşmesi,
   miktar ve benzersiz token doğrula. PENDING ise ödül yok. Doğrulanmış elmas
   kredisi sunucu işleminde tek kez yazılır; ardından consume işlemini yeniden
   denenebilir şekilde tamamla. Tüketilmeyen kahraman ürünü consume edilmez;
   hak sunucuda verildikten sonra acknowledge edilir. Aboneliği doğrula ve acknowledge et; RTDN,
   expiry, iptal, grace period, hold, iade ve iptal sonrası erişimi ele al.
5. Sunucudan doğrulanmış süreyi (geçerli imzalı, süreli offline hak ile) native `verifiedAdFreeUntil()` ile döndür (şimdi 0).
   `checkoutEnabled()` ancak backend hazırken true olmalı; UI lokalize
   fiyatla etkinleştirilir. Başarısız/tekrarlı çağrıda ödeme veya ödül yok.
6. License tester / Play internal test: başarılı, iptal, pending, çift callback,
   restore, ağ kesilmesi, yenileme, süre sonu, iade/iptal ve her reklam yerleşimi.
   Satış/abonelik açıklaması, gizlilik ve veri beyanları doğrulanmadan yayınlama.

## Tarayıcı testi
`?testads=1&testbilling=1` ile yalnız açıkça etiketli test marketi, ayrı yerel
kayıt ve sessionStorage abonelik simülasyonu. Ücretsiz test elmasları normal
kayıt ile birleşmez. Native origin ve native reklam/ödeme köprüsü test satın
almalarını engeller. Normal bağlantıda gerçek para butonları pasif.
Abonelikte ödül eylemleri doğrudan mevcut ödül fonksiyonlarını çağırır;
birikimli reklam adımları bir eylemle tamamlanır, ücretli sandıklar ücretsiz olmaz.
Geçişler reklam SDK'sını çağırmaz. Gerçek abonelik hakkı kontrollü şekilde
backend'den gelecek; test simülasyonu canlı satın alma değildir.

Kaynak: https://developer.android.com/google/play/billing/integrate

## v1.8.21 — Kalıcı kahraman ürünleri
Google Play tek seferlik **tüketilmeyen** ürünler. SKU ve USD referansı:
- `hero.costume.vampire` — Gece Kaptanı, $3.99.
- `hero.costume.inferno` — Alev Amiral, $4.99.
- `hero.costume.astral` — Yıldız Muhafızı, $5.99.

Katalog köprüsü bu SKU'ları güvenli allowlist ile sorgular. Normal web ve mevcut native build'de gerçek satın alma kapalıdır; açık `testbilling=1` yalnız ayrı test kaydında taklit satın alma yapar. Tüketilmeyen ürünler sunucu doğrulamasından sonra tekil kalıcı hak olarak kaydedilip acknowledge edilmeli, consume edilmemelidir. Eski oyun içi kazanılmış kostümleri koru; yeni gerçek satın almaları yerel kayıtla yetkilendirme. Otoritatif sunucu cüzdanı, satın alma geri yükleme, iptal/iade ve hak geri çağırma tamamlanmadan checkout açılmaz. Elmas SKU'ları değişmedi; sunucu grant tablosunu yukarıdaki yeni bonuslarla eş zamanlı güncelle.

Gerçek bölgesel ProductDetails fiyatları tanımlandığında her para biriminde, daha küçük paketlerin aynı veya daha düşük fiyatla hiçbir kombinasyonunun daha büyük paketteki elmas sayısına erişmediğini doğrula. USD referanslarının bu özelliği otomatik test edilmiştir; yerel fiyatları doğrulamadan satış açılmaz.
Ödüllü geçiş ve ödüllü reklam ayrı yerleşimlerdir; ağın reklam süresini garanti etmez, ek yapay süre kısıtı uygulanmaz.
