# Ürün Konseyi 4: Pazarlama ve Satış Hazırlığı Denetimi

Tarih: 2026-12-08 · Kapsam: robotix.macademia.com.tr (MacademiaX), okul satışı · Yöntem: kod okuma (`app/okullar`, `app/fiyatlar`, `components/landing`, `i18n/tr/{landing,schools}.ts`, `api/okul-teklif`, `lib/okul-teklif*.ts`, `lib/pricing.ts`, `lib/brand.ts`, `app/sitemap.ts`, `app/robots.ts`, `docs/tanitim/senaryo.md`, `docs/strateji-okul-platformu.tr.md`) + canlı sitede yalnız GET isteği (curl). Canlıda form gönderilmedi, kod değiştirilmedi.

## 0. Özet hüküm

Ürün tarafı okul satışına büyük ölçüde hazır; satış tarafı (takip süreci, ölçüm, güven belgeleri, fiyat) hazır değil. Teknik olarak "form çalışıyor" ama bir okul müdürü formu doldurduktan sonra ne olacağı, kaç para ödeyeceği ve verisine kimin baktığı konusunda kanıt bulamıyor. En büyük üç risk: (1) ölçüm yok, hunide ne olduğunu göremiyoruz; (2) fiyat ve sözleşme yok, "görüşmede netleşir" satışı yavaşlatır; (3) yasal metinlerde canlıda görünen `[HUKUKÇU]` / `[YAPILACAK]` notları, KVKK güvenini bozuyor.

## 1. Eksikler, önem sırasıyla

Efor: S = yarım gün altı, M = 1-3 gün, L = 1 hafta üstü ya da dış bağımlılık.

