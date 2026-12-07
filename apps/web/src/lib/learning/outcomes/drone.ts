// Drone dersi kazanımları (B3). İki katman:
//  1) ÜNİTE DÜZEYİ üst kazanım: 'drone.uNN' (24). Geriye uyumlu: etiketsiz madde varsayılanı ve eski olay verisi bunlara yazar.
//     Etiketli maddeler de ünite kazanımını ayrıca alır (items/drone.ts), böylece ünite düzeyi ustalık sürer.
//  2) KONU DÜZEYİ kazanım: 'drone.uNN.<kisa-ad>' (ünite başına 3-4), her ünitenin goals listesinden türetildi.
// Başlıklar için units-*.ts içe aktarılmaz (istemci paketini şişirmemek için); metinler burada elle tutulur.
// Seviye aralıkları lib/drone/course.ts LEVELS ile aynı olmalı (testte doğrulanır).
import type { Bloom } from '../types'
import type { Outcome } from '../outcomes'

export const DRONE_LEVEL_RANGES: readonly (readonly [number, number])[] = [[1, 4], [5, 9], [10, 14], [15, 18], [19, 22], [23, 24]]
const BLOOM_BY_LEVEL = ['anla', 'uygula', 'uygula', 'coz-analiz', 'coz-analiz', 'degerlendir'] as const

export const droneUnitOutcomeId = (n: number) => `drone.u${String(n).padStart(2, '0')}`
export const droneLevelOf = (n: number) => DRONE_LEVEL_RANGES.findIndex(([a, b]) => n >= a && n <= b) + 1
/** Kademe: seviye 1-3 (ünite 1-14) 'lise', 4-6 (15-24) 'ileri'. Varsayım: lise = temel parça/uçuş/kontrol, ileri = kestirim, haberleşme, algı, ROS 2. */
const stageOf = (n: number): 'lise' | 'ileri' => (droneLevelOf(n) <= 3 ? 'lise' : 'ileri')

const UNIT_OUTCOMES: Outcome[] = DRONE_LEVEL_RANGES.flatMap(([a, b], li) =>
  Array.from({ length: b - a + 1 }, (_, k): Outcome => {
    const n = a + k
    return {
      id: droneUnitOutcomeId(n),
      course: 'drone',
      level: li + 1,
      order: n,
      unit: n,
      title: { tr: `Drone ${n}. ünite`, en: `Drone unit ${n}` },
      bloom: BLOOM_BY_LEVEL[li],
      stage: stageOf(n),
      prereqs: n > a ? [droneUnitOutcomeId(n - 1)] : [],
      href: `/muhendislik/drone/ders/${n}`,
    }
  }),
)

