// Seviye 2 (Garaj) taşınan içerik: eski 2. ve 3. üniteler birleşip 5. ünite oldu (parçalar: motor, ESC, pervane, LiPo, güç).
// Yeni 6, 7, 8, 9. üniteler units-s2-yeni.ts'te.
import type { Unit, UnitText } from './course'
import { batteryPy, hoverPy, flightPy } from './code'

const OLD2: Unit = ([
  {
    n: 2, pillars: ['parca', 'sim', 'yazilim'], sims: ['twr'], parts: ['motor', 'esc', 'prop'],
    tr: {
      title: 'İtki zinciri: fırçasız motor, ESC ve pervane',
      summary: 'KV, stator, DShot ve pervane çap/hatvesi; itki/ağırlık oranı ve askıda kalma gazı.',
      goals: ['Motor adındaki stator ölçüsünü ve KV\'yi yorumlamak', 'ESC\'nin üç fazlı köprüsünü ve DShot protokolünü açıklamak', 'İtki tablosundan itki/ağırlık oranını ve askıda kalma gazını hesaplamak', 'Pervane çapı ve hatvesinin itki ve güce etkisini anlatmak'],
      notes: `<p>İtki zinciri batarya → ESC → motor → pervane sırasıyla akar. Her halkada kayıp vardır ve zincirin en zayıf halkası uçuşu sınırlar.</p>
<h3>Motor ve ESC</h3>
<p>Fırçasız motorda sargılar sabittir, mıknatıslı çan döner. <b>2207</b> stator çapı 22 mm, yüksekliği 7 mm demektir. <b>KV</b> volt başına yüksüz devirdir: 1950 KV × 22,2 V ≈ 43 000 rpm. ESC altı MOSFET\'le fazları sırayla anahtarlar; komut eskiden 1000–2000 µs PWM idi, bugün sayısal <b>DShot</b> (değer 48–2047, CRC korumalı) kullanılır. Çift yönlü DShot motor devrini geri yollar ve devir tabanlı süzgeçlere girdi olur (13. ünite).</p>
<h3>Pervane ve itki/ağırlık</h3>
<div class="eq">T ∝ ρ n² D⁴ &nbsp;&nbsp; P ∝ ρ n³ D⁵ &nbsp;&nbsp; İ/A = Σ T<sub>azami</sub> / (m g)</div>
<ul><li><b>İ/A ≈ 2</b>: yük ve kamera drone\'u; askıda kalma yaklaşık yarı itkide, manevra ve rüzgâr için pay kalır.</li><li><b>İ/A 4–10</b>: FPV ve akrobasi.</li><li><b>İ/A &lt; 1,5</b>: rüzgârda ya da bataryanın sonunda denetim kaybı riski.</li></ul>
<p>Askıda kalma gazı itki eğrisine bağlıdır. İtki devrin karesiyle büyür ama ESC + motor zinciri bunu kısmen doğrusallaştırır; PX4 bu eğriyi <code>THR_MDL_FAC</code> ile modeller (0 doğrusal, 1 karesel). Yanlış model, irtifa denetiminin gaz aralığının bir ucunda sert, öbür ucunda gevşek olmasına yol açar.</p>`,
      code: [hoverPy('tr')],
      lab: 'İtki/ağırlık simülasyonunda üç hazır ayarı karşılaştır. "Ağır ve zayıf" ayarda itki/ağırlığı 2\'ye çıkarmak için motor başına itkiyi ne kadar artırmalısın? THR_MDL_FAC\'ı 0\'dan 1\'e çek: askıda kalma gazı nasıl değişti ve neden?',
      pitfalls: ['Motoru yalnız KV\'ye bakarak seçmek: aynı KV\'de stator ve sargı farkı itki tablosunu değiştirir.', 'Pervaneyi büyütüp motor akımını kontrol etmemek: güç D⁵ ile büyür, ESC ve motor yanar.', 'Tam gaz itkisini askıda kalma verimiyle karıştırmak: uçuş süresini askıda kalma noktasındaki gf/W belirler.', 'PWM ESC\'yi kalibre etmeden uçurmak; DShot\'ta ise kalibrasyon gerekmez ama motor yönü yazılımdan ayarlanır.'],
      se: `<p>Parça seçimi bir <b>gereksinim izlenebilirliği</b> problemidir: "8 m/s rüzgârda konum tutmalı" gereksinimi bir İ/A alt sınırına, o da motor ve pervane seçimine iner.</p>
<ul><li>Her tasarım kararını hangi gereksinimden çıktığıyla birlikte kaydet (karar kaydı, ADR).</li><li>Hesapları bir betikte tut ve sürüm denetimine koy: parça değişince sonuçlar yeniden üretilebilsin.</li></ul>`,
      quiz: [
        { q: '1950 KV bir motor 6S bataryada (22,2 V) yüksüz yaklaşık kaç rpm döner?', options: ['≈ 8 800 rpm', '≈ 19 500 rpm', '≈ 43 000 rpm', '≈ 86 000 rpm'], answer: 2, why: 'KV × gerilim: 1950 × 22,2 ≈ 43 300 rpm. Yük altında daha düşüktür.' },
        { q: 'İ/A = 2 ve itki modeli doğrusal (THR_MDL_FAC = 0) ise askıda kalma gazı nedir?', options: ['%50', '%25', '%71', '%100'], answer: 0, why: 'Doğrusal modelde gaz itkiyle orantılıdır; askıda azami itkinin yarısı gerekir.' },
        { q: 'İtki devrin karesiyle büyüyorsa itkiyi iki katına çıkarmak için devir kaç kat artmalı?', options: ['2', '4', '1,41', '1,19'], answer: 2, why: 'T ∝ n² ise n ∝ √T: √2 ≈ 1,41.' },
        { q: 'DShot\'un analog PWM\'e göre en önemli üstünlüğü hangisidir?', options: ['Daha yüksek gerilim taşır', 'Sayısaldır, CRC ile korunur ve kalibrasyon gerektirmez', 'Motoru daha güçlü yapar', 'Yalnız 8 bit ESC\'lerde çalışır'], answer: 1, why: 'DShot değeri sayısal paket olarak gider; bozulursa CRC yakalar, ESC\'ye göre uç değer ayarı gerekmez.' },
      ],
    },
    en: {
      title: 'The propulsion chain: brushless motor, ESC and propeller',
      summary: 'KV, stator, DShot and propeller diameter/pitch; thrust-to-weight and hover throttle.',
      goals: ['Read the stator size and KV in a motor name', 'Explain the ESC\'s three-phase bridge and the DShot protocol', 'Compute thrust-to-weight and hover throttle from a thrust table', 'Describe how propeller diameter and pitch affect thrust and power'],
      notes: `<p>The propulsion chain runs battery → ESC → motor → propeller. Every link has losses, and the weakest link limits the flight.</p>
<h3>Motor and ESC</h3>
<p>In a brushless motor the windings are fixed and the magnet bell spins. <b>2207</b> means a 22 mm stator diameter and 7 mm height. <b>KV</b> is the no-load speed per volt: 1950 KV × 22.2 V ≈ 43,000 rpm. The ESC switches the phases in sequence with six MOSFETs; commands used to be 1000–2000 µs PWM, today digital <b>DShot</b> (values 48–2047, CRC-protected) is used. Bidirectional DShot sends motor RPM back and feeds RPM-based filters (unit 13).</p>
<h3>Propeller and thrust-to-weight</h3>
<div class="eq">T ∝ ρ n² D⁴ &nbsp;&nbsp; P ∝ ρ n³ D⁵ &nbsp;&nbsp; T/W = Σ T<sub>max</sub> / (m g)</div>
<ul><li><b>T/W ≈ 2</b>: payload and camera drones; hover at about half thrust, leaving margin for manoeuvres and wind.</li><li><b>T/W 4–10</b>: FPV and acrobatics.</li><li><b>T/W &lt; 1.5</b>: risk of losing control in wind or at the end of the battery.</li></ul>
<p>Hover throttle depends on the thrust curve. Thrust grows with the square of RPM but the ESC + motor chain partly linearises it; PX4 models this curve with <code>THR_MDL_FAC</code> (0 linear, 1 quadratic). A wrong model makes altitude control stiff at one end of the throttle range and sloppy at the other.</p>`,
      code: [hoverPy('en')],
      lab: 'Compare the three presets in the thrust-to-weight simulation. With "Heavy and weak", how much must you raise thrust per motor to reach a T/W of 2? Move THR_MDL_FAC from 0 to 1: how did hover throttle change, and why?',
      pitfalls: ['Choosing a motor by KV alone: at the same KV, stator and winding differences change the thrust table.', 'Fitting a larger propeller without checking motor current: power grows with D⁵ and the ESC and motor burn.', 'Confusing full-throttle thrust with hover efficiency: flight time is set by gf/W at the hover point.', 'Flying a PWM ESC without calibration; with DShot no calibration is needed but motor direction is set in software.'],
      se: `<p>Choosing parts is a <b>requirements traceability</b> problem: "must hold position in 8 m/s wind" turns into a lower bound on T/W, and that into a motor and propeller choice.</p>
<ul><li>Record every design decision with the requirement it came from (decision record, ADR).</li><li>Keep the calculations in a script under version control, so results can be reproduced when a part changes.</li></ul>`,
      quiz: [
        { q: 'About how fast does a 1950 KV motor spin unloaded on a 6S battery (22.2 V)?', options: ['≈ 8,800 rpm', '≈ 19,500 rpm', '≈ 43,000 rpm', '≈ 86,000 rpm'], answer: 2, why: 'KV × voltage: 1950 × 22.2 ≈ 43,300 rpm. Under load it is lower.' },
        { q: 'With T/W = 2 and a linear thrust model (THR_MDL_FAC = 0), what is the hover throttle?', options: ['50%', '25%', '71%', '100%'], answer: 0, why: 'In the linear model throttle is proportional to thrust; hover needs half of maximum thrust.' },
        { q: 'If thrust grows with the square of RPM, by what factor must RPM rise to double thrust?', options: ['2', '4', '1.41', '1.19'], answer: 2, why: 'If T ∝ n² then n ∝ √T: √2 ≈ 1.41.' },
        { q: 'What is the most important advantage of DShot over analog PWM?', options: ['It carries a higher voltage', 'It is digital, CRC-protected and needs no calibration', 'It makes the motor stronger', 'It only works on 8-bit ESCs'], answer: 1, why: 'The DShot value travels as a digital packet; corruption is caught by the CRC and no end-point calibration per ESC is needed.' },
      ],
    },
  },
] as Unit[])[0]

