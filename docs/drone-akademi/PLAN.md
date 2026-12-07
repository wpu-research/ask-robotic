# MacademiaX Drone Akademisi: "Gökyüzünü kodla" planı

Tarih: 2026-12-07. Durum: taslak plan, uygulama başlamadı.
Hedef kitle: drone'u hiç bilmeyen biri (lise üstü, temel bilgisayar). Çıkış seviyesi: kendi 5" drone'unu
sanal ortamda toplayıp ayarlayan, Python'la otonom görev yazan, görüntüyle nesne bulup engelden kaçan öğrenci.

## 0. Mevcut durum (üstüne kurulacak temel)

- `/muhendislik/drone`: 10 ünite (`apps/web/src/lib/drone/units-a.ts`, `units-b.ts`), 7 simülasyon
  (`components/drone/sims.ts`), parça kataloğu (`lib/drone/parts.ts`), fizik (`lib/drone/physics.ts`),
  3B uçuş (`lib/drone/flight3d.ts`). `three@0.170` kurulu; Pyodide ve fizik motoru yok.
- Akademi yeni bir ürün değil, bu modülün genişletilmesi: mevcut 10 ünite aşağıdaki seviyelere dağıtılır,
  eksikler eklenir.

## 1. Rakip/örnekten çıkan dersler

| Kaynak | Alınacak fikir |
|---|---|
| WebFPV (tarayıcıda Betaflight, 73 ders) | Tarayıcıda gerçekçi uçuş mümkün. GPLv3 kod alınmaz. Fark: biz kod ve otonomi öğretiyoruz. |
| DroneBlocks / Tello | Bloktan Python'a geçiş, kare görevi gibi düşük eşikli ilk görevler |
| UPenn Aerial Robotics | Model, kontrol, yörünge, kestirim sırası |
| ETH AMR | Kısa ders + öz değerlendirme sorusu |
| Crazyflie | Gerçek API'ye benzeyen Python kütüphanesi |
| Liftoff | Yeni başlayana yapılandırılmış uçuş eğitim yolu |

## 2. Müfredat: 6 seviye, 24 ünite

Her ünitede aynı döngü kullanılır: **kısa anlatım, etkileşimli 3B sahne, kod görevi (otomatik değerlendirmeli), quiz.**
Sağdaki sütun mevcut üniteyle eşleşmeyi gösteriyor.

### Seviye 1: Drone'u tanı (kod yok)
1. Drone türleri, kullanım alanları, güvenlik ve mevzuat (SHGM İHA0, kayıt, yaş) — *yeni, Ü10'dan parça*
2. Nasıl uçar: itki, ağırlık, roll/pitch/yaw, X düzen — *Ü1*
3. Kumanda ve modlar: Angle, Horizon, Acro; simülatörde ilk hover ve çember — *yeni (uçuş eğitimi)*
4. Uçuş eğitimi parkuru: kapılardan geçme, iniş pisti (puan, süre) — *yeni*

### Seviye 2: Garaj: drone'u topla (3B montaj)
5. Parçalar: çerçeve (inç, stack 30.5/20), motor (2207 1750KV), ESC (4in1, DShot, AM32/BLHeli_32), pervane (5×4.3×3), LiPo (4S/6S, C), FC (F4/F7/H7), alıcı (ELRS/CRSF), VTX/kamera — *Ü2, Ü3*
6. **Sanal montaj atölyesi**: parçaları sürükle-bırak, uyumluluk denetimi (stack deliği, gerilim, akım, UART sayısı), kablolama şeması — *yeni*
7. TWR ve uçuş süresi hesabı: TWR = 4·itki_motor / AUW (freestyle ≥ 8:1), tablo değeri −%15 — *mevcut sim*
8. Konfigürasyon: motor yönü, prop-in/out, ESC protokolü, alıcı bağlama, failsafe (Betaflight benzeri arayüz simülasyonu) — *yeni*
9. Kendi tasarladığın drone'u uçur: monte edilen drone'un kütle/itki değerleri fizik modeline aktarılır — *yeni*

### Seviye 3: Uçuş kontrolü (ilk kod: Python)
10. Python temelleri: drone API'siyle (`drone.takeoff()`, `drone.move()`), kare/üçgen görevi — *yeni*
11. Sensörler: IMU, barometre, pusula, GPS; gürültü; tamamlayıcı süzgeç — *Ü4*
12. PID I: irtifa tutma, öğrenci kendi `pid()` fonksiyonunu yazar — *Ü5*
13. PID II: kaskad açı + rate, motor mixer'ı kodla, airmode — *Ü6*
14. Betaflight eşlemesi: P/I/D/FF, TPA, filtreler, blackbox grafiği okuma — *yeni*

