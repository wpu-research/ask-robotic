# MuRoKo: tasarımdan simülasyona tek akış (plan)

Tarih: 2026-12-11 · Durum: plan, onay bekliyor · Sahibi: MacademiaX

## Amaç
MuRoKo; CAD, elektronik ve kodu tek projede birleştiren bir robot tezgâhıdır. Öğrenci şu sırayı izler:

1. **Tasarla (CAD):** Şasi, gövde, tekerler, motorlar, sensörler, servo eklemleri.
2. **Elektronik (ELEK):** Tasarımdaki her mekanik/sensör parça için gereken elektronik parça kendiliğinden önerilir ve eklenir (motor → sürücü, sensör → modül, pil). Öğrenci kabloları bağlar.
3. **Kod:** Devreye göre kodun iskeleti üretilir (pin tanımları, `setup()`, motor/sensör yardımcıları). Öğrenci davranışı (görev mantığını) kendi yazar.
4. **Simüle et:** Aynı robot önce tarayıcıda MuJoCo'da, sonra dışa aktarılarak başka platformlarda (Webots, Gazebo/ROS 2, Wokwi) çalışır.

Tek kural: **tek kaynak.** Proje dosyası (`WorkbenchFile`) tasarımı, devreyi, bağlantı planını ve kodu birlikte tutar. Her adım bir öncekinden türetilir; öğrencinin elle yaptığı değişiklik korunur.

## Bugün elimizde olanlar (2026-12-11)
- CAD: `lib/mikro/tasarim.ts` (şasi, parçalar), `lib/mikro/govde.ts` (serbest gövde), `lib/mikro/assembly.ts` (servo montajı), ana sahnede LEGO görünümü ve hücreye tıklayıp yerleştirme (`components/mujoco/design-overlay.ts`).
- Fizik: `lib/mikro/mjcf.ts` → MJCF, `lib/mujoco/engine.ts` (MuJoCo WASM).
- ELEK: devre tuvali (`components/lab/*`), `components/mujoco/mujoco-elec.tsx`, bağlantı planı `lib/mujoco/wiring.ts`.
- Köprüler: `lib/mujoco/assembly-circuit.ts`. Yalnız **montaj (servo)** düğümleri devreye eşleniyor (`syncAssemblyCircuit`) ve onlardan kod çıkıyor (`assemblySketch`). **Tasarım parçaları (teker motoru, ultrasonik, çizgi sensörü…) henüz devreye ve koda bağlanmıyor.** Bu planın ana boşluğu bu.
- Kod: Arduino derleme ve çalışma zamanı (`lib/lab/compile-client`, `lib/lab/runtime`), bloklar, Python (`muroko`).
- Proje dosyası: `lib/mujoco/workbench-project.ts` (kaydet, dışa ve içe aktar).

## Aşamalar

### A1 — Parça → elektronik eşlem tablosu (temel)
- `lib/muroko/bom.ts`: her `PartType` (tasarım) için gereken elektronik: `{ modules: LabPartType[], driver?: 'l298n' | 'tb6612'…, pins: {rol: 'pwm'|'dijital'|'analog'|'i2c'}[] }`.
- Örnek: `motor-std` ×2 → `dcmotor` ×2 + `l298n` ×1; `ultrasonik` → `hcsr04`; `cizgi` → `irobstacle`; `pil-4aa` → `battery`; servo eklemi → `servo`.
- "Malzeme listesi" (BOM) paneli: tasarım değişince eksik ve fazla elektronik listelenir.
- Test: her tasarım parça türünün eşlemi var; örnek şablonlar (iki teker, engelden kaçan) doğru BOM veriyor.

