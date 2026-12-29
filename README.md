# Popeye Hero

<img src="www/art/app.png" alt="Popeye Hero" width="160">

Türkçe, dikey, tek oyunculu 3B aksiyon oyunu. Popeye ile 6 denizde 30 adayı keşfet. Her adada 5 bölüm var. Üç süreli dalgayı atlatıp kaptanı yenerek bir sonraki bölümü aç.

## v1.1.2 — Sekme ve delme

Mermiler önce sekme haklarını kullanır, son isabetten sonra delme hakları devreye girer. Sekme hedefi uzak veya hareketli olabilir; diğer güçler yönlendirmeyi bozmaz. Bomba ve bumerang da sekebilir.

## v1.1.1 — Seviye dengesi

Bölüm içi seviye atlama XP gereksinimi her seviyede önceki sürümün tam üç katıdır. İlk güç seçimi 5 yerine 15 XP ister. Diğer savaş ve kalıcı gelişim kuralları değişmedi.

## v1.1.0 — Açık Deniz Arenası

Savaş alanı önceki alanın tam 6 katıdır (yarıçap √6 kat). Kamera oyun boyunca sabit ölçekte oyuncuyu takip eder. Kalabalık dalgalar, uzaktaki doğma noktaları, iki kollu silah tutuşu, seri/yan yana/yelpaze atışları ve dört farklı element ile birleşik silah dizilimleri eklendi.

## Oynanış

- Hareket etmek için ekranda sürükle. En yakın düşmana otomatik ateş edilir. Kırmızı çizgiler ve halkalar yaklaşan saldırının alanını gösterir.
- Yeşil kristallerle seviye atla ve 48 güç arasından sunulan üç karttan birini seç. Kartlar bölüm sonunda sıfırlanır.
- Sağ alttaki ıspanak dolunca dokun. Çevrendekileri iterek kısa süreli hasar bağışıklığı ve atış desteği kazanırsın.
- Zaferde kalan cana göre 1–3 yıldız alırsın. %40 ve %75 can eşiklerini geçerek ek yıldızları al. Bölüm başına en yüksek derece saklanır.
- Tersanede altınla 8 özelliği 20’şer kez geliştir, 6 silahtan birini kuşan. Yıldızlar 8 üniforma rengini açar. Görev ödüllerini sandıktan topla.
- Haritada adalar arasında kaydır, günlükte 60 canlıyı incele ve döndür. Bunların 10’u kaptan.
- Klavyede WASD veya oklar, boşluk, P ve kartlar için 1–3 kullanılabilir.

## Çalıştırma

Oyun dosyaları ve bağımlılıklar www içinde yerel olarak bulunur. Python 3 ile kök dizinde aşağıdaki komut yeterli.

```sh
python3 -m http.server 8080 --directory www
```

Tarayıcıda [oyunu aç](http://localhost:8080). WebGL ve ES modülleri gerekir. İlk etkileşim sesi açar. İlerleme aynı cihazın yerel depolama alanına yazılır. Bağlantı, reklam, hesap veya uygulama içi ödeme gerekmez.

## Android

Paket adı `com.jawk.popeyehero`. Android 8+, güncel Android System WebView ve OpenGL ES 3 destekli cihazlar hedeflenir. Android uygulaması yerel dosyaları çevrimdışı yükler ve internet izni istemez.

Linux üzerinde JDK 17 veya üstü, Android SDK platform 35, Build Tools 35.0.0, ImageMagick ve zip kurulu olmalı. ANDROID_HOME değerini SDK dizinine ayarla.

```sh
bash mobile/build.sh
```

Çıktı `dist/PopeyeHero.apk`. Varsayılan olarak yerel test anahtarı kullanılır. Farklı bir anahtarla imzalanan APK mevcut kurulumu güncelleyemez. Uygulama kaldırılırsa ilerleme silinir. Dağıtım anahtarı için betiğin başındaki RELEASE değişkenleri desteklenir. Özel anahtarları depoya ekleme.

## İçerik ve testler

- Three.js r160 ile gerçek zamanlı WebGL. Kafa modeli `www/art/popeye-kafa.glb`, gövde ve pozlar `www/js/hero.js` içinde. Diğer modeller, malzemeler ve düşman hareketleri `creatures.js`, `gear.js` ve `islands.js` içinde kurulur.
- 30 dekor düzeni ve 5 rota formülüyle 150 zemin varyasyonu oluşturulur. Geometri grupları birleştirilir. Atışlar, gölgeler ve efektler toplu çizilir. Harita, savaş ve ana ekran aynı 3B dünyayı paylaşır.
- Yerel stüdyo aracı her arayüz nesnesini ayrı bir 640 × 640 saydam WebP olarak işler. Altılı gruplar için `node tools/studio.cjs 0 1 2 3 4` kullanılır. 5 numaralı grup uygulama simgesidir. Günlük çizimleri 384 × 384 hücrelerle altı ayrı atlasta saklanır.
- Node 22 ile `npm test` model geometrisini, zemin farklılıklarını ve 150 bölümün simülasyonunu sınar. Simülasyon silahları sırayla dener ve altını eğitime ayırır. Gerçek oyuncu süresini veya telefon kare hızını ölçmez.
- Tarayıcı testi için `npm install` sonrası `CHROME=/usr/bin/chromium npm run smoke` çalıştır. Test bölümün ara adımlarını hızlandırır. Menü, kıyafet, günlük, harita, dokunma, duraklatma, kartlar, ödüller ve kayıt yükleme akışını kontrol eder.

[İçerik ve lisanslar](ATTRIBUTIONS.md)
