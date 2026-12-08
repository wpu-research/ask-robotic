# Ürün Konseyi 3 — Pazar, Rakipler, Konumlandırma, Fiyat (EdTech analisti)

Tarih: 2026-12-08. Yöntem: web araştırması (arama özetleri + birkaç sayfa okuma). Doğrulama işaretleri:
**[D]** = resmî/birincil kaynakta görüldü, **[İ]** = ikincil kaynak (blog, satıcı, haber), **[?]** = doğrulanamadı / çıkarım.
Rakam ve fiyatlar araştırma anındaki arama özetlerinden; teklif vermeden önce her rakip sayfasından yeniden doğrulanmalı.

## 0. Repodaki mevcut durum (kıyas için)
- README/strateji: 5-18 yaş, donanımsız, TR+EN, blok -> Arduino/mikro kart -> robotik -> AI, drone akademisi, öğretmen paneli, kazanım eşlemesi. (`README.md`, `docs/strateji-okul-platformu.tr.md`)
- Kodda fiyat: Bireysel 249 TL/ay, 1.990 TL/yıl; Aile (6 kişi) 399 TL/ay, 2.990 TL/yıl. **Yer tutucu, iş kararı değil** (`apps/web/src/lib/pricing.ts`). Okul: "koltuk lisansı, bize yazın" (fiyat yok); `licenses` tablosu koltuk sayılı. Strateji belgesi: okul fiyatı bireyselin belirgin altında, kademeli; "pilotta test edilir" (§ fiyat referansları).
- /okullar ve /fiyatlar sayfalarında okul fiyatı yayımlanmıyor; vaat: sınıf yönetimi, öğretmen paneli, koltuk lisansı, donanım gerekmez.

## 1. Pazar büyüklüğü göstergeleri

| Gösterge | Değer | Kaynak |
|---|---|---|
| Toplam örgün okul (2025-26) | 75.012 (59.914 resmî, 15.094 özel, 4 açık öğretim) **[İ, MEB verisi haberlerde]** | https://www.elipshaber.com/meb-turkiyede-177-milyon-ogrenci-orgun-egitim-aldi , https://sivas360.com/gundem/meb-2025-2026-orgun-egitim-istatistiklerini-acikladi/26766757 |
| Toplam öğrenci | 17,70 milyon; resmî 15,17 milyon; **özel 1,485 milyon**; açık öğretim 1,05 milyon | aynı |
| 2024-25 | 14.700 özel okul, 1.539.579 özel okul öğrencisi, özel payı %9,1 (okul öncesi %18,8, ilkokul %6,1, ortaokul %7,0, ortaöğretim %11,6) **[D]** | https://sgb.meb.gov.tr/www/quot2024-2025-orgun-egitim-istatistikleri-yayimlandiquot/icerik/771 |
| Eğilim | Özel okul sayısı +394, öğrenci sayısı ~55 bin azalış (2024-25 -> 2025-26); küçülen öğrenci / artan okul sayısı = okullar arası rekabet baskısı **[İ]** | https://www.gazetekadikoy.com.tr/egitim/ozel-okul-sayisi-artti-ogretmen-sayisi-azaldi |
| Özel okul öğretmeni | 144.581 (2025-26) **[İ]**; önceki yıl 177.738 ile sayım yöntemi farkı olabilir **[?]** | yukarıdakiler |

Hesap (benim, varsayım): 1,485 mn özel okul öğrencisi içinde okul öncesi dahil; ilkokul+ortaokul+lise payı ~1,2-1,3 mn **[?]**. Ulaşılabilir ilk dilim (özel ilk/ortaokul/lise, kurumsal zincir ve orta-üst segment) bunun %15-25'i alınırsa ~200-300 bin öğrenci. Öğrenci başı 300-400 TL ile **teorik 60-120 milyon TL/yıl** ana pazar (TAM değil SAM, **[?]** tahmin). Devlet okulları: 15,2 mn öğrenci ama ödeme kapasitesi ve süreç farklı (bkz. §3).