### A2 — Tasarımdan devreye senkron
- `syncDesignCircuit(design, circuit, plan)`: `syncAssemblyCircuit` genelleştirilir. Eksik modüller eklenir; tasarımdan silinen parçanın modülü "sahipsiz" diye işaretlenir, sessizce silinmez.
- Parça kimlikleri bağlanır: devre parçası `sourceId = tasarım parça id`. MuJoCo aktüatör ve sensör adlarıyla bağlantı planı (`WiringPlan`) kendiliğinden kurulur.
- İsteğe bağlı "Otomatik kablola" düğmesi: güvenli varsayılan pinler (PWM'li motor pinleri, A0–A5 analog, SDA/SCL). Öğrenci kendisi de kablolayabilir. Öğretim için varsayılan **elle kablolama**, otomatik kablolama ipucu düğmesi olarak durur.
- Doğrulama: pin çakışması, güç yetersizliği (motor akımı ↔ sürücü ↔ pil) uyarıları.

### A3 — Devreden kod iskeleti
- `assemblySketch` genelleştirilir → `designSketch(design, circuit)`: pin sabitleri, `setup()`, `ileri(hiz)`, `don(aci)`, `mesafeOku()` gibi yardımcılar ve boş `loop()`. Bloklar ve Python için de aynı yardımcılar üretilir.
- Üretilen bölge işaretlenir (`// --- MuRoKo üretti, düzenleme ---`). Devre değişince yalnız bu bölge yenilenir, öğrencinin kodu korunur.
- Test: iskelet derleniyor; şablon robotlar iskelet + 5 satırla hareket ediyor.

### A4 — Rehberli akış (ders deneyimi)
- Üstte adım çubuğu: **1 Tasarla → 2 Elektronik → 3 Kod → 4 Simüle → 5 Dışa aktar**. Her adımda tamamlanma kontrolü yapılır (ör. "2 motorun var ama sürücü yok").
- Görevler: "Engelden kaçan robot", "Çizgi izleyen", "Kollu robot". Her görevin hedefi `GoalTracker` ile ölçülür.
- Öğretmen ve sınıf ödevi bağlantısı (mevcut ödev altyapısı).

### A5 — Simülasyon platformları
1. **MuJoCo (tarayıcı, var):** Asıl platform. Sahne ve parkur seçimi eklenir (düz zemin, çizgi parkuru, engelli oda, rampa).
2. **Wokwi / Arduino gerçek kart:** Devre ve kod `.ino` + `diagram.json` olarak dışa aktarılır. Gerçek karta yükleme (kit olan okullar için).
3. **Webots:** Tasarım `.wbt` + `PROTO` olarak dışa aktarılır (teker, motor, mesafe sensörü eşlemi). Kod Python denetleyici olarak çevrilir.
4. **Gazebo / ROS 2:** URDF/SDF + `ros2_control` yapılandırması. ESOF 323 dersiyle bağlanır (üniversite düzeyi).
- Ortak dönüştürücü: `lib/muroko/export/{mjcf,urdf,webots,wokwi}.ts`. Hepsi aynı ara modelden (`RobotIR`: gövdeler, eklemler, aktüatörler, sensörler) üretilir. MJCF de bu ara modele taşınır.

### A6 — Kayıt, paylaşım, değerlendirme
- Proje hesaba kaydedilir (bugün yalnız tarayıcıda). Sınıfta paylaşılır, öğretmen açıp çalıştırabilir.
- Simülasyon videosu kaydı (canvas → WebM), portfolyo.

## Sıra ve tahmini boyut
| Aşama | Boyut | Bağımlılık |
|---|---|---|
| A1 BOM eşlemi | küçük | — |
| A2 Devre senkronu | orta | A1 |
| A3 Kod iskeleti | orta | A2 |
| A4 Rehberli akış | orta | A1–A3 |
| A5.1 Parkurlar | küçük | — |
| A5.2 Wokwi/.ino | küçük | A3 |
| A5.3–4 Webots, URDF | büyük | RobotIR |
| A6 Hesap kaydı, video | orta | — |

Önerilen ilk dilim: **A1 + A2 + A3** (tasarım → elektronik → kod zinciri). Ürünün özü bu zincir; geri kalanı onun üstüne kurulur.

## Açık sorular
- Otomatik kablolama varsayılan mı olsun, ipucu mu? (Öneri: ipucu; kablolamak öğrenmenin parçası.)
- Kademe: bu akış Lise/kolej ve İleri için mi, ortaokula sade sürüm mü?
- Dış platformlar için öncelik: Wokwi (kolay, okul kiti) mi, Webots/Gazebo (üniversite) mu?
