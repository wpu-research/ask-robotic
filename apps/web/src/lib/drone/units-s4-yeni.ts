// Seviye 4 yeni üniteler: 15 (Kalman/EKF sezgisi, GPS + IMU füzyonu) ve 16 (ara nokta görevi, geofence, RTL).
// Araç sayfası: /muhendislik/drone/seyrusefer (#kalman, #fuzyon, #gorev). Sayılar araçların varsayılanlarıdır (lib/drone/nav).
import type { Unit } from './course'
import { navPy } from './code'
import { fusionPy, kalman1dPy, missionSafetyPy } from './code-s456'

export const UNITS_S4_YENI: Unit[] = [
  {
    n: 15, pillars: ['parca', 'sim', 'yazilim'], sims: [], parts: ['gps', 'mag', 'imu'], labHref: '/muhendislik/drone/seyrusefer#kalman',
    tr: {
      title: `Kalman süzgeci ve GPS + IMU füzyonu`,
      summary: `Kontrolcü neden kestirime bakar: 1B Kalman süzgeci (Q, R, K), IMU kayması ve GPS ile IMU'nun füzyonu.`,
      goals: [`Kontrolcünün gerçek konumu değil kestirimi kullandığını açıklamak`, `1B Kalman süzgecinin tahmin ve güncelleme adımlarını yazmak; Q, R ve K'nin rolünü söylemek`, `IMU ivme sapmasının konum hatasına etkisini (½·b·t²) hesaplamak`, `GPS + IMU füzyonunun GPS kesintisinde neden bozulduğunu araçta göstermek`],
      notes: `<p>Kontrolcü gerçek konumu hiç bilmez; yalnızca bir <b>kestirim</b> (x̂) bilir. Barometre yüksekliği ±1 m oynatır, GPS 1-3 m dolaşır ve saniyede 5-10 kez gelir, IMU 100 Hz ve pürüzsüzdür ama kayar. Hiçbiri tek başına yetmez; <b>kestirimci</b> hepsini birleştirir. PX4'te bu iş EKF2'nindir: IMU ile ilerler, GPS, barometre, pusula (varsa optik akış ya da mesafe sensörü) ile düzeltir.</p>
<h3>Bir boyutlu Kalman süzgeci</h3>
<p>Her adımda iki iş yapılır: <b>tahmin</b> (modelle ilerle, belirsizlik büyür) ve <b>güncelleme</b> (ölçümle düzelt, belirsizlik azalır). Yükseklik için model "yükseklik aynı kalır" ise:</p>
<div class="eq">P⁻ = P + Q·dt &nbsp;→&nbsp; K = P⁻ / (P⁻ + R) &nbsp;→&nbsp; x̂ = x̂ + K (z − x̂) &nbsp;→&nbsp; P = (1 − K) P⁻</div>
<p>K, "yeni ölçüme ne kadar güveneyim?" sorusunun yanıtıdır (0 ile 1 arası). Q modele, R ölçüme duyulan güvensizliktir: Q büyürse ya da R küçülürse K büyür ve süzgeç ölçümü izler (hızlı ama gürültülü). Q küçülürse ya da R büyürse K küçülür, süzgeç pürüzsüzleşir ama rampada ve basamakta geç kalır. Araçtaki varsayılanlarla (Q = 0,05 m²/s, R = 0,64 m², yani σ = 0,8 m, dt = 0,1 s) durağan kazanç yaklaşık 0,085'tir.</p>
<h3>GPS + IMU füzyonu</h3>
<p>IMU ivmeyi ölçer; bir kez entegre edilince hız, iki kez edilince konum çıkar. Küçük bir ivme sapması b bile konum hatasını ½·b·t² ile büyütür: b = 0,08 m/s² ise 10 saniyede 4 m, 60 saniyede 144 m. GPS kaymaz ama yavaş ve gürültülüdür. Süzgeç ikisini belirsizliklerine göre karıştırır: aralarda IMU ile ilerler, GPS geldikçe düzeltir. GPS kesilirse belirsizlik (P) büyür ve süzgeç GPS gelene kadar yalnız IMU'ya kalır.</p>
<ul><li><b>Yenilik kapısı:</b> ölçüm tahminden belirsizliğin izin verdiğinden çok uzaksa (örneğin GPS sıçraması) EKF o ölçümü reddeder.</li><li><b>Yön:</b> yön hatası konum denetimini yanlış yöne iter; EKF pusulayı da kullanarak yönü kestirir.</li><li><b>Genişletilmiş</b> (extended) Kalman süzgeci, doğrusal olmayan modelleri (duruş, dönüşler) her adımda doğrusallaştırır.</li></ul>
<details class="dr-deep"><summary>Derinleş</summary>
<p>Kararlı hâlde P değişmez. a = Q·dt dersek P = (1 − K) P⁻ ile P⁻ = P + a birleşir ve P⁻² − a·P⁻ − a·R = 0 çıkar. Çözüm P⁻ = (a + √(a² + 4aR)) / 2. Varsayılanlarda a = 0,005 ve R = 0,64: P⁻ ≈ 0,0591 ve K = P⁻ / (P⁻ + R) ≈ 0,085. Kodda <code>steady_gain</code> aynı sayıyı verir.</p>
<p>Süzgeç R'yi doğru bilmelidir. Gerçek gürültü σ = 2 m iken R = 0,64 bırakırsan süzgeç ölçüme gereğinden çok güvenir ve gürültüyü geçirir; gerçek σ = 0,3 m iken R = 0,64 ise gereğinden yavaştır. Bu yüzden R, sensörün veri sayfasından ya da kaydedilmiş veriden ölçülür; "güzel görünene" kadar oynanmaz.</p>
</details>`,
      code: [kalman1dPy('tr'), fusionPy('tr')],
      lab: `Seyrüsefer laboratuvarında (/muhendislik/drone/seyrusefer#kalman) varsayılan Q ve R ile "Süzgeç RMS hatası"nı ölçümün RMS hatasıyla karşılaştır ve "Durağan kazanç"ın 0,085 civarında olduğunu doğrula. Q'yu bir kademe artır, sonra azalt: kazanç, gecikme ve gürültü nasıl değişiyor? Sensörün gerçek σ değerini 2 m yap, R'ye dokunma ve uyuşmazlık uyarısını oku. Sonra aynı sayfada "GPS + IMU füzyonu" bölümüne (#fuzyon) geç: "GPS kesintisi uygula" düğmesine bas ve "Kesintide füzyon" değerini not et. IMU sapmasını 0,08'den 0,20'ye çıkar, hatanın nasıl büyüdüğünü izle; "Süzgeç IMU sapmasını kestirsin" kutusunu kapatıp aç. Yalnız IMU, füzyon ve kesintide füzyon hatalarını bir tabloya yaz ve her sayıyı ½·b·t² ile ya da Kalman kazancıyla açıkla.`,
      pitfalls: [`R'yi sensörün gerçek gürültüsüne bakmadan "grafik güzel görünsün" diye oynamak.`, `GPS ölçümünün geç geldiğini unutmak: zaman damgasını hesaba katmayan süzgeç konumu geriye çeker.`, `IMU sapmasını (bias) kestirmeden GPS kesintisine girmek: konum hatası t² ile büyür.`, `Pusulayı kalibre etmemek: yön hatası konum denetimini spirale sokar.`],
      se: `<p>Kestirimci, kontrolcünün <b>arayüzünün</b> arkasında durur: kontrolcü "konum ve hız kestirimi" ister, bunun hangi sensörlerden geldiğini bilmez.</p>
<ul><li>Süzgeci sabit tohumlu sahte sensörlerle besle (sabit sapma, sıçrayan GPS, 15 saniyelik kesinti) ve her senaryo için RMS eşiği yaz: "kesintide RMS ≤ 10 m".</li><li>Her ayar (Q, R) adlı bir sabit olsun ve yanında kaynağı (veri sayfası ya da ölçüm) yazsın; değişiklik gözden geçirilebilsin.</li></ul>`,
      quiz: [
        { q: `Kalman kazancı K = 0,9 ise süzgeç ne yapıyor?`, options: [`Ölçüme çok güveniyor: hızlı ama gürültülü`, `Modele çok güveniyor: pürüzsüz ama gecikmeli`, `Ölçümü tamamen yok sayıyor`, `GPS'i kapatıyor`], answer: 0, why: `K, yeniliğin (z − x̂) ne kadarının tahmine eklendiğidir. 0,9 demek neredeyse ölçümü izlemektir.` },
        { q: `IMU ivme sapması 0,08 m/s² ve düzeltme yoksa 10 saniye sonra konum hatası yaklaşık ne olur?`, options: [`0,8 m`, `4 m`, `8 m`, `40 m`], answer: 1, why: `½ · 0,08 · 10² = 4 m. Hata zamanın karesiyle büyür.` },
        { q: `Füzyon süzgecinde GPS kesilirse belirsizlik (P) ne olur?`, options: [`Sıfırlanır`, `Sabit kalır`, `Büyür; GPS dönünce küçülür`, `Negatif olur`], answer: 2, why: `Yalnız tahmin adımı çalışır ve her adımda P'ye Q·dt eklenir; ölçüm gelince güncelleme P'yi düşürür.` },
        { q: `R sabitken Q küçültülürse ne olur?`, options: [`K artar, süzgeç gürültülenir`, `K azalır, süzgeç pürüzsüzleşir ama basamakta geç kalır`, `K değişmez`, `Süzgeç kararsızlaşır`], answer: 1, why: `Modele güven artar: P⁻ küçülür, K = P⁻ / (P⁻ + R) küçülür.` },
      ],
    },
    en: {
      title: `The Kalman filter and GPS + IMU fusion`,
      summary: `Why the controller looks at an estimate: the 1D Kalman filter (Q, R, K), IMU drift and fusing GPS with the IMU.`,
      goals: [`Explain that the controller uses an estimate, not the true position`, `Write the predict and update steps of a 1D Kalman filter and state the roles of Q, R and K`, `Compute the effect of an IMU acceleration bias on position error (1/2 b t²)`, `Show in the tool why GPS + IMU fusion degrades in a GPS outage`],
      notes: `<p>The controller never knows the true position; it only knows an <b>estimate</b> (x̂). A barometer jitters altitude by ±1 m, GPS wanders 1-3 m and arrives 5-10 times a second, the IMU is smooth at 100 Hz but drifts. None is enough alone; the <b>estimator</b> combines them. In PX4 that job belongs to EKF2: it advances with the IMU and corrects with GPS, barometer, compass (and optical flow or a range sensor when present).</p>
<h3>A one-dimensional Kalman filter</h3>
<p>Each step does two things: <b>predict</b> (advance with the model, uncertainty grows) and <b>update</b> (correct with a measurement, uncertainty shrinks). For altitude, with the model "altitude stays the same":</p>
<div class="eq">P⁻ = P + Q·dt &nbsp;→&nbsp; K = P⁻ / (P⁻ + R) &nbsp;→&nbsp; x̂ = x̂ + K (z − x̂) &nbsp;→&nbsp; P = (1 − K) P⁻</div>
<p>K answers "how much should I trust the new measurement?" (between 0 and 1). Q is distrust of the model, R distrust of the measurement: when Q grows or R shrinks, K grows and the filter follows the measurement (fast but noisy). When Q shrinks or R grows, K shrinks, the filter smooths but lags on ramps and steps. With the tool defaults (Q = 0.05 m²/s, R = 0.64 m², i.e. σ = 0.8 m, dt = 0.1 s) the steady-state gain is about 0.085.</p>
<h3>GPS + IMU fusion</h3>
<p>The IMU measures acceleration; integrated once it gives velocity, twice position. Even a small acceleration bias b grows the position error as ½·b·t²: with b = 0.08 m/s² that is 4 m after 10 seconds and 144 m after 60. GPS does not drift but is slow and noisy. The filter blends the two by their uncertainties: it advances with the IMU between fixes and corrects as GPS arrives. If GPS drops, the uncertainty (P) grows and the filter is left with the IMU alone until GPS returns.</p>
<ul><li><b>Innovation gate:</b> if a measurement is farther from the prediction than the uncertainty allows (for example a GPS jump) the EKF rejects it.</li><li><b>Heading:</b> a heading error pushes position control the wrong way; the EKF also estimates heading using the compass.</li><li>The <b>extended</b> Kalman filter linearises nonlinear models (attitude, rotations) at every step.</li></ul>
<details class="dr-deep"><summary>Go deeper</summary>
<p>At steady state P stops changing. Writing a = Q·dt, P = (1 − K) P⁻ combined with P⁻ = P + a gives P⁻² − a·P⁻ − a·R = 0. The solution is P⁻ = (a + √(a² + 4aR)) / 2. With the defaults a = 0.005 and R = 0.64: P⁻ ≈ 0.0591 and K = P⁻ / (P⁻ + R) ≈ 0.085. In the code <code>steady_gain</code> prints the same number.</p>
<p>The filter must know R correctly. If the real noise is σ = 2 m and you leave R = 0.64, the filter trusts the measurement too much and lets noise through; if the real σ is 0.3 m and R = 0.64, it is slower than it needs to be. So R is measured from the sensor datasheet or from recorded data; it is not tuned until the plot "looks nice".</p>
</details>`,
      code: [kalman1dPy('en'), fusionPy('en')],
      lab: `In the navigation lab (/muhendislik/drone/seyrusefer#kalman) compare the "Filter RMS error" with the measurement RMS error at the default Q and R, and check that the "Steady gain" is about 0.085. Raise Q one notch, then lower it: how do gain, lag and noise change? Set the sensor true σ to 2 m, leave R alone and read the mismatch warning. Then go to the "GPS + IMU fusion" section on the same page (#fuzyon): press "Apply GPS outage" and note the "Fused in outage" value. Raise the IMU bias from 0.08 to 0.20 and watch how the error grows; untick and tick "Filter estimates IMU bias". Write the IMU-only, fused and fused-in-outage errors in a table and explain each number with 1/2 b t² or with the Kalman gain.`,
      pitfalls: [`Tuning R without looking at the sensor's real noise, just to make the plot look nice.`, `Forgetting that a GPS measurement arrives late: a filter that ignores the timestamp pulls the position backwards.`, `Entering a GPS outage without estimating the IMU bias: the position error grows with t².`, `Not calibrating the compass: a heading error sends position control into a spiral.`],
      se: `<p>The estimator sits behind the controller's <b>interface</b>: the controller asks for a "position and velocity estimate" and does not know which sensors it came from.</p>
<ul><li>Feed the filter fixed-seed fake sensors (constant bias, jumping GPS, a 15 second outage) and write an RMS threshold for each scenario: "RMS in the outage at most 10 m".</li><li>Make every tuning value (Q, R) a named constant with its source (datasheet or measurement) next to it so a change can be reviewed.</li></ul>`,
      quiz: [
        { q: `If the Kalman gain K = 0.9, what is the filter doing?`, options: [`Trusting the measurement heavily: fast but noisy`, `Trusting the model heavily: smooth but laggy`, `Ignoring the measurement completely`, `Switching GPS off`], answer: 0, why: `K is the share of the innovation (z − x̂) added to the estimate. 0.9 means almost following the measurement.` },
        { q: `With an IMU acceleration bias of 0.08 m/s² and no correction, roughly what is the position error after 10 seconds?`, options: [`0.8 m`, `4 m`, `8 m`, `40 m`], answer: 1, why: `1/2 · 0.08 · 10² = 4 m. The error grows with the square of time.` },
        { q: `In a fusion filter, what happens to the uncertainty (P) when GPS drops out?`, options: [`It resets to zero`, `It stays constant`, `It grows; it shrinks again when GPS returns`, `It becomes negative`], answer: 2, why: `Only the predict step runs and every step adds Q·dt to P; the update step lowers P again when a measurement arrives.` },
        { q: `With R fixed, what happens if Q is reduced?`, options: [`K rises and the filter gets noisy`, `K falls; the filter smooths but lags on a step`, `K does not change`, `The filter becomes unstable`], answer: 1, why: `Trust in the model rises: P⁻ shrinks, so K = P⁻ / (P⁻ + R) shrinks.` },
      ],
    },
  },
  {
    n: 16, pillars: ['parca', 'sim', 'yazilim'], sims: ['mission'], simCfg: { mission: { landing: 'gps' } }, parts: ['gps', 'telemetry'], labHref: '/muhendislik/drone/seyrusefer#gorev',
    tr: {
      title: `Ara nokta görevi, geofence ve eve dönüş (RTL)`,
      summary: `Konum P → hız PI → eğim kaskadı, varış yarıçapı, ışın atmayla geofence ve failsafe önceliği (pil, bağlantı, çit).`,
      goals: [`Konum → hız → ivme → eğim kaskadını kurmak ve azami yatay ivmeyi hesaplamak`, `Varış yarıçapını GPS hatasına göre seçmek`, `Geofence ihlalini ışın atma yöntemiyle denetlemek`, `Failsafe önceliğini (pil kritik, pil düşük, bağlantı, çit) ve eve dönüş maliyetini hesaplamak`],
      notes: `<p>Konum denetimi, yönelim denetiminin üstünde çalışan üçüncü döngüdür (bkz. Ünite 13). Hedefe uzaklık bir <b>hız hedefine</b> (seyir hızıyla sınırlı), hız hatası bir <b>ivme komutuna</b>, ivme de eğim açısına çevrilir:</p>
<div class="eq">v<sub>hedef</sub> = K<sub>p</sub> (p<sub>hedef</sub> − p̂) &nbsp;→&nbsp; a = PI(v<sub>hedef</sub> − v) &nbsp;→&nbsp; θ ≈ a / g, &nbsp; |a| ≤ g tan θ<sub>azami</sub></div>
<p>25° azami eğimde yatay ivme en çok 9,81 × tan 25° ≈ 4,6 m/s²'dir. Rüzgâr sürekli bir kuvvettir; dengelemek için drone rüzgâra doğru eğik durmalıdır ve bu eğimi hız döngüsünün I terimi bulur.</p>
<h3>Ara nokta görevi</h3>
<p>Görev sıralı ara noktalardır. Drone, <b>kestirilen</b> konumu bir ara noktanın <b>varış yarıçapı</b> içine girince sıradakine geçer; gerçek konum metrelerce uzakta olabilir. Yarıçap GPS hatasından küçükse drone noktanın çevresinde dolanabilir. Araçtaki varsayımsal varsayılanlar: azami hız 8 m/s, ivme 3 m/s², varış yarıçapı 2 m.</p>
<h3>Geofence</h3>
<p>Sanal çit, uçuşun içinde kalacağı bölgedir. Yatay bölge bir çokgendir ve "nokta çokgenin içinde mi?" sorusu <b>ışın atma</b> ile çözülür: noktadan sağa bir ışın at ve çokgenin kenarlarını kaç kez kestiğini say; tek ise nokta içeridedir. Çiti yalnız ara noktalara bakarak denetlemek yetmez: iki nokta içeride olsa da aralarındaki düz yol çiti kesebilir. Araç böyle bir doğru için uyarı verir.</p>
<h3>RTL ve failsafe önceliği</h3>
<ul><li><b>Pil kritik</b> (araçta %10): olduğu yerde in. En yüksek önceliktir, çünkü eve dönecek enerji yoktur.</li><li><b>Pil düşük</b> (%25), <b>bağlantı kaybı</b> (3 s) ya da <b>çit ihlali</b>: görevi bırak, eve dön (RTL) ve in.</li><li><b>Görev bitti</b>: eve dön ve in.</li></ul>
<p>Sabit bir yüzde eşiği eve uzaklığı bilmez. Eve dönüş maliyetini hesaplamak daha iyidir: maliyet ≈ (eve uzaklık / hız) × o hızdaki tüketim. Araçta 8 m/s'de tüketim 0,04 + 0,004 · 8² = 0,296 %/s'dir; 120 m uzaklık yaklaşık %4,4 pil ister.</p>
<details class="dr-deep"><summary>Derinleş</summary>
<p>RTL eşiği şu koşula bağlanabilir: kalan pil ≤ dönüş maliyeti × güvenlik çarpanı + iniş yedeği. Eşiği sabit koymak yerine güncel konumdan hesaplamak, uzaktayken erken, yakındayken geç dönmeyi sağlar. Rüzgâr maliyeti değiştirir: hava hızı 8 m/s iken 4 m/s karşıdan rüzgârda yer hızı 4 m/s olur, dönüş süresi ve pil maliyeti iki katına çıkar. Bu yüzden çarpan 1'den büyük (örneğin 1,5) seçilir.</p>
<p>Araçta tüketim 15 kat artırılırsa RTL'nin başladığı noktada eve dönüş maliyeti kalan pilden büyük olur: drone eve varamadan pil kritik eşiğe iner ve olduğu yerde iner. Sabit yüzde eşiğinin neden tek başına yetmediğini bu deney gösterir.</p>
</details>`,
      code: [navPy('tr'), missionSafetyPy('tr')],
      lab: `Seyrüsefer laboratuvarında (/muhendislik/drone/seyrusefer#gorev) varsayılan üç ara noktalı görevi başlat ve olay günlüğünü oku. Yeniden başlat, ilk nokta alınınca "Bağlantıyı kes"e bas: RTL kaç saniye sonra ve hangi nedenle başladı? Geofence'i "L şekli" yap, çiti kesen bir doğru oluşacak biçimde nokta koy ve uyarıyı oku. Pil tüketimini 15× yap: "pil düşük" RTL'si başlar ama eve varılmadan pil %10'a iner ve drone olduğu yerde iner; "Eve dönüş maliyeti" değerinin kalan pilden büyük olduğunu doğrula. Aşağıdaki görev simülasyonunda iniş kaynağı "Yalnız GPS" iken görevi üç kez yeniden başlat ve iniş hatalarını karşılaştır; GPS hatasını 0'a indir, 8 m/s doğu rüzgârı ver ve Konum P'yi 0,3 ile 2,5 yaparak görev süresini karşılaştır.`,
      pitfalls: [`Varış yarıçapını GPS hatasından küçük seçmek.`, `Çiti yalnız ara noktalara bakarak denetlemek: noktalar içerdeyken aradaki doğru çiti kesebilir.`, `RTL pil eşiğini eve uzaklığa bakmadan sabit yüzde seçmek.`, `Eve dönüş irtifasını çevredeki engellerden alçak bırakmak ya da bağlantı kaybı eylemini hiç denemeden uçmak.`, `Azami eğimi çok düşük tutup rüzgârda konum tutamamak; çok yüksek tutup itkiyi irtifa tutmaya yetmez hâle getirmek.`],
      se: `<p>Failsafe mantığı <b>saf bir karar fonksiyonu</b> olmalıdır: (kip, pil, bağlantı süresi, konum, çit) girer, eylem çıkar. Donanım ve zaman fonksiyonun dışında kalır, böylece her satırı birim testle denenir.</p>
<ul><li>Öncelik sırasını bir tabloyla test et: pil kritik, çit ihlaliyle aynı anda olursa "in" kazanmalıdır.</li><li>Her failsafe bir gereksinim ve her gereksinim bir test olsun: "8 m/s rüzgârda ara noktaya 1 m içinde varış", "bağlantı 3 s kopunca RTL".</li></ul>`,
      quiz: [
        { q: `Azami eğim 25° ise drone'un azami yatay ivmesi yaklaşık nedir?`, options: [`2,5 m/s²`, `4,6 m/s²`, `9,8 m/s²`, `21 m/s²`], answer: 1, why: `a = g tan θ = 9,81 × 0,466 ≈ 4,6 m/s².` },
        { q: `Pil kritik eşiğin altında, bağlantı kopuk ve çit ihlali aynı anda varsa drone ne yapmalıdır?`, options: [`Eve dönmeli (RTL)`, `Olduğu yerde inmeli`, `Göreve devam etmeli`, `Havada beklemeli`], answer: 1, why: `Pil kritik en yüksek önceliktir: eve dönecek enerji kalmamıştır, güvenli yerde inmek en doğrusudur.` },
        { q: `Işın atma (ray casting) yöntemi neyi bulur?`, options: [`Bir noktanın çokgenin içinde olup olmadığını`, `En kısa yolu`, `Rüzgârın yönünü`, `Pilin kalan süresini`], answer: 0, why: `Noktadan çıkan ışın çokgenin kenarlarını tek sayıda keserse nokta içeridedir.` },
        { q: `Eve 120 m uzaktasın, hız 8 m/s ve o hızda tüketim 0,296 %/s ise eve dönüş maliyeti yaklaşık nedir?`, options: [`%1,5`, `%4,4`, `%8,9`, `%44`], answer: 1, why: `120 / 8 = 15 s; 15 × 0,296 ≈ %4,4.` },
      ],
    },
    en: {
      title: `Waypoint mission, geofence and return-to-launch (RTL)`,
      summary: `The position P → velocity PI → tilt cascade, acceptance radius, a geofence by ray casting and failsafe priority (battery, link, fence).`,
      goals: [`Build the position → velocity → acceleration → tilt cascade and compute the maximum horizontal acceleration`, `Choose the acceptance radius relative to GPS error`, `Check a geofence breach with ray casting`, `Compute failsafe priority (critical battery, low battery, link, fence) and the return cost`],
      notes: `<p>Position control is a third loop running on top of attitude control (see Unit 13). Distance to the target becomes a <b>velocity setpoint</b> (limited by the cruise speed), velocity error becomes an <b>acceleration command</b>, and acceleration becomes a tilt angle:</p>
<div class="eq">v<sub>sp</sub> = K<sub>p</sub> (p<sub>sp</sub> − p̂) &nbsp;→&nbsp; a = PI(v<sub>sp</sub> − v) &nbsp;→&nbsp; θ ≈ a / g, &nbsp; |a| ≤ g tan θ<sub>max</sub></div>
<p>At 25° maximum tilt the horizontal acceleration is at most 9.81 × tan 25° ≈ 4.6 m/s². Wind is a steady force; to balance it the drone must lean into the wind, and the I term of the velocity loop finds that lean.</p>
<h3>The waypoint mission</h3>
<p>A mission is an ordered list of waypoints. The drone moves to the next one when its <b>estimated</b> position enters the waypoint's <b>acceptance radius</b>; the true position may be metres away. If the radius is smaller than the GPS error the drone can circle around the point. The tool's assumed defaults: maximum speed 8 m/s, acceleration 3 m/s², acceptance radius 2 m.</p>
<h3>Geofence</h3>
<p>A virtual fence is the region the flight must stay inside. The horizontal region is a polygon and "is the point inside the polygon?" is solved by <b>ray casting</b>: cast a ray to the right from the point and count how many polygon edges it crosses; an odd count means inside. Checking only the waypoints is not enough: even when two points are inside, the straight leg between them can cross the fence. The tool warns about such a leg.</p>
<h3>RTL and failsafe priority</h3>
<ul><li><b>Critical battery</b> (10% in the tool): land where you are. This has the highest priority because there is no energy left to fly home.</li><li><b>Low battery</b> (25%), <b>link loss</b> (3 s) or a <b>fence breach</b>: abandon the mission, return home (RTL) and land.</li><li><b>Mission complete</b>: return home and land.</li></ul>
<p>A fixed percentage threshold does not know the distance home. Computing the return cost is better: cost ≈ (distance home / speed) × the drain at that speed. In the tool the drain at 8 m/s is 0.04 + 0.004 · 8² = 0.296 %/s; a 120 m distance needs about 4.4% battery.</p>
<details class="dr-deep"><summary>Go deeper</summary>
<p>The RTL threshold can be tied to this condition: remaining battery ≤ return cost × safety factor + landing reserve. Computing it from the current position instead of fixing it makes the drone turn back early when far away and late when close. Wind changes the cost: at an airspeed of 8 m/s a 4 m/s headwind leaves a ground speed of 4 m/s, so the return time and the battery cost double. That is why the factor is chosen above 1 (for example 1.5).</p>
<p>If the drain is raised 15 times in the tool, then at the moment RTL starts the return cost is larger than the remaining battery: the battery reaches the critical threshold before the drone gets home and it lands where it is. This experiment shows why a fixed percentage threshold alone is not enough.</p>
</details>`,
      code: [navPy('en'), missionSafetyPy('en')],
      lab: `In the navigation lab (/muhendislik/drone/seyrusefer#gorev) start the default three-waypoint mission and read the event log. Restart, and press "Cut link" after the first waypoint: how many seconds later did RTL start and for what reason? Set the geofence to "L shape", place a point so that a leg crosses the fence and read the warning. Set battery drain to 15×: the "low battery" RTL starts but the battery falls to 10% before the drone gets home and it lands where it is; check that the "Return cost" is larger than the remaining battery. In the mission simulation below, with "GPS only" as the landing source, restart the mission three times and compare the landing errors; set GPS error to 0, add an 8 m/s east wind and compare mission time with Position P at 0.3 and 2.5.`,
      pitfalls: [`Choosing an acceptance radius smaller than the GPS error.`, `Checking the fence only at the waypoints: with the points inside, the leg between them can cross the fence.`, `Choosing the RTL battery threshold as a fixed percentage without looking at the distance home.`, `Leaving the return altitude below surrounding obstacles, or flying without ever testing the link-loss action.`, `Setting the maximum tilt too low so the drone cannot hold position in wind; or too high so thrust no longer holds altitude.`],
      se: `<p>Failsafe logic should be a <b>pure decision function</b>: (mode, battery, link time, position, fence) go in, an action comes out. Hardware and time stay outside the function, so every line can be unit tested.</p>
<ul><li>Test the priority order with a table: if critical battery and a fence breach happen together, "land" must win.</li><li>Make each failsafe a requirement and each requirement a test: "reaches the waypoint within 1 m in 8 m/s wind", "RTL when the link is down for 3 s".</li></ul>`,
      quiz: [
        { q: `If the maximum tilt is 25°, what is the drone's maximum horizontal acceleration, roughly?`, options: [`2.5 m/s²`, `4.6 m/s²`, `9.8 m/s²`, `21 m/s²`], answer: 1, why: `a = g tan θ = 9.81 × 0.466 ≈ 4.6 m/s².` },
        { q: `If the battery is below the critical threshold while the link is down and the fence is breached, what should the drone do?`, options: [`Return home (RTL)`, `Land where it is`, `Continue the mission`, `Hover and wait`], answer: 1, why: `Critical battery has the highest priority: there is no energy left to fly home, so landing in a safe place is right.` },
        { q: `What does the ray casting method find?`, options: [`Whether a point is inside a polygon`, `The shortest path`, `The wind direction`, `The remaining battery time`], answer: 0, why: `If a ray from the point crosses the polygon's edges an odd number of times, the point is inside.` },
        { q: `You are 120 m from home, speed is 8 m/s and the drain at that speed is 0.296 %/s. Roughly what is the return cost?`, options: [`1.5%`, `4.4%`, `8.9%`, `44%`], answer: 1, why: `120 / 8 = 15 s; 15 × 0.296 ≈ 4.4%.` },
      ],
    },
  },
]
