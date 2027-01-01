# Popeye Hero

<img src="www/art/app.png" alt="Popeye Hero" width="160">

Türkçe, dikey, tek oyunculu 3B aksiyon oyunu. Popeye ile sonsuz deniz seferinde 30 biyomu keşfet. Her biyomda dört normal ada ve bir kaptan adası var. Dalgalardan sağ çıkıp bir sonraki bölümü aç.

## v1.8.21 — Kahramanlar ve ekonomi
- Dört Yöne Ateş eski Yan Ateş kimliği/simgesini korur; her rütbe sağa,
  sola ve arkaya bir ek mermi, ön atış aynı kalır. Pause pasif listesi korunur,
  savaşta ayrı pasif simge şeridi yoktur.
- Bölüm sonu isteğe bağlı tek reklam: ödüllü geçiş 1,5 kat, ödüllü reklam
  3 kat. Bir tamsayı altın ödülü, tek tamamlanan reklam/abonelik hakkı;
  eski 3 reklam 5 kat teklifi kaldırıldı.
- 30 karakterin ekipmansız temel canı, mermi başına saldırısı ve saniyede
  atış oranı gerçek simülasyon verilerinden gösterilir. Altın/reklam/elmas
  ve hazırlık aşamasındaki üç kalıcı ödeme ürünü; mevcut sahiplikler korunur.
  Gece Kaptanı %8 can emişi, saniyede %9 can sınırı ve düşük canda %22
  hasar avantajı. Yeni fiyatlara göre koleksiyon sıralaması; aynı karakter ID ve rig.
- Altı elmas paketi: 1000, 2200, 6000, 13200, 28800, 80000;
  sırasıyla %0/10/20/32/44/60 bonus. Ürün SKU'ları korunur.
- İki saydam ImageGen referans setinden 17 gerçek ayrı portre:
  15 yeni kostüm + Liman Muhafızı ve Derin Denizci. İki yeni açık yüzlü
  başlık ve kostüm detayları, 15 yeni kostümde referansa göre özgün
  giysi/başlık/aksesuar revizyonları; aynı anatomi ve kontrol iskeleti.
- Normal ödemeler kapalı, [PLAY-BILLING.md](PLAY-BILLING.md) güvenli bağlantı
  şartları. Ayrı testbilling önizlemesi gerçek ödeme veya sahiplik değildir.

## v1.8.20 — Darbe hissi ve saldırı okunabilirliği
- Gerçek temas noktasında element renkli yönlü 3B kıvılcımlar, vücut-local
  flinch ve güçlü/zırhlı/normal vuruşa ayrı ses. DoT hasarı görsel/ses yığınını
  büyütmez. Mevcut 3B mermi ve silah modelleri korunur.
- Ağır ve kritik isabette küçük, kütleye bağlı 0,22–0,36 birim geri itiş;
  tank/elit direnci, kaptan/zırh/atılma/uyarı ve arena sınırı korunur.
  Bir hedefin aynı anda aldığı çoklu isabetler itişi biriktirmez.
- Çapa/bumerang/elementli mermi için kısa gerçek yönlü izler; enerji
  odası ateş ederken parlar. Bütün kamera sarsıntıları ve 25–42 ms
  duraklamalar tek 450 ms kapısından geçer; hareket azaltma bunları kapatır.
  Kaptan yenilgisinin mevcut sinematik düşüşü ve kan içermeyen kırıntıları
  korunur. Sürekli radial blur, genel ağır çekim ve gerçek kırılma fiziği yok.
- 36 temas efektli sabit havuz, dört kalite kademesi, aynı hitbox/hasar/ödül
  sözleşmesi; eski kayıtlar uyumlu. [Saldırı tasarımı kontrol listesi](ATTACK-DESIGN.md)
  yalnız saldırı tasarımında okunur.

## v1.8.19 — Sonsuz görevler ve Elmas Marketi
- 16 görev dizisi; öldürme/yıldız/zafer/dalga/seviye gibi tekrar edilebilir hedefler
  büyümeye devam eder. Aktif yetenek açma ve geliştirme ayrı görevlerdir.
  Eski talep edilmiş görevler taşınır; her 10. görev ödülü 5 veya 10 elmas,
  diğer basamaklar ölçekli altın verir. Sonlu koleksiyonlar dürüstçe tamamlanır.
- Elmas sandığı fiyatları %80 artar (144 / 396 / 900); nadirlik oranları değişmez.
- Elmas Marketi 6 paket, $4.99/ay Reklamsız Kaptan. Normal linkte gerçek ödeme kapalı;
  ayrı `testbilling=1` önizlemesi, tüm ödül yollarında reklamsız doğrudan kazanım.
  Native Play katalog köprüsü ve güvenli satış bağlantısı için [PLAY-BILLING.md](PLAY-BILLING.md).
- Ekonomi hipotezi: 10 görevde 5/10 elmas, erken 144 elmas sandığı uzun vadeli
  bir hedef; ücretsiz altın/hediye sandıkları ve normal oynanış değişmez.
  İlk 10/20/50 görev tamamlama süreleri, elmas kaynak/gideri, terk oranı ve
  D1/D7 retention gerçek oyuncu verisi geldiğinde ölçülecek.

## v1.8.18 — Sandık nadirlik renkleri ve akıcı market kaydırma

- Üç açılış şeridindeki her tılsımın beyaz, mavi, mor, sarı veya turuncu tam renk dolgusu ve okunabilir nadirlik adı vardır; son ödül tam işaretçinin altında durur. Şeritlerin iki yanında dekoratif kartlar kalır; kayıtlı adaylar ve oranlar değişmez.
- Sandık marketi, aktif yetenek marketinin kaydırma hareketi ve momentumu ile çalışır; mobil sürükleme ile yanlış açılış/reklam çağrısı yapılmaz. Kaydırma konumu ve alışveriş doğrulaması korunur.
- Test: `CHROME=/path/to/chromium node tools/chest-scroll-browser.cjs`; mevcut sandık satın alma/kayıt ve reklam testleri.

## v1.8.17 — Savaş hissi, ganimet döngüsü ve 30 kostüm