| # | Önem | Eksik | Kanıt | Düzeltme | Efor |
|---|---|---|---|---|---|
| 1 | Kritik | Canlı yasal metinlerde taslak notları görünüyor | Canlıda `/yasal/kvkk-aydinlatma`: 3 `HUKUKÇU`, 3 `YAPILACAK`, 6 "taslak"; `/yasal/mesafeli-satis`: 6 `HUKUKÇU`. Kaynak: `app/yasal/metinler.ts`. Yurt dışı aktarım (Railway, Anthropic) hukukçuya bırakılmış | Hukukçuya gönder, notları kaldır; okul için ayrıca "Veri İşleme Sözleşmesi" şablonu hazırla. Tamamlanana dek okul sayfasından KVKK metnine yönlendirmeyi koruyup "güncelleniyor" demek yerine metni hızla bitir | M (hukukçu bağımlılığı: L) |
| 2 | Kritik | Hiç analytics/ölçüm yok | Canlı HTML'de gtag, plausible, umami, clarity, posthog yok; kodda yalnız ilgisiz eşleşmeler. Form hunisi (okullar görüntüleme → form başlatma → gönderim) görünmez | Çerezsiz, KVKK dostu bir araç (Plausible/Umami self-host) + olaylar: `okullar_view`, `teklif_form_start`, `teklif_submit`, `demo_panel_open`, `basla_click`. UTM'yi forma gizli alan olarak taşı | S-M |
| 3 | Kritik | Teklif talebi takibi yok: durum, sahip, sonraki adım, hatırlatma | `school_leads` tablosu (`packages/db/src/schema/index.ts:374`) yalnız form alanları + tarih; durum/atanan/notu yok. `admin/okul-teklif` yalnız liste + CSV. Bildirim `LEAD_NOTIFY_TO` + SMTP ortam değişkenine bağlı; ayarlı değilse sessizce atlanır, hata da yutulur (`void Promise.allSettled`) | (a) Bildirimin canlıda gerçekten gittiğini doğrula (test kaydı Murat'ın kendi adresiyle, yalnız yerelde); (b) `status` (yeni/arandı/demo/pilot/kayıp), `owner`, `nextActionAt`, `lostReason` alanları; (c) 24 saat içinde dönülmemiş talep için uyarı; (d) okula otomatik "talebiniz alındı" e-postası; (e) alternatif: kayıtları CRM'e (HubSpot/Sheets) aktar | M |
| 4 | Yüksek | Okul fiyatı ve lisans modeli yok; "fiyat görüşmede netleşir" | `/fiyatlar` yalnız bireysel (249 TL/ay, 1.990 TL/yıl) ve aile (399 / 2.990); `lib/pricing.ts` başlığı "FİYATLAR YER TUTUCU". Okul için tek satır: "Okullar sayfasından bize yazın". Strateji belgesi §8 "öğrenci başı yıllık, kademeli" diyor ama rakam yok | Okul fiyatı kararı ver ve `/okullar`'a "Lisans modeli" bölümü ekle (öneri §3.4). Pilot sonrası kesinleşecek rakamı "pilot fiyatı" etiketiyle yayınla | M (karar: Murat) |
| 5 | Yüksek | Ana sayfa okul alıcısına konuşmuyor | `/` (MacademiaX) tüketici/öğrenci dili: "Robotiği yaparak öğren", ana CTA "Seviyeni Ölç". Okul mesajı sayfanın ortasında küçük bir "Kurumsal eğitimler" bölümü. Menü ayrımı yapılmış (son commit'lerde "Okullar için") ama hero okul müdürüne cevap vermiyor. Ayrıca ana sayfada "Üniversite dersi: Robotik / ESOF 323" kartı var; okul platformu kararında ESOF gizli kalacaktı (bellek notu) | Ana sayfa hero altına "Okul müdürüyseniz →" şeridi ya da hero'ya ikinci CTA; ESOF kartını okul akışından çıkar (yalnız /programlar'da kalsın). Dilkur alan adı zaten okul odaklı landing gösteriyor, aynı mantık MacademiaX'e de uygulanabilir (A/B) | S |
| 6 | Yüksek | SEO: canonical yok, og:url her sayfada kök adres, og:image yok | Canlıda `/`, `/okullar`, `/fiyatlar`: `og:url` = `https://robotix.macademia.com.tr` (sayfa yolu yok), `link rel=canonical` yok, `og:image` yok, `twitter:card=summary` (görselsiz), JSON-LD yok, `/manifest.webmanifest` 404. Paylaşılan WhatsApp/LinkedIn bağlantısı görselsiz ve yanlış URL'li önizleme verir (okul satışında bağlantı WhatsApp'ta dolaşır) | `metadata.alternates.canonical` her sayfada; sayfa bazlı `openGraph.url`; 1200x630 OG görseli (okul sayfasına özel); `Organization`+`EducationalOrganization`+`Course` JSON-LD; `/okullar` için `FAQPage` | S |
| 7 | Yüksek | Referans/sosyal kanıt yok | `/okullar`'da tek bir okul adı, alıntı, rakam, logo yok. Tek kanıt "örnek verili" demo paneli | Pilot başlayana kadar: "Üniversite robotik dersinin laboratuvarı olarak doğdu" (doğrulanabilirse sayı: kaç öğrenci/dönem), 1 kurucu/eğitmen kartı ve ders/soru sayıları ("~1.190 soru, ~350 beceri" strateji belgesinden, güncel sayı doğrulanmalı). Pilot sonrası: okul logosu + öğretmen alıntısı + 2 rakam | M (içerik pilota bağlı) |
| 8 | Yüksek | Satış materyali yok | `docs/` altında broşür, teklif şablonu, pilot sözleşmesi, sunum, ROI özeti yok. `docs/tanitim/` yalnız Drone Lab videosu (2 dk, tek modül); okul tanıtımı değil | §4'teki listeyi üret: 2 sayfalık PDF broşür, teklif şablonu, pilot protokolü (1 sayfa), VİS, öğretmen zaman tasarrufu tek sayfası, 8 dk okul sunumu | M-L |
| 9 | Orta | Form sonrası vaat tutarsız | Başarı mesajı (`components/dilkur/lead-form.tsx`): "bir iş günü içinde arayıp ücretsiz tanıtım dersini planlayacak" (Dilkur kopyası); `/okullar` formLead: "bir iş günü içinde dönüş yapalım. Fiyat ve pilot koşulları görüşmede netleşir". Form tek bileşen, MacademiaX ile Dilkur aynı metni kullanıyor; "ücretsiz tanıtım dersi" MacademiaX'te vaat edilen şey demo mu, canlı ders mi belirsiz. SLA'yı tutacak süreç (madde 3) yok | Vaadi gerçek sürece bağla: "1 iş günü içinde arayıp 15 dk çevrimiçi demo ayarlayalım". Başarı ekranına "bu arada demo paneli" bağlantısı ekle; takvim bağlantısı (Calendly/Cal.com) | S |
| 10 | Orta | Form sürtünmesi ve spam koruması | Zorunlu alan: okul, il, kademe, ad, telefon, e-posta, KVKK onayı (7). Captcha/honeypot yok; hız sınırı bellek içi, tek örnek (yeniden başlatmada sıfırlanır, çok örnekte işlemez) | Alanları 4'e indir (okul, ad, telefon/e-posta, kademe); gerisi görüşmede. Honeypot alanı + Turnstile. Form yanında telefon/WhatsApp (okul müdürü formdan çok telefon sever); `NEXT_PUBLIC_CONTACT_EMAIL` canlıda boş, yani e-posta alternatifi hiç yok | S |
| 11 | Orta | MEB eşlemesi iyi ama sade "tablo" olarak kalmış, satış dili yok | `/okullar#meb-kodlar`: kodlar doğrulandı etiketli, "karşılar demiyoruz" dürüst dili güçlü. Ama "doğrulanmadı" listesi ve uyarılar kırmızı, okul müdürü için karmaşık. Üstteki özet tablo (Bilişim, YZ, Robotik Kodlama, Teknoloji ve Tasarım) "seçmeli ders"e bağlıyor ama okulun elinde hangi seçmeli saati olduğu sorusu cevaplanmıyor | Kazanım bölümünü varsayılan kapalı akordeon yap; üstüne "Seçmeli ders saatinize ya da kulüp/etüt saatinize oturur" mesajı ve "haftada 1 ders = 1 okul yılı 30-36 ders saati" paketi; kodları PDF olarak indirilebilir yap (okul zümre toplantısı için) | S |
| 12 | Orta | Sertifika/ödül/yarışma yok ya da görünmüyor | Sitemap'te `/muhendislik/drone/sertifika` var; `/okullar`'da hiç geçmiyor. Okul velisine "sertifika" güçlü satış unsuru | Okul sayfasına "Dönem sonu başarı belgesi" (öğrenci sertifikası + okul raporu) bölümü; yalnız gerçekten üretiliyorsa yaz | S |
| 13 | Orta | Veri saklama/yer bilgisi okulun sorusuna cevap vermiyor | Okulun ilk sorusu: "veri nerede, ne kadar saklanır, silerseniz ne olur?" KVKK bölümü 3 madde (roller, e-posta yok, reklam yok); Railway yurt dışı aktarım yalnız yasal metinde | Okul KVKK kutusuna: barındırma yeri, AI öğretmenin okul bazında kapatılabildiği (strateji §9'da planlı; gerçekten varsa yaz), dönem sonu silme/dışa aktarma süresi, alt işleyen listesi | S-M |
| 14 | Orta | AI öğretmen (Mac) çocuk güvenliği anlatımı yok | Ürünün farklılaştırıcısı olan "Mac"; veli/okul "yapay zekâ çocuğa ne söylüyor?" der. `/okullar`'da AI sohbet kayıtlarının öğretmene görünürlüğü yazmıyor | "Mac cevabı vermez, soru sorar; sohbet kayıtları öğretmen panelinde; okul kapatabilir" (doğrulandıktan sonra) | S |
| 15 | Düşük | Veli segmenti için sayfa yok | `/okullar` yalnız karar verici; veli bilgilendirme mektubu yok. Strateji: "okul öğrencisinin velisine yaz kampı/evde devam" ikinci kanal | Veliye tek sayfalık "Okulumuz MacademiaX kullanıyor" bilgi mektubu + evde devam (bireysel/aile) teklifi; hunide ikinci gelir | M |
| 16 | Düşük | Tanıtım videosu okul için değil | `docs/tanitim/senaryo.md`: Drone Lab, 121 sn, öğrenci perspektifi, "kit gerekmez" son karede; öğretmen paneli, 40 dk ders akışı, ısı haritası yok | 90 sn "öğretmen bir dersi nasıl yürütür" videosu (QR giriş, atama, canlı "kim takıldı", ısı haritası), mevcut Playwright+TTS hattı aynen kullanılabilir | M |
| 17 | Düşük | Sitemap/robots küçük pürüzler | Canlı sitemap 235 URL, çalışıyor; `lastmod` yok, tüm sayfalar `weekly`/0.7. `/ogretmen/demo` robots'ta `/ogretmen` altında yasak, yani demo hiç indekslenmez (zararsız ama okul "demo" aramasında çıkmaz). İngilizce sürüm için `hreflang` yok | `/okullar`, `/fiyatlar` priority 0.9; `lastmod`; demo için `/okullar-demo` gibi indekslenebilir bir vitrin sayfası ya da robots'ta `/ogretmen/demo` allow | S |
| 18 | Düşük | Teknik ihtiyaç ve BT uyumluluğu sayfası yok | Okul BT sorumlusu: tarayıcı, bant genişliği, Chromebook/akıllı tahta, okul filtresi alan adı izni | "Sistem gereksinimleri" bölümü (Chrome/Edge güncel, WebGL, kaç eşzamanlı öğrenci, alan adı beyaz listesi). Pilot öncesi 30 dk uyumluluk testi (§5) | S |

## 2. 5 saniye testi

Canlı `/okullar` hero'su: "Okulunuzun robotik ve yapay zekâ laboratuvarı, tarayıcıda." + "5 yaşından 18 yaşına... Hiçbir donanım gerektirmeden, her öğrenciye kendi laboratuvarı." CTA: "Pilot program için yazın" / "Öğrenci gibi deneyin".

Değerlendirme: Kim için? (okul) evet. Ne? (robotik+YZ laboratuvarı) evet. Neden ben? (donanımsız, 5-18 yaş) kısmen. Eksik: kazanç net değil ("kit maliyeti sıfır", "öğretmen hazırlığı sıfır", "ölçülebilir sonuç" üçlüsü hero'da yok), "tarayıcıda" gizli kalıyor, "pilot" kelimesi yeni başlayanı korkutabilir (ya da güvenli hissettirebilir: ücretsiz mi?). İkinci CTA ("Öğrenci gibi deneyin") karar vericiyi `/basla` kayıt akışına yönlendiriyor; müdür için daha uygun ikinci CTA "Öğretmen panelini gör" (`/ogretmen/demo`, giriş gerektirmez).

Ana sayfa (`/`): "Robotiği yaparak öğren." Tüketici/öğrenci mesajı; okul alıcısı 5 saniyede "bu bana değil" diyebilir. Bkz. madde 5.

## 3. Hazır metin önerileri

### 3.1 /okullar hero (özel kolej / genel)

- Eyebrow: **Okullar ve kolejler için**
- Başlık: **Robotik ve yapay zekâ dersini kitsiz, dolap derdi olmadan açın.**
- Alt başlık: **5-18 yaş, tek müfredat merdiveni. Her öğrenci kendi tarayıcı laboratuvarında dener; öğretmeniniz hazır ders planlarıyla 40 dakikalık dersi yürütür ve sınıfın kim takıldığını canlı görür.**
- 3 fayda:
  1. **Kit bütçesi ve bakımı yok.** Arduino, devre, robot ve drone tarayıcıda birebir benzetimle çalışır; kayıp parça, lehim, sıra bekleme yok.
  2. **Öğretmen ilk derse hazır girer.** 40 dakikalık ders planı, cevap anahtarı, sık hatalar ve projeksiyon modu hazır. Öğretmenin konu uzmanı olması gerekmez.
  3. **Sonucu velinize gösterebilirsiniz.** Sınıf × beceri ısı haritası, öğrenci karnesi ve dönem raporu; MEB kazanım kodlarıyla ilişkilendirilmiş.
- CTA birincil: **15 dakikalık demo isteyin** (alt metin: "Bir iş günü içinde dönüyoruz")
- CTA ikincil: **Öğretmen panelini gezin** (`/ogretmen/demo`, giriş gerekmez)
- Güven satırı: **Okul veri sorumlusu, biz veri işleyeniz. Öğrenci için e-posta gerekmez, reklam yok.**

### 3.2 Devlet okulu varyantı (okul müdürü + BT öğretmeni)

- Başlık: **Laboratuvarınız yok mu? Tarayıcı yeter.**
- Alt başlık: **Bilgisayar/etkileşimli tahta olan her sınıf robotik ve yapay zekâ dersine dönüşür. Seçmeli ders, kulüp ya da etüt saatinize oturur; öğretmeniniz hazır planla ders verir.**
- Faydalar: donanım alımı gerekmez (bütçe kalemi yok) · MEB seçmeli ders kazanımlarıyla ilişkili plan · BT öğretmeni için ders planı + otomatik ölçme (hazırlık süresi düşer)
- CTA: **Okulunuzda ücretsiz denemeyi planlayın**
- Not: devlet okulunda satın alma süreci (ihale, döner sermaye, veli bağışı/okul aile birliği) uzundur; ilk hedef "ücretsiz pilot + okul aile birliği bütçesi" olsun.

### 3.3 Veli varyantı (okulun velilere göndereceği mektup ya da e-posta)

- Başlık: **Çocuğunuz bu dönem robotik ve yapay zekâyı kendi eliyle deneyecek.**
- Alt başlık: **Okulumuz MacademiaX ile robotik dersi veriyor. Çocuğunuz okulda öğrenir, evde isterse kaldığı yerden devam eder; ilerlemesini dönem sonu karnesinde görürsünüz.**
- Faydalar: ekran başında izlemek değil, her adımda deneyerek öğrenme · reklam yok, öğrenciler arası mesajlaşma yok · hesap okul tarafından açılır, e-posta gerekmez
- CTA: **Çocuğumun öğrenme planını görmek istiyorum** (evde devam için bireysel/aile planı; ilk 7 gün ücretsiz).
- Dikkat: veli mesajı satış baskısı gibi görünmemeli; ana taraf okuldur.

### 3.4 Lisans modeli önerisi (karar için taslak; rakamlar pilotla doğrulanacak)

Strateji belgesi §8 çizgisinde, bireysel fiyatın altında, kademeli:

| Paket | İçerik | Birim | Not |
|---|---|---|---|
| Pilot | 1 dönem, en çok 3 sınıf / 90 öğrenci, öğretmen eğitimi, 8 hafta destek | Ücretsiz ya da sembolik | Karşılığı: kullanım verisi + referans izni (yazılı) |
| Sınıf paketi | 1 öğretmen, 1-3 şube, bir yaş bandı | Öğrenci/yıl | Küçük okul ve devlet okulu girişi |
| Okul lisansı | Tüm bantlar, sınırsız öğretmen, rapor | Öğrenci/yıl, koltuk kademeli (ör. 0-100 / 101-300 / 300+) | Ana teklif |
| Kampüs/grup | Çok şubeli kolej, ortak yönetim, EN içerik | Pazarlık | Uluslararası programlı kolej |

Not: Bireysel yıllık 1.990 TL referansının "belirgin altı" için ilk görüşmede 2-3 rakam test edilsin. Wokwi sınıf planı ~30 €/öğrenci/dönem referansı strateji belgesinde var. Karar Murat'ın; ben yalnız yapıyı öneriyorum. KDV: okullara KDV hariç fiyat + KDV ibaresi göstermek B2B'de standarttır (bireysel sayfa KDV dahil).

### 3.5 Kısa e-posta / WhatsApp ilk mesajı (formdan sonra)

> Merhaba {Ad Hanım/Bey}, MacademiaX okul programına gösterdiğiniz ilgi için teşekkürler. {Okul} için 15 dakikalık bir çevrimiçi gösterim planlayalım: öğretmen panelini ve bir dersi canlı göstereceğim. Bu hafta {gün/saat 1} ya da {gün/saat 2} uygun mu? Panelin örnek sürümünü şimdiden gezebilirsiniz: robotix.macademia.com.tr/ogretmen/demo

## 4. Satış materyali eksikleri ve ROI argümanı

Üretilecek dosyalar (öncelik sırasıyla):

1. **Teklif şablonu** (1 sayfa): okul adı, kademe/şube/öğrenci sayısı, paket, birim fiyat, geçerlilik, başlangıç tarihi, KDV, ödeme, destek kapsamı.
2. **Pilot protokolü / sözleşmesi** (1-2 sayfa): amaç, süre, kapsam, okulun görevleri (öğretmen atama, haftada 1 ders saati), bizim görevlerimiz (kurulum, eğitim, destek), veri ve KVKK (VİS ek), referans izni (isteğe bağlı), fesih, başarı ölçütleri (bkz. §6). Hukukçu onayı gerekir.
3. **Veri İşleme Sözleşmesi (VİS) şablonu**: okul veri sorumlusu, biz işleyen; alt işleyen listesi (Railway, iyzico, Anthropic), saklama/silme süresi.
4. **2 sayfa PDF broşür**: ön yüz: değer önerisi + yaş merdiveni + ekran görüntüsü; arka yüz: öğretmen paneli, MEB eşleme, KVKK, iletişim + QR (`/okullar`).
5. **Okul sunumu** (8-10 slayt, TR; EN uluslararası kolejler için): sorun (kit/öğretmen/ölçme), çözüm, demo ekran görüntüleri, öğretmen paneli, pilot planı, fiyat, SSS.
6. **SSS belgesi** (BT sorumlusu + müdür): gereksinimler, veri, AI güvenliği, internet kesilirse, öğrenci hesabı kaybı, KDV/fatura.
7. **Öğretmen zaman tasarrufu tek sayfası** (aşağıda).
8. **Veli bilgilendirme mektubu** (§3.3).

### ROI / öğretmen zaman tasarrufu argümanı

Kanıtlanabilir (kodda var) olanlar: hazır 40 dakikalık ders planı (`/ogretmen/ders-planlari`), cevap anahtarı, QR ile giriş, CSV ile toplu ekleme, otomatik puanlama, ısı haritası ve dönem raporu (`/ogretmen/rapor`). Çerçeve (sayılar pilotta ölçülüp doldurulacak, şimdi uydurma rakam yazmayın):

- **Hazırlık süresi:** Robotik dersine hazırlanan öğretmen için ders başına hazırlık süresi (pilotta ölçülecek: "önce/sonra" dakika). Hipotez: kit hazırlama + materyal arama ortadan kalkar.
- **Kit maliyeti:** 25 öğrencilik bir sınıf için kit alımı (okulun kendi fiyat teklifleriyle karşılaştırın; sınıf başına tek set + yedek parça + bakım) = bir kerelik sabit maliyet ve her yıl yenileme. Biz: öğrenci başı yıllık lisans. Karşılaştırmayı müşterinin kendi kit tekliflerine göre yapın; genel rakam yayınlamayın, çünkü doğrulanamaz.
- **Ölçme zamanı:** Elle sınav/proje değerlendirme yerine otomatik beceri haritası; öğretmen "kim takıldı" panelinde müdahale eder.
- **Veli görünürlüğü:** dönem karnesi tek tıkla. Özel kolejde "veli memnuniyeti/yenileme" argümanı.
- **Risk düşüklüğü:** donanım olmadığı için derse yarım kalan/arızalı kit yüzünden kayıp olmaz.

Ölçüm tavsiyesi: pilotun ilk haftasında öğretmenlere "bir robotik dersine hazırlanmak ortalama kaç dakika?" sorusu (taban çizgisi), 8. haftada tekrar.

## 5. Demo akışı: okul ziyaretinde 15 dakika

Hazırlık (ziyaretten önce, 10 dk): internet testi, `/ogretmen/demo` ve bir öğrenci hesabı (gerçek ders) açık sekmede; telefon hotspot yedek; QR kartı yazdırılmış; okulun kademesine uygun ders seçili (anaokulu/ilkokul için blok, ortaokul için Arduino/devre, lise için robot/AI). Demoyu okul sistemleriyle değil kendi cihazınızla yapın, sonra okulun tarayıcısında 2 dk doğrulayın.

| Dk | Adım | Ne gösterilir | Hedef |
|---|---|---|---|
| 0-2 | Açılış: sorun | "Robotik dersinde en çok neye takılıyorsunuz: kit, öğretmen, ölçme?" Cevaba göre demo akışını kısaltın/uzatın | Onların dilini duy, demoyu özelleştir |
| 2-5 | Öğrenci gözüyle | Ders adımı: kısa açıklama, simülatörde devre/robot, "Kontrol Et", anında geri bildirim. LED yak-ama-bozma örneği (landing'deki) ya da hedef banda uygun ders. Müdüre/öğretmene klavyeyi verin, **kendileri** bir adım çözsün | "Kit yok ama gerçek" hissi; yaparak öğrenme |
| 5-8 | Öğretmen gözüyle | Öğretmen paneli: sınıf aç, QR kartla öğrenci girişi, ders ata, "kim takıldı" canlı görünümü. Projeksiyon modu: Merak adımını tahtaya yansıt | Hazırlık süresi ve sınıf yönetimi |
| 8-10 | Ölçme | Beceri ısı haritası, öğrenci karnesi (örnek verili demo), dönem raporu | Müdür/veli için kanıt |
| 10-12 | MEB ve KVKK | Kazanım eşlemesi (hangi seçmeli derse oturur), veri: okul sorumlu, e-posta yok, reklam yok, silme | Güven; en sık itirazları kapat |
| 12-14 | Pilot teklifi | 8 haftalık pilot: 1-3 sınıf, öğretmen eğitimi, başarı ölçütleri (§6), karşılığı geri bildirim | Somut sonraki adım |
| 14-15 | Kapanış | "Pilot için hangi sınıf ve hangi öğretmen uygun?" Takvim: öğretmen eğitimi tarihi birlikte seçilsin. Aynı gün e-postayla özet + demo bağlantısı | Karar yerine tarih al |

Sık itirazlar ve kısa cevaplar:
- "İnternet yavaş": ders sayfaları tarayıcıda çalışır, derleme/AI dışında ağır akış yok; pilotta ilk hafta BT ile 30 dk test (doğrulanacak: Arduino derleme servisi ağ ister).
- "Çocuk verisi?": okul veri sorumlusu, e-posta gerekmez, VİS imzalanır (maddeler hukukçu onayıyla).
- "Bizim öğretmen bu konuda uzman değil": hazır plan + cevap anahtarı + eğitim 2 saat.
- "Fiziksel robot isteriz": donanım şart değil; isteğe bağlı kit ortaklığı (strateji §8) sonradan.

## 6. Pilot programı: 3 okul, 8 hafta

### 6.1 Okul seçimi (3 okul, 3 profil)

1. **Özel kolej (ortaokul+lise)**: karar hızlı, referans değeri yüksek, EN içerik/IB-Cambridge ilgisi; gelir potansiyeli en yüksek.
2. **Orta ölçekli özel okul ya da Dilkur ağından bir okul** (ilk müşteri kaynağı Aksaray/Dilkur olabilir): anaokulu-ilkokul bandını test eder, veli iletişimi güçlü.
3. **Devlet okulu (ortaokul, BT/seçmeli ders)**: mesaj ve süreç farklı; tarayıcı/ağ altyapısı gerçekçi test; MEB eşlemesinin gerçek değeri burada ölçülür.

Seçim ölçütleri: en az 60 öğrenci, 1 görevli öğretmen (haftada 1 ders saati ayrılmış), müdür sponsoru, düzenli internet. Dönem: 2027 bahar (Şubat başı başlangıç, Nisan başı bitiş; sitedeki "2027 bahar dönemi pilot" vaadiyle uyumlu).

### 6.2 8 haftalık takvim

| Hafta | İçerik | Çıktı |
|---|---|---|
| 0 (öncesi) | Protokol + VİS imza, öğretmen atama, sınıf listeleri (CSV), BT uyumluluk testi (30 dk), taban çizgisi anketi (öğretmen hazırlık süresi, öğrenci ilgisi 1-5) | Hazır sınıflar, imzalı belgeler |
| 1 | Öğretmen eğitimi (2 saat): panel, QR giriş, ders akışı; ilk ders birlikte (biz sınıfta) | Öğretmen bağımsız ilk ders |
| 2-3 | Haftada 1 ders (40 dk); 2. hafta sonunda 15 dk uzaktan destek görüşmesi | Kullanım verisi akmaya başlar |
| 4 | **Ara değerlendirme**: kullanım raporu + öğretmen görüşmesi (30 dk). Takılan noktalar düzeltilir | Ara rapor, düzeltme listesi |
| 5-6 | Küçük proje haftası (hafta 6'da proje sunumu); sınıf ligi isteğe bağlı | Öğrenci projeleri, fotoğraf/video (izinle) |
| 7 | Veli bilgilendirmesi ya da açık ders (okulun isteğine göre); öğrenci karnesi dağıtımı | Veli geri bildirimi |
| 8 | **Kapanış**: dönem raporu, öğretmen + müdür anketi, karar görüşmesi (lisans teklifi) | Rapor, dönüşüm kararı, referans izni |

### 6.3 Başarı ölçütleri (sayılar hedef; pilot başında okulla netleştirilir)

| Ölçüt | Nasıl ölçülür | Hedef |
|---|---|---|
| Atanan derslerin tamamlanma oranı | Panel verisi | ≥ %70 |
| Haftalık aktif öğrenci oranı | Panel verisi (haftada en az 1 oturum) | ≥ %80 (devlet okulunda ≥ %65) |
| Ders sürdürülebilirliği | 8 haftanın kaçında ders yapıldı | ≥ 6/8 |
| Öğretmen hazırlık süresi | Anket önce/sonra (dakika/ders) | Taban çizgisine göre en az %30 düşüş |
| Öğrenci ilgisi | 1-5 ölçek, hafta 0 ve 8 | Ortalama ≥ 4,0 |
| Öğretmen memnuniyeti / NPS | Hafta 4 ve 8 anketi | NPS ≥ +30; "gelecek dönem kullanırım" ≥ %70 |
| Beceri kazanımı | Hafta 1 ve 8'de aynı 10 soruluk kısa test (platformdan) | Ortalama doğru oranında ≥ 20 puan artış |
| Teknik sorunsuzluk | Destek talebi sayısı, kesinti dakikası | Kritik sorun 0; ders iptali 0 |
| Ticari dönüşüm | Lisans teklifi kabulü | 3 okuldan en az 2 ücretli lisans ya da yazılı niyet; en az 2 yazılı referans izni |

Kayıt: her okul için tek sayfalık "pilot karnesi" (yukarıdaki satırlar, haftalık güncel). Başarısızlık ölçütü: tamamlanma < %40 ya da öğretmen 3 hafta üst üste ders yapmamış ise kök neden görüşmesi, pilot uzatılmaz.

### 6.4 Pilotun ön koşulları (bizim tarafımız)

- Madde 1, 2, 3 (yasal metin, ölçüm, talep takibi) pilot başlamadan kapanmış olmalı.
- Destek kanalı: tek WhatsApp grubu / telefon, hafta içi 1 saat içinde yanıt. Kim sorumlu belirlenmeli (tek kişi göründüğü için kapasite kısıtı).
- Kullanım raporu: `lib/okul-raporu.ts` + `/ogretmen/rapor` var; pilot karnesi için dışa aktarma PDF/CSV yeterli mi kontrol edilmeli.
- Referans: pilot sonunda okuldan yazılı izinle logo ve 1 cümlelik alıntı.

## 7. Dönüşüm hunisi ve ölçüm önerisi

Mevcut huni (kodda): `/` ya da Google → `/okullar` → "Pilot program için yazın" (`#teklif`, `NEXT_PUBLIC_CONTACT_EMAIL` canlıda boş olduğundan mailto yok) → `LeadForm` → `POST /api/okul-teklif` → `school_leads` + (SMTP varsa) `LEAD_NOTIFY_TO` e-postası → `/admin#okul-teklif` listesi/CSV. Sonrası bilinmiyor (CRM yok).

Hedef huni ve olaylar:

| Aşama | Olay | Not |
|---|---|---|
| Trafik | utm_source/medium (LinkedIn, WhatsApp, e-posta, okul ziyareti QR) | Broşürdeki QR `?utm_source=brosur` |
| İlgi | `/okullar` görüntüleme, kaydırma %75, demo paneli açma | `/ogretmen/demo` açılışı güçlü niyet sinyali |
| Niyet | `teklif_form_start`, `teklif_submit`, `basla_click` | Form terk oranı |
| Görüşme | CRM durumu: arandı → demo yapıldı | Madde 3 |
| Pilot | pilot sözleşmesi imzalı | |
| Gelir | lisans teklifi gönderildi → kabul | |

Haftalık dashboard: ziyaretçi → form oranı (hedef %2-4 niteliksiz trafikte, %10+ okul müdürü hedefli trafikte, ilk hafta tahmin; gerçek ölçümle güncelle), ilk yanıt süresi (hedef < 24 saat), form → demo %, demo → pilot %, pilot → lisans %.

## 8. Önerilen yapılacaklar sırası (2 hafta)

1. Hukukçu: KVKK + mesafeli satış + VİS metinleri (başla, bekleme süresi uzun).
2. Analytics + form olayları + UTM (S-M).
3. Lead takip alanları + bildirim doğrulama + otomatik onay e-postası (M).
4. `/okullar` hero metni (§3.1), 15 dk demo CTA, ikinci CTA `/ogretmen/demo` (S).
5. Canonical, OG görseli, sayfa bazlı og:url, JSON-LD (S).
6. Okul fiyat/lisans bölümü + teklif şablonu + pilot protokolü (M, karar sonrası).
7. Broşür + 8 dk sunum + öğretmen zaman tasarrufu tek sayfası (M).
8. Pilot okul görüşmeleri (3 aday okulla ilk demo).

## 9. Varsayımlar ve doğrulanması gerekenler

- `LEAD_NOTIFY_TO` ve SMTP canlıda ayarlı mı? Kodda belgelenmiş bir `.env.example` bulunamadı; kullanıcı doğrulamalı (canlıda form gönderilmediği için test edilmedi).
- Strateji belgesindeki sayılar (~1.190 soru, ~350 beceri) Ekim 2026 tarihli; yayınlamadan önce güncel sayı doğrulanmalı. AI öğretmenin okul bazında kapatılabilmesi ve sohbet kayıtlarının öğretmen panelinde görünmesi strateji belgesinde "planlı"; gerçek durumu kodda doğrulanmadı.
- Hedef oranlar (dönüşüm, başarı ölçütleri) benchmark değil, başlangıç hedefidir; ilk pilot sonrası kalibre edilmeli.
- Rakip fiyatları (Brilliant, Wokwi) strateji belgesinden alındı, güncel doğrulama yapılmadı.
