# Konsey 6: Ürün / Öğretmen gözüyle uçtan uca denetim

Tarih: 2026-12-08. Bakış: deneyimli BT öğretmeni + okul BT koordinatörü. Soru: "Pazartesi sabahı bir öğretmen bunu derste kullanabilir mi?"
Yöntem: kod okuma (apps/web, packages/db) ve canlıda yalnız herkese açık sayfalara curl (`/ogretmen/demo`, `/okullar`, `/konular`, `/fiyatlar` hepsi 200). Hesap açılmadı, tarayıcıda gezilmedi; "canlıda çalışıyor" iddiası yok, yalnız kodun var/yok durumu var.

## 0. Kısa hüküm

**Koşullu evet; "kendi başına" hayır.** Öğretmen e-postayla okul açıp sınıf kurabilir, 200 öğrenciyi CSV ile ekleyip yazdırılabilir QR kart verebilir, ders/hafta/üniteyi ödev atayıp "kim takıldı?" ve kazanım ısı haritasını görebilir; yazdırılabilir okul raporu ve öğrenci karnesi var. İçerik derin.
Ama zincirde dört kırık halka var: (1) öğrenci tarafında "Ödevlerim" ekranı yok, (2) okul ağında Pyodide (Python) jsDelivr CDN'ine bağlı, (3) QR girişin IP sınırı bir sınıfı tek NAT arkasında kilitler, (4) öğretmen eğitimi/yardım dokümanı yok (okullar sayfası "öğretmen eğitimi" vaat ediyor). Bunlar kapanmadan ilk okula "kendi kendine kullanın" denmemeli; "yanımızda pilot" denebilir.

## 1. Akış tablosu

Durum: VAR / YARIM / YOK. Efor: S (<1 gün), M (1-3 gün), L (>3 gün).