const OLD3: Unit = ([
  {
    n: 3, pillars: ['parca', 'sim', 'yazilim'], sims: ['flight'], parts: ['lipo', 'pdb'],
    tr: {
      title: 'Güç: LiPo, PDB/BEC ve uçuş süresi',
      summary: 'Hücre sayısı, C oranı, kapasite; momentum teorisiyle askıda kalma gücü ve uçuş süresi.',
      goals: ['LiPo etiketini (S, mAh, C) okumak ve güvenli kullanım sınırlarını söylemek', 'Momentum teorisiyle askıda kalma gücünü hesaplamak', 'Batarya kütlesini hesaba katarak uçuş süresini tahmin etmek', 'PDB, BEC ve güç modülünün görevlerini ayırt etmek'],
      notes: `<p>Bir pervane havayı aşağı iterek itki üretir. Momentum teorisine göre ideal güç itkinin 1,5. kuvvetiyle büyür ve disk alanı büyüdükçe azalır:</p>
<div class="eq">P<sub>ideal</sub> = T<sup>1,5</sup> / √(2 ρ A) &nbsp;&nbsp; P<sub>elektrik</sub> = n · P<sub>ideal</sub> / (FM · η<sub>motor+ESC</sub>)</div>
<p>Gerçek pervane idealin ancak %50–75\'ini verir (başarım katsayısı FM); motor ve ESC\'de de %10–30 kayıp vardır. Örnek: 1,0 kg, dört adet 5 inç pervane, FM 0,65, η 0,8 için askıda ≈ 168 W, 4S\'te ≈ 11 A çekilir. 1500 mAh\'lık paketin %80\'i ≈ 6,4 dakika uçuş eder.</p>
<h3>Kapasitenin tuzağı</h3>
<p>Daha büyük batarya daha ağırdır; güç kütlenin 1,5. kuvvetiyle büyüdüğü için kapasiteyi ikiye katlamak uçuş süresini ikiye katlamaz. Simülasyondaki eğri bir noktadan sonra düzleşir: oradan sonra eklenen her gram, kendini taşımaya gider.</p>
<h3>LiPo kuralları</h3>
<ul><li>Hücre 3,7 V anma, 4,2 V dolu, 3,8 V depolama; yük altında 3,3–3,5 V altına inme.</li><li>C × Ah kuramsal sürekli akımdır; üretici C değerine temkinle yaklaş.</li><li>Dengeli şarj, 1C, gözetim altında; şişmiş paketi kullanma.</li><li>PDB akımı dağıtır, BEC elektroniğe 5–12 V üretir, güç modülü gerilim ve akımı uçuş kontrolcüsüne ölçtürür.</li></ul>`,
      code: [flightPy('tr'), batteryPy('tr')],
      lab: 'Uçuş süresi simülasyonunda X500 benzeri drone\'la kapasiteyi 3000\'den 12 000 mAh\'a çıkar: süre kaç kat arttı? Pervaneyi 10\'dan 13 inçe büyüt (motor itkisi aynı): askıda güç ne oldu? Sonra 5" FPV gibi ayarla (0,5 kg, 6S, 1300 mAh, 5 inç) ve C oranını 30\'a düşürünce uyarının çıktığını gör.',
      pitfalls: ['Kapasiteyi artırınca uçuş süresinin orantılı artacağını sanmak.', 'Yük altındaki gerilim düşüşünü (sag) batarya bitti sanmak ya da tersine, dinlenme gerilimine bakıp aşırı boşaltmak.', 'Uçuş kontrolcüsünde akım sensörü ölçeğini ayarlamamak: kalan kapasite yanlış hesaplanır, failsafe geç tetiklenir.', 'Dijital VTX\'i 5 V BEC\'ten beslemeye çalışmak; 9–12 V ister.'],
      se: `<p>Uçuş süresi tahmini bir <b>model</b>dir; modelin varsayımlarını yazılı tut ve gerçek veriyle <b>doğrula</b>.</p>
<ul><li>Varsayımlar: FM, verim, özgül enerji, kullanılabilir kapasite. Her biri bir parametre, kodda sabit sayı değil.</li><li>SITL ya da gerçek uçuş kayıtlarından (PX4 ULog, battery_status) ölçülen akımla modeli karşılaştır, hatayı rapora yaz.</li></ul>`,
      quiz: [
        { q: '6S 1300 mAh 100C bir paketin kuramsal sürekli akımı nedir?', options: ['13 A', '100 A', '130 A', '1300 A'], answer: 2, why: 'C × Ah = 100 × 1,3 = 130 A. Gerçekte üretici değerleri çoğu zaman iyimserdir.' },
        { q: 'Askıda 12 A çeken bir drone 5000 mAh paketin %80\'ini kullanırsa kaç dakika uçar?', options: ['20 dakika', '25 dakika', '33 dakika', '12 dakika'], answer: 0, why: '0,8 × 5 Ah = 4 Ah; 4 / 12 = 0,333 saat = 20 dakika.' },
        { q: 'Kapasiteyi iki katına çıkarmak uçuş süresini neden iki katına çıkarmaz?', options: ['LiPo\'nun gerilimi düşer', 'Batarya ağırlaşır ve askıda güç kütlenin 1,5. kuvvetiyle büyür', 'ESC daha çok akım veremez', 'Pervane verimi kapasiteye bağlıdır'], answer: 1, why: 'P ∝ T^1,5 ve T = m g: daha ağır paket daha çok güç ister, kazanç azalır.' },
        { q: 'LiPo hücresinin depolama gerilimi kaç volttur?', options: ['3,3 V', '3,7 V', '4,2 V', '3,8 V'], answer: 3, why: 'Uzun süre saklarken hücre başına ≈ 3,8 V; dolu (4,2 V) ya da boş saklamak ömrü kısaltır.' },
      ],
    },
    en: {
      title: 'Power: LiPo, PDB/BEC and flight time',
      summary: 'Cell count, C rating, capacity; hover power from momentum theory and flight time.',
      goals: ['Read a LiPo label (S, mAh, C) and state the safe operating limits', 'Compute hover power from momentum theory', 'Estimate flight time including the battery\'s own mass', 'Tell apart the roles of the PDB, BEC and power module'],
      notes: `<p>A propeller makes thrust by pushing air down. By momentum theory the ideal power grows with thrust to the power 1.5 and falls as disk area grows:</p>
<div class="eq">P<sub>ideal</sub> = T<sup>1.5</sup> / √(2 ρ A) &nbsp;&nbsp; P<sub>electric</sub> = n · P<sub>ideal</sub> / (FM · η<sub>motor+ESC</sub>)</div>
<p>A real propeller achieves only 50–75% of the ideal (figure of merit FM), and the motor and ESC lose another 10–30%. Example: 1.0 kg, four 5 inch props, FM 0.65, η 0.8 gives ≈ 168 W in hover, ≈ 11 A on 4S. Using 80% of a 1500 mAh pack gives ≈ 6.4 minutes of flight.</p>
<h3>The capacity trap</h3>
<p>A bigger battery is heavier; because power grows with mass to the power 1.5, doubling capacity does not double flight time. The curve in the simulation flattens out: past that point every added gram is spent carrying itself.</p>
<h3>LiPo rules</h3>
<ul><li>Cell 3.7 V nominal, 4.2 V full, 3.8 V storage; do not go below 3.3–3.5 V under load.</li><li>C × Ah is the theoretical continuous current; treat manufacturer C ratings with caution.</li><li>Balance charge at 1C, supervised; never use a swollen pack.</li><li>The PDB distributes current, the BEC makes 5–12 V for the electronics, the power module lets the flight controller measure voltage and current.</li></ul>`,
      code: [flightPy('en'), batteryPy('en')],
      lab: 'In the flight-time simulation, with the X500-like drone raise capacity from 3000 to 12,000 mAh: by what factor did the time grow? Increase the propeller from 10 to 13 inch (same motor thrust): what happened to hover power? Then set it up like a 5" FPV (0.5 kg, 6S, 1300 mAh, 5 inch) and watch the warning appear when you drop the C rating to 30.',
      pitfalls: ['Expecting flight time to grow in proportion to capacity.', 'Mistaking voltage sag under load for an empty battery, or the opposite: reading the resting voltage and over-discharging.', 'Not setting the current sensor scale in the flight controller: remaining capacity is computed wrongly and the failsafe triggers late.', 'Trying to power a digital VTX from a 5 V BEC; it needs 9–12 V.'],
      se: `<p>A flight-time estimate is a <b>model</b>; write its assumptions down and <b>validate</b> it against real data.</p>
<ul><li>Assumptions: FM, efficiency, specific energy, usable capacity. Each is a parameter, not a magic number in the code.</li><li>Compare the model with current measured in SITL or real flight logs (PX4 ULog, battery_status) and report the error.</li></ul>`,
      quiz: [
        { q: 'What is the theoretical continuous current of a 6S 1300 mAh 100C pack?', options: ['13 A', '100 A', '130 A', '1300 A'], answer: 2, why: 'C × Ah = 100 × 1.3 = 130 A. In practice manufacturer figures are often optimistic.' },
        { q: 'A drone draws 12 A in hover and uses 80% of a 5000 mAh pack. How long does it fly?', options: ['20 minutes', '25 minutes', '33 minutes', '12 minutes'], answer: 0, why: '0.8 × 5 Ah = 4 Ah; 4 / 12 = 0.333 h = 20 minutes.' },
        { q: 'Why does doubling capacity not double flight time?', options: ['The LiPo voltage drops', 'The battery gets heavier and hover power grows with mass to the power 1.5', 'The ESC cannot supply more current', 'Propeller efficiency depends on capacity'], answer: 1, why: 'P ∝ T^1.5 and T = m g: a heavier pack needs more power, so the gain shrinks.' },
        { q: 'What is the storage voltage of a LiPo cell?', options: ['3.3 V', '3.7 V', '4.2 V', '3.8 V'], answer: 3, why: 'For long-term storage ≈ 3.8 V per cell; storing full (4.2 V) or empty shortens life.' },
      ],
    },
  },
] as Unit[])[0]

