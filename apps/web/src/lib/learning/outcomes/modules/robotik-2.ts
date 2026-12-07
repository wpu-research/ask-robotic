import type { ModWeeks } from '../course-modules'
export const COURSE = 'robotik'
export const WEEKS: ModWeeks = {
  5: { tr: "PID kontrolün P, I ve D terimlerini ayrı ayrı açıklayıp bir çizgi izleyen ve duvar takipçisi robotta ayarlayabilir.", en: "can explain the P, I and D terms of PID control separately and tune them on a line follower and a wall follower.", bloom: 'uygula', lessons: [
    ['p-kontrol', "Çizgi konumunu ağırlıklı ortalamayla hesaplayıp hatayı Kp ile çarparak tekerlek hızlarını bulabilir.", "can compute the line position as a weighted average and find wheel speeds by multiplying the error by Kp.", 'uygula'],
    ['d-turev-gurultu', "Türevi hatanın değişim hızı olarak hesaplayıp gürültünün türevi nasıl bozduğunu ve süzgecin ne işe yaradığını söyleyebilir.", "can compute the derivative as the rate of change of error and say how noise disturbs it and what a filter is for.", 'anla'],
    ['i-integral-windup', "Kalıcı hatayı integralin nasıl giderdiğini ve doyma sırasında şişen integralin (windup) neden zarar verdiğini söyleyebilir.", "can say how the integral removes steady error and why an integral that swells during saturation (windup) is harmful.", 'anla'],
    ['pid-ayari-simc', "Adım testinden k, tau ve theta değerlerini bulup SIMC formülüyle Kc ve Ti hesaplayabilir.", "can find k, tau and theta from a step test and compute Kc and Ti with the SIMC formula.", 'uygula'],
    ['bitirme-pid', "PID çizgi izleyen ve duvar takipçisini kurup bang-bang ile adil karşılaştırabilir ve sonucu yorumlayabilir.", "can build a PID line follower and wall follower, compare it fairly with bang-bang and interpret the result.", 'degerlendir'],
  ] },
  6: { tr: "IMU ile eğimi ölçüp filtreleyerek sabit periyotlu kaskad PID ile kendini dengeleyen bir robot kurabilir.", en: "can measure tilt with an IMU, filter it and build a self-balancing robot with a fixed-period cascade PID.", bloom: 'uygula', lessons: [
    ['imu-egim', "İvmeölçerden atan2 ile eğim açısını, jiroskoptan ham değerden dönme hızını hesaplayabilir.", "can compute tilt from the accelerometer with atan2 and rotation rate from the gyroscope raw value.", 'uygula'],
    ['tamamlayici-filtre', "Tamamlayıcı filtrenin ivmeölçer ile jiroskobu nasıl birleştirdiğini söyleyip bir adımını hesaplayabilir.", "can say how a complementary filter combines accelerometer and gyroscope and compute one step of it.", 'uygula'],
    ['sabit-periyot', "delay() ile planlanan zamanlı döngünün farkını söyleyip micros() sarmasına dayanıklı sabit periyotlu döngü yazabilir.", "can say how a delay() loop differs from a scheduled loop and write a fixed-period loop that survives micros() wrap-around.", 'uygula'],
    ['kaskad-pid', "Kaskad kontrolde dış döngünün hedef açı üretip iç döngünün bunu tuttuğunu açıklayabilir.", "can explain that in cascade control the outer loop produces a target angle and the inner loop holds it.", 'anla'],
    ['denge-projesi', "Durum makinesiyle dengeleyen robotu kurup sapma, düşme eşiği ve kazanç ayarını yorumlayabilir.", "can build a balancing robot with a state machine and interpret bias, fall threshold and gain tuning.", 'degerlendir'],
  ] },
  7: { tr: "Sensörleri birleştirip davranış tabanlı kontrol ve iki eksenli robot kolla gezgin bir robotun parçalarını kurabilir.", en: "can combine sensors and build parts of a mobile robot with behavior-based control and a two-axis robot arm.", bloom: 'uygula', lessons: [
    ['sensor-birlestirme', "Enkoder ve jiroskobu birleştirmenin nedenini söyleyip yönelim filtresinin bir adımını hesaplayabilir.", "can say why encoder and gyroscope are combined and compute one step of a heading filter.", 'uygula'],
    ['davranis-oncelik', "Davranışların öneri döndürdüğünü, hakemin önceliğe göre birini seçtiğini ve iki eşiğin titremeyi önlediğini açıklayabilir.", "can explain that behaviors return suggestions, the arbiter picks one by priority and two thresholds prevent flicker.", 'anla'],
    ['kol-ters-kinematik', "İki eksenli kolun ileri ve ters kinematiğini kosinüs teoremiyle hesaplayıp erişilemeyen hedefi reddedebilir.", "can compute forward and inverse kinematics of a two-link arm with the law of cosines and reject unreachable targets.", 'uygula'],
    ['kol-al-birak', "Robot kolun al-bırak dizisini çerçeve, doğrusal ara değer ve adım tablosuyla bloklamadan yürütebilir.", "can run a pick-and-place sequence non-blocking with frames, linear interpolation and a step table.", 'uygula'],
    ['gezgin-proje', "Konum tahmini, açı farkı sarma ve kapsamla ara-kaç-dolaş davranışlı gezgin robotu değerlendirebilir.", "can evaluate a roam-flee-seek mobile robot with position estimates, angle wrapping and coverage.", 'degerlendir'],
  ] },
  8: { tr: "Bitirme robotunu ölçülebilir gereksinimlerle tasarlayıp alt sistemleri birleştirerek sınayabilir ve sonucu sergileyebilir.", en: "can design a final robot with measurable requirements, integrate its subsystems, test it and present the result.", bloom: 'yarat', lessons: [
    ['proje-tasarim', "Ölçülebilir kabul ölçütleri yazıp bu ölçütlere göre bitirme robotunun tasarımını ve pin dağılımını kurabilir.", "can write measurable acceptance criteria and set up the final robot's design and pin allocation accordingly.", 'yarat'],
    ['yapim-alt-sistem', "Servo darbe genişliği, ortanca filtre, çizgi konumu ve ters kinematik alt sistemlerini yazıp gidiş-dönüş ile sınayabilir.", "can write the servo pulse, median filter, line position and inverse kinematics subsystems and check them with round trips.", 'uygula'],
    ['entegrasyon-test', "Alt sistemleri durum makinesiyle birleştirip ölçütlere dayalı test matrisiyle sınayabilir.", "can integrate subsystems with a state machine and test them with a criteria-based test matrix.", 'uygula'],
    ['robota-baglama', "3D robota bağlanmak için veri sözleşmesine uyan JSON satırları yazıp hata ölçümünü hesaplayabilir.", "can write JSON lines that follow the data contract for the 3D robot and compute the error measurement.", 'uygula'],
    ['sergi-sunum', "Sonuç tablosunu kapsam sınırıyla yazıp belirti ile kök nedeni ayırarak hata raporu hazırlayabilir ve sunabilir.", "can write a result table with scope limits and prepare a fault report that separates symptom from root cause, then present it.", 'degerlendir'],
  ] },
}