// [kısa ad, TR ifade, EN ifade, Bloom, önkoşullar ('uNN.kisa-ad')]. Konu kazanımı kimliği: 'drone.' + 'uNN.kisa-ad'.
type Row = readonly [string, string, string, Bloom, readonly string[]]
const TOPICS: Record<number, readonly Row[]> = {
  1: [
    ['tur-secimi', 'Görev ihtiyacına göre multirotor, sabit kanat ve VTOL türünü ayırt eder', 'Tells multirotor, fixed-wing and VTOL types apart for a given mission need', 'anla', []],
    ['guvenlik-kontrol', 'Kalkıştan önce uygulanacak güvenlik kontrol listesini hazırlar', 'Prepares a pre-takeoff safety checklist', 'uygula', []],
    ['risk-matrisi', 'Olasılık ve şiddetle risk skorunu hesaplar ve eşiğe göre karar verir', 'Computes a risk score from likelihood and severity and decides against a threshold', 'uygula', ['u01.guvenlik-kontrol']],
    ['mevzuat-dogrulama', 'Mevzuat sorusunda güncel kuralı SHGM kaynağından doğrulaması gerektiğini açıklar', 'Explains that regulation questions must be verified against the current SHGM source', 'anla', []],
  ],
  2: [
    ['kuvvet-dengesi', 'Askıdaki quadrotorun kuvvet dengesini kurup motor başına itkiyi hesaplar', 'Sets up the force balance of a hovering quadrotor and computes thrust per motor', 'uygula', []],
    ['komut-karistirma', 'Dört motor hızından gaz, yuvarlanma, yunuslama ve sapmanın nasıl çıktığını açıklar', 'Explains how throttle, roll, pitch and yaw come from four motor speeds', 'anla', ['u02.kuvvet-dengesi']],
    ['eksik-eyleyici', 'Quadrotorun neden eksik eyleyicili olduğunu ve yana gitmek için eğilmesi gerektiğini açıklar', 'Explains why a quadrotor is underactuated and must tilt to move sideways', 'anla', ['u02.komut-karistirma']],
    ['govde-doyum', 'X ve H gövdeyi karşılaştırır, karıştırıcının doyumda neyi feda ettiğini gösterir', 'Compares X and H frames and shows what the mixer gives up at saturation', 'anla', ['u02.komut-karistirma']],
  ],
  3: [
    ['kumanda-mode2', 'Mode 2 kumandada hangi çubuğun hangi ekseni sürdüğünü söyler', 'States which stick drives which axis on a Mode 2 transmitter', 'hatirla', []],
    ['ucus-modlari', 'Angle, Horizon ve Acro modlarında çubuğun anlamını ayırt eder', 'Distinguishes what the stick means in Angle, Horizon and Acro modes', 'anla', ['u03.kumanda-mode2']],
    ['oran-egrisi', 'Çubuk konumu, expo ve tavandan Acro dönüş hızını hesaplar', 'Computes the Acro rotation rate from stick position, expo and the rate ceiling', 'uygula', ['u03.ucus-modlari']],
  ],
  4: [
    ['parkur-kurallari', 'Kapı geçişi, çarpma, sıfırlama ve süre kurallarının simülatörde nasıl sayıldığını açıklar', 'Explains how gate passes, collisions, resets and timing are counted in the simulator', 'anla', []],
    ['yumusak-inis', 'Yumuşak iniş ölçütünü sayılarla söyler ve bir inişi bu ölçüte göre değerlendirir', 'States the soft-landing criteria in numbers and judges a landing against them', 'uygula', ['u04.parkur-kurallari']],
    ['puanlama-formulu', 'Süre, kapı ve çarpma sayısından puanlama formülü yazar ve hesaplar', 'Writes and evaluates a scoring formula from time, gates and collisions', 'uygula', ['u04.parkur-kurallari']],
  ],
  5: [
    ['motor-kv', 'Motor adındaki stator ölçüsünü ve KV değerini yorumlayıp yüksüz devri hesaplar', 'Interprets the stator size and KV in a motor name and computes no-load rpm', 'uygula', []],
    ['itki-askida-gaz', 'İtki tablosundan itki/ağırlık oranını ve askıda kalma gazını hesaplar', 'Computes thrust-to-weight and hover throttle from a thrust table', 'uygula', []],
    ['lipo-akim', 'LiPo etiketinden (S, mAh, C) kuramsal sürekli akımı hesaplar', 'Computes theoretical continuous current from a LiPo label (S, mAh, C)', 'uygula', []],
    ['ucus-suresi', 'Çekilen akım ve kullanılabilir kapasiteden uçuş süresini tahmin eder', 'Estimates flight time from current draw and usable capacity', 'uygula', ['u05.itki-askida-gaz', 'u05.lipo-akim']],
  ],
  6: [
    ['uyumluluk-kurallari', 'Garajdaki uyumluluk hata/uyarı mesajlarını nedenine bağlar (stack deliği, hazır koşulu)', 'Links garage compatibility errors and warnings to their cause (stack holes, ready condition)', 'coz-analiz', []],
    ['akim-siniri', 'Toplam tepe akımı batarya sınırıyla karşılaştırıp uyarı/hata düzeyini belirler', 'Compares total peak current with the battery limit and sets the warning or error level', 'uygula', ['u05.lipo-akim']],
    ['uart-sayimi', 'Alıcı, VTX ve ESC telemetrisi için gereken UART sayısını sayıp kartın yetip yetmediğini söyler', 'Counts the UARTs needed for receiver, VTX and ESC telemetry and says whether the board has enough', 'uygula', []],
  ],
  7: [
    ['twr-hesabi', 'Tablo itkisinden (−%15) itki/ağırlık oranını hesaplar ve düşüşün nedenini açıklar', 'Computes thrust-to-weight from table thrust (−15%) and explains the derating', 'uygula', ['u05.itki-askida-gaz']],
    ['askida-gaz-guc', 'Doğrusal gaz modelinde askıda gazı hesaplar', 'Computes hover throttle under a linear throttle model', 'uygula', ['u07.twr-hesabi']],
    ['parca-degisimi', 'Bir parçayı değiştirmenin AUW, TWR, güç ve süreye etkisini karşılaştırır', 'Compares how swapping a part changes AUW, TWR, power and flight time', 'coz-analiz', ['u07.twr-hesabi']],
  ],
  8: [
    ['motor-yonu', 'Motor dönüş yönünün yaw torkunu neden dengelediğini ve yönün nasıl değiştirildiğini açıklar', 'Explains why motor spin direction balances yaw torque and how it is reversed', 'anla', ['u02.komut-karistirma']],
    ['esc-dshot', 'DShot paketinin yapısını ve ESC protokolü seçimini anlatır', 'Describes the DShot packet structure and ESC protocol choice', 'anla', []],
    ['alici-failsafe', 'Alıcı protokolünü, UART atamasını ve failsafe amacını söyler; garajın kapsamını ayırt eder', 'States the receiver protocol, UART assignment and failsafe purpose; knows what the garage covers', 'anla', []],
  ],
  9: [
    ['garajdan-ucusa', 'Garajdan uçuşa geçiş akışını (hatasız yapı, parça kimlikleri) anlatır', 'Describes the garage-to-flight flow (error-free build, part ids)', 'anla', []],
    ['fizik-parametreleri', 'Yapıdan fizik parametrelerinin (azami itki, kütle, atalet) nasıl çıktığını hesaplar', 'Computes how physics parameters (max thrust, mass, inertia) derive from a build', 'uygula', ['u07.twr-hesabi']],
    ['ucus-hissi', 'Farklı yapıların uçuş hissini TWR ve ataletle ilişkilendirir', 'Relates the flight feel of different builds to TWR and inertia', 'coz-analiz', ['u09.fizik-parametreleri']],
  ],
  10: [
    ['python-drone-api', 'macx_drone API\'siyle (goto, takeoff, konum) doğru çağrıyı yazar', 'Writes the right macx_drone API call (goto, takeoff, position)', 'uygula', []],
    ['enu-koordinat', 'ENU koordinatlarında (x doğu, y kuzey, z yukarı) eksenleri yorumlar', 'Interprets ENU coordinates (x east, y north, z up)', 'anla', ['u10.python-drone-api']],
    ['dongu-geometri', 'Kare ve üçgen görevini döngüyle çözüp köşe dönüş açısını hesaplar', 'Solves square and triangle missions with a loop and computes the corner turn angle', 'uygula', ['u10.python-drone-api', 'u10.enu-koordinat']],
    ['varis-toleransi', '"Köşeye vardı mı" kontrolünü mesafe toleransıyla yazmanın nedenini açıklar', 'Explains why "reached the corner" is checked with a distance tolerance', 'anla', ['u10.python-drone-api']],
  ],
  11: [
    ['tamamlayici-suzgec', 'Tamamlayıcı süzgeci yazar, τ\'dan α ve kalıcı açı hatasını hesaplar', 'Writes the complementary filter and computes α and the steady angle error from τ', 'uygula', []],
    ['fc-imu-baglanti', 'IMU bağlantısını (SPI, örnekleme hızı) görev ihtiyacına göre seçer', 'Chooses the IMU link (SPI, sample rate) for the need', 'anla', []],
    ['sensor-fuzyonu', 'İvmeölçerin tek başına neden güvenilmez olduğunu ve füzyonun neden gerektiğini açıklar', 'Explains why an accelerometer alone is unreliable and why fusion is needed', 'anla', ['u11.tamamlayici-suzgec']],
  ],
  12: [
    ['pid-terimleri', 'P, I ve D terimlerinin yanıta etkisini ve kalıcı hatayı açıklar', 'Explains the effect of P, I and D on the response and on steady-state error', 'anla', []],
    ['turev-olcumden', 'Türevin neden hedeften değil ölçümden alındığını açıklar', 'Explains why the derivative is taken on the measurement, not the setpoint', 'anla', ['u12.pid-terimleri']],
    ['anti-windup', 'Anti-windup\'ın doyumda neyi önlediğini açıklar', 'Explains what anti-windup prevents under saturation', 'anla', ['u12.pid-terimleri']],
  ],
  13: [
    ['kaskad-yapi', 'Kaskad yapıyı (açı → açısal hız → tork) ve iç/dış döngü hız ayrımını açıklar', 'Explains the cascade (angle → rate → torque) and the inner/outer loop speed split', 'anla', ['u12.pid-terimleri']],
    ['gurultu-yayilimi', 'Jiroskop gürültüsünün D terimiyle motorlara nasıl taşındığını çözümler', 'Analyses how gyro noise reaches the motors through the D term', 'coz-analiz', ['u13.kaskad-yapi']],
    ['devir-suzgeci', 'Alçak geçiren, çentik ve devir tabanlı süzgeçlerin yerini ve veri kaynağını söyler', 'States where low-pass, notch and RPM filters sit and where their data comes from', 'anla', ['u13.gurultu-yayilimi']],
  ],
  14: [
    ['betaflight-suzgec', 'D süzgeci kesimini ve zaman sabitini hesaplar, gürültü-gecikme takasını açıklar', 'Computes the D-filter cutoff and time constant and explains the noise/delay trade-off', 'uygula', ['u13.gurultu-yayilimi']],
    ['ff-tpa', 'Feed-forward ve TPA\'nın ne işe yaradığını açıklar', 'Explains what feed-forward and TPA do', 'anla', ['u12.pid-terimleri']],
    ['blackbox-teshis', 'Blackbox grafiğinde gyro ve setpoint izinden ayar sorununu teşhis eder', 'Diagnoses a tuning problem from gyro and setpoint traces in a blackbox plot', 'coz-analiz', ['u14.betaflight-suzgec', 'u14.ff-tpa']],
  ],
  15: [
    ['kalman-kazanc', 'Kalman kazancı K, Q ve R\'nin süzgeç davranışına etkisini açıklar', 'Explains how the Kalman gain K, Q and R shape filter behaviour', 'anla', ['u11.sensor-fuzyonu']],
    ['imu-sapma-hatasi', 'IMU ivme sapmasının konum hatasına etkisini (½·b·t²) hesaplar', 'Computes the effect of IMU acceleration bias on position error (½·b·t²)', 'uygula', ['u15.kalman-kazanc']],
    ['belirsizlik-gps-kaybi', 'GPS kesintisinde kestirim belirsizliğinin nasıl değiştiğini açıklar', 'Explains how estimate uncertainty changes when GPS drops out', 'anla', ['u15.kalman-kazanc']],
  ],
  16: [
    ['yatay-ivme', 'Azami eğimden azami yatay ivmeyi (g·tanθ) hesaplar ve konum-hız-ivme-eğim kaskadını kurar', 'Computes max horizontal acceleration (g·tanθ) and builds the position-velocity-acceleration-tilt cascade', 'uygula', ['u13.kaskad-yapi']],
    ['geofence-isin', 'Geofence ihlalini ışın atma yöntemiyle denetler', 'Checks a geofence breach with the ray-casting method', 'uygula', []],
    ['failsafe-onceligi', 'Failsafe önceliğini (pil kritik, pil düşük, bağlantı, çit) sıralar ve doğru eylemi seçer', 'Orders failsafe priority (battery critical, low, link, fence) and picks the right action', 'degerlendir', []],
    ['eve-donus-maliyeti', 'Mesafe, hız ve tüketimden eve dönüş maliyetini hesaplar', 'Computes return-to-home cost from distance, speed and consumption', 'uygula', ['u16.failsafe-onceligi']],
  ],
  17: [
    ['crsf-cerceve', 'CRSF RC çerçevesinin alanlarını ve CRC\'nin neyi kapsadığını söyler', 'States the fields of a CRSF RC frame and what the CRC covers', 'anla', []],
    ['yol-kaybi', 'Serbest uzay yol kaybından mesafe-dB ilişkisini ve bağlantı bütçesini hesaplar', 'Computes distance-dB relation and link budget from free-space path loss', 'uygula', []],
    ['menzil-hiz-dengesi', 'Paket hızı, menzil ve gecikme arasındaki dengeyi çözümler', 'Analyses the trade-off between packet rate, range and latency', 'coz-analiz', ['u17.yol-kaybi']],
  ],
  18: [
    ['offboard-kurallari', 'PX4 offboard kipinin kurallarını (akış, ≥ 2 Hz, NED) söyler', 'States the PX4 offboard rules (stream, ≥ 2 Hz, NED)', 'anla', []],
    ['kip-gereksinimleri', 'Uçuş kiplerinin ihtiyaç duyduğu kestirimleri ve PX4/ArduPilot kip eşlemesini sıralar', 'Lists the estimates flight modes need and maps PX4 to ArduPilot modes', 'anla', ['u18.offboard-kurallari']],
    ['uorb-mimari', 'PX4 modüllerinin uORB yayınla-abone ol veri akışını açıklar', 'Explains the PX4 modules\' uORB publish-subscribe data flow', 'anla', []],
  ],
  19: [
    ['piksel-metre', 'Piksel hatasını yükseklik ve odak uzaklığıyla yerde metreye çevirir', 'Converts a pixel error to ground metres using height and focal length', 'uygula', []],
    ['hsv-renk', 'Renk takibinde HSV kullanılmasının nedenini açıklar', 'Explains why HSV is used for colour tracking', 'anla', []],
    ['aruco-pose', 'ArUco işaretinin konumunun bulunması için gerekenleri (kalibrasyon, gerçek boyut) açıklar', 'Explains what is needed to find an ArUco marker pose (calibration, real size)', 'anla', ['u19.hsv-renk']],
  ],
  20: [
    ['iou-nms', 'İki kutunun IoU\'sunu hesaplar ve NMS eşiğinin etkisini açıklar', 'Computes IoU of two boxes and explains the effect of the NMS threshold', 'uygula', []],
    ['guven-esigi', 'Güven eşiğinin kesinlik ve anma üzerindeki etkisini yorumlar', 'Interprets how the confidence threshold affects precision and recall', 'coz-analiz', ['u20.iou-nms']],
    ['kesinlik-anma', 'Kesinlik ve anmayı TP/FP/FN ile hesaplar', 'Computes precision and recall from TP/FP/FN', 'uygula', ['u20.guven-esigi']],
  ],
  21: [
    ['lidar-tarama', 'Lidar taramasından ışınlar arası açıyı ve yöne göre uzaklığı okur', 'Reads beam spacing and per-direction range from a lidar scan', 'uygula', []],
    ['yerel-planlayici', 'Aday yön seçimini ve yerel planlayıcının zayıflığını (çıkmaz, sıkışma) çözümler', 'Analyses candidate direction choice and local planner weaknesses (dead ends, stuck)', 'coz-analiz', ['u21.lidar-tarama']],
    ['durma-mesafesi', 'Durma mesafesinden güvenli azami hızı hesaplar', 'Computes the safe maximum speed from stopping distance', 'uygula', ['u21.lidar-tarama']],
  ],
  22: [
    ['odometri-birikimi', 'Odometri hatasının neden biriktiğini ve yön sapmasının konum hatasını nasıl büyüttüğünü açıklar', 'Explains why odometry error accumulates and how heading drift grows position error', 'anla', []],
    ['ozellik-esleme', 'İkili tanımlayıcıları Hamming uzaklığı ve oran testiyle eşler', 'Matches binary descriptors using Hamming distance and the ratio test', 'uygula', []],
    ['loop-closure', 'Loop closure\'ın ne sağladığını ve hatanın nasıl düzeltildiğini açıklar', 'Explains what loop closure provides and how it corrects accumulated error', 'anla', ['u22.odometri-birikimi', 'u22.ozellik-esleme']],
  ],
  23: [
    ['uxrce-dds', 'PX4 ile ROS 2 arasındaki uXRCE-DDS köprüsünü açıklar', 'Explains the uXRCE-DDS bridge between PX4 and ROS 2', 'anla', ['u18.offboard-kurallari']],
    ['offboard-gecis', 'ROS 2 düğümünün offboard kipine geçmeden önce neyi sağlaması gerektiğini söyler', 'States what a ROS 2 node must provide before switching to offboard mode', 'anla', ['u23.uxrce-dds']],
    ['enu-ned-donusum', 'ENU ile NED çerçeveleri arasında nokta dönüştürür', 'Converts points between ENU and NED frames', 'uygula', ['u10.enu-koordinat']],
  ],
  24: [
    ['mevzuat-dogrulama', 'Mevzuat kurallarını güncel SHGM kaynağından doğrulama alışkanlığını uygular', 'Applies the habit of checking regulations against the current SHGM source', 'uygula', ['u01.mevzuat-dogrulama']],
    ['failsafe-parametre', 'PX4 failsafe eylemlerini ve sanal çiti doğru parametrelerle ayarlar', 'Sets PX4 failsafe actions and the geofence with the correct parameters', 'uygula', ['u16.failsafe-onceligi']],
    ['test-piramidi', 'Test piramidinde birim, donanım-döngüde ve gerçek uçuş testlerinin yerini açıklar', 'Explains where unit, hardware-in-the-loop and real-flight tests sit in the test pyramid', 'anla', []],
  ],
}

const full = (ref: string) => `drone.${ref}`
const TOPIC_OUTCOMES: Outcome[] = Object.entries(TOPICS).flatMap(([nStr, rows]) => {
  const n = Number(nStr)
  return rows.map(([short, tr, en, bloom, pre], i): Outcome => ({
    id: full(`u${String(n).padStart(2, '0')}.${short}`),
    course: 'drone',
    level: droneLevelOf(n),
    order: n + (i + 1) / 10,
    unit: n,
    title: { tr, en },
    bloom,
    stage: stageOf(n),
    prereqs: pre.map(full),
    href: `/muhendislik/drone/ders/${n}`,
  }))
})

export const DRONE_OUTCOMES: Outcome[] = [...UNIT_OUTCOMES, ...TOPIC_OUTCOMES]
/** Yalnız konu düzeyi kazanımlar ('drone.uNN.kisa-ad'). */
export const DRONE_TOPIC_OUTCOMES: readonly Outcome[] = TOPIC_OUTCOMES
