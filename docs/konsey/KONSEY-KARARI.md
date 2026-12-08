# Konsey kararı: robotix'i satışa hazır ürüne çevirmek (2026-12-08)

Kaynak raporlar: `1-ogrenme.md`, `2-kullanilabilirlik.md`, `3-pazar.md`, `4-pazarlama-satis.md`, `5-teknik-guvenlik-kvkk.md`, `6-urun-ogretmen.md`. Sentez: Opus.

## Hüküm

Ürün **pilota yakın, satışa hazır değil.** İçerik geniş ve doğru (incelenen 8 ders hatasız, 721 URL'de 404 yok, 6489 test geçiyor, yetki modeli sağlam). Pazarda boşluk gerçek: kitsiz robotik + elektronik + drone + AI'ı Türkçe, MEB eşlemeli ve öğretmen panelli sunan rakip bulunamadı. Ama bir okula bugün satılırsa üç yerden kırılır:
1. **Hukuk/güven:** taslak yasal metinler, çocuk verisinin rızasız yurt dışına gitmesi (AI asistan → NVIDIA), veri işleme sözleşmesi yok.
2. **Sınıfta çalışmama:** öğrenci ödevi görmüyor, QR girişi okul ağında 30. öğrencide kilitleniyor, Python içeriği dış CDN'e bağlı, tablette drone uçmuyor.
3. **Ölçme boşa gidiyor:** ~1500 modül sorusu sunucu değerlendirmesine girmiyor; öğretmen ısı haritası ve tekrar listesi bu yüzden eksik.

## P0: hemen (güvenlik ve yasal; pilot dahil hiçbir okula açılmadan)

| # | İş | Sahip | Efor |
|---|---|---|---|
| P0.1 | AI asistanı NVIDIA'ya veri göndermesin: `NVIDIA_API_KEY` kaldır ya da asistanı okul hesaplarında varsayılan kapalı yap; Anthropic gelirse aydınlatma metnine ekle | Claude (onayla) | S |
| P0.2 | Yasal metinler: şirket unvanı/MERSİS/adres, "TASLAK" bandını kaldır, aydınlatma + açık rıza + saklama süresi, okul–veri işleyen sözleşmesi (DPA) şablonu, VERBİS değerlendirmesi | Murat + hukukçu (Claude taslak) | M |
| P0.3 | Veritabanı yedeği: Railway panelinde Backups'ı aç/doğrula; haftalık `pg_dump` dışa yedek | Murat (panel) + Claude (betik) | S |
| P0.4 | Hız sınırı sahtelenmesi (x-forwarded-for) ve sınırlayıcı bellek sızıntısı; güvenlik başlıkları (CSP, HSTS, X-Frame-Options) | Claude | S |
| P0.5 | Öğretmen hesabı doğrulaması (e-posta/okul onayı) — SMTP'ye bağlı | Murat (SMTP) + Claude | M |

## P1: pilot okul için zorunlu (2-3 hafta)

| # | İş | Kaynak | Efor |
|---|---|---|---|
| P1.1 | Modül soruları sunucu anahtarına (answer-key) bağlansın; sayısal sorular değerlendirilsin | 1-ogrenme | M |
| P1.2 | Öğrenci ödevlerini görsün: /bugun ve panelde ödev listesi, teslim tarihi | 6-ogretmen | M |
| P1.3 | Okul ağı: QR/olay hız sınırları kullanıcı/sınıf bazlı (IP değil); başarılı giriş sayılmasın | 5, 6 | S |
| P1.4 | Pyodide ve paketleri kendi sunucumuzdan (CDN bağımsız), önbellekli | 6-ogretmen | M |
| P1.5 | Okul yönetimi: ikinci öğretmen davet, öğrenci düzenle/çıkar/sınıf değiştir, sınıf arşivle, pilot lisans oluşturma (admin) | 6-ogretmen | M |
| P1.6 | Drone Lab dokunmatik: sanal çubuk ya da izleme modu | 2-ux | M |
| P1.7 | Onam penceresi küçük alt şerit, "taslak" ifadesi yok; /basla yazım hatası; mobil misafir şeridi; bireysel kampanya şeridi okul ziyaretçisinde gizli | 2-ux | S |
| P1.8 | Dönem çekirdeği: haftada 40 dk için kademe başına 14 haftalık seçilmiş ünite listesi (ev çalışmasına taşan ünite yok) | 6-ogretmen | M |
| P1.9 | Öğretmen kılavuzu: 10 sayfalık başlangıç + 5 kısa video + SSS | 6-ogretmen | M |
| P1.10 | İzleme: Sentry (ya da eşdeğeri) + /api/health DB kontrolü; çerezsiz analytics + teklif formu olayı | 4, 5 | S |
| P1.11 | Teklif takibi: school_leads'e durum/sahip/sonraki adım; bildirim hatası loglansın | 4-satis | S |

## P2: satış materyali ve mesaj (pilotla paralel)

- Ana sayfada okul yöneticisi girişi; ESOF kartını kaldır; canonical + og:image + JSON-LD.
- Fiyat (hipotez, pilotta test): pilot ücretsiz/5.000 TL; okul 300-450 TL/öğrenci/yıl; zincir 250-300 TL; öğretmen ücretsiz. /fiyatlar'a okul lisansı.
- Satış seti: broşür, teklif şablonu, pilot sözleşmesi, 15 dk demo senaryosu (4-pazarlama-satis.md), "uyumlu" ≠ "MEB onaylı" dili.
- MEB eşlemesi 7-8. sınıfı kapsasın; bir öğretmen kontrol etsin.
- Menü: "Eğitimler" 40 öğe → kademe kartları; okul sayfasına tek ad ("Okullar için").

## P3: öğrenme derinliği (pilot verisiyle)

- Kazanım başına ≥3 madde + paralel varyantlar (ezber yerine ustalık).
- Madde linteri: doğru şık en uzun olmasın, şık konumu karışık.
- Isı haritasında "tamamladı" ile "sınandı" ayrı.
- ML dersine ünite quizleri; lab görevleri ve "önce tahmin et" adımları kayda girsin.
- İlkokul dersleri çocuğa hitap eden dile; öğretmen notu bölümü.
- AI koç: moderasyon, kriz uyarısı, site geneli maliyet tavanı.

## Pilot (P0 + P1 bitince)

3 okul (özel kolej, ilkokul ağırlıklı özel okul, devlet ortaokulu), 8 hafta. Başarı ölçütleri: ünite tamamlanma ≥ %70, haftalık aktif öğrenci ≥ %80, öğretmen hazırlık süresinde ≥ %30 düşüş (öz bildirim), 3 okuldan ≥ 2 lisans niyeti. Satış zamanı: kayıt vitrini Şubat-Mayıs, yıl planı Ağustos-Eylül → pilot Ocak-Mart.

## Murat'ın kararı gerekenler

1. P0.1: NVIDIA anahtarını şimdi kaldırayım mı (asistan Anthropic anahtarı girilene kadar kapalı)?
2. Hukukçu: yasal metin + DPA için kim, ne zaman?
3. Türkiye'de barındırma (KVKK itirazı için) gerekli mi, yoksa DPA + açık rıza yeterli mi?
4. Fiyat hipotezi ve pilot okulları.
