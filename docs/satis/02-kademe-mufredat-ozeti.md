# Kademe bazlı müfredat özeti

Bu belge, öğretmen panelindeki **dönem çekirdeği** (`/ogretmen/ders-planlari`) ile modül kataloğundan çıkarılmıştır.

## Nasıl okunur

- **Dönem çekirdeği:** Haftada 40 dakika için hazırlanmış 14 haftalık plan. 13 öğretim haftası + 1 genel tekrar haftası. Her öğretim haftasında tek ders vardır ve yalnızca süresi 35 dakikayı geçmeyen dersler girer (kalan süre sınıf geçişi ve kurulum içindir). Böylece hiçbir ders ev çalışmasına taşmaz.
- **Zenginleştirme:** Çekirdek dışındaki dersler; hızlı ilerleyen sınıf, kulüp, etüt ya da ikinci dönem için.
- Dersler kurs içindeki sırayla, ön koşula uygun olarak seçilir. Plan, ders verisinden üretilir; müfredat değişince plan kendiliğinden güncellenir.
- MEB ilişkisi: "ilgili kazanım" dilidir. "Karşılar" ya da "onaylı" denmez. Eşleme taslaktır ve okul öğretmeni tarafından doğrulanır.

## Kademe özeti

| Kademe | Çekirdek (dönem, 13 hafta) | MEB ile ilişki (taslak) |
|---|---|---|
| 1-2. sınıf (5-7 yaş) | Blokla Kodlamaya İlk Adım: 9 ders | [DOĞRULA: bu yaş için MEB kazanım eşlemesi var mı, koddan bakın] |
| 3-4. sınıf (8-10 yaş) | Scratch ile Kendi Oyununu Yap: 9 ders + Mikro Kart: 4 ders | Fen Bilimleri 3-8 (elektrik) ile ilgili |
| 5-6. sınıf | Oyun Atölyesi: 8 ders + Mikro Kart: 5 ders | BTY 5-6: algoritmik düşünme, hata ayıklama, blok tabanlı yazılım, yapay zekâ teması |
| 7-8. sınıf | Arduino Temelleri: 13 ders | Fen Bilimleri 7-8 elektrik kazanımları (kurs bazında). BTY 7-8 resmî kaynakta yayımlı olmadığından bu kademe için BTY eşlemesi yoktur. |
| Lise | Arduino Temelleri 1. hafta: 3 ders + Robotik: 10 ders | Bilgisayar Bilimi (seçmeli) Kur 2: eğitsel robot, motor, sensör, kontrol |

## 1-2. sınıf (5-7 yaş): Blokla Kodlamaya İlk Adım

- Kurs: 5 hafta, 10 ders (yaklaşık 265 dakika), okuma bilmeden. Haftalar: Komut ver robot yapsın; Aynı şeyi tekrar tekrar; Ne olunca ne olsun; Hikâyenin sahneleri; Hata yapmak programcının işi.
- Çekirdek: ilk dört haftanın 8 dersi + beşinci haftanın ilk dersi (9 ders).
- Zenginleştirme: son hafta final projesi ("Benim hikâyem"); 40 dakikaya sığmadığı için çekirdek dışındadır.
- Not: İçerik yaklaşık yarım dönemlik; kalan haftalar tekrar ve proje sunumuna ayrılabilir.

## 3-4. sınıf (8-10 yaş): Scratch + ilk fiziksel kart

- Scratch ile Kendi Oyununu Yap (8 hafta, 16 ders): animasyon, müzik ve etkileşim, hikâye, yakalama oyunu, oyunu geliştirme, bilgi yarışması, final.
- Mikro Kart (6 hafta, 30 ders): kartı tanı, düğmeler ve olaylar, sensörler, müzik ve ses, radyo, projeler. Çekirdekte yalnız ilk 4 ders (LED, düğme).
- Mantık: önce blokla kodlama, sonra ilk fiziksel kart; algoritma ve olay kavramı kart derslerinin ön koşuludur.

## 5-6. sınıf (BTY dersi)

- Oyun Atölyesi (6 hafta, 30 ders): ilk oyunum, çarpışma ve skor, harita ve dünya, düşman ve zekâ, platform ve fizik, final oyunları. Çekirdek 8 ders.
- Mikro Kart: çekirdek 5 ders (Fen 5-6 elektrik kazanımlarına yakın).
- Yapay Zekâ ile Tanış (4 ders, 5-6. sınıf, 10+): "Kural mı, örnek mi?", en yakın komşu, veri kalitesi, kendi küçük sınıflandırıcın ve sorumlu kullanım. Çekirdeğe dahil değildir; zenginleştirme ya da ek ünite olarak önerilir. [DOĞRULA: çekirdek listesine alınmadığını Murat teyit etsin]
- Not: BTY'nin yapay zekâ teması (BTY.5.5.x, BTY.6.5.x) için kod eşlemesi mevcuttur; ayrıntı panelde "Kazanım matrisi".