### Seviye 4: Seyrüsefer ve haberleşme
15. Kalman/EKF sezgisi: 1B Kalman, GPS+IMU füzyonu — *Ü7*
16. Ara nokta görevi, geofence, RTL — *Ü7*
17. Haberleşme: CRSF paket yapısı (adres, uzunluk, tip, yük, CRC), MAVLink heartbeat/telemetri, video bağlantısı (analog/dijital), menzil ve paket hızı — *yeni + Ü8*
18. PX4/ArduPilot mimarisi, uçuş kipleri, MAVSDK offboard (setpoint ≥2 Hz kuralı) — *Ü8*

### Seviye 5: Gören drone
19. Görüntü işleme: sanal kameradan kare, OpenCV (renk takibi, kenar), ArUco ile hassas iniş — *Ü9*
20. Nesne tanıma: YOLO (tarayıcıda ONNX/WebGPU), sanal sahnede kişi/araç bulma, takip — *yeni*
21. Çarpışma algılama ve kaçınma: sanal lidar/derinlik, mesafe haritası, BendyRuler benzeri yerel planlayıcı — *yeni*
22. SLAM: özellik eşleme, odometri, loop closure; kayıtlı veriyle iz görselleştirme (ORB-SLAM3/OpenVINS kavramı) — *yeni*

### Seviye 6: Gerçeğe geçiş ve bitirme
23. ROS 2 + PX4 SITL + Gazebo (yerel kurulum rehberi), sanal koddan gerçek koda taşıma — *Ü9*
24. Bitirme projesi: TEKNOFEST tarzı görev (arama-tespit, otonom parkur, hassas iniş) + rozet/sertifika — *Ü10*

## 3. Platform: tarayıcıda 3B laboratuvar

```
Ders sayfası
 ├─ Montaj Atölyesi (three.js): parça seç → tak → uyumluluk → drone tanımı (JSON)
 ├─ Uçuş Simülatörü
 │    ├─ Fizik: kendi 6-DOF quad modeli, sabit 500 Hz (Web Worker)
 │    ├─ Görsel: three.js (mevcut kit.ts), Rapier yalnız çarpışma için
 │    └─ Girdi: klavye, gamepad, USB kumanda (Gamepad API)
 ├─ Kod Editörü (Monaco/CodeMirror) + Pyodide (ayrı Worker, zaman aşımı)
 │    └─ `macx_drone` Python API: takeoff/land/goto, sensör okuma, motor komutu, kamera karesi
 └─ Değerlendirici: görev kriterleri (konum hatası, süre, çarpışma yok) → puan + ilerleme kaydı
```

Fizik modeli (yeterli doğrulukta):
- Fᵢ = k_f·ωᵢ², τᵢ = k_m·ωᵢ²; motor gecikmesi dω/dt = (ω_cmd − ω)/τ_m, τ_m ≈ 30 ms
- m·p̈ = R·[0,0,ΣF] − m·g − c_d·v; I·ω̇ = τ − ω×(I·ω)
- Mixer: m1=T+R−P−Y, m2=T−R−P+Y, m3=T−R+P−Y, m4=T+R+P+Y, [0,1] sınırı + airmode
- Montajdan gelen parametreler: kütle, kol uzunluğu, k_f (itki tablosundan), batarya gerilimi ve sarkması

Python API kademeleri (öğrenci ilerledikçe açılır):
1. Yüksek seviye: `takeoff`, `goto(x,y,z)`, `land`
2. Setpoint: hız/açı komutu (offboard gibi)
3. Düşük seviye: `set_motors([..4])`, `imu()`, ham sensörler; öğrenci kendi PID'ini yazar
4. Algılama: `camera.frame()` (numpy dizisi), `lidar.scan()`

Lisans: rakip repolardan (propwash-fpv, diveprop vb.) yalnız fikir alınır, kod kopyalanmaz.

## 4. Uygulama yol haritası

| Faz | İçerik | Tahmini süre |
|---|---|---|
| F1 | Fizik çekirdeği (TS, test edilir), 3B uçuş + klavye/gamepad, Seviye 1 | 2 hafta |
| F2 | Montaj atölyesi + uyumluluk motoru + parça verisi (`parts.ts` genişler), Seviye 2 | 2-3 hafta |
| F3 | Pyodide worker + `macx_drone` API + değerlendirici, Seviye 3 | 2-3 hafta |
| F4 | Navigasyon, EKF, CRSF/MAVLink görselleştirme, Seviye 4 | 2 hafta |
| F5 | Sanal kamera, OpenCV (Pyodide), YOLO (ONNX web), lidar, SLAM demosu, Seviye 5 | 3-4 hafta |
| F6 | SITL rehberi, bitirme görevleri, sertifika, Seviye 6 | 1-2 hafta |