- İlk yetenek seçimi için gerekli XP normal adada 15 → 9, kaptan adasında 10 → 6; sonraki eşikler korunur. Gerçek öldürme zincirleri 4,5 saniyelik pencereyle kombo oluşturur. Dört ayrı ganimet hedefi toplam en çok 43 ek altın ve kademeli XP verir; dalga atlatma da XP kazandırır. Ödüller tekrar yüklenince yeniden verilmez. Uzak kristaller kendiliğinden çekilmez.
- Dalgaların başlangıç, dinlenme ve yoğunlaşma ritmi değişkendir; 3 dalga, süre ve gerçek düşman kotaları ile önceki kaptan canı/hızı/hasarı korunur. Son düşman ve bölünen yavru kalmadan zafer olmaz.
- Kritik vuruş, kombo, hasar, yükseltme, ganimet için güçlendirilmiş ses/partikül/animasyonlar, 22–32 ms sınırlı darbe duraklaması, isteğe bağlı titreşim, ayrı kombo ve hedef çubuğu. Tek dokunuşta yeniden deneme (1 enerji) geçiş reklamı beklemez; gönüllü canlanma ve diğer reklam seçenekleri korunur. Kişisel bölüm rekoru ve sonraki kaptan ganimeti gösterilir.
- Sürükleme kontrolü 3 piksel ölü bölge ve 28 piksel kademeli tam hızla daha erken tepki verir. Dokunmatik yakalama, klavye, aktifte bağımsız ikinci parmak, O tam ekran ve kayıtlı sefer seçenekleri korunur.
- Koleksiyon 15 → 30 gerçek 3B kostüm: keşif, çöl, saatçi, şövalye, samuray, büyücü, mercan, şerif, oduncu, soytarı, kuzey ışıkları, firavun, demirci, yıldız muhafızı, sirk kaptanı. Her birinin kendine ait silah/başlangıç özellikleri ve omuz/başlık/kıyafet geometrisi vardır. Üç yeni gönüllü reklamlı kostümün sayaçları birbirinden bağımsız, diğer 12 altınla açılır.
- Eski altı ekipman yeri bire bir Broş, Yüzük, Bileklik, Kolye, Madalyon, Tılsım türlerine taşınır. 16 set × 6 = 96 ayrı saydam görsel. UID, rütbe, kalite, takılı durum, set etkileri ve bekleyen sandık seçenekleri korunur; eski kayıtların hasar/can/zırh/hız/mıknatıs/kritik bonusları aynı kalır.
- 15 kostüm konsepti 3 görselden modellendi; koleksiyon portreleri canlı oyun 3B modellerinden, 96 aksesuar simgesi 4 özgün ImageGen sayfasından üretildi. Var olan sahne, karakter gövdesi, ortam, efekt kalite kademeleri ve diğer 15 kostüm değiştirilmedi.
- Testler: npm test; node tools/core-loop.mjs; CHROME=/path/to/chromium node tools/core-loop-browser.cjs. Web önizleme native reklam, fiziksel telefon FPS veya titreşim motoru testi değildir.

## v1.8.16 — Daha güçlü kaptanlar, kayıttan başlangıç seçimi

- 33 kaptanın yürüyüşü ve normal hareketi 1,5×; saldırıya hazırlık, saldırılar arası bekleme, atılma, sıçrama, yuvarlanma, mermi uçuşu ve gökten düşen/işaretli alan saldırısı 2× hızlı. Mermi ömrü aynı menzili koruyacak şekilde ayarlanır; hızlı kaptan mermisi için süpürme çarpışması. Yeni kaptanların canı 1,25×, saldırı hasarı 1,30×. Normal düşmanlar, boss animasyonları ve saldırı desenleri korunur.
- Devam edilen bir kayıt varsa ana menü ve haritada “Devam et” (ücretsiz, tam kayıt) veya “Baştan başla” (yeni deneme, 1 enerji) seçimi sunulur. Mola menüsü de yeniden başlatabilir. Yalnız geçici bölüm ilerlemesi sıfırlanır; kalıcı hesap/ekipman/para korunur. Enerji yetersizken veya kayıt yazılamadığında eski deneme silinmez.
- Test: node tools/boss-balance.mjs (600 kaptan saldırı örneği); CHROME=/path/to/chromium node tools/restart-browser.cjs (gerçek tarayıcı akışı, ekran boyutu WIDTH/HEIGHT ile ayarlanabilir).

## v1.8.15 — Bütün oyun performans turu