### Müfredat talebi (MEB)
- Türkiye Yüzyılı Maarif Modeli (TYMM) kapsamında Bilişim Teknolojileri ve Yazılım (BTY) programı yenilendi; 5-6. sınıf programı Eylül 2025 tarihli **[D]**: https://mufredat.meb.gov.tr/Dosyalar/202591115327350-bili%C5%9Fim%20d%C3%B6p.pdf
- Ortaokul **Robotik Kodlama** seçmeli dersi TYMM sitesinde ünite/tema sayfalarıyla var **[D]**: https://tymm.meb.gov.tr/ortaokul-robotik-kodlama-dersi/unite/1576 ; eski program PDF (ünite süreleri 4-24 ders saati): https://tegm.meb.gov.tr/meb_iys_dosyalar/2023_11/23174032_robotikkodlamadersiogretimprogrami_03.23.pdf
- Lise/mesleki BTY 2023 programında "robotik kodlama" modülü var, ön koşul "programlamaya giriş ve algoritma" **[D]**: https://meslek.meb.gov.tr/upload/krl/Secmeli_Dersler/Bili%C5%9Fim%20Teknolojileri%20ve%20Yaz%C4%B1l%C4%B1m%202023-109.pdf
- Blog kaynaklara göre Robotik Kodlama I-II, Yapay Zekâ Uygulamaları I-II, Dijital Sanatlar I-II seçmeli dersleri tanımlandı; Arduino devre/sensör/motor işleniyor **[İ, resmî programdan doğrulanmalı]**: https://bilisimussu.com.tr/blog/meb-2026-mufredati-robotik-kodlama-yapay-zeka-okullar , https://www.kidsandkods.com.tr/blog/meb-2026-mufredati-degisti-cocugunuzun-kodlama-egitimi-icin-bilmeniz-gereken-her-sey . Haftalık ders saati ve zorunlu/seçmeli statüsü bu kaynaklardan **doğrulanamadı [?]**.
- Kamu tarafı: FATİH kapsamında 668 bin etkileşimli tahta, 2026'da 50 bin tahta planı, EBA'da 178.934 dijital içerik **[İ]**: https://yegitek.meb.gov.tr/meb_iys_dosyalar/2025_03/12112722_projeenvanteri2025.pdf (envanter, 2025 için 30.000 tahta alımı **[D]**). Devlet içerik/yazılım alımı merkezî ve ağırlıkla donanım odaklı; okul bazlı yazılım lisansı satışı için net kanal **bulunamadı [?]**.