F1 + F2 + F3 birlikte satılabilir ilk sürümü (MVP) oluşturur.

## 5. Açık sorular (karar gerekli)
- Hedef yaş (karar 2026-12-07): lise + yetişkin karışık. Her ünitede temel anlatım lise düzeyinde; matematik/türetme "Derinleş" kutusunda isteğe bağlı.
- Fiziksel kit YOK (karar 2026-12-07): montaj tamamen sanal, parça verisi gerçek piyasa parçalarından.
- TEKNOFEST (karar 2026-12-07): resmi şartnamelerdeki parkur/görevler simülatöre birebir ölçüyle eklenecek (T11).
- SHGM İHA0 bilgileri resmi talimattan doğrulanmalı (araştırmada kaynaklar çelişti).

## Kaynaklar
T3 FPV programı: t3vakfi.org · WebFPV: webfpv.org · Betaflight PID rehberi: betaflight.com/docs ·
MAVSDK offboard: mavsdk docs · ArduPilot kaçınma: ardupilot.org/copter/docs/common-simple-object-avoidance.html ·
Pyodide: pyodide.org · @ultralytics/yolo (npm) · TEKNOFEST yarışmaları: teknofest.org/tr/yarismalar ·
UPenn Aerial Robotics (Coursera) · Bitcraze eğitim portalı · Oscar Liang FPV simülatör karşılaştırması

## 6. Görev listesi (2026-12-07, uygulama başladı)

Referans: `docs/drone-akademi/ref/Otonom-Whoop-Simulasyonu.html`. FPV kamera, köşe dedektörü, durum kestirici,
kontrolcü ve stickler (100 Hz); 41 kapılı parkur, üstten iz, telemetri HUD'u. Seviye 5 ve 6 için örnek sahne.

| # | Görev | Faz | Sahip | Durum |
|---|---|---|---|---|
| T1 | `lib/drone/sim/`: 6-DOF quad fizik çekirdeği, 500 Hz, mixer + airmode, rate/angle PID, testler | F1 | Ajan A | bitti (testler geçti), tarayıcıda denenmedi |
| T2 | `/muhendislik/drone/ucus`: 3B uçuş sahnesi, klavye/gamepad, Angle/Acro, kapı parkuru (Seviye 1) | F1 | Ajan A | bitti (testler geçti), tarayıcıda denenmedi |
| T3 | `lib/drone/garaj/`: parça veri modeli + uyumluluk motoru + TWR, drone tanımı JSON'u, testler | F2 | Ajan B | bitti (testler geçti) |
| T4 | `/muhendislik/drone/garaj`: 3B montaj atölyesi arayüzü | F2 | Ajan B | bitti, tarayıcıda denenmedi |
| T5 | `lib/drone/pyodide/`: Pyodide worker + `macx_drone` Python API + görev değerlendirici | F3 | Ajan C | bitti (testler + build geçti), Pyodide tarayıcıda denenmedi |
| T6 | Montajdan fiziğe bağlantı (drone JSON → sim parametreleri) | F2 | T1+T3 sonrası | bitti |
| T7 | Whoop kapı sahnesinin modüle taşınması (FPV, köşe dedektörü, kestirici, Python'dan kontrol) | F5 | — | bitti (testler geçti), tarayıcıda denenmedi |
| T8 | Seviye 1-3 ünite içerikleri (`units-*.ts` genişletme) | F1-F3 | ajan | bitti (24 ünitelik numaralama, 1-14 + taşınan 15,17,23,24; /unite→/ders yönlendirme), tarayıcıda denenmedi |
| T9 | Navigasyon/EKF, CRSF/MAVLink, YOLO, lidar, SLAM sahneleri | F4-F5 | ajan | araçlar bitti: /drone/seyrusefer (Kalman, füzyon, görev, CRSF/MAVLink) ve /drone/gorus (kamera+ArUco iniş, lidar+BendyRuler, SLAM, IoU/NMS; YOLO ONNX ileride), tarayıcıda denenmedi |
| T11 | TEKNOFEST İHA yarışma parkurlarının şartnameden birebir sahnelenmesi | F5-F6 | ajan | bitti (178 test + build), tarayıcıda denenmedi |
| T10 | Bitirme görevleri, sertifika, SHGM bilgilerinin doğrulanması | F6 | ajan | bitti: Ü15-24 içerik, bitirme görevleri, /drone/sertifika (localStorage quiz), SHGM sayısız; tarayıcıda denenmedi |
| T12 | Garaj ve kod sayfalarına drone ana sayfası/sitemap bağlantısı; kapı direklerine çarpışma; garajda sürükle-bırak ve kablo şeması | F1-F2 | — | bitti |
