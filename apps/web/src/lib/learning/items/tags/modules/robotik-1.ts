import type { ItemTag } from '../../../items'
import { d } from '../../course-tags'
import { moduleTagger } from '../../module-tags'
export const COURSE = 'robotik'
const tag = moduleTagger(COURSE)
export const ITEM_TAGS: ItemTag[] = [
  // Hafta 1, ders 1 'diferansiyel-surus'
  ...tag(1, 'diferansiyel-surus', {
    'm5h1d76-q1': {},
    'm5h1d76-q2': {
      3: d('sol-hizli-sola-doner', "Sol tekerlek hızlıysa robotun sola döneceğini sanıyor.", "Thinks a faster left wheel makes the robot turn left.", "Sol tekerlek hızlı olunca ω negatif olur ve robot sağa kıvrılır.", "A faster left wheel makes ω negative and the robot curves right."),
    },
    'm5h1d76-q3': {},
    'm5h1d76-q4': {
      0: d('v-icin-fark', "Ortalama ileri hız v için de fark gerektiğini sanıyor.", "Thinks forward speed v also needs a difference.", "v iki hızın toplamından (ortalamasından) bulunur; fark dönme hızı ω içindir.", "v comes from the sum (average) of the speeds; the difference is for the turn rate ω."),
    },
    'm5h1d76-q5': {
      1: d('omega-isareti-unutma', "ω'nın işaretini unutup 2.5 yazdığını sanıyor.", "Forgets the sign of ω and thinks 2.5 is printed.", "(0 − 0,30) / 0,12 negatiftir; negatif ω robotun sağa döndüğünü gösterir.", "(0 − 0.30) / 0.12 is negative; a negative ω means the robot turns right."),
    },
  }),
  // Hafta 1, ders 2 'motor-surucu'
  ...tag(1, 'motor-surucu', {
    'm5h1d77-q1': {
      0: d('iki-yuksek-ileri', "IN1 ve IN2 ikisi de HIGH ise motorun ileri döneceğini sanıyor.", "Thinks IN1 and IN2 both HIGH makes the motor go forward.", "İleri için IN'ler zıt olmalıdır; ikisi HIGH olunca motor uçları kısa devre olur ve fren yapar.", "Forward needs opposite INs; both HIGH shorts the motor leads and brakes."),
      3: d('fren-serbest-karisimi', "Fren ile serbest bırakmanın aynı şey olduğunu sanıyor.", "Thinks braking and coasting are the same thing.", "Serbest bırakma için IN'ler LOW ve EN 0 olmalıdır; HIGH-HIGH ise frendir.", "Coasting needs INs LOW and EN 0; HIGH-HIGH is braking."),
    },
    'm5h1d77-q2': {
      3: d('farkli-pin-durur', "Yön pinleri farklı olunca motorun duracağını sanıyor.", "Thinks the motor stops when the direction pins differ.", "Yön pinleri farklı olunca motor döner; durduran şey aynı olmalarıdır (fren).", "Different direction pins make the motor turn; equal pins are what stop it (brake)."),
    },
    'm5h1d77-q3': {},
    'm5h1d77-q4': {
      1: d('in-pini-yanlis', "Yön pini olarak 9 numaralı pinin uygun olmadığını sanıyor.", "Thinks pin 9 is unsuitable as a direction pin.", "9 ve 10 yön pinleri olarak uygundur; sorun EN'in PWM pinine bağlı olmamasıdır.", "9 and 10 are fine as direction pins; the problem is EN not being on a PWM pin."),
    },
    'm5h1d77-q5': {
      2: d('gnd-yalniz-fren', "Ortak GND olmazsa yalnız frenin bozulacağını sanıyor.", "Thinks a missing common GND only breaks braking.", "Ortak referans yoksa sürücü HIGH ve LOW'u ayıramaz; sorun frenle sınırlı değildir.", "Without a common reference the driver cannot tell HIGH from LOW; it is not limited to braking."),
      3: d('referanssiz-sinyal', "Sinyallerin ortak GND olmadan da gittiğini sanıyor.", "Thinks signals work without a common GND.", "Sinyaller aynı 0 V referansına göre anlamlıdır; ortak GND olmazsa motor güvenilmez davranır.", "Signals only make sense against the same 0 V reference; without a common GND the motor acts unreliably."),
    },
  }),
  // Hafta 1, ders 3 'hiz-kalibrasyon'
  ...tag(1, 'hiz-kalibrasyon', {
    'm5h1d78-q1': {},
    'm5h1d78-q2': {},
    'm5h1d78-q3': {
      0: d('sinirlamayi-unutma', "Hız azami değeri aşsa da PWM'in 255'i geçebileceğini sanıyor.", "Thinks PWM can exceed 255 when speed passes the maximum.", "Hız V_MAX'a sınırlanır; bu yüzden sonuç 255 olur, 303 değil.", "Speed is clamped to V_MAX, so the result is 255, not 303."),
      2: d('olu-bolge-donusu', "Çok yavaş bir hızda bile fonksiyonun 51 döndüreceğini sanıyor.", "Thinks the function returns 51 even for a very slow speed.", "0,005'in altındaki hız için fonksiyon 0 döndürür.", "For a speed under 0.005 the function returns 0."),
    },
    'm5h1d78-q4': {},
    'm5h1d78-q5': {
      0: d('kalibrasyon-kalici', "Kalibrasyonun pil boşalsa da kalıcı olduğunu sanıyor.", "Thinks calibration stays valid even as the battery drains.", "Pil boşalınca gerilim düşer ve aynı PWM'de hız azalır; kalibrasyon yenilenmelidir.", "As the battery drains the voltage drops and the same PWM gives less speed; calibration must be renewed."),
    },
  }),
  // Hafta 1, ders 4 'seri-komut'
  ...tag(1, 'seri-komut', {
    'm5h1d79-q1': {
      0: d('harf-aynen-yazilir', "Komut harfinin küçük hâliyle yazılacağını sanıyor.", "Thinks the command letter is printed in lowercase.", "toupper 'd' harfini 'D' yapar.", "toupper turns 'd' into 'D'."),
      1: d('hiz-hep-150', "Hızın hep 150 kalacağını sanıyor.", "Thinks the speed always stays 150.", "150 yalnızca hız yazılmadığında kullanılır; d75'te atoi 75 okur.", "150 is used only when no speed is given; with d75 atoi reads 75."),
    },
    'm5h1d79-q2': {},
    'm5h1d79-q3': {},
    'm5h1d79-q4': {
      0: d('surus-hesap-hatasi', "Hatanın surus(hiz, hiz) çağrısında olduğunu sanıyor.", "Thinks the bug is in the surus(hiz, hiz) call.", "surus(hiz, hiz) doğrudur; hata 'W' satırında break olmamasıdır.", "surus(hiz, hiz) is correct; the bug is the missing break in the 'W' case."),
      2: d('s-break-fazla', "'S' satırındaki break'in fazla olduğunu sanıyor.", "Thinks the break in the 'S' case is extra.", "Fall-through 'W' satırında break eksik olduğu için olur; 'S' satırındaki break yerindedir.", "Fall-through happens because 'W' lacks a break; the break in 'S' is right."),
    },
    'm5h1d79-q5': {
      0: d('kopunca-hemen-durur', "Bağlantı kopunca robotun hemen duracağını sanıyor.", "Thinks the robot stops immediately when the link drops.", "Programda zaman aşımı yoktur; pinler yeni komut gelene kadar aynı kalır.", "The program has no timeout; the pins stay the same until a new command arrives."),
      1: d('kendiliginden-durur', "Robotun birkaç saniye sonra kendiliğinden duracağını sanıyor.", "Thinks the robot stops by itself after a few seconds.", "Zaman aşımı olmadığı için robot son komutla ilerlemeye devam eder.", "With no timeout the robot keeps going with the last command."),
    },
  }),
  // Hafta 1, ders 5 'komutlu-araba'
  ...tag(1, 'komutlu-araba', {
    'm5h1d80-q1': {},
    'm5h1d80-q2': {
      3: d('delay-watchdog', "millis() yerine delay kullanmanın watchdog'u düzelteceğini sanıyor.", "Thinks using delay instead of millis() fixes the watchdog.", "Sorun geçersiz komutun da sonKomut'u yenilemesidir; bu projede delay kullanılmaz.", "The problem is that invalid commands also refresh sonKomut; delay is not used in this project."),
    },
    'm5h1d80-q3': {
      0: d('kisa-sure-sorun-degil', "Watchdog süresi komut aralığından kısa olsa da robot düzgün gideceğini sanıyor.", "Thinks the robot runs smoothly even if the watchdog is shorter than the command interval.", "Komutlar 200 ms'de bir gelirken 50 ms dolunca watchdog robotu durdurur; süre aralıktan uzun olmalıdır.", "With commands every 200 ms, a 50 ms watchdog stops the robot; the time must exceed the interval."),
      1: d('hic-hareket-etmez', "Robotun hiç hareket etmeyeceğini sanıyor.", "Thinks the robot never moves.", "Her komut kısa bir hareket başlatır; robot durup kalkar.", "Each command starts a short move; the robot stops and starts again."),
    },
    'm5h1d80-q4': {},
    'm5h1d80-q5': {
      1: d('uzun-bekleme-guvenli', "Watchdog ne kadar uzun beklerse robotun o kadar güvenli olduğunu sanıyor.", "Thinks the longer the watchdog waits, the safer the robot is.", "Durma mesafesi hız × süredir; uzun süre kontrolsüz yolu artırır ve güvenliği azaltır.", "Stopping distance is speed × time; a long wait adds uncontrolled travel and lowers safety."),
    },
  }),
  // Hafta 2, ders 1 'tampon-sensor'
  ...tag(2, 'tampon-sensor', {
    'm5h2d1-q1': {
      0: d('pullup-serbest-low', "INPUT_PULLUP'ta serbest pinin LOW okuyacağını sanıyor.", "Thinks a free INPUT_PULLUP pin reads LOW.", "INPUT_PULLUP pini HIGH'a çeker; LOW yalnız anahtar kapanınca okunur.", "INPUT_PULLUP pulls the pin HIGH; LOW is read only when the switch closes."),
      1: d('digitalread-analog', "digitalRead'in 0-1023 arası değer verdiğini sanıyor.", "Thinks digitalRead returns a value from 0 to 1023.", "digitalRead yalnızca HIGH ya da LOW verir; 0-1023 analogRead içindir.", "digitalRead gives only HIGH or LOW; 0-1023 is for analogRead."),
    },
    'm5h2d1-q2': {
      1: d('sol-sag-ters', "Basılı tamponun hangi taraf olduğunu ters okuyor.", "Reads which side the pressed bumper is on the wrong way round.", "Basılı olan digitalRead(3), yani sağ tampondur; sol serbest olduğu için CARPMA SAG yazılır.", "The pressed one is digitalRead(3), the right bumper; the left is free, so CARPMA SAG is printed."),
    },
    'm5h2d1-q3': {
      0: d('pin-output-yap', "Anahtarı okumak için pinin OUTPUT yapılması gerektiğini sanıyor.", "Thinks a pin must be OUTPUT to read a switch.", "Pini OUTPUT yapmak okumayı bozar; hata basılı durumun HIGH sanılmasıdır.", "Making the pin OUTPUT breaks reading; the bug is treating HIGH as pressed."),
    },
    'm5h2d1-q4': {},
    'm5h2d1-q5': {
      2: d('tampon-yon-ayirmaz', "Tamponun sol ile sağı ayırt edemediğini sanıyor.", "Thinks bumpers cannot tell left from right.", "İki ayrı tampon sol ile sağı ayırt eder; zayıf yön, değdikten sonra haber vermesidir.", "Two separate bumpers tell left from right; the weakness is that they warn only after contact."),
    },
  }),
  // Hafta 2, ders 2 'mesafe-sensoru'
  ...tag(2, 'mesafe-sensoru', {
    'm5h2d2-q1': {},
    'm5h2d2-q2': {
      1: d('medyan-ortalama-ayni', "Medyan ile ortalamanın aynı şey olduğunu sanıyor.", "Thinks the median and the average are the same.", "Ortalama aykırı 400'den bozulur; medyan ortadaki değerdir ve 30 çıkar.", "The average is thrown off by the outlier 400; the median is the middle value, 30."),
      2: d('medyan-en-kucuk', "Medyanın en küçük değer olduğunu sanıyor.", "Thinks the median is the smallest value.", "Medyan sıralı değerlerin ortasındakidir; en küçük değil.", "The median is the middle of the sorted values, not the smallest."),
    },
    'm5h2d2-q3': {
      2: d('zaman-asimi-gereksiz', "pulseIn'e zaman aşımı verilmemesi gerektiğini sanıyor.", "Thinks pulseIn should not get a timeout.", "Zaman aşımı yankısız ölçümün bir saniye beklemesini önler; hata, yankı yokken 0 döndürmektir.", "The timeout stops an echo-less measurement from waiting a second; the bug is returning 0 when there is no echo."),
      3: d('bolen-29', "Mesafe için 58 yerine 29'a bölünmesi gerektiğini sanıyor.", "Thinks distance needs dividing by 29 instead of 58.", "Süre gidiş ve dönüşü kapsar; 58 µs yaklaşık 1 cm'dir, böleni doğrudur.", "The time covers there and back; 58 µs is about 1 cm, so the divisor is right."),
    },
    'm5h2d2-q4': {},
    'm5h2d2-q5': {
      0: d('medyan-daha-hizli', "Medyanın ortalamadan daha hızlı hesaplandığını sanıyor.", "Thinks the median is calculated faster than the average.", "Hız farkı bu işte önemli değildir; asıl neden tek aykırı ölçümün ortalamayı bozmasıdır.", "Speed does not matter here; the reason is that one outlier distorts the average."),
      3: d('medyan-en-kucuk', "Medyanın en küçük değer olduğunu sanıyor.", "Thinks the median is the smallest value.", "Medyan en küçük değil, ortadaki değerdir.", "The median is the middle value, not the smallest."),
    },
  }),
  // Hafta 2, ders 3 'servo-tarama'
  ...tag(2, 'servo-tarama', {
    'm5h2d3-q1': {
      0: d('buyuk-aci-saga', "Büyük servo açısının sağa baktığını sanıyor.", "Thinks a larger servo angle looks right.", "90° düz ileridir ve büyük açı sola karşılık gelir; 150° 60° soldur.", "90° is straight ahead and larger angles point left; 150° is 60° left."),
    },
    'm5h2d3-q2': {
      1: d('esitte-sonuncu', "Eşit ölçümlerde sonuncunun seçileceğini sanıyor.", "Thinks the last of equal readings is chosen.", "Karşılaştırma > olduğu için eşit değer ilkini ezmez; ilk açı olan 60° kalır.", "Because the test is >, an equal value does not replace the first; 60° stays."),
      2: d('olcum-aci-karisimi', "Yazdırılan değerin ölçüm olduğunu, açı olmadığını sanıyor.", "Thinks the printed value is the reading, not the angle.", "Serial.println ölçümü değil açıyı yazar; bu yüzden 80 değil 60 çıkar.", "Serial.println prints the angle, not the reading, so it is 60, not 80."),
    },
    'm5h2d3-q3': {
      0: d('karsilastirma-ters', "En uzağı bulmak için < kullanılması gerektiğini sanıyor.", "Thinks < is needed to find the farthest.", "> karşılaştırması en uzağı arar ve doğrudur; hata servoyu beklememektir.", "> looks for the farthest and is correct; the bug is not waiting for the servo."),
      2: d('medyan-yerine-tek-olcum', "Tek ölçümün medyandan daha iyi olduğunu sanıyor.", "Thinks a single reading is better than a median.", "medyan3 tek ölçümden iyidir; sorun servonun hedefe varmasının beklenmemesidir.", "medyan3 beats a single reading; the problem is not waiting for the servo to arrive."),
    },
    'm5h2d3-q4': {},
    'm5h2d3-q5': {},
  }),
  // Hafta 2, ders 4 'durum-makinesi'
  ...tag(2, 'durum-makinesi', {
    'm5h2d4-q1': {
      0: d('delay-hiz', "delay kullanmamanın robotu hızlandırdığını sanıyor.", "Thinks avoiding delay makes the robot faster.", "Robotun hızı bununla değişmez; fayda, beklerken tamponlara bakabilmektir.", "Robot speed does not change; the benefit is being able to check bumpers while waiting."),
      3: d('delay-pil', "delay kullanmamanın pil harcamasını azalttığını sanıyor.", "Thinks avoiding delay saves battery.", "Pil tüketimi bununla değişmez; asıl fayda loop()'un her turda dönmesidir.", "Battery use does not change; the real benefit is that loop() keeps running."),
    },
    'm5h2d4-q2': {},
    'm5h2d4-q3': {
      0: d('else-dali-sanma', "26 cm'de de robotun doğrudan dönüşe geçeceğini sanıyor.", "Thinks the robot goes straight to turning even at 26 cm.", "26, 35'ten küçük olduğundan robot sıkışmıştır ve önce GERI'ye geçer.", "26 is under 35, so the robot is stuck and first goes to GERI."),
    },
    'm5h2d4-q4': {
      0: d('olcum-fonksiyonu-sucu', "Hatanın ölçüm işlevinde olduğunu sanıyor.", "Thinks the bug is in the measuring function.", "Sorun durum = DUR atamasında durumBasi'nın güncellenmemesidir.", "The problem is that state = DUR does not update durumBasi."),
      2: d('karsilastirma-yonu', "Eşik karşılaştırmasının > olması gerektiğini sanıyor.", "Thinks the threshold test should be >.", "Karşılaştırma doğrudur; gec(DUR) yerine doğrudan atama yapılması hatadır.", "The comparison is right; the bug is assigning directly instead of calling gec(DUR)."),
    },
    'm5h2d4-q5': {
      0: d('tampon-daha-dogru', "Tamponun mesafeyi sensörden daha doğru ölçtüğünü sanıyor.", "Thinks a bumper measures distance more accurately than the sensor.", "Tampon mesafe ölçmez, yalnız temas bilir; yedek olarak vardır.", "A bumper does not measure distance, only contact; it is there as a backup."),
    },
  }),
  // Hafta 2, ders 5 'engelden-kacan-robot'
  ...tag(2, 'engelden-kacan-robot', {
    'm5h2d5-q1': {
      2: d('yalniz-carpma-sayisi', "Yalnız çarpma sayısına bakmanın robotun iyiliğini gösterdiğini sanıyor.", "Thinks the number of hits alone shows how good the robot is.", "Hiç kıpırdamayan robotun çarpması sıfırdır; yolla birlikte okunmalıdır.", "A robot that never moves has zero hits; read it together with distance."),
    },
    'm5h2d5-q2': {},
    'm5h2d5-q3': {},
    'm5h2d5-q4': {
      0: d('erken-sayma', "i = 3'te süre dolmuş sayılacağını sanıyor.", "Thinks the time counts as elapsed at i = 3.", "i = 3'te simdi 150'dir ve 200'e yetmez.", "At i = 3, simdi is 150, which is not enough for 200."),
      1: d('gec-sayma', "Tetiklenmenin bir ölçüm daha sonra olacağını sanıyor.", "Thinks the trigger happens one reading later.", "i = 4'te simdi 200 olur ve koşul sağlanır; 4 yazılır, 5 değil.", "At i = 4, simdi is 200 and the test passes; 4 is printed, not 5."),
    },
    'm5h2d5-q5': {
      0: d('while-yerine-if', "Seri okumada while yerine if kullanılması gerektiğini sanıyor.", "Thinks serial reading should use if instead of while.", "while gelen tüm karakterleri okumak için doğrudur; hata g komutunun durumu sıfırlamamasıdır.", "while is right for reading all incoming characters; the bug is that g does not reset the state."),
    },
  }),
  // Hafta 3, ders 1 'ir-cizgi-okuma'
  ...tag(3, 'ir-cizgi-okuma', {
    'm5h3d1-q1': {
      0: d('modul-bozuk', "Değer aralığı farklı çıkan modülün bozuk olduğunu sanıyor.", "Thinks a module with a different value range is broken.", "Modüller yön bakımından farklı olabilir; önce ham değere bakıp karşılaştırmayı ona göre yazarsın.", "Modules can differ in polarity; look at raw values first and write the comparison to match."),
      2: d('esik-ortada-sorun-yok', "Eşik ortadaysa değerlerin yönünün önemli olmadığını sanıyor.", "Thinks that if the threshold is in the middle, polarity does not matter.", "Eşik ortada olsa da yön tersine döner: çizgi 0, zemin 1 çıkar.", "Even with a mid threshold the polarity flips: line reads 0, floor reads 1."),
    },
    'm5h3d1-q2': {},
    'm5h3d1-q3': {
      1: d('konum-isareti-ters', "Soldaki çizgiye pozitif konum verileceğini sanıyor.", "Thinks a line on the left gets a positive position.", "İlk çizgi gören sensör 1'dir; konum 1 − 2 = −1, yani çizgi solda.", "The first sensor to see the line is 1; position 1 − 2 = −1, meaning the line is on the left."),
    },
    'm5h3d1-q4': {
      0: d('pinmode-zorunlu', "analogRead için pinMode yazmanın zorunlu olduğunu sanıyor.", "Thinks analogRead requires pinMode.", "analogRead için pinMode gerekmez; hata döngü koşulunun i <= 5 olmasıdır.", "analogRead needs no pinMode; the bug is the loop condition i <= 5."),
      3: d('delay-kisa', "200 ms'nin bir okuma için çok kısa olduğunu sanıyor.", "Thinks 200 ms is too short for a reading.", "200 ms bir okuma için fazlasıyla yeterlidir.", "200 ms is more than enough for a reading."),
    },
    'm5h3d1-q5': {},
  }),
  // Hafta 3, ders 2 'kalibrasyon'
  ...tag(3, 'kalibrasyon', {
    'm5h3d2-q1': {},
    'm5h3d2-q2': {
      1: d('sabit-esik-yanlis-yon', "Sabit eşiğin zemin yüksekken 00000 göreceğini sanıyor.", "Thinks a fixed threshold sees 00000 when the floor is bright.", "Zemin 593, 512'den büyüktür; sabit eşik her sensörü çizgide sanar ve 11111 verir.", "The floor, 593, is above 512; the fixed threshold takes every sensor as on the line and gives 11111."),
      3: d('kalibrasyon-ise-yaramaz', "Kalibre edilmiş eşiğin de zemini çizgi sayacağını sanıyor.", "Thinks the calibrated threshold also counts the floor as line.", "Kalibreli eşik 767'dir; 593 bunun altındadır ve zemin doğru olarak 0 görünür.", "The calibrated threshold is 767; 593 is below it and the floor correctly reads 0."),
    },
    'm5h3d2-q3': {
      0: d('karsilastirma-yonu-ters', "Min ve max karşılaştırmalarının yönünün ters olması gerektiğini sanıyor.", "Thinks the min and max comparisons should be reversed.", "Karşılaştırmalar doğrudur; hata başlangıç değerlerinin ters olmasıdır.", "The comparisons are right; the bug is the reversed starting values."),
    },
    'm5h3d2-q4': {
      0: d('esitlikte-cizgi', "Okuma eşiğe eşitken de çizgi sayılacağını sanıyor.", "Thinks a reading equal to the threshold counts as line.", "500 > 500 yanlıştır; eşitlikte `>` çizgi demez, bu yüzden 0 yazılır.", "500 > 500 is false; at equality `>` does not say line, so 0 is printed."),
    },
    'm5h3d2-q5': {
      1: d('olu-bolge-yavas-doner', "PWM 40 ile robotun yavaş da olsa döneceğini sanıyor.", "Thinks the robot turns slowly at PWM 40.", "PWM 40 ölü bölgenin altındadır; tekerlekler hiç kıpırdamaz.", "PWM 40 is below the dead zone; the wheels do not move at all."),
    },
  }),
  // Hafta 3, ders 3 'bang-bang-histerezis'
  ...tag(3, 'bang-bang-histerezis', {
    'm5h3d3-q1': {
      0: d('motor-tek-yon', "Sorunun motorların yalnız tek yönde dönmesinden geldiğini sanıyor.", "Thinks the problem is that motors turn only one way.", "Sorun kuralın yalnız iki çıkışı olmasıdır: sağa dön ve sola dön.", "The problem is that the rule has only two outputs: turn right and turn left."),
      2: d('esik-hep-yanlis', "Robotun düz gidememesinin eşiğin yanlış hesaplanmasından geldiğini sanıyor.", "Thinks the robot cannot go straight because the threshold is miscalculated.", "Eşik doğru olsa da tek sensör yalnız iki seçenek verir; düz gitmek için üçüncü kural gerekir.", "Even with a right threshold one sensor gives only two choices; going straight needs a third rule."),
    },
    'm5h3d3-q2': {
      0: d('hafiza-yok', "Çizgi görülmeyince sonYon'un sıfırlandığını sanıyor.", "Thinks sonYon resets when the line is not seen.", "Adım 0 sonYon'u değiştirmez; hafıza budur. 0111121 hafızasız sürümün çıktısıdır.", "Step 0 leaves sonYon unchanged; that is the memory. 0111121 is the output of a memoryless version."),
    },
    'm5h3d3-q3': {},
    'm5h3d3-q4': {
      0: d('sol-tanimi-sucu', "Hatanın sol değişkeninin tanımında olduğunu sanıyor.", "Thinks the bug is in the definition of sol.", "Sorun son else'in çizgi kayboluyken sonYon'u 0 yapıp hafızayı silmesidir.", "The problem is the last else setting sonYon to 0 when the line is lost, erasing the memory."),
      3: d('motor-parametre-sirasi', "Motor işlevinin parametre sırasının ters olduğunu sanıyor.", "Thinks the motor function's parameter order is reversed.", "Bu hatanın belirtisini açıklamaz; sorun hafızanın silinmesidir.", "This does not explain the symptom; the problem is the memory being erased."),
    },
    'm5h3d3-q5': {
      0: d('tek-esik-histerezis', "Tek eşikli kararın da histerezis olduğunu sanıyor.", "Thinks a single-threshold decision is also hysteresis.", "Tek eşik eşik civarında titrer; histerezis açma ve kapama için farklı iki eşik ister.", "A single threshold flickers near it; hysteresis needs two different thresholds."),
      2: d('hep-ac-karar-sanma', "Okuma sıklığını belirlemenin ya da hep açık tutmanın histerezis olduğunu sanıyor.", "Thinks setting the reading rate, or always switching on, is hysteresis.", "Bu bir karar bile değildir; histerezis için açma ve kapama eşiği farklı olmalı ve arada eski durum korunmalıdır.", "This is not even a decision; hysteresis needs different on and off thresholds with the old state kept in between."),
      3: d('ortalama-histerezis', "Sensörlerin ortalamasını almanın histerezis olduğunu sanıyor.", "Thinks averaging sensors is hysteresis.", "Ortalama örneklemeyle ilgilidir; histerezis arada eski durumu korumaktır.", "Averaging is about sampling; hysteresis keeps the old state in between."),
    },
  }),
  // Hafta 3, ders 4 'kavsak-viraj-kayip'
  ...tag(3, 'kavsak-viraj-kayip', {
    'm5h3d4-q1': {
      0: d('hemen-don', "Çizgi kaybolunca hemen yerinde dönmek gerektiğini sanıyor.", "Thinks the robot should spin in place as soon as the line vanishes.", "Çizgi ortadayken kaybolduysa büyük olasılıkla boşluktur; hemen dönmek robotu boşlukta döndürür.", "If the line vanished while centred it is likely a gap; spinning at once turns the robot in the gap."),
      3: d('hemen-dur', "Çizgi kaybolunca hemen durmak gerektiğini sanıyor.", "Thinks the robot should stop the moment the line vanishes.", "Hemen durmak gereksizdir; düz gidince dar boşluk geçilir, süre dolarsa ARAMA başlar.", "Stopping at once is needless; going straight crosses a narrow gap, and SEARCH starts if time runs out."),
    },
    'm5h3d4-q2': {
      0: d('sonyon-sifir-kalir', "Çizgi görülse de sonYon'un 0 kaldığını sanıyor.", "Thinks sonYon stays 0 even after the line is seen.", "Okuma 1'de sonYon −1 olur; sonraki iki 0'da A, A yazılır.", "Reading 1 sets sonYon to −1; the next two 0s print A, A."),
    },
    'm5h3d4-q3': {},
    'm5h3d4-q4': {
      1: d('yerinde-don-sirasi', "yerindeDon çağrısının break'ten sonra olması gerektiğini sanıyor.", "Thinks the yerindeDon call should come after the break.", "Hata merkezGitti işaretlemesidir; dönüşü başlatan çağrı yerindedir.", "The bug is how merkezGitti is set; the call that starts the turn is in the right place."),
    },
    'm5h3d4-q5': {
      0: d('surucu-ani-yon', "Sürücünün ani yön değişimine izin vermediğini sanıyor.", "Thinks the driver does not allow sudden direction changes.", "Sürücü ani yön değişimine izin verir; ileri gidilmesinin nedeni sensör dizisinin aksın önünde olmasıdır.", "The driver allows sudden changes; going forward first is because the sensor array sits ahead of the axle."),
      1: d('11111-hata', "Beş sensörün birden çizgi görmesinin okuma hatası olduğunu sanıyor.", "Thinks all five sensors seeing the line is a reading error.", "11111 her zaman hata değildir; kavşağın desenidir.", "11111 is not always an error; it is the junction pattern."),
    },
  }),
  // Hafta 3, ders 5 'cizgi-izleyen-pist'
  ...tag(3, 'cizgi-izleyen-pist', {
    'm5h3d5-q1': {
      0: d('kontrast-hatasi-yok', "Kontrastı düşük bir sensör olsa da kalibrasyonun TAMAM çıkacağını sanıyor.", "Thinks calibration passes even with a low-contrast sensor.", "İkinci sensörün kontrastı 140, yani 200'ün altındadır; bu yüzden HATA yazılır.", "The second sensor's contrast is 140, under 200, so HATA is printed."),
    },
    'm5h3d5-q2': {
      1: d('motor-isinma', "Bekleme süresinin motorların ısınması için olduğunu sanıyor.", "Thinks the wait is for the motors to warm up.", "Amaç başlangıçtaki yanlış 11111 okumasının robotu durdurmasını önlemektir.", "The aim is to stop a false 11111 reading at the start from stopping the robot."),
    },
    'm5h3d5-q3': {},
    'm5h3d5-q4': {
      0: d('int-yerine-ulong', "kayipMs için unsigned long yerine int gerektiğini sanıyor.", "Thinks kayipMs should be int instead of unsigned long.", "Tür hatanın nedeni değildir; sorun sonTur'un güncellenmemesidir.", "The type is not the cause; the problem is that sonTur is never updated."),
      1: d('unlem-ters', "hicbiri tanımındaki ! işaretinin yanlış olduğunu sanıyor.", "Thinks the ! in the hicbiri definition is wrong.", "Tanım doğrudur; hata her turda sonTur = simdi yazılmamasıdır.", "The definition is right; the bug is not writing sonTur = simdi every loop."),
    },
    'm5h3d5-q5': {
      0: d('en-yuksek-hiz-iyi', "En yüksek hızın her zaman en iyisi olduğunu sanıyor.", "Thinks the highest speed is always best.", "255'te robot pisti bitirmedi; hız ile güvenilirlik arasında bir ödünleşim vardır.", "At 255 the robot did not finish the track; speed and reliability trade off."),
      1: d('yalniz-tur-suresi', "Yalnız tur süresine bakmanın yeterli olduğunu sanıyor.", "Thinks looking only at lap time is enough.", "255'te tur süresi bile yoktur; süre, çizgi kaybı ve bitirme birlikte değerlendirilir.", "At 255 there is not even a lap time; judge time, line loss and finishing together."),
    },
  }),
  // Hafta 4, ders 1 'enkoder-tik'
  ...tag(4, 'enkoder-tik', {
    'm5h4d91-q1': {},
    'm5h4d91-q2': {},
    'm5h4d91-q3': {
      1: d('attach-setup-disi', "attachInterrupt'ın setup() içinde çağrılmaması gerektiğini sanıyor.", "Thinks attachInterrupt must not be called in setup().", "attachInterrupt'ın yeri setup()'tır; hata sayacın volatile olmamasıdır.", "attachInterrupt belongs in setup(); the bug is the counter not being volatile."),
      3: d('d2-kesme-yok', "D2 pininin kesme alamadığını sanıyor.", "Thinks pin D2 cannot take interrupts.", "D2 Uno'da kesme pinidir.", "D2 is an interrupt pin on the Uno."),
    },
    'm5h4d91-q4': {
      0: d('sayac-kodu-hatali', "Fazladan sayılan tıkın sayaç kodunun hatasından geldiğini sanıyor.", "Thinks the extra tick comes from a counter code bug.", "Sayaç gerçek dönüşü doğru sayar; motor durma komutundan sonra biraz daha döner.", "The counter counts the real rotation correctly; the motor keeps turning a bit after the stop command."),
      3: d('kesme-iki-kez-sayar', "Kesmenin bir tıkı iki kez saydığını sanıyor.", "Thinks the interrupt counted one tick twice.", "Kesme hatalı değildir; kayma sırasında gerçekten bir tık daha dönülür.", "The interrupt is not at fault; one more real tick turns during coasting."),
    },
    'm5h4d91-q5': {
      0: d('kesirli-tik-kesme', "Kesirli tık sayısının kesilip 28 çıkacağını sanıyor.", "Thinks the fractional tick count is truncated to 28.", "0,5 eklenince 29,44 olur ve (int) 29 verir; bu en yakına yuvarlama kalıbıdır.", "Adding 0.5 gives 29.44 and (int) gives 29; this is the round-to-nearest pattern."),
      2: d('cm-tik-karisimi', "30 cm'nin 30 tık ettiğini sanıyor.", "Thinks 30 cm equals 30 ticks.", "Bir tık yaklaşık 1,04 cm'dir; 30 cm yaklaşık 29 tık eder.", "One tick is about 1.04 cm; 30 cm is about 29 ticks."),
    },
  }),
  // Hafta 4, ders 2 'kesme-hiz'
  ...tag(4, 'kesme-hiz', {
    'm5h4d92-q1': {},
    'm5h4d92-q2': {},
    'm5h4d92-q3': {
      0: d('ince-ve-hizli', "Hem daha ince hem daha hızlı ölçümün aynı anda elde edildiğini sanıyor.", "Thinks finer and faster measurement come together.", "İnce ve hızlı ölçüm aynı anda elde edilmez; uzun pencere ince ama gecikmeli olur.", "Fine and fast measurement do not come together; a long window is fine but delayed."),
      2: d('kabalasir-hizlanir', "Pencere uzayınca ölçümün kabalaşıp hızlandığını sanıyor.", "Thinks a longer window makes measurement coarser but faster.", "Pencere uzayınca hız adımı küçülür ve ölçüm sakinleşir, ama tepki gecikir.", "A longer window makes the speed step smaller and the reading calmer, but reacts later."),
    },
    'm5h4d92-q4': {
      1: d('dt-bolen-yanlis', "dt hesabında 1000.0'ın yanlış olduğunu sanıyor.", "Thinks 1000.0 in the dt calculation is wrong.", "1000.0 milisaniyeyi saniyeye çevirmek için doğrudur.", "1000.0 is right for converting milliseconds to seconds."),
      2: d('oku-gereksiz', "oku() işlevinin kullanılmaması gerektiğini sanıyor.", "Thinks oku() should not be used.", "oku() tam da kesme güvenliği için vardır; hata okuma ile sıfırlama arasında gelen tıkın silinmesidir.", "oku() is there exactly for interrupt safety; the bug is a tick being wiped between read and reset."),
    },
    'm5h4d92-q5': {
      0: d('isaretsiz-negatif', "İşaretsiz çıkarmanın negatif sonuç vereceğini sanıyor.", "Thinks unsigned subtraction gives a negative result.", "İşaretsiz tür negatif olmaz; 65536'ya göre taşar ve sonuç 5 çıkar.", "An unsigned type cannot be negative; it wraps at 65536 and the result is 5."),
    },
  }),
  // Hafta 4, ders 3 'duz-gitme'
  ...tag(4, 'duz-gitme', {
    'm5h4d93-q1': {},
    'm5h4d93-q2': {},
    'm5h4d93-q3': {
      0: d('constrain-unutma', "PWM'in 255'in üstüne çıkabileceğini sanıyor.", "Thinks PWM can go above 255.", "constrain 260'ı 255'e kırpar; PWM 255'in üstüne çıkamaz.", "constrain clips 260 to 255; PWM cannot exceed 255."),
    },
    'm5h4d93-q4': {
      0: d('constrain-gereksiz', "constrain'in kullanılmaması gerektiğini sanıyor.", "Thinks constrain should not be used.", "constrain gerekli ve doğrudur; sorun yalnız düzeltme işaretidir.", "constrain is needed and right; the only problem is the correction sign."),
      2: d('hata-pwmden', "Hatanın PWM değerlerinden hesaplanması gerektiğini sanıyor.", "Thinks the error should be computed from PWM values.", "Hata zaten sayaçlardan doğru hesaplanıyor.", "The error is already correctly computed from the counters."),
    },
    'm5h4d93-q5': {
      2: d('kp-negatif', "KP'nin negatif olması gerektiğini sanıyor.", "Thinks KP should be negative.", "Negatif KP işareti ters çevirip durumu kötüleştirirdi.", "A negative KP would flip the sign and make things worse."),
      3: d('p-duz-calismaz', "P düzeltmenin düz giderken çalışmadığını sanıyor.", "Thinks P correction does not work while going straight.", "Düzeltme çalışıyor ve sapmayı yaklaşık 20 kat küçültüyor; ama hata önce oluşup sonra azaltılır.", "Correction works and cuts drift about 20 times; but error forms first and is reduced afterward."),
    },
  }),
  // Hafta 4, ders 4 'odometri'
  ...tag(4, 'odometri', {
    'm5h4d94-q1': {},
    'm5h4d94-q2': {},
    'm5h4d94-q3': {
      0: d('cozunurluk-ayni-kalir', "Çözünürlüğü artırsan da belirsizliğin aynı kaldığını sanıyor.", "Thinks the uncertainty stays the same even with higher resolution.", "CHANGE çözünürlüğü iki katına çıkarır ve belirsizliği yaklaşık yarıya indirir.", "CHANGE doubles resolution and roughly halves the uncertainty."),
      2: d('cozunurluk-her-hatayi-siler', "Çözünürlüğü artırmanın her hatayı yok ettiğini sanıyor.", "Thinks higher resolution removes every error.", "Aks aralığı ya da yarıçap yanlışsa sistematik hata kalır.", "If the axle width or radius is wrong, the systematic error stays."),
    },
    'm5h4d94-q4': {},
    'm5h4d94-q5': {
      2: d('pi-tanimsiz', "PI'nin Arduino'da tanımlı olmadığını sanıyor.", "Thinks PI is not defined on Arduino.", "PI Arduino'da tanımlıdır; hata derece ile radyanın karışmasıdır.", "PI is defined on Arduino; the bug is mixing degrees and radians."),
    },
  }),
  // Hafta 4, ders 5 'kare-sekiz'
  ...tag(4, 'kare-sekiz', {
    'm5h4d95-q1': {},
    'm5h4d95-q2': {},
    'm5h4d95-q3': {},
    'm5h4d95-q4': {
      0: d('ileri-cm-sanma', "ileri(0.5) çağrısının 0,5 cm olduğunu sanıyor.", "Thinks ileri(0.5) means 0.5 cm.", "ileri(0.5) metre cinsindendir ve hata değildir.", "ileri(0.5) is in metres and is not the bug."),
      2: d('dongu-uc-kez', "Döngünün 4 yerine 3 kez dönmesi gerektiğini sanıyor.", "Thinks the loop should run 3 times instead of 4.", "Dört köşe için döngü 4 kez dönmelidir; hata göreli dönüş hedefidir.", "Four corners need four passes; the bug is the relative turn target."),
    },
    'm5h4d95-q5': {
      2: d('kare-hep-kapanir', "Karenin her zaman kapandığını sanıyor.", "Thinks the square always closes.", "Sabitler yanlışsa ya da tekerlek kayıyorsa gerçek konum odometriden farklı olabilir; dışarıdan ölçmek gerekir.", "If constants are wrong or wheels slip, the real position can differ from odometry; measure it externally."),
    },
  }),
]
