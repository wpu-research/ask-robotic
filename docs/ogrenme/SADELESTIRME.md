# robotix sadeleştirme önerisi (C fazı, 2026-12-07) — UYGULANMADI, kullanıcı onayı bekliyor

Kaynak: salt okunur denetim (Sonnet, 2026-12-07). Bu belge öneridir; menü/ders değişikliği kullanıcıyla konuşulmadan yapılmaz.

## Bulguların özü
- İçerik büyük ve çoğu dolu: 8 DB modülü (ScratchJr 10, Scratch 16, Mikro Kart 30, Oyun 30, AI Müh. 40, Arduino 35, Sensörler 40, Robotik-arena 40 ders), ML 53 ders, 10 mühendislik dersi (Drone 24 ünite, Robotik ESOF 14 hf, LLM, Robot kolu, RPi, STM32, IoT, Sensör ML, OpenCV, PyTorch).
- Okul yönetimi gerçekten çalışıyor: okul/sınıf, toplu öğrenci + QR kart, katılım kodu, ödev + haftalık otomatik plan, ilerleme matrisi, takılan öğrenci uyarısı, beceri ısı haritası, karne, lig, lisans/koltuk.
- **En büyük boşluk:** 10 mühendislik dersi + ML, sınıf/ödev/ilerleme sistemine bağlı değil (ödev yalnız DB modüllerine verilebiliyor). Okula satılacak lise içeriğinin yarısı öğretmen panelinde görünmüyor.
- Tekrarlar: görüntü işleme 5 yerde, RAG 3 kez, blok editörü 5 ayrı altyapı, parça kataloğu 3 kopya, ödül/ilerleme 3 sistem, /programlar ≈ /yol-haritasi.
- Riskler: Robotik (ESOF 323) ve /sinav üniversite dersine bağlı ve "çeviri" notu var → okul satışından önce telif/lisans kontrolü. `golet-egitmeni` oyunu yer tutucu.

## Önerilen yapı: 4 kademe, ~15 menü maddesi

| Kademe | Dersler (menü) | İçine girenler |
|---|---|---|
| İlkokul (1-4) | Bloklarla kodlama · Sahne · Mikro Kart · Oyun atölyesi | ScratchJr, /atolye, /oyunlar (golet-egitmeni çıkar) |
| Ortaokul (5-8) | Robot atölyesi · Robotun Gözleri · Arduino lab · AI atölyesi | robot-atolyesi + tasarla + sezonlar tek giriş; demolar Robotun Gözleri'nin "Gelişmiş" sekmesi |
| Lise / kolej | Robotik (arena) · Sensörler · Yapay Zekâ · Drone · Robot kolu | ML + AI Müh. + LLM + Sensör ML + PyTorch tek "Yapay Zekâ" yolu (seviyeli); MuRoKo robot koluna "fizik lab" |
| Mühendislik / ileri | Görü (OpenCV) · Gömülü (RPi, STM32, IoT) · İnsansı (sonra) | ESOF Robotik: lisans netleşene kadar gizli |
| Ortak | İlerlemem (testler + ilerleme + lig) · Parçalar (tek katalog) · Yollar (programlar + yol haritası) · Okullar/Öğretmen | |

Denetimden ayrıldığım nokta: denetim Drone'u "sonraya" koydu; kullanıcı Drone'u amiral ürün olarak istiyor (tek simülasyon ekranı, TEKNOFEST) → lise kademesinde öne çıkan ders olarak kalır.

## Teknik borç (sonra, ürün görünürlüğü yok)
Tek blok altyapısı, tek görü kütüphanesi, tek RAG/ajan kodu, tek parça kaydı, tek ödül sistemi.

## Kullanıcı kararı gereken
1. Bu 4 kademe + ~15 madde yapısı uygun mu?
2. ESOF 323 Robotik ve /sinav: gizlensin mi, K12 için genelleştirilsin mi?
3. Gömülü dersler (RPi, STM32, IoT): menüde kalsın mı, "ileri" altına mı?
4. Konuşan Yüz, İnsansı: gizlensin mi?
