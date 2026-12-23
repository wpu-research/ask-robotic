# 4WD Arduino Rover: dönem sonu projesi (plan)

Tarih: 2026-12-23 · Durum: onay bekliyor · Kademe: ortaokul ve lise

## Amaç
Öğrenci roveri sıfırdan kendisi kurar: **1 Montaj → 2 Kablolama → 3 Kod → 4 Görevler**.
Her adım bir öncekinin çıktısını kullanır. Kablolamada yapılan hata (ters motor, bağlanmamış sensör, yanlış pin)
simülasyonda da hata olarak görünür. Kit ürünlerinin adı ve tasarımı kullanılmaz; görünüm kendimizindir.

## Rover (kendi kitimiz)
Arduino Uno · L298N · 4× TT motor + 65 mm teker · 2 katlı şasi · 2× 18650 + anahtar ·
HC-SR04 (SG90 servo üstünde) · 2× IR çizgi · TCS renk · tampon anahtarı · LDR · MPU6050 · buzzer · LED.

## Adımlar
1. **Montaj** (`/rover/montaj`): Alt kat → motorlar → tekerler → üst kat → Arduino + L298N → sensörler → pil.
   Her adımda parça doğru yere tıklanarak konur ve doğrulanır. Sonunda "Gerekenler" listesi çıkar.
2. **Kablolama:** Lab devre tuvali (`components/lab`) parçalar hazır konmuş olarak açılır; kabloları öğrenci bağlar.
   `lib/rover/wiring-check.ts` netleri okur ve pin haritasını çıkarır (`ENA=5, IN1=7…`).
   Kontrol listesi: güç, toprak, motor, sensör satırları. Hata olursa nedeni yazılır.
3. **Kod:** Rover blokları + **Arduino C++ (.ino)** görünümü. Pin sabitleri öğrencinin kendi kablolamasından gelir.
   `.ino` dosyası indirilip gerçek karta yüklenebilir.
4. **Görevler:** Robot Atölyesi benzetimi, `rover` profili (dört teker kayar, jiroskop işe yarar).
   Pin haritası simülasyona uygulanır: ters bağlanan motor ters döner, bağlı olmayan sensör 0 okur.

5. **Rapor:** Hazır başlıklı rapor editörü: amaç, mekanik tasarım, elektronik şema, yazılım (akış ve kod),
   test sonuçları (senaryo puanları ve süreleri kendiliğinden eklenir), karşılaşılan sorunlar, sonuç.
   Ekran görüntüsü ekleme ve PDF çıktısı.
6. **Teslim ve not:** Öğrenci projeyi sınıfına teslim eder; teslimden sonra proje kilitlenir.
   Öğretmen `/ogretmen/sinif/[id]` altında teslimleri görür, roveri açıp çalıştırır ve rubrikle not verir:
   mekanik %15, elektronik %20, yazılım %25, senaryolar %25 (otomatik öneri), rapor %15.
   Öğretmen geri bildirim yazar ve gerekirse "düzeltip yeniden teslim et" der. Öğrenci notunu `/rover` ve `/hesap` sayfalarında görür.

## Üyelik ve veri
- Yalnız giriş yapmış üyeler kullanır; mevcut oturum ve okul/sınıf üyeliği altyapısı kullanılır.
- Yeni tablo `rover_projects` (göç 0020): `userId, classId?, data jsonb` (montaj, devre, kod, skorlar), `report jsonb`,
  `status` (taslak, teslim, notlandı, iade), `submittedAt, grade, rubric jsonb, feedback, gradedBy, gradedAt`.
- Taslak her adımda kendiliğinden kaydedilir (debounce, sunucuda). Öğretmen yalnız kendi sınıfının projelerini görür.
- Senaryo puanları sunucuda yeniden hesaplanmaz, öğretmenin rover'ı açıp çalıştırmasıyla doğrulanır. Bu bilinen bir sınır.

## Senaryolar (her birinin hedefi ve testte doğrulanmış çözümü var)
1. Engelden kaçan kâşif: engelli odada 30 sn çarpmadan dolaşma (servoyla sağa ve sola bakma).
2. Çizgi izleyen: pistte çizgiyi izler, engelde durup bekler, engel kalkınca devam eder.
3. Maze solver: büyük labirent, sağ el kuralı ile çözülür; ek görev: en kısa yolu hatırlama.
4. Jiroskoplu kare ve park: kayan dört tekerle tam 90° dönüşler.
5. Işığı izle: LDR ile ışık kaynağına gitme.
6. Kurtarma: çizgi izleme, renk işaretlerini sayma, yeşil alanda buzzer çalma.
7. Final: labirent, çizgi ve park birlikte; puan ve süre tablosu.

## Kişiye özel rastgele görev
- Her öğrenciye proje açılırken bir **dönem sonu görevi** rastgele atanır: senaryo türü + tohum (`seed`).
- Tohum sahneyi kişiye özel üretir: labirent düzeni, engel yerleri, çizgi pisti, renk işaretlerinin sırası ve sayısı,
  ışık kaynağı ve park yeri. Böylece iki öğrencinin sahnesi ve çözümü aynı olmaz, kod kopyalamak işe yaramaz.
- Aynı sınıfta türler dengeli dağıtılır (sınıf mevcuduna göre sırayla karıştırılır). Zorluk sınıf düzeyine göre seçilir (ortaokul/lise).
- Atama `rover_projects.task jsonb` (`{kind, seed, level}`) alanında saklanır. Öğrenci değiştiremez; öğretmen tek öğrenci için yeniden çekebilir.
- Her üretilen sahne testte çözülebilirlik açısından denetlenir: 200 tohumda hazır çözüm hedefe ulaşmalıdır.
- 7 senaryonun hepsi alıştırma olarak açıktır (sabit sahne). Not, yalnız atanan görevden alınır.

## Uygulama ve dağıtım
| Parça | Kim |
|---|---|
| `rover` profili, sensörler (servo, LDR), 7 senaryo, tohumlu sahne üreteçleri + çözülebilirlik testleri | ana oturum |
| Kablolama doğrulayıcı + pin haritasının simülasyona uygulanması | ana oturum |
| Arduino C++ kod üretici (`codegen` `ino` dili) + testler | Sonnet ajanı |
| Montaj adımları sayfası (2B/3B, tıklayıp yerleştirme) | Sonnet ajanı |
| Adım çubuğu, `/rover` sayfası, otomatik kayıt | ana oturum |
| Göç 0020, API (kaydet, teslim et, notla), yetki | ana oturum (Opus; şema ve yetki işi) |
| Rapor editörü + PDF | Sonnet ajanı |
| Öğretmen teslim listesi + rubrik ekranı | Sonnet ajanı |

Sıra: (1) göç + API → (2) profil + senaryolar → (3) kablolama + kod → (4) montaj → (5) rapor → (6) teslim ve not.
Göç ve deploy en sonda, ayrı onayla. Göç canlı veritabanına uygulanmadan önce yerelde denenir.
