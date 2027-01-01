# Popeye Hero — elmas ve Reklamsız Kaptan (hazırlık)
Paket: `com.jawk.popeyehero`. Play Billing Library 8.3.0; katalog bağlantısı
yalnız native Gradle sürümünde. Henüz Play ürünleri oluşturulmadı, ödeme
başlatılmaz, canlı abonelik hakkı veya gerçek ödeme doğrulaması yoktur.

| Tekrar satın alınabilir INAPP ürün | Elmas | ABD referans fiyatı |
|---|---:|---:|
| hero_gems_1000 | 1000 | $0.99 |
| hero_gems_2000 | 2000 | $1.99 |
| hero_gems_5000 | 5000 | $4.99 |
| hero_gems_10000 | 10000 | $9.99 |
| hero_gems_20000 | 20000 | $19.99 |
| hero_gems_50000 | 50000 | $49.99 |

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
   miktar ve benzersiz token doğrula. PENDING ise ödül yok. Doğrulanmış INAPP
   kredisi sunucu işleminde tek kez yazılır; ardından consume işlemini yeniden
   denenebilir şekilde tamamla. Aboneliği doğrula ve acknowledge et; RTDN,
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
