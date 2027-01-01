# JAWK — Saldırı tasarımı kontrol listesi
**Kullanım koşulu:** Yalnızca yeni bir oyunun saldırı sistemini tasarlarken veya mevcut bir oyunun saldırı/vuruş hissini geliştirme görevi açıkça istenirse aç. Her oyun güncellemesinde, ilgisiz menü/ekonomi/kayıt işinde yeniden okuma. Türüne uygun olanları uygula; her maddeyi her oyuna zorla ekleme.

| # | Teknik | Amaç ve uygulama |
|---|---|---|
| 1 | Hit Reaction | İsabet alan oyuncu/düşman, yerel vücut tepkisi, çarpma yönü, kısa renk/poz değişimiyle vurulduğunu anlar. |
| 2 | Knockback | Ağır darbe hedefi geri iter. Kütle ve zırha göre direnç; hafif darbede küçük ya da yalnız görsel tepki. Sınırı, çarpışmayı ve düşman saldırılarını koru. |
| 3 | Impact Sound | Vuruşa ağırlık verir. Atış sesinden ayrı, hafif/ağır/kritik/zırh sesleri; eşzamanlı ses bütçesi ve sessiz mod. |
| 4 | Weapon Trail | Kılıcın/çapanın/bumerangın veya merminin hareket yolunu çizer; gerçek poz/iz ile uyumlu, okunabilir, kısa. |
| 5 | Spark Particles | Darbenin gerçek temas yerini göster. Tür/element ve şiddete bağlı renk, yön ve parça biçimi; sınırlı, yeniden kullanılan havuz. |
| 6 | Hit Stop | Ağır/kritik vuruşta milisaniyelik duraklama. Çoklu vuruşlarda üst üste birikmesin; giriş ve UI açık kalsın. |
| 7 | Radial Blur | Gözü darbeye çeker; yalnız uygun sinematik anlarda, düşük grafik ve hareket azaltma seçimine saygı. Sürekli bulanık oyun yapma. |
| 8 | Emissive Weapon | Enerji taşıyan silahın ışıldaması; ateş, buz, elektrik gibi özellikler ayırt edilebilsin. Kılıcı ateşle veya diğer türlerde kendi temasıyla güçlendir. |
| 9 | Slow Motion | Son darbenin etkisini uzatır; yalnız uygun bitirici/zafer anlarında. Oyun süreleri, giriş ve ödülleri bozma. |
| 10 | Fracture Physics | Çarpmanın gücünü parçalanma ile anlatır. Çizgi oyunlarında kanlı parçalama yerine temaya uygun oyuncak/taş/zırh kırıntıları; performans için havuzlanmış görsel balistik. |

## Doğrulama
- Bir hafif, bir ağır, bir kritik, bir zırhlı/boss ve bir eşzamanlı çoklu vuruşu incele. Tepki gerçek isabete bağlı olsun. Saldırı öncesi uyarılar kapanmasın.
- Oyun türünün mevcut hasar, menzil, hız, kontrol ve kayıt kuralları korunur. Geri itmenin mekanik etkisini ayrı dengele; ölüm/ödül sayımı tek kez çalışmalı.
- Mobil/düşük grafik, yoğun savaş, ses kapalı, hareket azaltma, duraklat/geri dön, klavye ve dokunmatik kontrolleri test et. Ekran sarsıntısı, hit stop ve efektlerin tek sahipli bütçesi olsun.
- Yalnız saldırı tasarımı işi sırasında bu listeye bak. Uygun olmayan maddeleri neden atladığını kaydet; bütün oyunlara aynı efekt paketini zorla yükleme.
