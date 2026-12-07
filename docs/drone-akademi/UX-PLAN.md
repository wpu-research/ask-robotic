# Drone Akademisi: kullanılabilirlik analizi ve yeniden düzen planı (2026-12-07)

Amaç: araçlar **basit** ve **öğrenmeye odaklı** olsun. Öğrenci her ekranda "şimdi ne yapacağım, yaptığım doğru mu" sorusunun cevabını görsün.

## 1. Tespit (yerel tarayıcı testi + kullanıcı ekran görüntüleri)

| Sayfa | Sorun | Kök neden |
|---|---|---|
| Kod (`/kod`) | Python editörü çok küçük (≈180 px), sabit genişlik | `py-run-code` sınıfı `makine-ogrenmesi/ml.css`'te; drone sayfasında yüklenmiyor |
| Kod | "Çalışmıyor" hissi | Python çalışıyor (2 sn'de çıktı), ama sahne sonucu kendiliğinden oynatmıyor; "Oynat" düğmesi soluk ve küçük. Kod ile sahne arasında bağ kopuk |
| Garaj (`/garaj`) | Hazır yapı düğmeleri stilsiz, 3B sahne boş açılıyor, ekran kalabalık (8 yuva + 8 sekme + kartlar + liste + uyumluluk) | `sbtn` sınıfı başka dersin CSS'inde; varsayılan seçim boş; tüm parçalar aynı anda gösteriliyor |
| Garaj | TWR çubuğu boşken anlamsız, "Eksik parça" uyarısı ilk anda hata gibi | Boş durumun tasarımı yok |
| Uçuş (`/ucus`) | Açılışta drone görünmüyor, ne yapılacağı belli değil | Kamera serbest kipte ve pistten uzakta; ekranda ilk adım ipucu yok |
| Genel | 7 araç + 24 ünite ayrı yerlerde; öğrenci aracı dersten koparak kullanıyor | Araçlar ünite akışına gömülü değil |
| Genel | Başka derslerden ödünç CSS sınıfları (`sbtn`, `py-run-code`, `rb-*`) | Ortak drone arayüz bileşenleri yok |

## 1b. Öğrenme yolculuğu (kullanıcı kararı, 2026-12-07)

Öğrenci tek bir drone'la baştan sona ilerler; her aşama bir öncekinin çıktısını kullanır:

1. **Mekanik montaj**: gövde → kollar → motorlar → pervaneler (yön! CW/CCW) → batarya askısı. 3B'de parça yerine "oturur"; yanlış pervane yönü uyarı verir.
2. **Elektronik**: ESC, FC, alıcı, VTX/kamera, batarya; lehim noktaları ve kablolama (UART, gerilim). Uyumluluk burada öğretilir.
3. **Ayar ve ilk test**: motor yönü testi, pervane takmadan motor sırası, failsafe; TWR ve uçuş süresi sonucu.
4. **Bloklarla uçur**: kendi drone'u sahnede; hazır blok programlarıyla (kalk, ileri git, dön, in, tekrarla) önce izle, sonra değiştir. Blockly projede var (`components/sahne/blocks-workspace.tsx`, `mujoco-blocks.tsx`) — yeniden kullanılır.
5. **Python'a geçiş**: aynı blok programının Python karşılığı yan yana gösterilir ("Python'u göster"), sonra öğrenci doğrudan Python yazar (`macx_drone` API'si aynı).
6. İleri seviyeler (PID, sensör, seyrüsefer, görüş) bu drone üzerinde devam eder.

**Tek simülasyon ekranı (kullanıcı kararı, 2026-12-07):** montaj, elektronik, ayar, blokla uçuş, Python ve uçuş ayrı sayfalarda değil, **tek bir 3B sahnede** geçer. Aynı drone atölye masasında toplanır, sonra aynı sahnede piste çıkar ve uçar. Ekranın üstünde aşama şeridi (Mekanik → Elektronik → Ayar → Bloklar → Python → Serbest uçuş); aşama değişince sahne aynı kalır, yalnız yan panel (parça tepsisi / blok alanı / kod editörü / kumanda) ve kamera değişir. Mevcut araç sayfaları bu ekranın bileşenlerine dönüşür; ünite lab bağlantıları ekranı ilgili aşama ve görevle açar (`/muhendislik/drone/lab?asama=bloklar&gorev=kare`).

Kalıcı durum: öğrencinin drone'u (`DroneBuild` JSON) localStorage'da tutulur; her aşama onu açar.

## 2. İlkeler

1. **Tek ekran, tek görev.** Her lab ekranında yalnız bir hedef var: "Drone'u 1 m'ye kaldır ve 5 sn tut".
2. **Adım listesi solda, otomatik işaretlenir.** Öğrenci başardığında adım yeşile döner; kendini doğrulaması gerekmez.
3. **Çalıştır = gör.** Kod çalışınca sahne kendiliğinden oynar; çıktı, grafik ve sahne aynı anda güncellenir.
4. **Boş başlama yok.** Her araç çalışan bir örnekle açılır; öğrenci onu değiştirerek öğrenir.
5. **Kademeli açılım.** Varsayılan görünüm sade; uzman ayarları "Gelişmiş" kutusunda kapalı.
6. **Anlaşılır hata.** Python hatası ve uyumluluk hatası sade Türkçe, ne yapılacağıyla birlikte: "Satır 3: `takeof` yok. `takeoff` mu demek istedin?"

## 3. Hedef düzen: ortak "Lab kabuğu"

```
┌──────────────────────────────────────────────────────────────┐
│ Ünite 10 · Python ile ilk uçuş          ●●●○○ 3/5 adım        │
├──────────────┬───────────────────────────────────────────────┤
│ GÖREV        │                                               │
│ ✓ 1 Kalk     │              3B SAHNE (büyük)                 │
│ ✓ 2 1 m tut  │      drone her zaman görünür, takip kamerası  │
│ ▶ 3 Kare çiz │                                               │
│ ○ 4 İn       │   HUD: irtifa · hız · süre                    │
│ ○ 5 Quiz     ├───────────────────────────────────────────────┤
│              │  KOD (tam genişlik, satır numaralı, ≥16 satır)│
│ İpucu (1/3)  │  [▶ Çalıştır ve izle]  [Sıfırla]   Çıktı/hata │
└──────────────┴───────────────────────────────────────────────┘
```

- Mobilde: sahne üstte, sekmeler (Görev / Kod / Çıktı) altta.
- Kodsuz araçlarda (uçuş, garaj) kod alanının yerine o aracın tek ana kontrol paneli gelir.
- Aynı kabuk ünite sayfasına gömülür: ünitede "Lab" sekmesi, araç sayfaları "serbest mod" olarak kalır.

## 4. Araç bazında değişiklik

**Kod**
- Editör: CodeMirror 6 (Python vurgusu, satır no, otomatik girinti), tam genişlik, en az 16 satır.
- "Çalıştır ve izle": Pyodide sonucu gelince sahne kendiliğinden oynar; çıktı ve iz grafiği yan yana.
- Görev seçici adım listesine dönüşür (hover → kare → PID irtifa), her görev otomatik değerlendirilir.

**Garaj**
- Sihirbaz akışı: Adım 1 kullanım amacı seç (freestyle / uzun menzil / görüntüleme) → hazır yapı yüklenir ve 3B'de görünür. Adım 2 bir parçayı değiştir, etkisini TWR ve uçuş süresinde gör. Adım 3 hatalı örneği düzelt. Adım 4 "Uçuşta dene".
- Yuva ızgarası + sekmeler + kartlar yerine: 3B modelde parçaya tıkla → yan panelde o kategorinin 3-5 seçeneği, her birinde tek satır artı/eksi.
- TWR, uçuş süresi, AUW büyük gösterge olarak sahnenin üstünde; uyumluluk yalnız hata varken görünür.
- Kablo şeması "Gelişmiş" altında.

**Uçuş**
- Açılış: takip kamerası, drone pistte görünür; ekran ortasında "W'yi basılı tut: kalk" ipucu, sonra sırayla yön ipuçları (ilk 30 sn eğitim).
- Eğitim parkuru: 3 kolay kapı → tam parkur. Angle varsayılan, irtifa tutma açık (yapıldı).

**Seyrüsefer / Görüş / Whoop / TEKNOFEST**
- Aynı kabuk; her bölüm 3-4 adımlık görev ile açılır, kaydırıcılar "Gelişmiş"te.

## 5. Uygulama sırası

| Faz | İş | Süre |
|---|---|---|
| U0 | Acil düzeltme: ödünç CSS'leri drone'a taşı (editör tam genişlik, düğme stilleri), kod çalışınca sahne otomatik oynasın, garaj 5" hazır yapıyla açılsın, uçuş takip kamerasıyla açılsın + ilk ipucu | 1 gün |
| U1 | Tek simülasyon ekranı `/muhendislik/drone/lab`: ortak 3B sahne (atölye masası + pist aynı dünyada), aşama şeridi, değişen yan panel; ortak `LabShell` bileşeni (görev adımları, otomatik işaretleme, ipucu kademesi, sahne/kod/çıktı yerleşimi, mobil sekmeler) + CodeMirror editör | bitti: /drone/lab, aşama 1-3 tek sahne, 4-6 aynı kabukta ayrı sahne (kalan: tek sahneye birleştirme, CodeMirror) |
| U2 | Garaj yolculuğu: mekanik montaj adımları → elektronik/kablolama → ayar ve test (adım adım, 3B'de "oturan" parçalar), drone'u kalıcı kaydet | 3-4 gün |
| U3 | Bloklarla uçuş: Blockly + drone blokları, hazır programlar, kendi drone'u sahnede; blok → Python çevirisi yan yana; sonra Python editörü | 3-4 gün |
| U4 | Seyrüsefer, Görüş, Whoop, TEKNOFEST'i kabuğa taşı; ünite sayfasına "Lab" sekmesi | 3 gün |
| U5 | Kullanıcı testi: 3 lise öğrencisi + 2 yetişkin, "ilk 5 dakika" gözlemi, düzeltme | 1-2 gün |

Ölçüt: yeni bir öğrenci yardım almadan ilk 5 dakikada Ünite 10'un ilk iki adımını tamamlayabilmeli.