| # | Adım | Durum | Kanıt (dosya) | Düzeltme | Efor |
|---|---|---|---|---|---|
| 1 | Okul hesabı açma (öğretmen, e-posta) | VAR | `app/ogretmen/basla`, `api/ogretmen/okul/route.ts` (`createSchool`; yalnız `loginMode==='email'`), e-posta doğrulama mevcut | Yok. Şart: öğretmen e-postayı doğrulamış olmalı, MEB e-posta engeli test edilmeli | S |
| 2 | Lisans / koltuk tanımlama | YARIM | `lib/classroom.ts freeSeats`: lisans yoksa sınır yok ("pilot"). Lisansı **oluşturan kod yok** (yalnız okuma: `entitlements-db.ts`); `api/admin/uyelik` bireysel plan veriyor | Pilot için admin ekranı ya da SQL betiği: okul + koltuk + bitiş. PAYWALL açıkken lisanssız okul öğrencisi günlük kotaya düşer | M |
| 3 | Öğretmen davet (aynı okula 2. öğretmen) | **YOK** | Kodda "davet/invite" yok. `okul` sayfası personeli yalnız listeler; `api/ogretmen/okul/[orgId]` yalnız ayar + yeni sınıf | Davet bağlantısı/kodu (e-posta ile `organizationMembers` role=teacher). Çözüm bulunana dek her öğretmen ayrı okul açar → okul raporu bölünür | M |
| 4 | Sınıf oluşturma | VAR | `NewClassForm`, `createClass`, 6 haneli kod + QR (`teacher/sinif/[id]`) | — | — |
| 5 | Öğrenci ekleme: toplu | VAR | `lib/roster.ts` (ad,soyad CSV / "Ad Soyad", en çok 200, Türkçe harf sadeleştirme, çakışan kullanıcı adı `ada.k2-7b`) | e-Okul'dan dışa aktarılan formatla (okul no, ad, soyad, sınıf) test; şu an okul numarası alanı yok | S |
| 6 | QR giriş kartı basımı | VAR | `ogretmen/sinif/[id]/kartlar`, `CardSheet`, `regenerateStudentCard` | Kart kaybolunca yenile VAR. Eksik: kart PDF/A4 kesim düzeni testi; laminasyon için sabit boyut | S |
| 7 | Öğrenci çıkarma / ad düzeltme / sınıf değiştirme | **YOK** | `ogrenciler/route.ts` yalnız POST. Silme/düzenleme API'si yok | Yanlış yazılan ad kalıcı; öğrenci başka sınıfa geçirilemez. Düzenle + çıkar uçları | M |
| 8 | Derste giriş (30 öğrenci aynı anda) | **YARIM (tehlikeli)** | `lib/auth/qr.ts`: `QR_LIMIT.perIp: 30` / 15 dk; okul NAT'ında tüm sınıf tek IP, başarılı girişler de sayılıyor; sayaç bellek içi (`rate-limit.ts`, yeniden başlatmada sıfırlanır) | 30 kişilik sınıfın 30. öğrencisi ve ikinci ders bloklanır. Başarısızları say, IP limitini ~300'e çıkar, kullanıcı başına limiti koru | S |
| 9 | Ödev atama | VAR | `api/ogretmen/sinif/[id]/odevler`, `AssignForm`, `UnitAssignForm`, haftalık plandan toplu ödev (`odevler/plan`) | — | — |
| 10 | Öğrencinin ödevi görmesi | **YOK** | `assignments` tablosu yalnız `ogretmen/*`, `okul-raporu`, `class-insights` içinde okunuyor; öğrenci panelinde/`/bugun`'de ödev listesi, teslim tarihi, "yeni ödev" bildirimi yok | Öğrenci panelinde "Sınıfımın ödevleri" (başlık, tarih, bağlantı, tamamlandı). Öğretmen "ödev verdim" der, öğrenci bilmez. **En kritik** | M |
| 11 | Ders içi: öğretmen anlatımı / akıllı tahta | VAR | `ogretmen/sunum/[lessonId]` + `presenter.tsx` (büyük yazı, ok tuşları, "Cevabı göster") | Yalnız DB modül dersleri için; drone/ML/robot kolu ünitelerinde sunum modu yok. Tahta çözünürlüğü (1366x768) ve dokunmatik testi yok | M |
| 12 | Ders içi: 40 dk akışı | YARIM | `lib/ders-planlari.ts` (ısınma 15%/etkinlik/değerlendirme 25%/kapanış 5 dk). Giriş yapma, ilk yükleme, kod yazma gecikmesi bütçede yok | Plana "5 dk giriş + yükleme" bloğu; 40 dk için net 30 dk etkinlik varsayımı | S |
| 13 | Okul altyapısı: yük ve ağ | **YARIM** | Bkz. §3 | CDN bağımlılığını kaldır (kendi sunucundan Pyodide), ön yükleme sayfası | M-L |
| 14 | Değerlendirme: ünite quiz, kazanım ısı haritası, "kim takıldı?" | VAR | `class-insights.ts`, `outcome-insights.ts`, `kazanim-deger.ts`, CSV (`kazanim-csv`) | Quiz doğruluğu **öğrenci cihazından bildirilir** (`REPORT_NOTE` itiraf ediyor); not için kullanılamaz, öğretmene açık söyleniyor, iyi | — |
| 15 | MEB e-Okul'a not aktarımı | YOK (bilinçli) | Rapor "not yerine geçmez" diyor | Öğretmen elle girer; kabul edilebilir, ama CSV'de e-Okul sütun düzeni yararlı | S |
| 16 | Öğrenci karnesi (veliye) | VAR | `ogretmen/sinif/[id]/karne/[ogrenci]`, `PrintButton` (tarayıcıdan PDF) | Veliye gönderme/paylaşım bağlantısı yok; basılı kâğıt | S |
| 17 | Veli hesabı / veli raporu | **YOK** | DB'de `parent` rolü var, hiçbir ekran yok. Karne tek yol | Pilot için yazdırılabilir karne yeterli; "veli portalı" ertelenebilir | L (ertele) |
| 18 | Yönetici (müdür) raporu | VAR | `ogretmen/rapor` (sınıf özeti, ödev tamamlama, ustalaşılan kazanım, yazdır) | Dönemlik tarih aralığı filtresi yok (hep "bugüne kadar") | S |
| 19 | Dönem sonu: arşiv / devir / yeni sınıf | **YARIM** | `classes.archived` yalnız okunuyor; arşivleme düğmesi/API yok. Öğrenciyi yeni sınıfa taşıma yok | Arşivle + "yeni döneme kopyala (öğrenciler dahil)" | M |
| 20 | Veri/KVKK | VAR | `/okullar`: okul veri sorumlusu, öğrenci e-postası gerekmez, reklam yok, mesajlaşma yok; AI öğretmen ve lig okul ayarından kapatılır (`org-settings.ts`) | Veri işleme sözleşmesi şablonu/aydınlatma metni indirilebilir olmalı (okul MEB yazısı ister) | S |
| 21 | Öğretmen eğitimi / yardım | **YOK** | Repoda öğretmen kılavuzu, SSS, video yok (`docs/` iç dokümanlar). Okullar sayfası "öğretmen eğitimi" vaat ediyor | 1 sayfalık "İlk ders" + 5 dk ekran videosu + SSS; panel içinde "?" bağlantısı | M |
| 22 | Teknik destek kanalı | YARIM | Yalnız teklif formu (`api/okul-teklif`). Panelde "sorun bildir" yok | Panelde e-posta/WhatsApp destek bağlantısı | S |