## 7-8. sınıf: Arduino Temelleri

- Arduino Temelleri (7 hafta, 35 ders): temeller (trafik ışığı), girdi ve mantık (kapı zili), analog dünya (akıllı gece lambası), PWM-renk-ses, motorlar, zamanlama, ekranlar ve veri (termostat). Çekirdek 13 ders (ilk 3 hafta + 4. haftanın ilk dersi).
- Elektrik ve devre kazanımları (akım, gerilim, Ohm yasası) ile ilk metin tabanlı program (Blink) tek kursta toplanır.
- Zenginleştirme: Arduino'nun kalan haftaları; Sensörler ve Projeler (8 hafta, 40 ders: park sensörü, hırsız alarmı, hava istasyonu vb.); Robotik.
- Not: Arduino kodu derleme için sunucuya gider; bu işlem internet bağlantısı ister (`06-bt-ve-veri-guvenligi-ozeti.md`).

## Lise (14-18 yaş)

- Çekirdek: Arduino Temelleri 1. hafta (3 ders, donanım ön koşulu) + Robotik (hareket temelleri, engel, çizgi; 10 ders).
- Robotik (8 hafta, 40 ders): komutlu araba, engelden kaçan robot, çizgi izleyen, enkoder ve odometri, PID, IMU ve denge, davranış ve robot kol, bitirme robotu.
- Zenginleştirme / seçmeli yollar:
  - Drone Akademisi: 24 ünite, 6 seviye (drone'u tanı; garaj ve 3B montaj; uçuş kontrolü ve ilk Python; seyrüsefer ve haberleşme; gören drone; gerçeğe geçiş).
  - Robot Kolu: 10 ünite (kinematik, ArmScript, çarpışmasız yörünge, hücre güvenliği, paletleme).
  - Makine Öğrenmesi: 48 etkileşimli ders (regresyon, sinir ağı, k-NN, karar ağacı, kümeleme, görü, dil modeli, RAG vb.).
  - AI Mühendisliği (8 hafta, 40 ders): dil modelleri, prompt, değerlendirme (eval), RAG, ajanlar, güvenlik, sorumlu kullanım. [DOĞRULA: bu modüldeki Claude/API gerektiren etkinliklerin okul ortamında nasıl çalıştığı; AI asistan kapalıyken satışta bu modül nasıl anlatılacak, Murat karar versin]

## Modül kataloğu (okula verilecek ek tablo)

| Modül | Yaş | Süre | Ders | Soru |
|---|---|---|---|---|
| Blokla Kodlamaya İlk Adım | 5+ | 5 hf | 10 | 45 |
| Scratch ile Kendi Oyununu Yap | 8+ | 8 hf | 16 | 77 |
| Mikro Kart | 8+ | 6 hf | 30 | 150 |
| Oyun Atölyesi | 8+ | 6 hf | 30 | 150 |
| Yapay Zekâ ile Tanış | 10+ | 4 ders | 4 | 12 |
| Arduino Temelleri | 12+ | 7 hf | 35 | 175 |
| Sensörler ve Projeler | 12+ | 8 hf | 40 | 200 |
| Robotik | 13+ | 8 hf | 40 | 200 |
| AI Mühendisliği | 13+ | 8 hf | 40 | 197 |
| Drone Akademisi | lise | 24 ünite | - | ünite quizleri |
| Robot Kolu | lise | 10 ünite | - | ünite quizleri |
| Makine Öğrenmesi | lise | 48 ders | - | ders içi etkinlikler |

(Sayılar `packages/db/src/content/` ve ilgili kurs dosyalarından sayılmıştır; yayın öncesi yeniden sayın.)

## Öğretmene verilen ek araçlar

- 14 haftalık program: Drone, Robot Kolu, Makine Öğrenmesi ve her modül için haftada 40 ya da 80 dakikalık plan; ısınma, etkinlik, değerlendirme, kapanış blokları ve "ödev olarak ata" düğmesi.
- Her ünitede kazanımlar, etkinlik açıklaması, ünite quizi (varsa geçme eşiği) ve kapanış çıkış kartı.
- Sonuçlar biçimlendiricidir; not yerine geçmez.
