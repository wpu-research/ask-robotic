import type { ItemTag } from '../../../items'
import { d } from '../../course-tags'
import { moduleTagger } from '../../module-tags'
export const COURSE = 'arduino-temelleri'
const tag = moduleTagger(COURSE)
export const ITEM_TAGS: ItemTag[] = [
  // Hafta 1, ders 1
  ...tag(1, 'mikrodenetleyici', {
    'm3h1d1-q1': { 0: d('mikrodenetleyici-mini-pc', 'Mikrodenetleyicinin da bilgisayar gibi ekranı ve klavyesi olduğunu sanıyor.', 'Thinks a microcontroller has a screen and keyboard like a computer.', 'Mikrodenetleyici tek çipe sığar, ekranı ya da klavyesi yoktur; bacakları vardır.', 'A microcontroller fits on one chip and has no screen or keyboard; it has pins.') },
    'm3h1d1-q2': { 0: d('program-guc-kesilince-silinir', 'Güç kesilince programın silindiğini sanıyor.', 'Thinks the program is erased when power is cut.', 'Program flash belleğe yazılır ve güç kesilince silinmez; güç gelince baştan çalışır.', 'The program is stored in flash memory and is not erased; it restarts when power returns.') },
    'm3h1d1-q3': {},
    'm3h1d1-q4': { 0: d('analog-pin-numarasi-karisikligi', 'A0 ile 0 numaralı pinin aynı pin olduğunu sanıyor.', 'Thinks A0 and pin 0 are the same pin.', 'A0-A5 analog giriş pinleridir, 0-13 ise dijitaldir; numara benzerliği onları aynı yapmaz.', 'A0-A5 are analog input pins while 0-13 are digital; a similar number does not make them the same.') },
    'm3h1d1-q5': {},
  }),
  // Hafta 1, ders 2
  ...tag(1, 'ohm-yasasi', {
    'm3h1d2-q1': {},
    'm3h1d2-q2': {},
    'm3h1d2-q3': { 0: d('direnc-artinca-akim-artar', 'Direnç artınca akımın da arttığını sanıyor.', 'Thinks current rises when resistance rises.', 'I = V / R olduğundan direnç büyüdükçe akım azalır; direnç iki katına çıkınca akım yarıya iner.', 'Since I = V / R, more resistance means less current; doubling R halves the current.') },
    'm3h1d2-q4': { 0: d('led-direncsiz-guvenli', 'LED\'in direnç olmadan da zarar görmeden yandığını sanıyor.', 'Thinks an LED works safely without a resistor.', 'LED akımı kendisi sınırlamaz; seri direnç yoksa akım yükselir ve LED zarar görebilir.', 'An LED does not limit current itself; without a series resistor the current rises and can damage it.') },
    'm3h1d2-q5': { 0: d('lab-yanlis-sanmak', 'Hesapla ölçüm farkı çıkarsa laboratuvarın yanlış olduğunu sanıyor.', 'Thinks a gap between calculation and measurement means the lab is wrong.', 'Hesap idealleştirilmişti; laboratuvar pin ve LED iç dirençlerini de kattığı için akım biraz küçük çıkar.', 'The calculation was idealized; the lab also includes the pin and LED internal resistances, so current is a bit lower.'), 2: d('ohm-yasasi-gecersiz', 'Ohm yasasının gerçek devrelerde geçerli olmadığını sanıyor.', 'Thinks Ohm\'s law does not apply in real circuits.', 'Ohm yasası burada da geçerlidir; fark yalnız hesapta iç dirençlerin yok sayılmasından gelir.', 'Ohm\'s law still holds; the gap comes only from ignoring the internal resistances in the calculation.') },
  }),
  // Hafta 1, ders 3
  ...tag(1, 'blink', {
    'm3h1d3-q1': {},
    'm3h1d3-q2': {},
    'm3h1d3-q3': { 1: d('delay-buyuk-hata', 'Delay değerleri büyükse LED\'in sönük kalacağını sanıyor.', 'Thinks large delay values make the LED dim.', 'Delay yalnız bekleme süresini belirler; parlaklığı değil. Asıl sorun pinin çıkış yapılmamasıdır.', 'Delay only sets the waiting time, not brightness. The real problem is that the pin was never set as output.') },
    'm3h1d3-q4': { 0: d('katot-d13e-baglanir', 'LED\'in katot ucunun da D13\'e bağlanacağını sanıyor.', 'Thinks the LED cathode also connects to D13.', 'Akım D13\'ten anoda girer, katottan çıkıp GND\'ye döner; katot GND\'ye bağlanmazsa devre kapanmaz.', 'Current enters the anode from D13 and leaves the cathode to GND; without GND the circuit is not closed.'), 1: d('katot-5ve-baglanir', 'LED\'in katot ucunun 5V\'a bağlanacağını sanıyor.', 'Thinks the LED cathode connects to 5V.', 'Katot akımın çıkış ucudur ve GND\'ye gider; 5V\'a bağlanırsa devre doğru çalışmaz.', 'The cathode is where current leaves and goes to GND; connecting it to 5V breaks the circuit.') },
    'm3h1d3-q5': {},
  }),
  // Hafta 1, ders 4
  ...tag(1, 'for-ve-diziler', {
    'm3h1d4-q1': { 1: d('indeks-1den-baslar', 'Dizide ilk elemanın indeksinin 1 olduğunu sanıyor.', 'Thinks the first array element has index 1.', 'İndeksler 0\'dan başlar: ledler[0]=13, ledler[1]=12, ledler[2]=11.', 'Indexes start at 0: ledler[0]=13, ledler[1]=12, ledler[2]=11.') },
    'm3h1d4-q2': {},
    'm3h1d4-q3': {},
    'm3h1d4-q4': {},
    'm3h1d4-q5': {},
  }),
  // Hafta 1, ders 5
  ...tag(1, 'trafik-isigi', {
    'm3h1d5-q1': {},
    'm3h1d5-q2': { 1: d('pinmode-eksik-sanmak', 'Kırmızı LED\'in yanık kalmasının pinMode eksikliğinden olduğunu sanıyor.', 'Thinks the red LED staying on is caused by a missing pinMode.', 'Kırmızı bir kez HIGH yapıldıktan sonra LOW yapılmazsa yanık kalır; eksik olan söndürme satırıdır.', 'Once red is set HIGH it stays on until set LOW; the missing piece is the turn-off line.') },
    'm3h1d5-q3': {},
    'm3h1d5-q4': { 2: d('tablo-olmadan-derlenmez', 'Plan tablosu olmadan programın derlenmeyeceğini sanıyor.', 'Thinks the program will not compile without a plan table.', 'Tablo derleme için gerekmez; programın ne yapacağını önceden netleştirip hatayı azaltır.', 'A table is not needed to compile; it makes the plan clear up front and reduces mistakes.') },
    'm3h1d5-q5': {},
  }),
  // Hafta 2, ders 1
  ...tag(2, 'buton-pullup', {
    'm3h2d6-q1': { 0: d('pullup-basili-degil-low', 'INPUT_PULLUP\'ta buton basılı değilken pinin LOW okunduğunu sanıyor.', 'Thinks a pin reads LOW when the button is not pressed with INPUT_PULLUP.', 'İç pull-up pini 5 V\'a çeker; buton açıkken HIGH okunur, LOW ancak buton pini GND\'ye bağlayınca gelir.', 'The internal pull-up holds the pin at 5 V; it reads HIGH when open and LOW only when the button connects it to GND.') },
    'm3h2d6-q2': { 1: d('ters-mantik-karisikligi', 'Buton basılı değilken HIGH okunmasının hangi LED\'i yaktığını karıştırıyor.', 'Mixes up which LED is on when the pin reads HIGH.', 'Basılı değilken d = 1 olur; D13\'e 1 yazılır (yanar), D12\'ye 1 - 1 = 0 yazılır (söner).', 'When not pressed d = 1, so D13 gets 1 (on) and D12 gets 1 - 1 = 0 (off).') },
    'm3h2d6-q3': { 2: d('tersleme-hatali-sanmak', 'Değeri ters çeviren 1 - digitalRead(2) ifadesinin hatalı olduğunu sanıyor.', 'Thinks the 1 - digitalRead(2) expression is the bug.', 'Bu ifade hatalı değildir, yalnızca değeri ters çevirir; sorun INPUT_PULLUP yerine INPUT yazılmasıdır.', 'That expression is fine; it only flips the value. The problem is INPUT written instead of INPUT_PULLUP.') },
    'm3h2d6-q4': {},
    'm3h2d6-q5': { 3: d('yuzen-giris-hep-low', 'Yüzen girişin pini sürekli LOW tuttuğunu sanıyor.', 'Thinks a floating input keeps the pin always LOW.', 'Yüzen girişte pin hiçbir gerilime bağlı değildir ve okuma rastgele değişir; hep LOW olması pinin GND\'ye bağlı olmasıdır.', 'A floating pin is tied to no voltage so reads change randomly; always LOW would mean it is wired to GND.') },
  }),
  // Hafta 2, ders 2
  ...tag(2, 'if-switch-mantik', {
    'm3h2d7-q1': {},
    'm3h2d7-q2': { 0: d('switch-break-gereksiz', 'switch içinde break olmasa da yalnızca eşleşen case\'in çalışacağını sanıyor.', 'Thinks only the matching case runs even without break.', 'case 2\'nin sonunda break yok; kod case 3\'e de akar ve D11 de yanar.', 'case 2 has no break, so execution falls into case 3 and D11 also turns on.') },
    'm3h2d7-q3': { 1: d('digitalread-satiri-hatali', 'Hatanın digitalRead satırında olduğunu sanıyor.', 'Thinks the digitalRead line is the bug.', 'digitalRead satırı doğrudur; hata if içindeki = ile yapılan atamadır, karşılaştırma için == gerekir.', 'The digitalRead line is fine; the bug is = (assignment) inside the if, where == is needed.') },
    'm3h2d7-q4': { 1: d('degil-high-karisikligi', '!(digitalRead(2) == HIGH) ifadesinin "basılı değil" demek olduğunu sanıyor.', 'Thinks !(digitalRead(2) == HIGH) means not pressed.', 'Bu ifade HIGH olmadığını söyler, yani butonun basılı olduğunu; basılı değil için != LOW gerekir.', 'That says the pin is not HIGH, meaning the button is pressed; not pressed needs != LOW.') },
    'm3h2d7-q5': { 1: d('else-if-son-kosul', 'Birden çok koşul doğruysa son doğru koşulun çalıştığını sanıyor.', 'Thinks the last true condition runs when several are true.', 'Zincir ilk doğru koşulda durur; x > 3 ilk sırada olduğu için sonuc = 1 olur.', 'The chain stops at the first true condition; x > 3 comes first so sonuc = 1.') },
  }),
  // Hafta 2, ders 3
  ...tag(2, 'debounce-kenar', {
    'm3h2d8-q1': {},
    'm3h2d8-q2': { 0: d('seviye-ile-sayma', 'Seviyeye bakarak sayarsak basış başına bir kez artacağını sanıyor.', 'Thinks counting by level increments only once per press.', 'Seviye basılı tuttuğun sürece her turda doğru çıkar ve sayaç çok artar; tek artış için düşen kenar gerekir.', 'A level stays true every loop while held and the counter jumps; one increment needs the falling edge.'), 3: d('yukselen-kenar-basis', 'Yükselen kenarın butona basış anı olduğunu sanıyor.', 'Thinks the rising edge is the press moment.', 'INPUT_PULLUP\'ta basış HIGH\'dan LOW\'a geçiştir; yükselen kenar butonun bırakıldığı anı yakalar.', 'With INPUT_PULLUP a press is HIGH to LOW; the rising edge catches the release.') },
    'm3h2d8-q3': { 1: d('ve-yerine-veya', 'Kenar koşulunda && yerine || yazılması gerektiğini sanıyor.', 'Thinks the edge condition should use || instead of &&.', 'Koşul doğrudur; sorun onceki değerinin hiç güncellenmemesidir, döngü sonunda onceki = simdi gerekir.', 'The condition is fine; the problem is that onceki is never updated and needs onceki = simdi at the end.') },
    'm3h2d8-q4': { 0: d('basista-ters-doner', 'LED\'in butona basıldığı anda ters döndüğünü sanıyor.', 'Thinks the LED toggles at the moment of the press.', 'Ters çevirme yalnız simdi == HIGH iken, yani bırakma anında yapılır; basarken LED\'e dokunulmaz.', 'The toggle only runs when simdi == HIGH, at release; pressing does not touch the LED.') },
    'm3h2d8-q5': { 0: d('uzun-delay-sicrama-azaltir', 'Debounce beklemesini uzatmanın sorunsuz olduğunu sanıyor.', 'Thinks a longer debounce delay causes no trouble.', 'Uzun delay sıçramayı azaltmaz, tersine sorun çıkarır: bekleme sırasında kart başka iş yapamaz ve basışlar kaçar.', 'A long delay does not help with bounce; it causes trouble because the board does nothing else and misses presses.') },
  }),
  // Hafta 2, ders 4
  ...tag(2, 'serial-monitor', {
    'm3h2d9-q1': { 1: d('print-satiri-bitirir', 'Serial.print\'in de satırı bitirdiğini sanıyor.', 'Thinks Serial.print also ends the line.', 'print satırı bitirmez; yalnız println satırı kapatır, bu yüzden ABC aynı satırda çıkar.', 'print does not end the line; only println does, so ABC appears on one line.') },
    'm3h2d9-q2': {},
    'm3h2d9-q3': { 0: d('read-satiri-hatali', 'Serial.read() satırının hatalı olduğunu sanıyor.', 'Thinks the Serial.read() line is the bug.', 'read() tek karakter alır ve doğrudur; sorun \'A\' ile \'a\' karşılaştırmasıdır, büyük küçük harf farklıdır.', 'read() takes one character and is fine; the issue is comparing \'A\' with \'a\', since case matters.') },
    'm3h2d9-q4': { 0: d('available-sifir-port-kapali', 'available() değeri 0 ise seri portun kapalı olduğunu sanıyor.', 'Thinks available() = 0 means the serial port is closed.', 'available() okunmayı bekleyen bayt sayısını verir; 0 yalnız şu an okunacak veri olmadığını söyler.', 'available() gives the number of waiting bytes; 0 only means nothing is waiting right now.') },
    'm3h2d9-q5': { 1: d('baud-uyumsuzlugu-karta-zarar', 'Baud hızı uyuşmazsa karta zarar geleceğini sanıyor.', 'Thinks a baud rate mismatch damages the board.', 'Yanlış hız karta zarar vermez; yalnızca anlamsız karakterler görünür ve hızı eşitleyince düzelir.', 'A wrong rate does not harm the board; you only see garbage characters and matching the speed fixes it.') },
  }),
  // Hafta 2, ders 5
  ...tag(2, 'kapi-zili', {
    'm3h2d10-q1': { 0: d('yerel-degisken-deger-korur', 'loop() içindeki değişkenin turlar arasında değerini koruyacağını sanıyor.', 'Thinks a variable inside loop() keeps its value between loops.', 'sayac loop() içinde tanımlı olduğu için her turda 0\'dan başlar; korunması için loop() dışında tanımlanmalı.', 'sayac is declared inside loop() so it restarts from 0 each time; it must be declared outside to persist.') },
    'm3h2d10-q2': {},
    'm3h2d10-q3': { 0: d('bool-satiri-hatali', 'Hatanın bool sessiz satırında olduğunu sanıyor.', 'Thinks the bool sessiz line is the bug.', 'INPUT_PULLUP ile basılı = LOW olduğundan bool satırı doğrudur; hata if (sessiz) olmasıdır, if (!sessiz) gerekir.', 'With INPUT_PULLUP pressed = LOW, so the bool line is right; the bug is if (sessiz) where if (!sessiz) is needed.') },
    'm3h2d10-q4': { 0: d('basili-tutunca-surekli-sayar', 'Butonu basılı tutunca sayacın her turda artacağını sanıyor.', 'Thinks holding the button increments the counter every loop.', 'Sayaç yalnız düşen kenarda artar; basılı tutmak yeni kenar oluşturmaz.', 'The counter only increases on the falling edge; holding does not create a new edge.') },
    'm3h2d10-q5': {},
  }),
  // Hafta 3, ders 1
  ...tag(3, 'analogread-adc', {
    'm3h3d11-q1': {},
    'm3h3d11-q2': {},
    'm3h3d11-q3': { 0: d('tam-sayi-bolme-ondalik', 'ham * 5 / 1024 işleminin ondalık sonuç vereceğini sanıyor.', 'Thinks ham * 5 / 1024 gives a decimal result.', 'İki tam sayının bölmesi tam sayı verir (3500 / 1024 = 3); float değişkene atamak bunu değiştirmez, 5.0 yazılmalı.', 'Dividing two integers gives an integer (3500 / 1024 = 3); storing in a float does not change it, so write 5.0.') },
    'm3h3d11-q4': { 0: d('analog-0-255-karisikligi', 'analogRead ve analogWrite değer aralıklarının aynı olduğunu sanıyor.', 'Thinks analogRead and analogWrite use the same value range.', 'analogRead 0-1023 verir ama analogWrite 0-255 ister; ham / 4 ya da map gerekir.', 'analogRead gives 0-1023 but analogWrite wants 0-255; ham / 4 or map is needed.') },
    'm3h3d11-q5': { 1: d('orta-deger-256', 'Kaydırıcı ortadayken okumanın 256 olduğunu sanıyor.', 'Thinks the middle position reads 256.', 'Orta konumda yaklaşık 2,5 V vardır ve bu 0-1023 aralığının ortası olan 512\'ye karşılık gelir; 256 yaklaşık 1,25 V\'tur.', 'In the middle it is about 2.5 V, which is 512, the middle of 0-1023; 256 is about 1.25 V.') },
  }),
  // Hafta 3, ders 2
  ...tag(3, 'gerilim-bolucu-ldr', {
    'm3h3d12-q1': {},
    'm3h3d12-q2': {},
    'm3h3d12-q3': { 0: d('isik-artinca-ham-azalir', 'Ortam aydınlanınca A1 değerinin azaldığını sanıyor.', 'Thinks the A1 value drops when the room gets brighter.', 'Işık artınca LDR direnci düşer, alt dirençteki pay büyür ve ham değer artar; LDR\'yi yer değiştirirsen yön tersine döner.', 'More light lowers LDR resistance, the bottom resistor gets a bigger share and the raw value rises; swapping them reverses it.') },
    'm3h3d12-q4': { 3: d('histerezis-tek-esik', 'Histerezisli kodda 300 değerinin her zaman aynı sonucu vereceğini sanıyor.', 'Thinks 300 always gives the same result in a hysteresis program.', 'Arada kalan değerde LED önceki durumunu korur; aynı 300 iki kez farklı sonuç verebilir, histerezis budur.', 'In the in-between band the LED keeps its previous state; the same 300 can give different results, which is hysteresis.') },
    'm3h3d12-q5': { 2: d('sifira-bolme-onlemi-gereksiz', 'if (ham > 0) koşulunun gereksiz olduğunu sanıyor.', 'Thinks the if (ham > 0) check is unnecessary.', 'Bu koşul sıfıra bölmeyi önlediği için doğrudur; asıl hata 10000 * (1024 - ham) çarpımının int\'e sığmamasıdır.', 'That check prevents division by zero and is correct; the real bug is 10000 * (1024 - ham) overflowing an int.') },
  }),
  // Hafta 3, ders 3
  ...tag(3, 'ntc-sicaklik', {
    'm3h3d13-q1': {},
    'm3h3d13-q2': {},
    'm3h3d13-q3': { 0: d('ntc-isinca-buyur', 'NTC ısınınca direncinin büyüdüğünü sanıyor.', 'Thinks NTC resistance grows when it warms.', 'NTC\'nin direnci sıcaklıkla azalır; alt direnç küçülünce Vout düşer ve ham değer azalır.', 'NTC resistance falls with temperature; a smaller bottom resistor lowers Vout and the raw value.') },
    'm3h3d13-q4': { 0: d('kelvin-celsius-unutmak', 'Beta formülünün sonucunun doğrudan Celsius olduğunu sanıyor.', 'Thinks the Beta formula result is directly in Celsius.', 'Formül Kelvin verir; 273,15 çıkarılınca 25,0 °C yazılır.', 'The formula gives Kelvin; after subtracting 273.15 it prints 25.0 C.') },
    'm3h3d13-q5': { 1: d('direnc-satiri-hatali', 'Direnç hesabı satırının hatalı olduğunu sanıyor.', 'Thinks the resistance line is the bug.', 'Direnç satırı doğrudur (10000.0 ondalıklıdır); hata doğal logaritma yerine log10 kullanılmasıdır.', 'The resistance line is fine (10000.0 is a float); the bug is using log10 instead of the natural log.') },
  }),
  // Hafta 3, ders 4
  ...tag(3, 'map-kalibrasyon', {
    'm3h3d14-q1': {},
    'm3h3d14-q2': { 0: d('map-sinirlar', 'map sonucunun otomatik olarak çıkış aralığıyla sınırlandığını sanıyor.', 'Thinks map automatically limits its result to the output range.', 'map sonucu sınırlamaz (116 çıkar); aralık için constrain gerekir.', 'map does not limit its result (116 comes out); constrain is needed for that.'), 1: d('map-yuvarlar', 'map\'in sonucu yuvarladığını sanıyor.', 'Thinks map rounds its result.', 'map tam sayı hesabı yapar ve kesirli kısmı keser, yuvarlamaz; 116,67 yerine 116 olur.', 'map does integer math and truncates, it does not round; 116.67 becomes 116.') },
    'm3h3d14-q3': { 1: d('dongu-satiri-hatali', 'Kalibrasyonun hatasının for döngüsünde olduğunu sanıyor.', 'Thinks the calibration bug is in the for loop.', 'Döngü, okuma ve bekleme doğrudur; hata enAz = 0 ve enCok = 1023 ile başlamaktır, ters olmalı.', 'The loop, read and delay are fine; the bug is starting with enAz = 0 and enCok = 1023, which should be swapped.') },
    'm3h3d14-q4': {},
    'm3h3d14-q5': { 2: d('ortalama-hizi-etkilemez', 'Ortalama almanın hıza bir bedeli olmadığını sanıyor.', 'Thinks averaging costs no speed.', 'Ortalama gürültüyü azaltır ama 16 ölçüm 16 kez bekleme demektir; okuma biraz uzar.', 'Averaging reduces noise but 16 readings mean 16 waits, so reading takes longer.') },
  }),
  // Hafta 3, ders 5
  ...tag(3, 'gece-lambasi', {
    'm3h3d15-q1': {},
    'm3h3d15-q2': { 0: d('okuma-satiri-hatali', 'analogRead satırının hatalı olduğunu sanıyor.', 'Thinks the analogRead line is the bug.', 'Okuma satırı doğrudur; karanlıkta parlak istendiği için map çıkış aralığı ters yazılmalı (255, 0).', 'The read line is fine; since we want bright in the dark, the map output range must be reversed (255, 0).') },
    'm3h3d15-q3': { 1: d('guvenlik-kosulu-ezmez', 'Güvenlik koşulunun önceden hesaplanan parlaklığı değiştirmediğini sanıyor.', 'Thinks the safety check does not override the computed brightness.', 'Sıcaklık sınırı aşılınca parlaklik = 0 yapılır ve 120 ezilir; lamba söner, uyarı yanar.', 'When the limit is exceeded parlaklik = 0 overrides the 120; the lamp goes off and the warning lights.') },
    'm3h3d15-q4': {},
    'm3h3d15-q5': { 0: d('sifir-tavan-tam-parlak', 'Üst sınır 0 olsa da lambanın yanacağını sanıyor.', 'Thinks the lamp still lights when the upper limit is 0.', 'map çıkışı 0\'dan 0\'a gider, parlaklık 0 olur; potansiyometre lambanın üst sınırını belirler.', 'map goes from 0 to 0 so brightness is 0; the potentiometer sets the lamp\'s upper limit.') },
  }),
  // Hafta 4, ders 1
  ...tag(4, 'pwm-analogwrite', {
    'm3h4d1-q1': { 0: d('pwm-sabit-gerilim', 'analogWrite\'ın pinde sabit bir ara gerilim ürettiğini sanıyor.', 'Thinks analogWrite produces a steady in-between voltage on the pin.', 'Pin çok hızlı açılıp kapanır; doluluk yaklaşık %50 olur ve göz ortalamayı görür.', 'The pin switches on and off very fast; the duty is about 50% and the eye sees the average.'), 2: d('pwm-akim-boler', 'analogWrite\'ın akımı yarıya böldüğünü sanıyor.', 'Thinks analogWrite splits the current in half.', 'Akım bölünmez; pin hızla açılıp kapanır ve ortalama parlaklık değişir.', 'Current is not split; the pin switches quickly and the average brightness changes.') },
    'm3h4d1-q2': {},
    'm3h4d1-q3': { 0: d('analogwrite-uclar-pwm', 'analogWrite(9, 0) ve 255\'in de ara parlaklık verdiğini sanıyor.', 'Thinks analogWrite(9, 0) and 255 give in-between brightness.', '0 pini sürekli LOW, 255 sürekli HIGH yapar; bu uçlarda PWM dalgası olmaz.', '0 holds the pin LOW and 255 holds it HIGH; there is no PWM wave at the extremes.') },
    'm3h4d1-q4': { 0: d('analog-0-255-karisikligi', 'analogRead ve analogWrite değer aralıklarının aynı olduğunu sanıyor.', 'Thinks analogRead and analogWrite use the same value range.', 'analogRead 0-1023, analogWrite 0-255 bekler; önce map ile çevirmek gerekir. A0 yazımı zaten doğrudur.', 'analogRead gives 0-1023 and analogWrite wants 0-255; convert with map first. A0 is already correct.') },
    'm3h4d1-q5': {},
  }),
  // Hafta 4, ders 2
  ...tag(4, 'rgb-led', {
    'm3h4d2-q1': { 0: d('ortak-katot-5v', 'Ortak katotlu LED\'in COM ucunun 5V\'a bağlandığını sanıyor.', 'Thinks the COM pin of a common cathode LED goes to 5V.', 'Ortak katotta COM GND\'ye gider; 5V\'a bağlamak ortak anotlu LED içindir.', 'For common cathode COM goes to GND; 5V is for a common anode LED.') },
    'm3h4d2-q2': { 0: d('sari-yesil-mavi', 'Yeşil ile maviyi karıştırınca sarı çıktığını sanıyor.', 'Thinks green plus blue makes yellow.', 'Işıkta renkler toplanır: yeşil + mavi camgöbeği, sarı ise kırmızı + yeşildir.', 'Light colors add: green + blue is cyan, while yellow is red + green.') },
    'm3h4d2-q3': {},
    'm3h4d2-q4': { 0: d('pinmode-olmadan-analogwrite', 'analogWrite için pinMode yazılması gerektiğini sanıyor.', 'Thinks analogWrite needs pinMode first.', 'analogWrite pini kendisi çıkış yapar; asıl hata i <= 3 ile dizinin dışına taşılmasıdır.', 'analogWrite sets the pin as output itself; the real bug is i <= 3 reading past the array.') },
    'm3h4d2-q5': {},
  }),
  // Hafta 4, ders 3
  ...tag(4, 'buzzer-tone', {
    'm3h4d3-q1': {},
    'm3h4d3-q2': {},
    'm3h4d3-q3': { 0: d('tone-bekler', 'tone() komutunun notanın bitmesini beklediğini sanıyor.', 'Thinks tone() waits for the note to finish.', 'tone beklemez; üç komut hemen çalışır ve her yeni tone öncekinin yerine geçer, yalnız son nota duyulur.', 'tone does not wait; the three calls run at once and each replaces the last, so only the final note is heard.'), 1: d('tek-pin-akor', 'Tek pinden akor çalınabileceğini sanıyor.', 'Thinks a single pin can play a chord.', 'Tek pin tek frekans üretir; akor mümkün değildir.', 'One pin makes one frequency; a chord is not possible.') },
    'm3h4d3-q4': { 0: d('tone-sure-almaz', 'tone()\'un süre parametresi almadığını sanıyor.', 'Thinks tone() takes no duration parameter.', 'tone üçüncü parametre olarak süre alır; sorun D11 PWM\'inin tone ile aynı zamanlayıcıyı kullanmasıdır.', 'tone takes a duration as its third parameter; the problem is D11 PWM sharing a timer with tone.'), 3: d('tone-delay-kullanilamaz', 'tone çalarken delay kullanılamayacağını sanıyor.', 'Thinks delay cannot be used while tone plays.', 'delay burada notanın bitmesini beklemek için gereklidir; sorun D11\'deki PWM çakışmasıdır.', 'delay is needed here to wait for the note to end; the problem is the PWM clash on D11.') },
    'm3h4d3-q5': { 0: d('dizi-0dan-baslar-hata', 'Dizinin 0\'dan başlamasının hata olduğunu sanıyor.', 'Thinks an array starting at 0 is a bug.', 'Dizinin 0\'dan başlaması normaldir; aktif buzzer frekansı değiştiremediği için hep aynı ses çıkar.', 'Starting at 0 is normal; an active buzzer cannot change frequency, so the sound stays the same.'), 2: d('delay-perde-degistirir', 'delay süresinin ses perdesini değiştirdiğini sanıyor.', 'Thinks the delay time changes the pitch.', 'delay perdeyi değil süreyi belirler; perde frekansa bağlıdır.', 'delay sets duration, not pitch; pitch depends on frequency.') },
  }),
  // Hafta 4, ders 4
  ...tag(4, 'fonksiyonlar', {
    'm3h4d4-q1': { 1: d('global-degisken-sifirlanir', 'Fonksiyon çağrıları arasında global değişkenin sıfırlandığını sanıyor.', 'Thinks a global variable resets between function calls.', 'Global sayac değerini korur ve her çağrıda 2 artar: 2, 4, 6.', 'The global sayac keeps its value and grows by 2 each call: 2, 4, 6.') },
    'm3h4d4-q2': {},
    'm3h4d4-q3': { 0: d('carpma-hatali-sanmak', 'Hatanın x * 2 çarpımında olduğunu sanıyor.', 'Thinks the bug is the x * 2 multiplication.', 'Çarpma doğrudur; fonksiyon sonucu return ile geri vermediği için 42 gelmez.', 'The multiplication is right; the function never returns the result, so 42 never comes back.') },
    'm3h4d4-q4': { 0: d('fonksiyon-hizlandirir', 'Fonksiyon kullanmanın programı kesinlikle hızlandırdığını sanıyor.', 'Thinks using a function always makes the program faster.', 'Fonksiyonun yararı tekrarı azaltıp düzen sağlamaktır; hız kazancı beklenen bir sonuç değildir.', 'A function helps reduce repetition and keep order; speed is not the expected benefit.'), 2: d('fonksiyon-ici-global', 'Fonksiyon içindeki değişkenlerin otomatik global olduğunu sanıyor.', 'Thinks variables inside a function are automatically global.', 'Fonksiyon içindeki değişkenler yereldir; dışarıdan görünmez.', 'Variables inside a function are local and not visible outside.') },
    'm3h4d4-q5': { 0: d('parametre-orijinali-degistirir', 'Fonksiyona verilen parametrenin orijinal değişkeni değiştirdiğini sanıyor.', 'Thinks a parameter changes the original variable.', 'Fonksiyona n\'nin kopyası verilir; x değişir ama n değişmez, sonuçta 4 yazılır.', 'The function gets a copy of n; x changes but n does not, so 4 prints.') },
  }),
  // Hafta 4, ders 5
  ...tag(4, 'muzik-kutusu', {
    'm3h4d5-q1': {},
    'm3h4d5-q2': { 0: d('mavi-led-parlaklik-desteklemez', 'Mavi LED\'in parlaklık ayarını desteklemediğini sanıyor.', 'Thinks the blue LED does not support brightness control.', 'Mavi kanal D11\'dedir ve tone çalarken D11\'deki PWM aynı zamanlayıcı yüzünden bozulur.', 'The blue channel is on D11 and its PWM breaks while tone plays because they share a timer.') },
    'm3h4d5-q3': { 3: d('switch-for-yerine', 'Bu işte switch yerine for gerektiğini sanıyor.', 'Thinks a for loop is needed instead of switch.', 'switch bu iş için uygundur; sorun case 262\'de break olmaması ve akışın sonraki case\'e düşmesidir.', 'switch suits this job; the problem is the missing break in case 262 so it falls into the next case.') },
    'm3h4d5-q4': { 1: d('ust-sinir-asilir', 'Parlaklığın üst sınırı aşıp 260 olabileceğini sanıyor.', 'Thinks brightness can go past the cap to 260.', 'Üst sınır 255\'e eşitlenir ve yön -5 olur; 260 olamaz.', 'The cap sets it to 255 and the direction becomes -5; 260 cannot happen.') },
    'm3h4d5-q5': { 1: d('tone-butonu-kapatir', 'tone komutunun butonu devre dışı bıraktığını sanıyor.', 'Thinks tone disables the button.', 'tone butonu etkilemez; melodi sırasında delay çalıştığı için program butonu okuyan satıra gelemez.', 'tone does not affect the button; during the melody delay runs so the program cannot reach the button line.') },
  }),
]