## 2. Ders planları ve MEB eşlemesi: gerçekçilik

**Ders planı (`lib/ders-planlari.ts`)**: öğretmene gerçek değer: ders başına hazır ısınma, etkinlik bağlantısı, değerlendirme, kapanış, ödev, tek tıkla "ödev olarak ata". Plan veriden üretildiği için müfredat güncellenince eskimez. Ama sayıları ben koşturdum (14 hafta, 13 öğretim haftası):

| Kurs | Ünite | 40 dk/hafta: sınıfta | ödeve kayan | 80 dk/hafta: sınıfta | ödeve kayan |
|---|---|---|---|---|---|
| Drone | 24 | 13 | 11 | 24 | 0 |
| Robot kolu | 10 | 10 | 0 | 10 | 0 |
| Makine öğrenmesi | 48 | 13 | **35** | 26 | 22 |

- Haftada 40 dk'lık gerçek ders (BT dersi) için drone ve özellikle ML planı gerçekçi değil: ML'de ünitelerin %73'ü "ev çalışması". Plan bunu açıkça yazıyor (dürüst) ama öğretmen bir dönem için 13 ünite seçmeli; **önerilen dönem alt kümesi ("çekirdek 12 ünite") yok**.
- Etkinlik süresi sabit bölünüyor (ünite başına ~20 dk), ünitenin gerçek süresi bilinmiyor; lab görevleri 20 dk'ya sığmayabilir.
- Plan kodlu kurslar ile DB modüllerini (Scratch, Mikro Kart, Arduino...) kapsıyor; modül planlarında "ünite" = hafta (5 ders), 40 dk'ya bir hafta sığmaz, otomatik "ödev"e kayar.
- Cevap anahtarı/haftalık rehber (`guideMd`) var ve modül sayfalarında; öğretmene ayrı "rehber" girişi yok.