Çıkarım: MEB seçmeli robotik/AI dersleri **öğretmenin elinde uygulamalı materyal ve donanım yok** sorununu doğuruyor; donanımsız, kazanım eşlemeli platform bu boşluğa oturuyor. Kolej zincirlerinin toplam sayısı/öğrenci sayısı için güvenilir bir kaynak bulamadım **[?]**; kolej sitelerinden robotik kodlama verdikleri görülüyor (Çamlıca https://www.camlicakoleji.com.tr/p570-ilkokul-robotik-kodlama , Okyanus https://www.okyanuskoleji.k12.tr/s/okyanus-ta-egitim/ustun-zek-lilar-egitimi/robotik-kodlama/ , Sınav https://erzurumsinavkoleji.com/bilisim-teknolojileri/ , Kent https://www.kentkoleji.com.tr/yazilim). Bu, rakibin zaten okul içinde **hazır bir dersi/setiyle** bulunduğunu gösterir.

## 2. Satın alma süreci ve karar vericiler

Doğrudan sektör araştırması/anketi **bulunamadı [?]**; aşağıdakiler saha tecrübesi + dolaylı kaynaklardan çıkarım.

| Rol | Etki | Gözlem / kaynak |
|---|---|---|
| Kurucu / okul sahibi / genel müdür (özel) | Bütçe ve son karar | Tedarikçiler (ör. Kodlama Vadisi) yıllık plan, aylık rapor, veli semineri ile **müdür ve veli iletişimini** hedefliyor **[İ]**: https://kodlamavadisi.com/ |
| BT / robotik öğretmeni, zümre | Teknik eleme, set/müfredat önerisi | Forumda yeni BT öğretmenleri set ve müfredat tavsiyesi soruyor; Pinoo gibi firmalar müfredat paylaşıyor **[İ, tek forum]**: https://www.bilgisayarbilisim.net/konular/%C3%96zel-okulda-bili%C5%9Fim-teknolojileri-%C3%B6%C4%9Fretmeni-olarak-%C3%A7al%C4%B1%C5%9Fmak.184349/ |
| Veli | Talep ve kayıt kararı | Veli talebi müdüre iletilebilir **[İ, firma blogu]**; kayıt döneminde "robotik/AI/STEM" vitrin argümanı **[?]** |
| Devlet okulu | Müdür + MEM/zümre; ücretsiz araçlar baskın | Kodla Büyü: yalnız devlet okulu öğretmeni kaydolur, ücretsiz **[İ]**: https://destek.kodlabuyu.com/ |

KVKK: Okul veri sorumlusu, platform veri işleyen. Yabancı bulut/uzaktan erişim yurt dışı aktarım sayılabilir; 7499 sayılı Kanun (01.06.2024) sonrası standart sözleşme gerekir, açık rıza düzenli akışa dayanak olmaz **[İ, hukuk büroları; resmî rehberle doğrulanmalı]**: https://halilbakirci.av.tr/yabanci-bulut-saas-kvkk-yurt-disina-veri-aktarimi-2026/ , https://www.egitimajansi.com/haber/kvkkden-uzaktan-egitim-platformlariyla-ilgili-uyari-haberi-75929h.html . Çocuk verisi + AI tutor için bu, satış itirazı (ve fırsat: Türkiye'de barındırma) olacak. Repoda `consents` tablosu ve veli onayı var; barındırma yeri (Railway) bu açıdan kontrol edilmeli.

### Bütçe dönemleri
- Özel okul kayıt takvimi: Ocak-Şubat tanıtım, Şubat-Mart bursluluk/kabul sınavı, Nisan-Mayıs erken kayıt zirvesi, Haziran sonu erken kayıt kapanışı; kayıt ücretleri Nisan-Eylül tahsil edilir; LGS taban puanı Temmuz, kayıt yaz boyunca **[İ]**: https://okul.com.tr/aileler-icin/makaleleri/ozel-okul-kayit-takvimi-403 , https://dogruokul.com/blog/ozel-okul-kayit-takvimi-2026
- Dönem sonu 30 Haziran. Çıkarım **[?]**: karar penceresi **Ocak-Mayıs (veliye vitrin olarak satmak için)** ve **Ağustos-Eylül (yeni dönem planı)**. Alım takvimi için doğrudan kaynak yok. Pilot: Eylül-Ocak dönemi.
- Ortalama okulun dijital sınıf/akıllı tahta/lab yatırımı 2,5-4 mn TL **[İ]** (https://www.tekme.org/ozel-okul-kurma-maliyeti-2026/ kaynak listesinde geçti, sayfa ayrıca doğrulanmadı **[?]**).

## 3. Rakip haritası

Özet tablo (K = kit gerekir mi, TR = Türkçe, ÖP = öğretmen paneli, MEB = MEB uyumu iddiası):

| Rakip | Ne sunuyor | Fiyat | K | TR | ÖP | MEB |
|---|---|---|---|---|---|---|
| **Robotistan** | Donanım e-ticaret + okul lab paketleri + Kodris Studio satışı | AR-1000 lab 6.841 TL KDV dahil; okul öncesi lab 5.344 TL; Cubetto 16.071 TL; Kodris Studio 1.699 TL (1 yıl bireysel) | **Evet** (set) | Evet | Pakete göre **[?]** | Set satışı, ders uyumu **[?]** |
| **Kodris / Kodla Büyü** | Python öyküleştirilmiş online platform, 7-16 yaş, ~300 sahne | Bireysel 1.699 TL/yıl (Robotistan); **devlet okulu öğretmeni için ücretsiz** (Kodla Büyü); okul toplu lisansı **fiyat bulunamadı [?]** | Hayır | Evet | Evet (öğretmen sınıf kurar) | "Ankara Üniversitesi onaylı müfredat" iddiası **[İ]** |
| **Pinoo** | Kit + sınıf seti + müfredat (2-12. sınıf, 28 hf/sınıf) | Okul seti 19.499 TL; sınıf seti 179.000 TL (12 sınıf paketi + yazıcı 199.000 TL) | **Evet** | Evet | Müfredat/eğitim **[?]** | **[?]** |
| **Kodlama Vadisi** (örnek) | Okula yerinde branş dersi: öğretmen+malzeme+rapor | Teklifle; yalnız anekdot: özel okul saat ücreti 250-750 TL **[İ forum]** | Evet | Evet | Aylık rapor | **[?]** |
| **Morpa Kampüs** | Bireysel/okul portal (kodlama paketi) | Kodlama paketi üyeliğe ek 850 TL (1.699 TL liste) **[İ]**; kurumsal fiyat **bulunamadı** | Hayır | Evet | **Evet** (öğretmen, yönetici, veli) | **[?]** |
| **Algorithmics (Algoritma Okulu olarak aranan)** | Franchise/online canlı kodlama, Scratch/Python, 5-17 yaş; kolej/kurs işbirliği | İstanbul Algoritma: 16 hf 30.000 TL (bireysel) **[İ]** | Hayır | Evet | Canlı eğitmen | **[?]** |
| **BlocKodlama** | Ortaokul BTY için TYMM uyumlu yerli platform: Türkçe blok dil, Arduino, sınıf yönetimi, sınav merkezi | Bulunamadı **[?]** | Hayır (Arduino dersleri set isteyebilir **[?]**) | Evet | Evet | **TYMM uyumlu iddiası** |
| **Codi, Hacker Can** | Öğretmen ders tasarım; Türkçe kodlama platformu | **[?]** | Hayır | Evet | Kısmen | **[?]** |
| **Okulistik, Vitamin, Twin, Kodla Gel** | Arama sonuçlarında kodlama paketi bilgisi çıkmadı | **Doğrulanamadı [?]** | — | — | — | — |
| **MEB EBA / Code.org (MEB kullanır)** | Ücretsiz devlet içeriği; Code.org BT programının 5-6. sınıf kısmında yer alıyor | Ücretsiz | Hayır | Evet | EBA tarafı var | **Resmî** |
| **Code.org** | K-12 CS, tamamen ücretsiz, Türkçe sayfa var | Ücretsiz | Hayır | Evet | Evet | Dolaylı (MEB kullanımı) |
| **Scratch / micro:bit MakeCode** | Blok kodlama; Scratch Türkçe arayüz (topluluk çevirisi) | Ücretsiz | micro:bit için kart **evet** | Evet (Scratch) | Sınırlı | Dolaylı |
| **Tinkercad** | Ücretsiz Autodesk; Circuits (Arduino sim) + sınıf yönetimi | Ücretsiz | Hayır | Arayüz TR **[?]** | **Evet** (sınıf) | Hayır |
| **VEXcode VR** | Sanal robot oyun alanları, blok; Python ücretli | Ücretsiz blok; Enhanced 199 $/eğitmen/yıl; Premium 499 $ | Hayır | Hayır **[?]** | Eğitmen lisansı | Hayır |
| **CoderZ** | Sanal robotik (blok/Python), lig | Okul lisansı 2.400 $/yıl sınırsız öğrenci (dışarıya 240 öğrenci sınırı), sınıf 660 $ (30 öğr.) (STEMfinity) | Hayır | Hayır **[?]** | Evet | Hayır |
| **Tynker** | K-12 blok->Python, Minecraft, okul planı | ~20 $/öğrenci (min 50), ~3.000-3.600 $ okul (400'e kadar) **[İ]** | Hayır | Hayır **[?]** | Evet | Hayır |
| **CodeCombat** | Oyunla Python/JS | Sınıf ~50 $/öğrenci/yıl **[İ, topluluk bildirimi]** | Hayır | Hayır **[?]** | Evet (öğretmen ücretsiz) | Hayır |
| **Wokwi (Classroom)** | Tarayıcıda Arduino/ESP32 simülatörü | 30 €/öğrenci/dönem (4 ay), min 5 öğrenci; üniversite/teknik odaklı **[D]** | Hayır | Hayır | Evet | Hayır |

Kaynaklar (satır sırasıyla): Robotistan https://www.robotistan.com/kodlama-robotik-laboratuvari , https://www.robotistan.com/ar-1000-super-kodlama-laboratuvari , https://www.robotistan.com/kodris-studio-ortaokul ; Kodris/Kodla Büyü https://www.kodris.com/about.html , https://destek.kodlabuyu.com/ ; Pinoo https://pinoo.io/products/pinoo-sinif-seti-okullara-ozel-egitim-i%CC%87cerik-ve-mufredat , https://pinoo.io/collections/urunler/okul-setleri ; Kodlama Vadisi https://kodlamavadisi.com/ ; Morpa https://www.morpakampus.com/kodlama , https://aktivasyon.morpakampus.com/aktivasyon.asp?page=ogretmen_belge ; Algorithmics https://istanbul.alg.academy/ , https://istanbulalgoritma.com/en/ ; BlocKodlama https://blockodlama.com/robotik-kodlama-dersi/ ; Code.org https://code.org/tr , https://www.robincode.org/mecodeorg/ ; Tinkercad https://thelearningstandard.org/apps/tinkercad ; VEXcode VR https://www.vexrobotics.com/vexcode/vr ; CoderZ https://stemfinity.com/products/coderz-adventure-school-license ; Tynker https://shop.tynker.com/products/elementary-classroom-plan , https://thelearningstandard.org/apps/tynker-for-schools-premium-elementary-school-plan ; CodeCombat https://www.myengineeringbuddy.com/blog/codecombat-reviews-alternatives-pricing-offerings/ ; Wokwi https://wokwi.com/classroom .

Not: Sınıf başına tahmini maliyetler: kit tabanlı çözümde Pinoo sınıf seti 179.000 TL, kitler dolapta kalma/kayıp/bakım riski taşır (bu risk argümanı strateji belgesinde de var). Robotistan'ın okul lab paketleri bireysel set fiyatında listeli; toplu teklif gerekir.

## 4. Konumlandırma boşluğu ve farklılaşma

Rakiplerde üç küme var: (a) **Donanım+müfredat paketleri** (Robotistan, Pinoo, Kodlama Vadisi) pahalı, kit ve öğretmen eğitimi gerekir; (b) **Yerli yazılım** (Kodris, Morpa, BlocKodlama) Python/blok ağırlıklı, robotik/elektronik/drone sim yok; (c) **Global ücretsiz/sanal robotik** (Tinkercad, VEXcode VR, CoderZ, Wokwi) Türkçe, MEB kazanımı ve TR veri/okul desteği yok.

**Boşluk:** "Kitsiz **robotik + elektronik + drone + AI** laboratuvarı, **Türkçe, MEB kazanım eşlemeli, öğretmen panelli**". Bu kombinasyonu birebir sunan bulunamadı **[?, kapsamlı bir tarama değil; BlocKodlama en yakın, içeriğini ayrıca incelemeli]**.

Farklılaşma ekseni (savunulabilirlik sırası):
1. **Donanım bütçesi sıfır, her öğrenciye kendi laboratuvarı** (Pinoo sınıf seti 179 bin TL'ye karşı). Kayıp/kırılma/bakım yok, evde de devam.
2. **MEB seçmeli Robotik Kodlama / Yapay Zekâ dersi için hazır ders planı + kazanım eşleme**: öğretmen çıkışı problemi (alan öğretmeni yok) çözümü. Kanıt: kazanım-ders eşleme tablosu ve örnek yıllık plan yayımlanmalı.
3. **Drone 3B lab + Python + TEKNOFEST hazırlığı**: okul vitrini; rakip listede karşılığı yok **[?]**.
4. **Adaptif tekrar + öğretmen/veli raporu**: Morpa/Kodris'te panel var, ancak "kazanım bazlı gelişim raporu" farklılaştırıcı olabilir; kıyaslama yapılmadı **[?]**.
5. **TR barındırma + KVKK paketi** (satış itirazını kaldırma).

Riskler: Kodris/Kodla Büyü ve Code.org/Scratch ücretsizliği devlet okullarında fiyat çıpasını sıfıra çekiyor; "gerçek elektronikle çalışma" hissi isteyen okullar kit tercih edebilir; MEB uyumu iddiası resmî onay değil, **resmî onay/ ders materyali statüsü yok** (bu açıdan EBA/Kodris iddiaları ile eşitlenmeli; "uyumlu" ile "onaylı" ayrımına dikkat).

## 5. Fiyatlandırma önerisi (hipotez, pilotta test edilecek)

Çıpalar: Kodris bireysel 1.699 TL/yıl; Morpa 850-1.699 TL; Tynker ~20 $/öğrenci/yıl (min 50); CodeCombat ~50 $; Wokwi 30 €/dönem; CoderZ okul 2.400 $ düz; Pinoo sınıf seti 179.000 TL (kit). Kur: ~USD/TRY için güncel değer doğrulanmadı **[?]**; aşağıdaki TL rakamları bu çıpalardan **benim önerim**, kaynaklı değil.

Mevcut bireysel yer tutucu (1.990 TL/yıl) Kodris'in üstünde; okul lisansı bunun belirgin altında olmalı (strateji belgesiyle uyumlu).

| Kademe | Kapsam | Öneri (KDV hariç) |
|---|---|---|
| **Pilot** | 1 sınıf/şube (en çok 60 öğrenci), 1 dönem, öğretmen eğitimi (2 saat) | **Ücretsiz veya 5.000 TL sabit**; karşılığında referans + veri |
| **Okul Başlangıç** | 100-300 öğrenci, tek kademe (ilk/orta/lise), öğretmen paneli, kazanım raporu | **~300 TL/öğrenci/yıl** (min 100 öğr.) |
| **Okul Standart** | Tüm kademeler, drone lab + Python + TEKNOFEST modülü, veli raporu | **~450 TL/öğrenci/yıl** |
| **Kolej/Zincir (kampüs)** | 500+ öğrenci, çok kampüs, SSO/KVKK sözleşmesi, ortak yarışma | **~250-300 TL/öğrenci/yıl**, çok yıllı sözleşme (2-3 yıl) |
| **Alternatif: kampüs düz fiyat** | Sınırsız öğrenci (CoderZ modeli) | 40.000-120.000 TL/yıl öğrenci sayısı bandına göre |
| **Öğretmen** | Ücretsiz, süresiz (Morpa/Tinkercad normu) | 0 |
| **Devlet okulu** | Veli bağışı/OAB, belediye veya MEM ile toplu; ücretsiz öğretmen hesabı + öğrenci başı sembolik | **~100 TL/öğrenci/yıl veya ücretsiz çekirdek** (Kodris/Code.org çıpasına karşı); **[?]** satış kanalı belirsiz |

Gerekçe: öğrenci başına 300-450 TL (yıllık) = 30-45 TL/ay; Kodris bireysel liste fiyatının %18-27'si, Pinoo 179 bin TL'lik sınıf setine karşı 100 öğrencilik tüm okul için 30-45 bin TL. Haftada 1 ders/öğrenci için "veli faturası"na yansıması ihmal edilebilir. Tynker (~20 $) ile aynı büyüklük sınıfı. Not: bunlar çıpalardan çıkarılmış hipotez; Bkz. §6 pilot görüşmeleri.
İlkeler: yıllık peşin fatura; dönemlik (Eylül-Ocak) ek seçenek; sözleşmede KDV ayrı; erken kayıt indirimi (Mart-Mayıs imzalayana %15, veli-vitrin kampanyasıyla); enflasyon nedeniyle TL fiyat yıllık güncelleme maddesi. Drone/TEKNOFEST ve AI tutor eklenti olarak ayrılabilir (+100 TL/öğrenci).

## 6. Satış kanalları

1. **Doğrudan okul satışı (özel okul/kolej):** kurucu + müdür; ilk 5 pilot okul. Argüman: "Veliye vitrin + MEB seçmeli robotik/AI dersi hazır". Zaman: Şubat-Mayıs (kayıt vitrini) ve Ağustos (yeni yıl planı).
2. **Kolej zincirleri / eğitim holdingleri:** tek sözleşme çok öğrenci; ilk referans için en yüksek kaldıraç. Zincir listesi ve öğrenci sayısı çıkarılmalı **[?]**.
3. **Bayi/ortak kanal:** Robotistan/Pinoo gibi donanımcılar kendi okul müşterilerine "kitsiz tamamlayıcı" olarak satabilir veya rakip; eğitim danışmanlık firmaları (Kodlama Vadisi tipi) bizim platformu öğretmen yerine kullanabilir (white-label **[?]**).
4. **Öğretmen odaklı (bottom-up):** ücretsiz öğretmen hesabı + ders planı + sertifika (MEB hizmet içi / ÖBA yok sayılır **[?]**); BT zümresi tavsiyesi; öğretmen forumları/Telegram/WhatsApp, eğitmen webinarı.
5. **Veli kanalı:** bireysel/aile planı, okuldan gelen davetle (okul lisansı olmayan velilere).
6. **Yarışma/vitrin:** TEKNOFEST hazırlık, okul ligi (`class_leagues`), okul içi arena etkinliği; basın/vitrin içeriği okula PR üretir.
7. **Devlet:** MEM/belediye ilçe paketleri, OAB, Kodla Büyü benzeri ücretsiz çekirdek; satın alma yolu belirsiz, ikinci aşama.

## 7. Öneriler (konsey için)
1. Öncelikli segment: orta-üst özel okul ve kolej, ortaokul (5-8) + lise robotik/AI seçmeli ders. İlkokul ikinci dalga.
2. Fiyatı kamuya "bize yazın" yerine **"öğrenci başı yıllık, KDV hariç, min 100"** olarak göster; pilotu ücretsiz yap.
3. Kazanım eşleme + örnek yıllık ders planı + veli raporu örneğini "/okullar" sayfasının merkezine koy; MEB onaylı değil "uyumlu" ifadesi kullan.
4. KVKK/barındırma notu (veri işleyen sözleşmesi, TR barındırma kararı).
5. Rakip derinleştirme (yapılmadı): BlocKodlama içerik/fiyat, Kodris kurumsal teklif, Morpa kurumsal, Okulistik/Vitamin/Twin/Kodla Gel varlık doğrulaması, kolej zinciri öğrenci sayıları.