- Harita: aynı orijinal 3B modelleri ve bağımsız animasyonlarını geometrilerine göre GPU instance gruplarında birleştirir. Köz Tapınağı 85 → 47 çizim çağrısı, aynı 161.761 üçgen. 30 harita toplamında statik geometri ve tekrarlanan model vertex depolaması 3.704.354 → 1.276.987; üçgen toplamı değişmedi (3.137.476).
- Sahne geçişleri: iki harita ve iki kara sahnesi sınırıyla LRU; aynı haritaya dönüşte modeller yeniden oluşturulmaz. Dışarıda kalan sahnenin sahip olduğu GPU kaynakları boşaltılır. Harita tıklama bölgeleri yalnız kamera/ekran değiştiğinde CSS'e yeniden yazılır.
- Savaş: geniş faz uzamsal hücre indeksi ve güvenli süpürme sınırları, gerçek çarpışma geometrisi, temas sırası, delme/sekme/iz sürme ve itme sonrası yeni hücre indekslemesi korunur. 100 yoğun senaryo (112 düşman, 720 mermi, 20 tarama) medyanı 18,74 → 5,52 ms. Aynı 100 farklı deterministik savaşta önceki sürümle olaylar, hasarlar, ganimet ve kayıtlar birebir eşleşti.
- GPU tamponlarına yalnız kullanılan instance aralığı gönderilir. Boş efekt grupları çizilmez; görünmeyen silahların malzeme/ölçek güncellemeleri atlanır. İndeksli statik birleştirme ve kısmi dinamik boyun/el tamponu güncellemesi. Mermi tipi başına esnek, gerektiğinde büyüyen tamponlar; dört kostümlük sınırlı önbellek, HUD ve pencere boyutu değişiklikleri için gereksiz DOM/hesap işi azaltıldı.
- Testler: npm test; node tools/perf-parity.mjs (önceki Git commit'i erişilebilir olmalı); node tools/perf-cpu.mjs; CHROME=/path/to/chromium node tools/perf-browser.cjs; CHROME=/path/to/chromium node tools/perf-transitions.cjs.
- 2048×1080 Chromium yazılımsal WebGL örnek ölçümü: boşta harita CPU sunumu 3,6 → 0,9 ms; önbellekli haritaya dönüş 474,6 → 5,5 ms; yoğun savaş çizim hazırlığı 8,9 → 5,0 ms. Bunlar fiziksel cihaz FPS veya GPU zamanlaması değildir; ilk soğuk sahne yüklemesi ayrıca değişkendir. Grafik kademeleri, geometri ve oyun kuralları düşürülmedi. Denetimde tekrardan bulunan çift merkez-çevirme CSS kuralı giderildi; beceri tuşu basılınca konumu değişmez.

## v1.8.14 — Tersane Hazineleri

- On iki yeni özgün 512×512 alfa WebP sandık; iki sayfada altışar profesyonel ImageGen görselinden kesildi. Dört bölüm: Kaptanın hediyeleri (2), Altın sandıkları (4), Elmas hazineleri (3), Reklam ödülleri (3). Orijinal iki şeffaf PNG sayfa ayrıca teslim edildi.
- Altın: 900 / 1.800 / 4.500 / 10.500. Elmas: 80 / 220 / 500. Fiyatlar düğmede açık, satın almadan önce gerçek maliyet, mevcut/kalan bakiye, olasılıklar ve iptal sunulur.
- Elmas cüzdanı sıfırdan başlar; harcama yolu hazır, kazanım, otomatik hediye, gerçek para ve IAP entegrasyonu yoktur. Mevcut kayıtlar bakiye ve açılmış sandıklarını korur.
- Her sandığın kendi olasılık tablosu; Mor+ garantisi yalnız ilk seçeneğin olasılığını değiştirir. Mükerrer tılsımlar aynı rütbede yeniden seçilir, nadirlik yeniden çekilmez.
- 1/3/6 gönüllü ödüllü reklam sandıkları; her birinin tamamlanan reklam sayacı ve hazır sandık hakkı ayrı kaydedilir. Reklam iptali ödül vermez; ilerleme ve eski üçlü sandık hakları korunur. Reklamlar arasında yapay bekleme yok.
- Açılışta üç sıra tılsım görseli dönerek gerçek, önceden kaydedilmiş sonucu sırayla gösterir. Animasyon atlanabilir; yeniden yükleme sonucu değiştirmez veya ikinci ücret düşmez. Azaltılmış hareket tercihinde doğrudan sonuç açılır.
- Native reklam ve gerçek ödeme test edilmedi. Web önizleme test reklamları açıkça TEST olarak belirtilir.

## v1.8.13 — Hero merkezi, ayrı Tersane ve güç rehberi

- Ana ekranda altı tılsım yuvası; Hero merkezinde gerçek 3B kuşanılmış kahraman, atk/can, envanter, set bonusları, kostüm seçimi ve aktif yetenek/tuş düzeni. Tersane yalnız sandık, kostüm ve aktif yetenek satın alma/geliştirme işlemlerini barındırır; satın alınan beceri veya kostüm kendiliğinden kuşanılmaz.
- 50 güncel pasif kart, gerçek ikonları, rütbe açıklamaları, nadirlikler ve beşli teklif olasılıkları ile oyun içi Pasifler sayfasında. Normal oranlar 100.000 gerçek seçim simülasyonundan, efsane oranları gerçek marjinalden gelir. Sekme, İz Sürücü, Ardışık Yaylım ve Yan Yana Atış efsane; Yan Ateş ve Fırtına nadir; element mermileri, Girdap, Alev İzi ve Zincir Tepkisi ender; Arka Atış klasik. Efsanelerin bağımsız kaçırma sayaçları korunur.
- Tüm 26 aktif yetenek altın fiyatları her rütbede 2×. Her kalp azami canın %10'unu verir; eski kayıt kalpleri ve birleştirilmiş düşüşler de desteklenir.
- 47 uzak atan tür/kaptan için kendi 3B modelinin gerçek malzeme paletinden organik mermi: diken, kaktüs parçası, kabarcık, inci, salyangoz kabuğu, zehir, tüy, buz, köz, kristal, tohum, çark ve farklı şekiller. Kaptan renk döngüsü mermilerine de yansır. Mermi hızı, hasarı ve isabet yarıçapı korunur. Eski kayıtlar güvenli yedek görsel kullanır.
- İsteğe bağlı ödüllü reklamlar arasında oyun kaynaklı 90 saniye bekleme ve bölüm başına kart reklam kotası kaldırıldı. Üç tamamlanan reklamla tekrar tekrar sandık alınır; tamamlanmamış ilerleme gün değişiminde korunur. Aynı reklamın iki kere ödül vermesi önlenir; zorunlu normal geçiş reklamlarının doğal aralıkları korunur. Gerçek cihaz reklam sunumu henüz doğrulanmadı.

## v1.8.12 — Takla, döner çapalar ve serbest tuş yerleşimi

- Denizci Taklası başlangıçta 2,8 yerine 5,6 metre yuvarlanır; beş rütbenin artışı ve dokunulmazlığı korunur.
- Döner Çapa ilk rütbede karşılıklı iki adet, devamında birer ek çapa verir; model yönü 180° çevrilmiştir. Eski seferlerde mevcut çapa rütbesi korunur.
- İz Sürücü, ön/arka/yan/çapraz ve çember atışlarını seçilen hedefe yönlendirir; hızlı eğri dönüşler, iki elin bağımsız kilitleri ve ikinci rütbenin tek transfer hakkı korunur.
- Yetenek düzenleme alanı güvenli ekran genişliğine uzanır; sürükleme başlanan parmak temasını korur, kenarlarda fiziksel boyuta göre sınırlanır, birleştirme yalnız bırakıldığında gerçekleşir. Market kaydırma ve ekran altı gerçek HUD konumu aynıdır.

## v1.8.11 — Kesintisiz boyun ve yaka

- İçe aktarılan kafanın kendi boyun dokusu korunur; üst üste binen ikinci deri geometrisi kaldırıldı.
- Klasik ve akrobat kostümlerinin V yakası açılarak gerçek boyun modeli göğse sıkıca uzatıldı; baş dönerken yakanın içindeki birleşim gövdeye bağlı kalır. Kapalı yakaların ensesindeki alt kenar kumaşın altında kalır.
- Üst yüz geometrisi, aksesuarlar, kıyafetler ve animasyonlar korunur. Tüm 15 kostüm için sekiz yönlü animasyon/rig testleri ve yakın planlar kontrol edildi.

## v1.8.10 — Doğrudan uzak saldırılar

- Normal tükürük ve seri/yelpaze atışı yapan düşmanlar menzile girdiğinde hedef çizgisi çizmeden güncel konuma ateş eder. Normal atış aralığı korunur; yürüyüş ve yana kaçma devam eder.
- Normal kaptan yelpaze, çark ve spiral mermileri de doğrudan çıkar. Hızlı ışın, ani hücum, patlama, meteor, iniş ve hasarlı alanlar kaçılabilir uyarılarını korur. Hasarsız yana kaçış artık kırmızı tehlike işareti çizmez.
- Eski kayıtların sıradan atış hazırlığı yeni kural ile doğrudan tamamlanır. Mermi hızları, hasarlar, adetler ve düşman sayısı korunur.

## v1.8.9 — İz Sürücü ve uyarlanan dalga temposu

- 1. rütbe ilk hedefi izler; hedef ölürse son yönde düz devam eder. 2. rütbe hedef öldüğünde mermi başına en fazla bir kez, ilerleme yönündeki yakın canlı hedefe yönelir. Gerçek isabetle öldürme ve havada hedef kaybı desteklenir.
- Hızlı temizlemede boş kalan arena yeni düşmanları en fazla 2,5 kat hızlı çağırır; kalabalık arttıkça olağan tempoya döner. Planlanan düşman kotası ve barın gerçek temizleme oranı korunur.
- 30 ada artık çevre aileleri dönüşümlü olacak şekilde dizilir: 1–5 sahil, 6–10 orman, 11–15 çöl, 16–20 kar, 21–25 volkan, 26–30 gökyüzü. Harita ve düşman havuzu aynı rotayı izler; eski yarım kalmış bölümler kendi ortamı ile kayıpsız devam eder. Volkan zemini koyu bazalt ve ince kor damarlarına kavuştu. Haritadaki eksik 24 ada küçük resmi doğrudan kendi 3B sahnesinden oluşturuldu.
- Kart ve duraklatma açıklaması seçilen/sahip olunan rütbeye göre değişir. Sekme/delme, çift el, mevcut mermi özellikleri, kayıt ve kart çıkma oranları korunur.

## v1.8.8 — Çift Silah, bağımsız hedefler

- İki el ayrı canlı ve ulaşılabilir düşmanlara yönelir; yakın alanda tek hedef kalırsa iki el de onu vurur. Kaptan önceliği korunur, saklanan ve ölü hedefler seçilmez.
- Her elin namlu yönü, atış çıkış noktası ve güdümlü kilidi bağımsızdır. Gövde iki hedefin ortasına döner; yelpaze ve paralel atışlar ayrı ayrı çalışır. Seri atışlarda hedefler yeniden değerlendirilir, havadaki güdüm kilidi önceki kuralı korur.
- Hasar, ateş hızı, mermi sayıları, nadirlik, sekme/delme, elementler ve kayıtlar korunur.
- `node tools/dual-targets.mjs`: iki ayrı isabet, tek hedef, menzil/gizli/ölü hedef, seri atış, birleşik kartlar, kayıt ve gerçek 3B kol yönleri.

## v1.8.7 — Gerçek hacimli 3B mermiler

- Gönderilen 40 konsept yalnız model referansıdır; önceki 2B mermi atlası, ilgili billboard kodu ve web varlığı kaldırıldı. Oynanışta mermi için resim/atlas kullanılmaz.
- Lacivert-altın klasik mermi, ince seri enerji atışı, bakır saçma, kıvrımlı su iğnesi (eski balık görünümü), keskin buz prizması, alev, zehir, şimşek bobini, gölge/magma ve kırmızı/mor/turuncu rakip mermileri gerçek hacimli renkli geometri. Belirgin sivri uç, ayrı kuyruk ve metalik/fasetli malzeme. Bomba, kaya, çapa ve bumerang da gerçek 3B.
- 15 element birleşiminin tamamında birlikte görünen renkli 3B yüzeyler; bomba, kaya ve bumerangda da birleşim korunur. Mütevazı noktasal izler, büyük huni/tüp efektleri yok. Tek paylaşılan malzeme, gerektikçe oluşturulan GPU instanced gruplar; mermilerde raster texture yok.
- Hasar, mermi hızları, düşman dengesi, hedef kilidi, sekme ve delme, enerji, önceki kayıtlar ve kart sistemi değiştirilmedi.
- `node tools/projectile-models.mjs`: 91 geometri anahtarı (87 benzersiz model/renk imzası), 15 element kombinasyonu, sekiz yön, 720 instanced mermi kapasitesi.

## v1.8.6 — Hareket, savaş ve kart dengesi

- Her düşmanın kendi yaşına göre her 30 saniyede +1 yüzde puan hız, tür/model hız farkı, patlayıcıların yaklaşık 3 kat koşu hızı, hücumcuların 2 kat tetikleme menzili. Ağır muhafızların canı artırıldı; normal türlere göre sıçrama, yuvarlanma, kısa kaybolma, zırh ve yana kaçış.
- 33 kaptanın önceki canı tam 2 kat, atış/alan/temas hasarı yaklaşık %20 yüksek. 25 saldırı çeşidi ve farklı saldırı dizileri; hareketli menzil değişimi, sıçrama, yuvarlanma, kaybolma, meteor ve çember saldırıları. Gökten iniş ve hedef göstergeleri gerçek sahnede çizilir.
- 30 yeni üretilmiş saydam mermi konsepti, tek instanced atlas ile yönlü kartoon 3B görünüm; elementlerin 15 birleşiminden artı üçlü özgün heykeller ve fiziksel bomba/çapa/balık korunur. Kocaman huni izleri kaldırıldı. Mevcut çarpışma yarıçapları korunur.
- Beş seçim kartı; ücretsiz 1, gönüllü tamamlanan ödüllü geçişle 2 ayrı seçim, normal ödüllü reklamla tüm gösterilenler (mevcut bölüm başına bir limit); iptal mevcut kartları korur. Efsanevi kartlar Çift Silah, Amiral Silahı, Zincir Tepkisi; bağımsız 1,2–33,2% pity korunur. Arka atış klasik, Fırtına/yan atış ender; yelpaze 3–11, paralel 2–5, artan arka/yan/ardışık, yeni çapraz ve hilal. Sekme 9 rütbe/10 hedef, her merminin ayrı geçmişi ve delme son sekmeden sonra. Toplanan XP tam 2 kat, eşik ve boss 1,5× oranı aynı.
- Pasif Gelgit ve Gelgit tılsım/sınıfı yalnız gerçek mermi isabetinde hedef merkezinde tetiklenir; önceki hasar/yarıçap/bekleme süreleri korunur. Duraklatmada kart simgesine dokunup rütbe ve detayları aç/kapat.
- Normal dalga sonu / 21 sn otomatik çekim kaldırıldı. Aynı bölgede 12 sn bekleyen kristaller 2 saniyede bir komşularla birleşebilir; tam XP korunur, 5/10/50 değerlerinde boyut/renk ayrılır. Boss geçişleri ve etkin mıknatıs korunur.
- Haritaya dönüşte gemi son tamamlanmış adanın iskelesinden ilerler. 8 yönlü yürüyüş gerçek hareket vektörü ve adım temposuyla, GPU diz/bilek hareketleriyle. Tılsımlar, enerji, kayıt, O tam ekranı ve mevcut kostümler korunur. Önceki tarayıcı sürümleri ile ortak yerel kayıt kullanıldığından eski sekmeler kapatılmalıdır.
- Kabul: `node tools/combat-refresh.mjs`, `node tools/combat-refresh-browser.cjs`. Canlı native reklam ve gerçek cihaz FPS ayrıca test gerektirir.

## v1.8.5 — Yönlü yürüyüş, 96 tılsım, enerji ve sefer kaydı

- Karakterin nişanı ve hareket vektörü ayrıdır: ileri, geri, yan ve çapraz yürüyüşü kalça/ayak animasyonunda ayırır; onaylanmış 15 kostüm ve şapkaları değişmez.
- 8 yeni altı parçalı set (Buzul, Volkan, Zümrüt, Güneş, Ay Işığı, Mühendis, Mercan, Hayalet), 48 yeni alpha WebP ikon, toplam 96 benzersiz eşya ve 16 set. 5 nadirlik, mevcut 3/6 parça bonusları, kayıtlar, fiyatlar ve sandık hakları korunur. Yeni parçalar mevcut havuzun tamamından çekilir.
- 5 enerji, yeni denemeye girişte 1; gerçek kaptan ölümü 5/5. 20 dakikada ücretsiz +1 (reklam/no-fill çevrimdışı engel oluşturmaz). İsteğe bağlı tamamlanan ödüllü geçiş +1, normal ödüllü reklam 5/5, aynı mevcut frekans kapısı. Reklam süresi garanti edilmez.
- Profil ve sefer aynı yerel kayıt işleminde saklanır: her saniye, kart/aktif yetenek/ödül seçimi, duraklatma ve uygulama arka planı. HP, XP, kartlar, altın, dalga, tüm düşmanlar, mermiler ve hedef kimlikleri, aktif yetenek/soğuma, bekleyen dalgalar, teklif sayacı muhafaza edilir. Ani süreç sonlanmasında son başarılı kayıt (en çok yaklaşık 1 saniye aktif simülasyon gerisi); devam ederken enerji harcanmaz. Oyuncu kaydedip limana dönebilir veya denemeyi açıkça silebilir. Zafer/yenilgi işlemi sefer kaydını tek profil yazımında kaldırır. Tarayıcı depolama temizlenirse yerel kayıt da silinir.
- Testler: `node tools/energy-checkpoint.mjs`, `node tools/hero-rig.mjs`, `CHROME=... node tools/energy-browser.cjs`.

## v1.8.4 — Kostüm şapkalarının oturuşu

- Yeni 15 karakterin mevcut GLB kafası, vücutları, silahları, kostümleri ve animasyonları korunur. Açık şapkalar sınıfa göre daha doğal boyutta, arkaya açılı ve alın çizgisinden yukarı oturur; iç kenar kapalıdır. Kışlık şapkanın ön kürkü kaşları örtmez. Tam yüz kasklarının oturuşu ve tasarımı değişmez.
- Oynanış, fiyat, kayıt ve ödül sistemi değişmez.

## v1.8.3 — Gerçek düşman temizliği

- Her zamanlı dalganın kesin ana düşman kotası önceden belirlenir. Saha doluysa doğumlar sırada bekler; zaman dolunca kalanlar çıkmaya devam eder. Son düşman ölmeden ve sırada bekleyen doğumlar bitmeden normal bölüm kazanılmaz. Kaptan yenilince çağırdığı canlı düşmanlar da temizlenmelidir. Bölünen düşmanların yavruları eksiksiz sayılır.
- Alttaki çubuk gerçek düşman temizleme ilerlemesini gösterir; düşman sayısı yazmaz. Kaptan portresi ve ayrı dalga süresi korunur.

## v1.8.2 — İki kat dalga süresi ve savaş ilerlemesi

- Üç zamanlı dalganın her biri eski sürenin tam iki katı. Kaptan dövüşü ve normal son düşman temizliği değişmez. Alttaki ince çizgi üç dalganın toplam ilerlemesini, dalga sonu işaretlerini ve kaptan adasındaki gerçek kaptan portresini gösterir.
- Kesirli can emişleri pozitif gerçek miktarla gösterilir, hızlı iyileşmeler tek sayıda birleşir (artık +0 yok). Can miktarı ve savaş dengesi değişmez.
- İz Sürücü yalnız ilk hedefi izler; ölünce son yönde düz gider, gerçek çarpışma sonrası sekme ayrı çalışır.
- Her uygun efsanevi kartın üç kartlık seçim başına gerçek olasılığı %1,2 → %2,2 → %3,2 → %5,2 → %9,2 → %17,2 → %33,2. Ekrana gelen yalnız kendi sayacını sıfırlar. Olağan kartlar mevcut ağırlık sistemini korur. Havuzda yeterli olağan/saldırı kartı kalmadığı istisnada efsanevi kart zorunlu eklenebilir; arayüz bunu belirtir.

## v1.8.1 — Tersane ve tuş yerleşimi

- Aktif yetenek marketi geniş ekranda iki düzgün panel, dar ekranda üst-alt düzen. Seçili yetenek, geliştirme ve yerleşim tuşları tam genişlikte.
- Gerçek savaş yerleşimi ve editör alanı 3,06 kat büyütüldü. Eski kayıtlardaki ekran konumları ve tuş boyutları korunur.

## v1.8.0 — Tılsımlar, sandıklar ve kaptan koleksiyonu

- Altı görünmez tılsım yuvası: baş, gövde, sağ/sol kol ve sağ/sol ayak. 8 farklı set × 6 parça = 48 eşya. 3 parçayla set etkisi, 6 parçayla 2,1 kat etki; iki ayrı 3+3 seti geçerlidir. Gerçek savaş istatistikleri, sınırlandırılmış hasar/iyileşme, karşılaştırma, kuşanma/çıkarma, koleksiyon ve beş rütbeli dövme. Önceki kalıcı eğitim yatırımları aynen saklanır.
- Nadirlikler: beyaz %50, mavi %30, mor %12, sarı %6, turuncu %2. Her sandıkta üç farklı parça; birini ücretsiz seç. İsteğe bağlı bir normal ödüllü reklamla üçü, bir ödüllü geçişle yalnız bir kez karıştırma. 7 sandıkta mor+ gelmezse sıradaki sandığın ilk seçeneği garantili mor+. Günlük ücretsiz, ilk zafer/kaptan zaferi ve 900 altınlık sandık; üç ayrı isteğe bağlı tamamlanan normal ödüllü reklamla ek günlük sandık. Açılmış seçenekler ve reklam ilerlemesi saklanır. Gün UTC temelinde değişir. Ortak 90 sn reklam bekleme süresi, iptal/başarısızlıkta ödül yok.
- 15 kaptan: altı yeni gerçek 3B kostüm ve farklı silah/özellikler — Öfkeli (can düştükçe hasar), Vampir (can çalma), Zırhlı (yüksek can/zırh, yavaşlık), Hazineci (ganimet, XP ve menzil), Akrobat (hız ve kaçış), Gelgit (düzenli su darbesi). 26 aktif yetenek: yeni kanca, kabarcık tuzağı, çapa depremi, top tareti, geri dönen saldırı ve hayalet müttefik. Her biri beş rütbeli ve ayrı oyun içi etkiye sahip.
- AdMob Android uygulaması `ca-app-pub-7983529419004158~6500007192`: geçiş `/3488353556`, normal ödüllü `/6170357211`, ödüllü geçiş `/1165442543`. UMP izinleri ve tek seferlik ödül geri çağrısı; debug derlemeleri [Google demo ID](https://developers.google.com/admob/android/test-ads) kullanır. Sıradan geçiş reklamı ödül vermez. Tarayıcıda yalnız `?testads=1` açık simülasyon; gerçek reklam dolumu cihazda ayrıca doğrulanmalıdır.

## v1.7.0 — Sonsuz deniz seferleri

- Her biyomda gerçek 3B haritada birbirinden ayrı dört kıyı adası (sırasıyla 3, 4, 5, 6 yerli düşman türü) ve çok daha büyük bir kaptan adası bulunur. Kaptan adasının altı yerli destek türü, tehlikeli 3 dalga ve kaptanla özel karşılaşması vardır. Dört normal bölümde kaptan çıkmaz. Gemi yalnız açılmış hedefe açık deniz rotasında yelken açar; rota bitince adaya çıkılır.
- 30 özgün biyom, deniz tabanı ve sahne modelleri; 30 kaptan rotasyonu, 33 farklı kaptan modeli (üç eski kaptan sonraki seferlerde alternatif), 88 düşman modeli. 13 yeni özgün 3B figür doğrudan aynı modellerden render edilmiş saydam portrelere sahip. 150. bölümden sonra harita başa sarıp artan güçte devam eder; önceki ilerleme korunur.
- Hafif uzaktan tükürme uyarısız, ağır üçlü/yaylım saldırısı kırmızı uyarılı; sürpriz hücumlar ve yaklaşınca 0,5 saniye bekleyip patlayan düşmanlar. Kaptan gelince normal düşman ve saldırıları temizlenir, adı/portresiyle 2,35 saniyelik giriş, özgün 26 saniye döngü müziği ve giriş sesi; yalnız özel çağırma desenleri yardımcı üretir. Kaptan XP eşiği 1,5 kat kolaydır. Yenilgisi 1,7 saniyelik animasyonun ardından ganimet, skor ve varsa yeni tuş ödülü gösterir.
- Başlangıçta bir aktif tuş; 5/10/15/20/25. kaptanları geçtikçe +1 kalıcı tuş; üç isteğe bağlı tamamlanan ödüllü reklam ile bir ek tuş, en fazla yedi. Eski fazla takılı yetenekler sahiplik ve konumlarıyla yedekte saklanır. Tam ekran tuş editörü gerçek HUD ile aynı konumdadır; kilitli hayalet tuşlar, 50–200% boyut değişimi, bağımsız taşıma, ikili manyetik bağlantı, 1–7 kısayolu. L kodu yalnız test erişimi.
- Ödüllü reklamın her biri için açık seçim gerekir; iptal/başarısız gösterim ödül kazandırmaz. Gösterilmiş reklam kapanınca kalıcı 90 saniye ortak ara başlar. Üç reklamlık kalıcı tuş ilerlemesi ayrı ayrı saklanır; sıradaki reklam otomatik açılmaz. Normal tarayıcıda reklam ve ödül yok; `?testads=1` yalnız açık, tamamlanabilir/iptal edilebilir test simülasyonu.
- Her üç kartlık seçimde uygun saldırı kartı varsa en az biri gösterilir. Tekrar etmeyen her uygun kartın bireysel ağırlığı 10→11→12→14→18→26 benzeri sınırlandırılmış biçimde yükselir; kart görünür görünmez sayaç sıfırlanır. Kilitli/dolu kartlar sayaç biriktirmez.
- Low–Ultra kademeleri, önceki yetenekler, ad/mağaza altyapısı ve O tam ekranı korundu.

## v1.6.0 — Aktif tuşlar, grafik kademeleri ve savaş efektleri

- Fare basışında tuş merkez konumu artık değişmez; aktif yetenek tuşları basıldığı anda bir kez çalışır ve joystick hareketi başlatmaz. Ayrı parmakla hareket devam eder; önceki 1–5 ve O kısayolları korunur.
- Ayarlarda Low, Medium, High ve Ultra: eski görünüm Low tabanıdır. Medium/High/Ultra gölge katmanlarını, ışık rigini, kum/zemin mikrodokusunu ve su parıltısını, çözünürlük bütçesini ve efekt ayrıntısını aşamalı artırır. Yalnız Tamam'a basıldığında kaydedilir; 15 küçük adımda gölge → ışık → çözünürlük → efektler uygulanır. Geçiş görünür durum çubuğuyla ve bir defada en çok bir değişiklikle ilerler. GPU'ya göre cihazın piksel sınırı uygulanır.
- Düşman mermileri belirgin kırmızı/turuncu çerçeve, parlak çekirdek ve yönlü kuyruk; oyuncu elementleri, 20 aktif yetenek, dalga, sıçrama, vuruş, patlama, durum hasarı, düşman saldırı uyarıları ve ganimet için katmanlı 3B efektler. Efektler sabit GPU örnek havuzlarındadır, yeni Mesh her parçacıkta yaratılmaz. Ultra'nın daha zengin ayrıntıları oynanış/hasar/çarpışma değerlerini değiştirmez.

## v1.5.0 — Çoklu reklam sistemi (AdMob)

- Tek ortak sistem `www/js/ads.js`: kimlikler `AD_CONFIG`, teklifler tek tablolarda (`FIELD_OFFERS`, `DRAFT_OFFERS`, `RESULT_OFFERS`, `REVIVE_OFFER`). Yeni teklif = yeni satır. Ödüller yalnız reklam sonunda ödül olayı gelince verilir; tüm teklifler isteğe bağlıdır.
- Oyun sırasında sağdan/soldan kayan dokunulabilir teklifler (ilk 20 sn yok, 24–38 sn arayla, 9 sn kalır, aynı teklif 60 sn tekrar etmez, can %35 altında can teklifi öne çıkar): Tam Can, 2 Kat XP (60 sn), 2 Kat Hasar (45 sn), Seri Ateş (30 sn), Süper Mıknatıs (60 sn), Ispanak Kalkanı (15 sn), Ispanak Bombası, Altın Kesesi (40 + bölüm×6), Ekstra Güç kartı, Kaptan Paketi (2 reklam, dört güç birden 45 sn).
- Güç seçiminde: Kartları yenile (bölümde 3 kez), Üçünü de al (bölümde 1 kez).
- Yenilince: kaldığın yerden devam (can %60, 4 sn koruma, bölüm başına 1). Bölüm sonunda: altını 2 kat (1 reklam) veya toplu ödül 5 kat (3 reklam).
- Geçiş reklamı bölüm sonu ekranından çıkarken: ilk 3 bölümde yok, sonra en az 60 sn arayla ve ödüllü reklamdan 45 sn sonra.
- Android: `mobile/ads/.../AdBridge.java` (Google Mobile Ads + UMP izin penceresi, ödüllü geçiş + geçiş, hata olursa 30 sn → 5 dk tekrar), `window.HeroAds`. AdMob'lu derleme Gradle ile: `mobile/gradle` (R8 + kaynak küçültme, yerel semboller FULL). `mobile/build.sh` reklamsız offline derleme olarak kalır. Tarayıcıda reklam yok, teklifler test için hemen ödül verir.

## v1.4.0 — Tersane Marketi ve aktif yetenekler

- 20 ortak aktif yetenek: atılış, takla, ıspanak, sprint, görünmezlik, kalkan, dokunulmazlık, öfke, dalga, kasırga, can, donma, yıldırım, alev izi, zehir bulutu, sahte denizci, mayın, kaya, mıknatıs ve zaman yavaşlatma.
- Her yetenek beş kalıcı seviyelidir; bir sonraki rank altın maliyeti iki katına çıkar. Reklam alternatifinde tamamlanan ödüllü reklam sayısı 1/2/4/8/16'dır. Gerçek reklam köprüsü bağlanmadan yalnız ?testads=1 açık test akışı çalışır. İptal edilen reklam ödül vermez; premium satın alma taklidi yapılmaz.
- En çok beş yetenek takılır. Altıncı seçim hangi tuşun değişeceğini sorar. Sağdaki yerleşimde basılı tutup sürükle; yakındaki iki tuş birbirine yapışır, oyun içinde tek basış iki hazır yeteneği çalıştırır; uzaklaştırınca ayrılır. Tuş konumları ve bağlantılar kayıtta saklanır. Klavyede 1–5; boşluk ıspanak varsa onu, yoksa ilk takılı yeteneği çalıştırır.
- Ispanak artık başlangıçta verilmez. Yalnız takılıyken ilgili bölüm kartları, ıspanak ganimeti ve bekleme süresi etkileri kullanılabilir. Mevcut 48 temel kart korunur; takılı her yetenek kendi iki rütbeli, her rütbede %10 artışlı geçici kartını ekler (68 kart tanımı).
- Klasik silah satışı kaldırıldı. Satın alınmış eski klasik silahlar klasikte seçilebilir; yeni kostümler kendi silahlarını kullanır. Tarayıcı test kodu tüm yetenekleri de 5. seviyede denemeye izin verir, gerçek sahiplik oluşturmaz.
- İlham: [Pickle Pete](https://play.google.com/store/apps/details?hl=en&id=com.frojo.pickle) anlık kaçış hareketleri ve [Hades](https://www.supergiantgames.com/blog/hades-the-blood-price-update-patch-notes/) hareket/savunma yetenekleri. Modeller, ikonlar ve mekanikler özgündür.

## v1.3.1 — Tarayıcı test erişimi

Geliştirici önizlemesinde L tuşu ardından 559255 girildiğinde tüm kostümler, klasik renkler ve silahlar oturum boyunca denenebilir. Bu test erişimi altın veya mağaza satın alımı oluşturmaz; yerel Android/iOS uygulamasında etkin değildir.

## v1.3.0 — 25 Kaptan

Her bölüm ayrı bir kaptanla sona erer. 25 farklı kaptan tamamlandıktan sonra döngü baştan başlar; altı dünyada her yeni döngüde çevre ve kaptan paleti değişir, canı/hızı ve saldırı temposu artar. 15 yeni 3B kaptanın ayrı modeli ve saldırı dizisi vardır (toplam 75 yaratık, 25 kaptan). Kaptan günlüğü tümünü gösterir. Önceki üç kat XP eşiği korunurken kristal başına XP 0,25'ten 0,50'ye yükseltildi (elit 1,50). O tuşu tarayıcı tam ekranını açar veya kapatır.

## v1.2.1 — El ve kol modeli

Popeye’nin iki önkolu, avuç ve parmaklar birer kapalı ve tek parça, yüksek ayrıntılı 3B heykel olarak yeniden modellendi. Yüzey yönü ve ayna üçgen sıralaması düzeltildi, silah tutuşu ile kostümler korundu.

## v1.2.0 — Kaptan Koleksiyonu

- 9 karakter sınıfı (klasik + 8 özgün 3D kostüm), 10 silah, gerçek tutuş ve sınıfa özel kalıcı başlangıç güçleri. Klasik renkler ve mevcut silahlar korunur. Altın ücretleri 4.200, 7.200, 11.500, 18.000, 30.000, 45.000 ve 60.000; Derin Denizci için 5 tamamlanmış ödüllü reklam gerekir.
- Ateş, buz, yıldırım ve zehir aynı mermide birikir. 15 farklı 3B element geometrisi (4 tekil, 6 ikili, 4 üçlü ve dörtlü füzyon) gerçek etkileriyle birlikte oluşturulur.
- Her kart yuvası için temel nadirlik dağılımı %60 klasik, %28 ender, %10 nadir, %2 efsane. Şans yükseldikçe efsane oranı en fazla %4; boş kategori daha düşük kategoriye düşer. Çift silah ilk yükselmede verilmez.
- Normal kristal 0,25 XP, elit kristal 0,75 XP; v1.1.1'deki üç kat XP eşiği korunur. 150 bölümün patron canı tam beş kat. Başlangıçtan itibaren uzaktan enerji püskürten ve yaylım ateşi yapan düşmanlar çıkabilir.
- Gerçek reklam SDK/AdMob uygulama kimliği henüz bağlı değil. Tarayıcıda yalnız açıkça **?testads=1** ile test reklamı gösterilir. Üretim modunda ödül, güvenilir yerel köprüden tamamlanmış reklam sonucu olmadan verilmez. Premium ürün kimlikleri hazırlanmıştır; ödeme henüz açık değildir.
- Test kapsamı: sınıf/mağaza/XP/nadirlik, 150 patron canı, sekme ve delme; 10 temsili bölüm adaptif simülasyonu ve tarayıcı mağaza akışı.

## v1.1.2 — Sekme ve delme

Mermiler önce sekme haklarını kullanır, son isabetten sonra delme hakları devreye girer. Sekme hedefi uzak veya hareketli olabilir; diğer güçler yönlendirmeyi bozmaz. Bomba ve bumerang da sekebilir.

## v1.1.1 — Seviye dengesi

Bölüm içi seviye atlama XP gereksinimi her seviyede önceki sürümün tam üç katıdır. İlk güç seçimi 5 yerine 15 XP ister. Diğer savaş ve kalıcı gelişim kuralları değişmedi.

## v1.1.0 — Açık Deniz Arenası

Savaş alanı önceki alanın tam 6 katıdır (yarıçap √6 kat). Kamera oyun boyunca sabit ölçekte oyuncuyu takip eder. Kalabalık dalgalar, uzaktaki doğma noktaları, iki kollu silah tutuşu, seri/yan yana/yelpaze atışları ve dört farklı element ile birleşik silah dizilimleri eklendi.

## Oynanış

- Hareket etmek için ekranda sürükle. En yakın düşmana otomatik ateş edilir. Kırmızı çizgiler ve halkalar yaklaşan saldırının alanını gösterir.
- Yeşil kristallerle seviye atla ve 48 güç arasından sunulan üç karttan birini seç. Kartlar bölüm sonunda sıfırlanır.
- Tersane Marketi'nden yetenek edin, en fazla beşini sağ alttaki tuşlara yerleştir ve dolduğunda dokun. Satın alınmış Ispanak, kısa süreli dokunulmazlık ve atış desteği sağlar.
- Zaferde kalan cana göre 1–3 yıldız alırsın. %40 ve %75 can eşiklerini geçerek ek yıldızları al. Bölüm başına en yüksek derece saklanır.
- Tersanede altınla 8 özelliği 20’şer kez geliştir, kostümüne uygun silahı kuşan. Yıldızlar 8 klasik renk seçeneğini açar; yeni kostümler Kaptan Koleksiyonu'ndadır. Görev ödüllerini sandıktan topla.
- Haritada adalar arasında kaydır, günlükte 75 canlıyı incele ve döndür. Bunların 25’i kaptan.
- Klavyede WASD veya oklar, boşluk, P ve kartlar için 1–3 kullanılabilir.

## Çalıştırma

Oyun dosyaları ve bağımlılıklar www içinde yerel olarak bulunur. Python 3 ile kök dizinde aşağıdaki komut yeterli.

```sh
python3 -m http.server 8080 --directory www
```

Tarayıcıda [oyunu aç](http://localhost:8080). WebGL ve ES modülleri gerekir. İlk etkileşim sesi açar. İlerleme aynı cihazın yerel depolama alanına yazılır. Çevrimdışı oynanabilir; gerçek reklam ve ödeme entegrasyonu henüz etkin değildir.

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