**MEB eşlemesi (`lib/meb-kazanim.ts`)**: öğretmene faydası **orta**. İyi yanlar: kaynak URL'li, "doğrulandı/doğrulanmadı" ayrımı, eşleme "taslak" diye dürüstçe işaretli, ısı haritasında sütun olarak görünüyor. Zayıf yanlar:
- Kapsam 12 BTY (5-6. sınıf) + 10 Fen (elektrik 5, 6, 8) + 13 lise Bilgisayar Bilimi kodu. **7-8. sınıf BTY yok**, ortaokul seçmeli (Robotik Kodlama ve YZ), Teknoloji ve Tasarım yok (`DOGRULANMADI` listesi bunu söylüyor). Robotik kursu 7-8. sınıf hedefli ama kodları lise kodu.
- 5-6. sınıf yapay zekâ kazanımları (BTY.5.5.x, 6.5.x) yalnız `ai-muhendisligi`'ne (13+) eşli; 5-6. sınıf için YZ içeriği "Yakında" (`AI Keşif 10-12`). Kazanım var, ders yok.
- Eşleme düzeyi "kurs → kazanım listesi"; ünite/ders → kazanım değil. Öğretmen yıllık/ünitelendirilmiş plan (ÜYP) yazarken "şu hafta şu kazanımı karşılar" diyemez; yazdırılabilir "kazanım-hafta tablosu" yok.
- Okul "kazanımı karşıladı" belgesi isteyebilir; sayfa "karşılar demeyiz, ilgili deriz" diyor, doğru ama belge üretmiyor.

## 3. Okul altyapısı riskleri

Dış alan adı envanteri (kod taraması):

| Bağımlılık | Nereden yükleniyor | Risk |
|---|---|---|
| **Pyodide (Python)**: drone, ML, OpenCV, MuRoKo çalıştırıcıları | **`https://cdn.jsdelivr.net/pyodide/v0.26.4/full/`** (`public/pyodide/worker.js`, `cv-worker.js`, `muroko-worker.js`, `lib/drone/pyodide/worker.ts`, `lib/drone/whoop/py-worker.ts`); numpy, matplotlib, opencv paketleri de buradan | **Yüksek**: okul filtresi jsDelivr'i engellerse Python çalıştıran bütün lise içeriği ölür. Çalışma zamanı ~10 MB + numpy/matplotlib/opencv ~10-30 MB; 30 öğrenci aynı anda indirirse zayıf hatta tıkanır. Çözüm: Pyodide'i `public/` altından sun (kendi alan adı), HTTP önbellek başlığı, öğretmen için "ders öncesi ısındır" düğmesi |
| three.js, Blockly, çizgi/devre simülatörleri | npm paketi derlemeye gömülü; Blockly medyası `public/blockly/media` | Düşük |
| HDRI / doku (drone 3B) | `public/drone3d/hdri/studio_small_09_1k.hdr`, `/tex/*.jpg` (kendi sunucu, ~1,9 MB) | Düşük (CDN değil; `BASE='/drone3d'`) |
| MediaPipe modelleri + wasm | `public/mediapipe` (36 MB, kendi sunucu) | Düşük risk ama **36 MB** ve kamera izni; Chromebook'ta kamera politikasına bağlı |
| MuJoCo wasm | `public/mujoco` (31 MB) | Ağır ilk yükleme; eski PC'de bellek |
| Yazı tipi | `next/font/google` Poppins: derlemede indirilip kendi sunucudan veriliyor | Düşük |
| Ders videoları | `youtube-nocookie.com` iframe (`lesson-v2/lesson-video.tsx`) | Orta: MEB filtresi YouTube'u çoğunlukla engeller; video açılmazsa ders akışının kalan kısmı etkilenmiyor mu kontrol edilmeli |
| Wokwi (ESP32) | `wokwi.com` dış bağlantı (`components/kurs/course-pages.tsx`) | Orta: yalnız IoT/ileri içerik |
| AI öğretmen / koç | Sunucu üzerinden dış LLM API (`lib/llm`, `lib/tutor`), istemci doğrudan değil | Tarayıcı açısından sorun yok; KVKK ve maliyet açısından okul ayarından kapatılabiliyor (iyi) |

