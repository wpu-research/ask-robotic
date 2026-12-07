// Seviye 1 (Drone'u tanı) taşınan içerik: eski 1. ünite 2. ünite oldu. Yeni 1, 3, 4. üniteler units-s1-yeni.ts'te.
import type { Unit } from './course'
import { mixerCpp } from './code'

export const UNITS_S1: Unit[] = [
  {
    n: 2, pillars: ['parca', 'sim', 'yazilim'], sims: ['mixer'], parts: ['frame', 'prop', 'motor'],
    tr: {
      title: 'Multirotor nasıl uçar: kuvvetler, gövde ve karıştırıcı',
      summary: 'Dört pervaneden dört komuta: gaz, yuvarlanma, yunuslama, sapma. X ve H gövde, boyut sınıfları.',
      goals: ['Askıdaki bir quadrotorun kuvvet dengesini kurmak', 'Dört motorun hızından gaz, yuvarlanma, yunuslama ve sapmanın nasıl çıktığını açıklamak', 'X ve H gövdeyi, boyut sınıflarını karşılaştırmak', 'Karıştırıcının doyumda neyi feda ettiğini simülasyonda göstermek'],
      notes: `<p>Bir quadrotorun dört sabit hatveli pervanesi vardır; her biri yaklaşık <i>T = k<sub>f</sub> ω²</i> itkisi ve <i>Q = k<sub>m</sub> ω²</i> reaksiyon torku üretir. İkisi saat yönünde (CW), ikisi tersine (CCW) döner: reaksiyon torkları birbirini sıfırlar, drone kendi ekseninde dönmez.</p>
<h3>Dört motordan dört komut</h3>
<ul><li><b>Gaz</b>: dört motor birlikte hızlanır; toplam itki ağırlığı aşarsa drone yükselir.</li><li><b>Yuvarlanma (roll)</b>: sol motorlar sağdakilerden hızlı döner, drone sağa yatar.</li><li><b>Yunuslama (pitch)</b>: öndekiler hızlanınca burun kalkar.</li><li><b>Sapma (yaw)</b>: CCW çift CW çiftten hızlı dönünce net reaksiyon torku gövdeyi saat yönünde çevirir. Toplam itki değişmez.</li></ul>
<div class="eq">askıda: 4 T = m g &nbsp;→&nbsp; T = m g / 4</div>
<p>Drone <b>eksik eyleyicilidir</b>: altı serbestlik derecesine karşı dört giriş. Yana gitmek için önce eğilmesi gerekir; itkinin yatay bileşeni ivmeyi verir. Bu yüzden konum denetimi her zaman yönelim denetiminin üstünden geçer (12–15. üniteler).</p>
<h3>Gövde geometrisi</h3>
<p>X gövdede motorlar merkeze simetriktir; H gövde daha çok iç hacim verir ama yuvarlanma ve yunuslama eylemsizliği farklıdır. Boyut sınıfı pervaneyle anılır: 5 inç FPV yaklaşık 220 mm, X500 sınıfı 500 mm dingil açıklığındadır. Kol ne kadar uzunsa aynı itki farkı o kadar büyük tork üretir ama gövde o kadar ağır ve esnek olur.</p>`,
      code: [mixerCpp('tr')],
      lab: 'Karıştırıcıda gazı 0,5\'te tut, yuvarlanmayı +0,3 yap: hangi motorlar hızlandı? Sonra gazı 0,95\'e çıkar: karıştırıcı gazı ne kadar kaydırdı? Yuvarlanmayı 0,5, sapmayı 0,3 yap ve sapmanın neden kısıldığını açıkla. Son olarak gazı 0\'a indirip airmode\'u kapat.',
      pitfalls: ['Motor numaralandırmasını ve dönüş yönünü firmware belgesinden kontrol etmemek: PX4 ve Betaflight farklı numaralandırır.', 'Pervaneyi ters takmak: drone kalkışta takla atar. Her motorda CW/CCW pervane kontrol edilmeli.', 'Sapmanın toplam itkiyi değiştirdiğini sanmak: CW ve CCW çiftleri zıt yönde değişir, toplam sabittir.', 'Doyumda tüm komutların korunacağını varsaymak: motor %100\'e dayanınca bir şey feda edilir, PX4\'te önce sapma.'],
      se: `<p>Karıştırıcı saf bir fonksiyondur: aynı girdi, aynı çıktı. Bu, onu <b>birim testi</b> için ideal yapar.</p>
<ul><li>Özellik testleri yaz: "doyum yoksa motorların toplamı 4 × gazdır", "çıkış her zaman 0..1 aralığındadır", "yuvarlanma işareti değişince sol ve sağ yer değiştirir".</li><li>Geometriyi koddan ayır: motor konumları ve dönüş yönleri bir tablo (PX4\'te CA_ROTOR* parametreleri) olsun, kod tabloyu okusun.</li></ul>`,
      quiz: [
        { q: '1,5 kg\'lık bir quadrotor askıda duruyor. Motor başına itki yaklaşık kaç gram-kuvvet?', options: ['150 gf', '375 gf', '750 gf', '1500 gf'], answer: 1, why: 'Toplam itki ağırlığa eşit: 1500 gf. Dört motora bölünür: 375 gf (≈ 3,7 N).' },
        { q: 'PX4 Quad X\'te drone\'u yukarıdan bakınca saat yönünde çevirmek (yaw +) için hangi motorlar hızlanır?', options: ['M3 ve M4 (CW olanlar)', 'M1 ve M3 (öndekiler)', 'M1 ve M2 (CCW olanlar)', 'Dördü birlikte'], answer: 2, why: 'CCW dönen pervanelerin reaksiyon torku gövdeyi CW çevirir; bu yüzden CCW çift (M1, M2) hızlanır, CW çift yavaşlar.' },
        { q: 'Quadrotor neden eksik eyleyicili (underactuated) sayılır?', options: ['Altı serbestlik derecesi var ama yalnız dört girişi var', 'Motorları yalnız tek yönde döner', 'Sensörü yoktur', 'Pervaneleri sabit hatvelidir ve bu yüzden kalkamaz'], answer: 0, why: 'Üç öteleme ve üç dönme serbestliğine karşı dört motor hızı vardır; yana gitmek için önce eğilmek gerekir.' },
        { q: 'Sağa yatmak (roll +) için hangi motorlar hızlanır?', options: ['Öndekiler', 'Sağdakiler', 'Arkadakiler', 'Soldakiler (M2, M3)'], answer: 3, why: 'Sol taraf daha çok itki üretince sol kalkar, drone sağa yatar.' },
      ],
    },
    en: {
      title: 'How a multirotor flies: forces, frame and mixer',
      summary: 'Four commands from four propellers: throttle, roll, pitch, yaw. X and H frames, size classes.',
      goals: ['Write the force balance of a hovering quadrotor', 'Explain how throttle, roll, pitch and yaw come from the speeds of four motors', 'Compare X and H frames and size classes', 'Show in simulation what the mixer gives up when saturated'],
      notes: `<p>A quadrotor has four fixed-pitch propellers; each produces thrust of about <i>T = k<sub>f</sub> ω²</i> and a reaction torque <i>Q = k<sub>m</sub> ω²</i>. Two spin clockwise (CW) and two counter-clockwise (CCW): the reaction torques cancel and the drone does not spin about its axis.</p>
<h3>Four commands from four motors</h3>
<ul><li><b>Throttle</b>: all four motors speed up together; if total thrust exceeds weight the drone climbs.</li><li><b>Roll</b>: the left motors spin faster than the right ones and the drone rolls right.</li><li><b>Pitch</b>: speeding up the front motors raises the nose.</li><li><b>Yaw</b>: when the CCW pair spins faster than the CW pair, the net reaction torque turns the body clockwise. Total thrust does not change.</li></ul>
<div class="eq">hover: 4 T = m g &nbsp;→&nbsp; T = m g / 4</div>
<p>A drone is <b>underactuated</b>: four inputs for six degrees of freedom. To move sideways it must tilt first; the horizontal component of thrust gives the acceleration. That is why position control always goes through attitude control (units 12–15).</p>
<h3>Frame geometry</h3>
<p>On an X frame the motors are symmetric about the centre; an H frame gives more internal space but different roll and pitch inertia. Size classes are named after the propeller: a 5 inch FPV is about 220 mm, the X500 class has a 500 mm wheelbase. A longer arm turns the same thrust difference into more torque but makes the frame heavier and more flexible.</p>`,
      code: [mixerCpp('en')],
      lab: 'In the mixer keep throttle at 0.5 and set roll to +0.3: which motors sped up? Then raise throttle to 0.95: how much did the mixer shift the throttle? Set roll to 0.5 and yaw to 0.3 and explain why yaw is cut. Finally bring throttle to 0 and turn airmode off.',
      pitfalls: ['Not checking motor numbering and spin direction in the firmware docs: PX4 and Betaflight number motors differently.', 'Mounting a propeller the wrong way: the drone flips on take-off. Check CW/CCW props on every motor.', 'Thinking yaw changes total thrust: the CW and CCW pairs change in opposite directions, the total stays the same.', 'Assuming all commands survive saturation: when a motor hits 100% something is given up, in PX4 yaw first.'],
      se: `<p>The mixer is a pure function: same input, same output. That makes it ideal for <b>unit testing</b>.</p>
<ul><li>Write property tests: "without saturation the motor sum is 4 × throttle", "outputs are always in 0..1", "flipping the roll sign swaps left and right".</li><li>Separate geometry from code: motor positions and spin directions belong in a table (the CA_ROTOR* parameters in PX4) that the code reads.</li></ul>`,
      quiz: [
        { q: 'A 1.5 kg quadrotor is hovering. About how much thrust does each motor produce, in gram-force?', options: ['150 gf', '375 gf', '750 gf', '1500 gf'], answer: 1, why: 'Total thrust equals weight: 1500 gf. Split over four motors: 375 gf (≈ 3.7 N).' },
        { q: 'On a PX4 Quad X, which motors speed up to turn the drone clockwise seen from above (yaw +)?', options: ['M3 and M4 (the CW ones)', 'M1 and M3 (the front ones)', 'M1 and M2 (the CCW ones)', 'All four together'], answer: 2, why: 'The reaction torque of CCW propellers turns the body CW, so the CCW pair (M1, M2) speeds up and the CW pair slows down.' },
        { q: 'Why is a quadrotor called underactuated?', options: ['It has six degrees of freedom but only four inputs', 'Its motors only spin one way', 'It has no sensors', 'Its propellers have fixed pitch so it cannot take off'], answer: 0, why: 'Four motor speeds for three translational and three rotational degrees of freedom; to move sideways it must tilt first.' },
        { q: 'Which motors speed up to roll right (roll +)?', options: ['The front ones', 'The right ones', 'The rear ones', 'The left ones (M2, M3)'], answer: 3, why: 'When the left side makes more thrust it rises and the drone rolls right.' },
      ],
    },
  },
]
