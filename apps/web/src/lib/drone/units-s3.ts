// Seviye 3 (Uçuş kontrolü) taşınan içerik: eski 4 → 11 (sensörler), eski 5 → 12 (PID I), eski 6 → 13 (PID II).
// Yeni 10 ve 14. üniteler units-s3-yeni.ts'te.
import type { Unit } from './course'
import { cascadeCpp, compCpp, pidCpp, pidPy } from './code'

export const UNITS_S3: Unit[] = [
  {
    n: 11, pillars: ['parca', 'sim', 'yazilim'], sims: ['fusion'], parts: ['fc', 'imu', 'baro', 'mag'],
    tr: {
      title: 'Uçuş kontrolcüsü, sensörler ve sensör füzyonu',
      summary: 'STM32 F4/F7/H7, IMU, barometre, pusula; tamamlayıcı süzgeç ve EKF\'ye giriş.',
      goals: ['F4, F7 ve H7 uçuş kontrolcülerini görev ihtiyacına göre seçmek', 'Jiroskop sapmasının ve ivmeölçer gürültüsünün açı kestirimini nasıl bozduğunu göstermek', 'Tamamlayıcı süzgeci yazmak ve τ\'yu seçmek', 'EKF\'nin hangi sensörleri neden birleştirdiğini açıklamak'],
      notes: `<p>Uçuş kontrolcüsü bir STM32 mikrodenetleyici, bir IMU, bir barometre ve çoğu zaman SD kart taşır. Betaflight F4\'te rahat çalışır; PX4 ve ArduPilot\'un EKF\'si ve çok sensörlü sistemler için H7 (480 MHz, çift duyarlıklı FPU) önerilir.</p>
<h3>Hiçbir sensör tek başına yetmez</h3>
<ul><li><b>Jiroskop</b>: açısal hız, kısa vadede temiz. Ama küçük bir sapma (bias) entegre edilince büyür: 2 °/s sapma 20 saniyede 40° hata.</li><li><b>İvmeölçer</b>: yerçekimi yönünden eğim verir, uzun vadede doğru. Ama motor titreşimi ve manevra ivmesi onu bozar.</li><li><b>Barometre</b>: bağıl irtifa, pervane rüzgârına duyarlı. <b>Pusula</b>: mutlak yön, güç kablolarına duyarlı.</li></ul>
<h3>Tamamlayıcı süzgeç</h3>
<div class="eq">θ ← α (θ + ω dt) + (1 − α) θ<sub>ivme</sub>, &nbsp; α = τ / (τ + dt)</div>
<p>Jiroskop yüksek, ivmeölçer alçak frekansta kullanılır; τ ikisinin el değiştirdiği zaman ölçeğidir. Sabit bir jiroskop sapması b kalıcı hata olarak <i>b · τ</i> bırakır: τ küçülürse sapma hatası azalır ama ivmeölçer gürültüsü içeri sızar. PX4 bunun yerine durumu (yönelim, hız, konum, sensör sapmaları) birlikte kestiren bir <b>genişletilmiş Kalman süzgeci (EKF2)</b> kullanır; mantık aynıdır: her sensöre gürültüsü oranında güven.</p>
<p>Not: askıdaki bir multirotorda ivmeölçer büyük ölçüde itki yönünü ölçer; bu yüzden gerçek kestiriciler ivme büyüklüğü 1 g\'den saptığında ivmeölçere güveni azaltır.</p>`,
      code: [compCpp('tr')],
      lab: 'Füzyon simülasyonunda "Yerde sabit" hareketini seç, gürültüleri 0 yap: jiroskop çizgisi 20 s\'de kaç dereceye kaydı? Tamamlayıcı süzgecin kalıcı hatası sapma × τ\'ya eşit mi? Sonra yatış manevralarına dön ve RMSE\'yi en aza indiren τ\'yu bul. İvmeölçer gürültüsünü 12°\'ye çıkarınca en iyi τ nasıl değişti?',
      pitfalls: ['IMU\'yu I²C ile bağlayıp 1 kHz hız döngüsü beklemek.', 'Uçuş kontrolcüsünü titreşim sönümleyicisiz sabitlemek: ivmeölçer kırpılır (clipping), kestirim bozulur.', 'Pusulayı güç kablolarının yanına koymak ve kalibrasyonu atlamak: drone daire çizerek uçar (toilet bowl).', 'Barometreyi süngerle örtmemek: pervane rüzgârı irtifayı zıplatır.'],
      se: `<p>Sensör füzyonu, <b>kayıt ve yeniden oynatma</b> ile test edilir: aynı kayıt, aynı kestirim.</p>
<ul><li>SITL\'de ya da uçuşta sensör verisini kaydet (PX4 ULog), süzgeci çevrimdışı yeniden çalıştırıp çıktısını karşılaştır.</li><li>Rastgele gürültüyü tohumla: bu dersin simülasyonları gibi testler deterministik olmalı, yoksa kırılgan (flaky) olur.</li></ul>`,
      quiz: [
        { q: 'Tamamlayıcı süzgeçte τ = 0,5 s ve jiroskop sapması 2 °/s ise kalıcı açı hatası yaklaşık nedir?', options: ['0,25°', '1°', '4°', 'Sıfır, süzgeç sapmayı tamamen giderir'], answer: 1, why: 'Kalıcı hata ≈ b · τ = 2 °/s × 0,5 s = 1°.' },
        { q: '250 Hz\'de (dt = 4 ms) τ = 0,5 s için α yaklaşık kaçtır?', options: ['0,5', '0,92', '0,992', '0,9999'], answer: 2, why: 'α = 0,5 / (0,5 + 0,004) ≈ 0,992.' },
        { q: 'IMU uçuş kartlarında neden SPI ile bağlanır?', options: ['SPI daha az pin kullanır', 'Hız döngüsü 1–8 kHz örnek ister; I²C bu hızda yetersiz kalır', 'I²C 3,3 V\'ta çalışmaz', 'SPI kablosuzdur'], answer: 1, why: 'Yüksek örnekleme ve düşük gecikme için SPI (MHz düzeyinde saat) gerekir.' },
        { q: 'Askıdaki bir quadrotorda ivmeölçer neden tek başına güvenilir eğim vermez?', options: ['Yerçekimini ölçemez', 'Sıcaklıkla bozulur', 'Yalnız z eksenini ölçer', 'Titreşim ve manevra ivmesi ölçümü bozar; ölçtüğü büyük ölçüde itki yönüdür'], answer: 3, why: 'İvmeölçer özgül kuvveti ölçer; hızlanma ve titreşim yerçekimi yönünü maskeler.' },
      ],
    },
    en: {
      title: 'Flight controller, sensors and sensor fusion',
      summary: 'STM32 F4/F7/H7, IMU, barometer, compass; the complementary filter and an introduction to the EKF.',
      goals: ['Choose F4, F7 and H7 flight controllers for the mission\'s needs', 'Show how gyro bias and accelerometer noise corrupt the angle estimate', 'Write a complementary filter and choose τ', 'Explain which sensors the EKF fuses and why'],
      notes: `<p>A flight controller carries an STM32 microcontroller, an IMU, a barometer and often an SD card. Betaflight runs comfortably on an F4; for the EKF of PX4 and ArduPilot and for multi-sensor systems an H7 (480 MHz, double-precision FPU) is recommended.</p>
<h3>No sensor is enough on its own</h3>
<ul><li><b>Gyro</b>: angular rate, clean in the short term. But a small bias grows when integrated: 2 °/s of bias is 40° of error in 20 seconds.</li><li><b>Accelerometer</b>: tilt from the direction of gravity, right in the long term. But motor vibration and manoeuvre acceleration corrupt it.</li><li><b>Barometer</b>: relative altitude, sensitive to prop wash. <b>Compass</b>: absolute heading, sensitive to power wires.</li></ul>
<h3>The complementary filter</h3>
<div class="eq">θ ← α (θ + ω dt) + (1 − α) θ<sub>acc</sub>, &nbsp; α = τ / (τ + dt)</div>
<p>The gyro is used at high and the accelerometer at low frequencies; τ is the time scale where they hand over. A constant gyro bias b leaves a steady error of <i>b · τ</i>: a smaller τ reduces the bias error but lets accelerometer noise in. PX4 instead uses an <b>extended Kalman filter (EKF2)</b> that estimates the state (attitude, velocity, position, sensor biases) jointly; the logic is the same: trust each sensor in proportion to its noise.</p>
<p>Note: on a hovering multirotor the accelerometer largely measures the thrust direction, so real estimators reduce their trust in it when the acceleration magnitude departs from 1 g.</p>`,
      code: [compCpp('en')],
      lab: 'In the fusion simulation choose "Still on the ground" and set the noises to 0: how many degrees did the gyro line drift in 20 s? Is the complementary filter\'s steady error equal to bias × τ? Then go back to roll manoeuvres and find the τ that minimises the RMSE. How did the best τ change when you raised accelerometer noise to 12°?',
      pitfalls: ['Wiring the IMU over I²C and expecting a 1 kHz rate loop.', 'Hard-mounting the flight controller without damping: the accelerometer clips and the estimate breaks.', 'Placing the compass next to power wires and skipping calibration: the drone circles (toilet bowl).', 'Not covering the barometer with foam: prop wash makes the altitude jump.'],
      se: `<p>Sensor fusion is tested with <b>record and replay</b>: same log, same estimate.</p>
<ul><li>Log sensor data in SITL or in flight (PX4 ULog), re-run the filter offline and compare its output.</li><li>Seed random noise: like the simulations in this course, tests must be deterministic or they become flaky.</li></ul>`,
      quiz: [
        { q: 'In a complementary filter with τ = 0.5 s and a gyro bias of 2 °/s, what is the steady angle error, roughly?', options: ['0.25°', '1°', '4°', 'Zero, the filter removes the bias entirely'], answer: 1, why: 'Steady error ≈ b · τ = 2 °/s × 0.5 s = 1°.' },
        { q: 'At 250 Hz (dt = 4 ms) and τ = 0.5 s, what is α, roughly?', options: ['0.5', '0.92', '0.992', '0.9999'], answer: 2, why: 'α = 0.5 / (0.5 + 0.004) ≈ 0.992.' },
        { q: 'Why is the IMU wired over SPI on flight boards?', options: ['SPI uses fewer pins', 'The rate loop needs 1–8 kHz samples; I²C is too slow for that', 'I²C does not work at 3.3 V', 'SPI is wireless'], answer: 1, why: 'High sampling rates and low latency need SPI (clocked at MHz rates).' },
        { q: 'Why does the accelerometer alone not give a reliable tilt on a hovering quadrotor?', options: ['It cannot measure gravity', 'It is corrupted by temperature', 'It only measures the z axis', 'Vibration and manoeuvre acceleration corrupt it; it largely measures the thrust direction'], answer: 3, why: 'An accelerometer measures specific force; acceleration and vibration mask the direction of gravity.' },
      ],
    },
  },
  {
    n: 12, pillars: ['sim', 'yazilim'], sims: ['alt'], parts: ['baro', 'range'],
    tr: {
      title: 'PID I: irtifa tutma',
      summary: 'P, I, D terimlerinin fiziksel anlamı; aşım, oturma süresi, kalıcı hata, anti-windup.',
      goals: ['P, I ve D terimlerinin her birinin yanıta etkisini simülasyonda göstermek', 'Aşım, yükselme ve oturma süresini okumak', 'İleri beslemenin ve I teriminin kalıcı hatayı nasıl kapattığını açıklamak', 'Anti-windup ve ölçüm üzerinden türevi uygulamak'],
      notes: `<p>İrtifa denetiminde kontrolcü itkiyi belirler. İyi bir başlangıç noktası <b>ileri beslemedir</b>: askıda kalmak için gereken itkiyi (m g) baştan ver, PID yalnız farkı düzeltsin.</p>
<div class="eq">T = m̂ g + K<sub>p</sub> e + K<sub>i</sub> ∫ e dt − K<sub>d</sub> ż, &nbsp; e = z<sub>hedef</sub> − z</div>
<ul><li><b>P</b> yay gibidir: hata büyüdükçe daha çok iter. Tek başına salınım üretir ve kontrolcünün bilmediği bir yük varsa <i>Δm g / K<sub>p</sub></i> kadar kalıcı hata bırakır.</li><li><b>D</b> sönümleyicidir: hıza karşı koyar, aşımı azaltır. Türev hedeften değil ölçümden alınır; yoksa hedef sıçradığında itki de sıçrar ("türev tekmesi").</li><li><b>I</b> belleğe sahiptir: süren hatayı toplar ve kalıcı hatayı sıfırlar. Ama tırmanışta biriken integral aşım yaptırır; itki doymuşken integrali durdurmak <b>anti-windup</b>tur.</li></ul>
<h3>Yanıtı okumak</h3>
<p>Aşım (%), yükselme süresi (%10 → %90) ve oturma süresi (±%2 bandına son giriş) birbiriyle çekişir. Kp\'yi artırmak yanıtı hızlandırır ama aşımı büyütür; Kd bunu dengeler; Ki kalıcı hatayı kapatır. Sıra hep aynıdır: önce P, sonra D, en son I.</p>
<p>PX4 gerçekte irtifayı kaskad yapar: konum hatası → dikey hız hedefi (MPC_Z_P) → hız PID\'i (MPC_Z_VEL_P/I/D) → itki. Simülasyondaki tek döngü bu yapının sadeleştirilmiş halidir.</p>`,
      code: [pidCpp('tr'), pidPy('tr')],
      lab: 'İrtifa simülasyonunda: (1) Ki = 0, Kd = 0 yap, Kp\'yi 6 bırak: yanıt ne yapıyor? (2) Kd\'yi 3\'e çıkar: aşım kaç oldu? (3) 0,3 kg ek yük ver: kalıcı hata Δm g / Kp = 0,49 m mi? (4) Ki\'yi artırarak hatayı kapat. Hem aşımı %10\'un altında hem oturmayı 3 s\'nin altında tutan bir ayar bul (ipucu: Kp 8, Ki 2, Kd 5 civarı).',
      pitfalls: ['Önce Ki\'yi artırmak: kalıcı hatayı I kapatır ama salınımı P ve D yönetir.', 'Türevi hata üzerinden almak: hedef değişince motorlara sıçrama gider.', 'Anti-windup koymamak: itki doyumdayken integral büyür, hedefe gelince uzun bir aşım yapar.', 'Barometre gürültüsünü süzmeden D terimine vermek.'],
      se: `<p>Ayar (tuning) bir <b>deney</b>dir; sonuçlarını tekrarlanabilir kıl.</p>
<ul><li>Kazançları kodda değil parametre dosyasında tut ve sürümle.</li><li>Basamak yanıtı ölçütlerini (aşım, oturma) otomatik hesaplayan bir test yaz; kazanç değişikliği bir eşiği bozarsa CI kırmızı olsun. Bu dersteki <code>stepMetrics</code> tam olarak budur.</li></ul>`,
      quiz: [
        { q: 'Yalnız P (Kp = 6 N/m) ile kontrolcünün bilmediği 0,3 kg yük kalıcı hata olarak yaklaşık ne bırakır?', options: ['0,05 m', '0,49 m', '1,8 m', 'Hata kalmaz'], answer: 1, why: 'Dengede Kp · e = Δm g: e = 0,3 × 9,81 / 6 ≈ 0,49 m.' },
        { q: 'Türev terimi neden hedeften değil ölçümden alınır?', options: ['Hedef sıçradığında itkinin de sıçramasını ("türev tekmesi") önlemek için', 'Ölçüm daha az gürültülü olduğu için', 'Matematiksel olarak farklı sonuç verdiği için hiç kullanılmaz', 'İntegrali sıfırlamak için'], answer: 0, why: 'Sabit hedefte ikisi aynıdır; hedef basamakla değişince hata türevi sonsuz büyür, ölçüm türevi büyümez.' },
        { q: 'Anti-windup ne işe yarar?', options: ['Motorları soğutur', 'Rüzgârı ölçer', 'Çıkış doymuşken integralin büyümesini durdurarak uzun aşımı önler', 'Türevi süzer'], answer: 2, why: 'Doyumda kontrolcü daha fazla itki veremez; integral büyümeye devam ederse hedefe gelince boşalması uzun sürer.' },
        { q: 'Diğer kazançlar sabitken Kd artırılırsa aşım genellikle ne olur?', options: ['Artar', 'Değişmez', 'Kalıcı hataya dönüşür', 'Azalır'], answer: 3, why: 'D terimi hıza karşı koyan sönümdür; makul aralıkta aşımı azaltır (çok büyürse gürültü ve yavaşlama getirir).' },
      ],
    },
    en: {
      title: 'PID I: altitude hold',
      summary: 'The physical meaning of P, I and D; overshoot, settling time, steady-state error, anti-windup.',
      goals: ['Show in simulation how each of P, I and D shapes the response', 'Read overshoot, rise time and settling time', 'Explain how feedforward and the I term close the steady-state error', 'Apply anti-windup and derivative on measurement'],
      notes: `<p>In altitude control the controller sets the thrust. A good starting point is <b>feedforward</b>: give the thrust needed to hover (m g) up front and let the PID correct only the difference.</p>
<div class="eq">T = m̂ g + K<sub>p</sub> e + K<sub>i</sub> ∫ e dt − K<sub>d</sub> ż, &nbsp; e = z<sub>sp</sub> − z</div>
<ul><li><b>P</b> acts like a spring: the bigger the error, the harder it pushes. Alone it oscillates, and a payload the controller does not know leaves a steady error of <i>Δm g / K<sub>p</sub></i>.</li><li><b>D</b> is a damper: it opposes velocity and reduces overshoot. The derivative is taken on the measurement, not the setpoint; otherwise thrust jumps when the setpoint jumps ("derivative kick").</li><li><b>I</b> has memory: it accumulates persistent error and drives the steady-state error to zero. But integral built up during the climb causes overshoot; stopping the integral while thrust is saturated is <b>anti-windup</b>.</li></ul>
<h3>Reading the response</h3>
<p>Overshoot (%), rise time (10 → 90%) and settling time (last entry into the ±2% band) pull against each other. Raising Kp speeds up the response but increases overshoot; Kd balances it; Ki closes the steady-state error. The order is always the same: P first, then D, I last.</p>
<p>PX4 actually controls altitude in a cascade: position error → vertical velocity setpoint (MPC_Z_P) → velocity PID (MPC_Z_VEL_P/I/D) → thrust. The single loop in the simulation is a simplified version of that structure.</p>`,
      code: [pidCpp('en'), pidPy('en')],
      lab: 'In the altitude simulation: (1) set Ki = 0, Kd = 0 and leave Kp at 6: what does the response do? (2) raise Kd to 3: what is the overshoot now? (3) add a 0.3 kg payload: is the steady error Δm g / Kp = 0.49 m? (4) close the error by raising Ki. Find a tune with overshoot under 10% and settling under 3 s (hint: around Kp 8, Ki 2, Kd 5).',
      pitfalls: ['Raising Ki first: I closes the steady error, but P and D manage oscillation.', 'Taking the derivative of the error: a setpoint change sends a jump to the motors.', 'Leaving out anti-windup: the integral grows while thrust is saturated and causes a long overshoot on arrival.', 'Feeding unfiltered barometer noise into the D term.'],
      se: `<p>Tuning is an <b>experiment</b>; make its results reproducible.</p>
<ul><li>Keep gains in a parameter file, not in code, and version it.</li><li>Write a test that computes step-response metrics (overshoot, settling) automatically; if a gain change breaks a threshold, CI turns red. The <code>stepMetrics</code> in this course is exactly that.</li></ul>`,
      quiz: [
        { q: 'With P only (Kp = 6 N/m), what steady error does a 0.3 kg payload unknown to the controller leave, roughly?', options: ['0.05 m', '0.49 m', '1.8 m', 'No error'], answer: 1, why: 'At equilibrium Kp · e = Δm g: e = 0.3 × 9.81 / 6 ≈ 0.49 m.' },
        { q: 'Why is the derivative term taken on the measurement rather than the setpoint?', options: ['To stop thrust from jumping when the setpoint jumps ("derivative kick")', 'Because the measurement is less noisy', 'It gives a different result so it is never used', 'To reset the integral'], answer: 0, why: 'With a constant setpoint both are the same; when the setpoint steps, the derivative of the error becomes huge, the derivative of the measurement does not.' },
        { q: 'What does anti-windup do?', options: ['Cools the motors', 'Measures the wind', 'Stops the integral from growing while the output is saturated, preventing a long overshoot', 'Filters the derivative'], answer: 2, why: 'In saturation the controller cannot give more thrust; if the integral keeps growing it takes a long time to unwind on arrival.' },
        { q: 'With the other gains fixed, what usually happens to overshoot when Kd is increased?', options: ['It grows', 'It does not change', 'It turns into steady-state error', 'It shrinks'], answer: 3, why: 'D is damping that opposes velocity; within a sensible range it reduces overshoot (too much brings noise and sluggishness).' },
      ],
    },
  },
  {
    n: 13, pillars: ['sim', 'yazilim'], sims: ['roll'], parts: ['fc', 'imu', 'esc'],
    tr: {
      title: 'PID II: kaskad yönelim denetimi, gürültü ve süzgeçler',
      summary: 'Açı P → hız PID; iç döngü hızı, D teriminin gürültüyü büyütmesi, alçak geçiren ve çentik süzgeçleri.',
      goals: ['Kaskad yapıyı (açı → açısal hız → tork) kurmak ve neden kullanıldığını açıklamak', 'İç ve dış döngü bant genişliği ayrımını simülasyonda göstermek', 'Jiroskop gürültüsünün D terimiyle motorlara nasıl taşındığını ölçmek', 'Alçak geçiren, çentik ve devir tabanlı süzgeçlerin yerini söylemek'],
      notes: `<p>Bir multirotorun yönelimi iki iç içe döngüyle denetlenir. Dış döngü açı hatasını bir <b>açısal hız hedefine</b> çevirir; iç döngü jiroskobu kullanarak bu hızı tutar ve bir tork (motor farkı) üretir.</p>
<div class="eq">ω<sub>hedef</sub> = K<sub>açı</sub> (θ<sub>hedef</sub> − θ) &nbsp;→&nbsp; τ = PID(ω<sub>hedef</sub> − ω<sub>jiro</sub>) &nbsp;→&nbsp; karıştırıcı</div>
<p>Neden kaskad? Jiroskop doğrudan ve hızlı ölçer; iç döngü motor gecikmesini, bozucu torku ve eylemsizlik belirsizliğini dış döngüye ulaşmadan bastırır. Kural: iç döngü dıştakinden belirgin biçimde hızlı olmalı (tipik 4–10 kat). PX4\'te açı döngüsü <code>MC_ROLL_P</code>, hız döngüsü <code>MC_ROLLRATE_P/I/D</code>; hız döngüsü 1 kHz ve üstünde çalışır.</p>
<h3>Gürültü ve D terimi</h3>
<p>D terimi sinyalin türevini alır; türev yüksek frekansı büyütür. Jiroskoptaki küçük gürültü D üzerinden motor komutuna büyük titreşim olarak gider: motorlar ısınır, kestirim bozulur. Çare süzmektir, ama her süzgeç gecikme ekler ve gecikme kararlılık payını yer.</p>
<ul><li><b>Alçak geçiren</b> (jiroskop ve D terimi için, tipik 30–100 Hz).</li><li><b>Çentik süzgeci</b>: gövde rezonansı ya da pervane frekansı gibi dar bir bandı keser. Çift yönlü DShot\'tan gelen motor devriyle frekansı uçuşta izleyen <b>devir tabanlı çentik</b> (RPM filter) bugün en etkili yöntemdir.</li><li>PX4\'te FFT tabanlı dinamik çentik de vardır; önce kayıttan (ULog) spektruma bak, sonra süzgeç seç.</li></ul>`,
      code: [cascadeCpp('tr')],
      lab: 'Yönelim simülasyonunda: (1) varsayılan ayarda aşım ve oturma süresini not et. (2) Açı P\'yi 15\'e çıkar: aşım ne oldu? Hız P\'yi 0,3\'e çıkararak düzelt. (3) Hız D\'yi 0,01, jiroskop gürültüsünü 3 °/s yap: tork gürültüsü kaç kat arttı? D süzgecini 10 Hz\'e indir ve 200 Hz\'e çıkar, farkı açıkla. (4) 0,05 N·m bozucu tork ver; Hız I = 0 ile kalan açı hatasını ölç, sonra I\'yı 0,6\'ya çıkar.',
      pitfalls: ['Dış döngüyü iç döngüden hızlı ayarlamak: iç döngü hedefe yetişemez, sistem salınır.', 'Gürültüyü D kazancını sıfırlayarak "çözmek": sönüm gider, aşım büyür. Önce süz.', 'Süzgeç kesimini gereğinden düşük seçmek: gecikme artar, kararlılık payı azalır.', 'Spektruma bakmadan çentik koymak: yanlış frekanstaki çentik yalnız gecikme ekler.'],
      se: `<p>Kontrol yazılımı <b>gerçek zamanlıdır</b>: doğru sonuç geç gelirse yanlıştır.</p>
<ul><li>Döngü süresini ölç ve kaydet (PX4: <code>perf</code> sayaçları); en kötü durum yürütme süresi (WCET) bütçesini aşmamalı.</li><li>Hız döngüsünü bir RTOS görevine ya da zamanlayıcı kesmesine koy; dinamik bellek ayırma, kilit ve bloklayan G/Ç kullanma.</li></ul>`,
      quiz: [
        { q: 'Kaskad denetimde iç döngü (açısal hız) dış döngüye göre nasıl olmalıdır?', options: ['Belirgin biçimde daha hızlı (tipik 4–10 kat)', 'Aynı hızda', 'Daha yavaş', 'Fark etmez, ikisi bağımsızdır'], answer: 0, why: 'Dış döngü, iç döngünün hedefi anında izlediğini varsayar; bu ancak iç döngü çok daha hızlıysa geçerlidir.' },
        { q: 'Jiroskop gürültüsü en çok hangi terim üzerinden motorlara taşınır?', options: ['P', 'I', 'İleri besleme', 'D'], answer: 3, why: 'Türev yüksek frekanslı gürültüyü büyütür; I ise gürültüyü ortalayarak bastırır.' },
        { q: 'PX4\'te MC_ROLL_P parametresi neyi neye çevirir?', options: ['Tork komutunu motor PWM\'ine', 'Açı hatasını açısal hız hedefine', 'Jiroskop verisini açıya', 'Gaz çubuğunu itkiye'], answer: 1, why: 'Dış (açı) döngüsünün P kazancıdır; çıktısı hız döngüsünün hedefidir.' },
        { q: 'Devir tabanlı çentik süzgeci (RPM filter) motor frekansını nereden öğrenir?', options: ['Barometreden', 'GPS\'ten', 'Çift yönlü DShot telemetrisinden', 'Kumandadan'], answer: 2, why: 'ESC her motorun devrini DShot hattından geri yollar; süzgeç çentik frekansını buna göre kaydırır.' },
      ],
    },
    en: {
      title: 'PID II: cascaded attitude control, noise and filters',
      summary: 'Angle P → rate PID; inner-loop speed, how the D term amplifies noise, low-pass and notch filters.',
      goals: ['Build the cascade (angle → angular rate → torque) and explain why it is used', 'Show the separation of inner and outer loop bandwidth in simulation', 'Measure how gyro noise reaches the motors through the D term', 'Say where low-pass, notch and RPM-based filters belong'],
      notes: `<p>A multirotor\'s attitude is controlled by two nested loops. The outer loop turns angle error into an <b>angular rate setpoint</b>; the inner loop holds that rate using the gyro and produces a torque (a motor difference).</p>
<div class="eq">ω<sub>sp</sub> = K<sub>angle</sub> (θ<sub>sp</sub> − θ) &nbsp;→&nbsp; τ = PID(ω<sub>sp</sub> − ω<sub>gyro</sub>) &nbsp;→&nbsp; mixer</div>
<p>Why a cascade? The gyro measures directly and fast; the inner loop suppresses motor lag, disturbance torque and inertia uncertainty before they reach the outer loop. Rule: the inner loop must be clearly faster than the outer one (typically 4–10 times). In PX4 the angle loop is <code>MC_ROLL_P</code> and the rate loop <code>MC_ROLLRATE_P/I/D</code>; the rate loop runs at 1 kHz or more.</p>
<h3>Noise and the D term</h3>
<p>The D term takes the derivative of the signal, and differentiation amplifies high frequencies. Small gyro noise reaches the motor command through D as large vibration: the motors heat up and the estimate degrades. The cure is filtering, but every filter adds delay and delay eats stability margin.</p>
<ul><li><b>Low-pass</b> (for the gyro and the D term, typically 30–100 Hz).</li><li><b>Notch filter</b>: cuts a narrow band such as a frame resonance or the propeller frequency. The <b>RPM-based notch</b> (RPM filter), which tracks the frequency in flight using motor RPM from bidirectional DShot, is the most effective method today.</li><li>PX4 also has an FFT-based dynamic notch; look at the spectrum in a log (ULog) first, then choose a filter.</li></ul>`,
      code: [cascadeCpp('en')],
      lab: 'In the attitude simulation: (1) note overshoot and settling time with the defaults. (2) Raise Angle P to 15: what happened to overshoot? Fix it by raising Rate P to 0.3. (3) Set Rate D to 0.01 and gyro noise to 3 °/s: by what factor did torque noise grow? Lower the D filter to 10 Hz and raise it to 200 Hz, and explain the difference. (4) Add a 0.05 N·m disturbance torque; measure the remaining angle error with Rate I = 0, then raise I to 0.6.',
      pitfalls: ['Tuning the outer loop faster than the inner one: the inner loop cannot keep up and the system oscillates.', '"Fixing" noise by zeroing the D gain: damping is lost and overshoot grows. Filter first.', 'Choosing a filter cutoff lower than necessary: delay grows and stability margin shrinks.', 'Adding a notch without looking at the spectrum: a notch at the wrong frequency only adds delay.'],
      se: `<p>Control software is <b>real-time</b>: a correct result that arrives late is wrong.</p>
<ul><li>Measure and log the loop time (PX4: <code>perf</code> counters); the worst-case execution time (WCET) must stay inside its budget.</li><li>Put the rate loop in an RTOS task or a timer interrupt; no dynamic memory allocation, locks or blocking I/O.</li></ul>`,
      quiz: [
        { q: 'In cascaded control, how should the inner (rate) loop compare with the outer loop?', options: ['Clearly faster (typically 4–10 times)', 'The same speed', 'Slower', 'It does not matter, they are independent'], answer: 0, why: 'The outer loop assumes the inner loop tracks its setpoint instantly; that only holds if the inner loop is much faster.' },
        { q: 'Through which term does gyro noise reach the motors most?', options: ['P', 'I', 'Feedforward', 'D'], answer: 3, why: 'The derivative amplifies high-frequency noise; I averages noise out.' },
        { q: 'In PX4, what does MC_ROLL_P convert into what?', options: ['Torque command into motor PWM', 'Angle error into an angular rate setpoint', 'Gyro data into an angle', 'The throttle stick into thrust'], answer: 1, why: 'It is the P gain of the outer (angle) loop; its output is the rate loop\'s setpoint.' },
        { q: 'Where does an RPM-based notch filter get the motor frequency from?', options: ['The barometer', 'The GPS', 'Bidirectional DShot telemetry', 'The transmitter'], answer: 2, why: 'The ESC sends each motor\'s RPM back on the DShot line; the filter moves its notch frequency accordingly.' },
      ],
    },
  },
]