Diğer risk notları:
- **Çevrimdışı/PWA yok** (service worker, manifest yok): bağlantı kopunca sayfa ölür; ilerleme sunucuya bağlı.
- **Eski PC / Chromebook**: üç.js 3B drone, MuJoCo ve MediaPipe ağır; düşük kaynak/2B modu veya cihaz uyarısı görmedim. Python lab'ları Pyodide (WebAssembly) ister; ChromeOS'ta çalışır, eski Windows 7/IE'de çalışmaz (modern tarayıcı şartı duyurulmuyor).
- **Eşzamanlı yük**: rate-limit bellek içi, tek sunucu örneği varsayımı (`rate-limit.ts` yorumu); 30-90 öğrencinin aynı dakikada açılması için yük testi yok.
- **Okulda tek IP**: giriş limiti (§1 #8), ayrıca yorum/lig/AI-koç IP limitleri de aynı soruna açık olabilir (taranmadı).
- **Güvenlik duvarı beyaz listesi dokümanı yok**: BT koordinatörünün "hangi alan adlarını açayım" listesi yazılı değil (robotix.macademia.com.tr, cdn.jsdelivr.net, youtube-nocookie.com, wokwi.com). İlk iş bunu yazmak.
- Canlıda yalnız `curl` ile sayfa boyutları ölçüldü: `/okullar` ~141 KB, `/ogretmen/demo` ~96 KB, `/konular` ~76 KB HTML; JS paket boyutu ve gerçek açılış süresi ölçülmedi (tarayıcı gezintisi yapılmadı).

## 4. İçerik kapsamı: kademe başına yaklaşık ders saati

Hesap: DB modüllerinin `durationMin` toplamı (kaynak: `packages/db/src/content/*`); kodlu kurslar için ünite sayısı × ünite başı tahmin. `durationMin` öğrenci kendi hızında süredir; sınıfta kurulum/geçiş için ~%30 ekleyin. Zamanlanmamış atölyeler (Bloklarla kodlama, Oyunlar, Sahne, Robot atölyesi, Robotun Gözleri, AI atölyesi, Arena) bu toplama **dahil değil**, üstüne eklenir. 1 ders saati = 40 dk; bir dönem ≈ 14 hafta ≈ 9,3 saat (haftada 1 saat) veya 18,7 saat (2 saat).

| Kurs | Birim | Dakika | Saat |
|---|---|---|---|
| ScratchJr | 10 ders | 265 | 4,4 |
| Scratch ile oyun | 16 ders | 515 | 8,6 |
| Mikro Kart | 30 ders (6 hafta) | 741 | 12,4 |
| Oyun Atölyesi | 30 ders (6 hafta) | 758 | 12,6 |
| Arduino Temelleri | 35 ders (7 hafta) | 891 | 14,9 |
| Sensörler ve Projeler | 40 ders (8 hafta) | 1135 | 18,9 |
| Robotik | 40 ders (8 hafta) | 1210 | 20,2 |
| AI Mühendisliği | 40 ders (8 hafta) | 1170 | 19,5 |
| Drone Akademisi | 24 ünite | tahmin 40 dk/ünite | ~16 |
| Makine öğrenmesi | 48 ünite | tahmin 20 dk/ünite (planlayıcının etkinlik süresi) | ~16 |
| Robot kolu | 10 ünite | tahmin 40 dk/ünite | ~7 |

Kademeye göre (menü ve `lib/learning-paths.ts` bant eşlemesine göre):

| Kademe | Zamanlı içerik (çakışmalar çıkarılmış) | Saat | Bir dönemle (9-19 saat) ilişkisi |
|---|---|---|---|
| Okul öncesi - 2. sınıf | ScratchJr | ~4 (+ zamansız atölyeler) | Yarım dönem; ikinci yarı için içerik yok |
| 3-4. sınıf | Scratch 8,6 + Mikro Kart 12,4 + Oyun Atölyesi 12,6 | ~34 | 1 dönem doyurur, 2-3 dönem yeter |
| 5-6. sınıf (BTY dersi) | Oyun Atölyesi + Mikro Kart + Scratch (aynı kurslar paylaşılıyor); YZ kursu 13+ | ~25-34 | Kodlama/elektronik yeter; **BTY'nin YZ teması karşılıksız** (AI Keşif "Yakında") |
| 7-8. sınıf | Arduino 14,9 + Sensörler 18,9 + Robotik 20,2 (+ AI Müh. 19,5, 13+) | ~54-74 | En zengin kademe; 2-3 dönem |
| Lise | Sensörler + Robotik + AI Müh. (~58) + Drone ~16 + ML ~16 + Robot kolu ~7 (+ Mühendislik yolu, STM32, RPi, IoT, OpenCV) | ~100+ | Fazlasıyla yeter; sorun içerik azlığı değil **seçim ve sıralama** |

Yorum: 3. sınıftan lise sonuna içerik hacmi yeterli; öğretmenin asıl sorusu "bu dönem ne yaparım?" ve buna cevap veren dönem planı yalnız 3 kodlu kurs için var (14 hafta, §2), DB kursları için "hafta = ünite".

## 5. İlk okulda pilot için ZORUNLU liste

Sıra önem sırasıdır. Hepsi kapanmadan "öğretmen tek başına kullanır" denmemeli.

1. **Öğrencinin ödevi görmesi** (§1 #10): panelde sınıf ödev listesi + teslim tarihi + tamamlandı durumu. (M)
2. **QR giriş limitini okul NAT'ına göre düzelt** (§1 #8): IP başına 30/15 dk → başarısız denemeleri say, IP limitini artır. (S)
3. **Pyodide'i kendi sunucundan ver, jsDelivr bağımlılığını kaldır** ya da en azından okul BT'ye yazılı beyaz liste ver + öğretmene "dersten önce ısındır" ön yükleme sayfası. (M)
4. **Pilot lisans/koltuk açma yolu** (SQL betiği ya da admin ekranı) ve PAYWALL kapalı olduğunun doğrulanması. (S-M)
5. **İkinci öğretmen ekleme (davet) + öğrenci düzenleme/çıkarma** (§1 #3, #7). Yedek: pilotta tek öğretmen, ad hataları için elle SQL. (M)
6. **Öğretmen başlangıç kılavuzu**: 1 sayfa "İlk ders" + QR kart basımı + 5 dk video + güvenlik duvarı alan adı listesi + sorun bildirme kanalı. (M)
7. **Dönem alt kümesi önerisi**: kademe başına "bu dönem şu 12 ünite" (özellikle ML/drone planı); 5-6. sınıf için hangi içeriğin BTY'yi karşıladığı net tek sayfa. (M)
8. **Yük ve cihaz testi**: 30 eşzamanlı öğrenci (giriş + Pyodide başlatma), Chromebook ve eski PC'de açılış süresi, akıllı tahta 1366x768. (M)
9. **Dönem sonu**: sınıf arşivle + rapor tarih aralığı. (S-M, pilot sonuna kadar yetişebilir)

Pilot dışı (ertelenebilir): veli portalı, e-Okul aktarımı, çevrimdışı/PWA, MEB 7-8. sınıf kodları.

## 6. Güçlü yönler (kısaca)

- Öğrenci için e-posta gerekmez, QR kart ve CSV toplu ekleme gerçekten öğretmen emeğini azaltıyor.
- Raporlar dürüst: "biçimlendirici, not yerine geçmez" her çıktıda; MEB eşlemesi doğrulanmışı doğrulanmamıştan ayırıyor.
- Ders planı müfredattan üretiliyor; "ödev olarak ata" planı ödev akışına bağlıyor.
- AI koç, lig ve sınıf içi görünürlük okul ayarından kapatılabiliyor; reklam ve öğrenci mesajlaşması yok.
- Demo sayfası (`/ogretmen/demo`) giriş istemeden panelin gerçek görünümünü satış için gösteriyor.