const join = (a: UnitText, b: UnitText, title: string, summary: string, h: string): UnitText => ({
  title,
  summary,
  goals: [...a.goals, ...b.goals],
  notes: `${a.notes}\n<h3>${h}</h3>\n${b.notes}`,
  code: [...a.code, ...b.code],
  lab: `${a.lab} ${b.lab}`,
  pitfalls: [...a.pitfalls, ...b.pitfalls],
  se: `${a.se}\n${b.se}`,
  quiz: [...a.quiz.slice(0, 2), ...b.quiz.slice(0, 2)],
})

/** 5. ünite: eski 2 (itki zinciri) + eski 3 (güç ve uçuş süresi). */
export const UNIT5: Unit = {
  n: 5, pillars: ['parca', 'sim', 'yazilim'], sims: ['twr', 'flight'], parts: ['frame', 'motor', 'esc', 'prop', 'lipo', 'pdb', 'fc', 'rc'],
  labHref: '/muhendislik/drone/lab?asama=mekanik',
  tr: join(OLD2.tr, OLD3.tr, 'Parçalar: çerçeve, motor, ESC, pervane, LiPo ve güç zinciri', 'KV, stator, DShot, pervane çap/hatvesi, LiPo (S ve C) ve güç dağıtımı; itki/ağırlık oranı ve uçuş süresi.', 'Güç: LiPo, güç dağıtımı ve uçuş süresi'),
  en: join(OLD2.en, OLD3.en, 'Parts: frame, motor, ESC, propeller, LiPo and the power chain', 'KV, stator, DShot, propeller diameter/pitch, LiPo (S and C) and power distribution; thrust-to-weight ratio and flight time.', 'Power: LiPo, power distribution and flight time'),
}
