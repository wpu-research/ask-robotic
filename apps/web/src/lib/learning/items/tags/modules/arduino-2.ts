import type { ItemTag } from '../../../items'
import { d } from '../../course-tags'
import { moduleTagger } from '../../module-tags'
export const COURSE = 'arduino-temelleri'
const tag = moduleTagger(COURSE)
export const ITEM_TAGS: ItemTag[] = [
  // Hafta 5
  ...tag(5, 'servo-aci', {
    'm3h5d21-q1': { 0: d('vcc-aci-belirler', 'Gerilim arttıkça servo açısının arttığını sanıyor.', 'Thinks a higher supply voltage gives a bigger servo angle.', 'VCC ve GND yalnız güç taşır; açıyı SIG teline gelen darbenin genişliği belirler.', 'VCC and GND only carry power; the pulse width on SIG sets the angle.') },
    'm3h5d21-q2': {},
    'm3h5d21-q3': {
      0: d('map-orta-nokta', 'Okumanın 768 olmasını yarım ölçek sanıp 90 dereceyi seçiyor.', 'Mistakes 768 for the halfway point and picks 90 degrees.', '90 derece ancak okuma 512 civarındayken olur; 768 × 180 / 1023 ≈ 135.', '90 degrees needs a reading near 512; 768 × 180 / 1023 is about 135.'),
      3: d('okuma-dogrudan-aci', 'Okuma değerinin doğrudan açı olduğunu sanıyor.', 'Thinks the reading itself is the angle.', 'map okumayı 0-180 aralığına çevirir ve servo 180 dereceden öteye gidemez.', 'map converts the reading to 0-180 and a servo cannot go beyond 180 degrees.'),
    },
    'm3h5d21-q4': {},
    'm3h5d21-q5': {},
  }),
  ...tag(5, 'transistor-dc-motor', {
    'm3h5d22-q1': {
      2: d('transistor-hizlandirir', 'Transistörün motoru daha hızlı döndürdüğünü sanıyor.', 'Thinks a transistor makes the motor spin faster.', 'Transistör hız için değil, akım kapasitesi için kullanılır: küçük baz akımıyla büyük akımı geçirir.', 'A transistor is used for current capacity, not speed: a small base current switches a large one.'),
      3: d('transistor-yon-degistirir', 'Transistörün motorun yönünü değiştirdiğini sanıyor.', 'Thinks a transistor changes the motor direction.', 'Transistör yön için değil, akım kapasitesi için kullanılır.', 'A transistor is used for current capacity, not direction.'),
    },
    'm3h5d22-q2': {},
    'm3h5d22-q3': { 1: d('yarim-okuma-yuzde-elli', 'Okuma 600 olunca doluluğun %50 olduğunu sanıyor.', 'Thinks a reading of 600 gives 50 percent duty.', '%50 okuma 512 civarındayken olur; 600 / 4 = 150 ve 150 / 255 ≈ %59.', '50 percent happens near a reading of 512; 600 / 4 = 150 and 150 / 255 is about 59 percent.') },
    'm3h5d22-q4': {},
    'm3h5d22-q5': { 1: d('diyot-gnd-ye', 'Flyback diyotun çizgili ucunu GND\'ye bağlamak gerektiğini sanıyor.', 'Thinks the flyback diode stripe goes to GND.', 'Diyot normalde ters yönde olmalıdır: K ucu motorun artı tarafına (5V) gider.', 'The diode must normally be reverse-biased: the K end goes to the motor\'s positive side (5V).') },
  }),
  ...tag(5, 'l293d-yon-hiz', {
    'm3h5d23-q1': {},
    'm3h5d23-q2': {},
    'm3h5d23-q3': {
      0: d('in-yonu-karistirma', 'IN1 LOW, IN2 HIGH durumunun ileri yön olduğunu sanıyor.', 'Thinks IN1 LOW, IN2 HIGH means forward.', 'IN1 = LOW ve IN2 = HIGH geri yönüdür; ileri için IN1 HIGH, IN2 LOW olmalıdır.', 'IN1 LOW with IN2 HIGH is reverse; forward needs IN1 HIGH and IN2 LOW.'),
      3: d('en-hizi-yok-sayma', 'analogWrite(EN, 200) yazılsa da motorun tam hızla döndüğünü sanıyor.', 'Thinks the motor runs at full speed even with analogWrite(EN, 200).', 'EN\'e 200 / 255 ≈ %78 doluluk verildiği için tam hız değil, yaklaşık %78 güç olur.', 'With 200 / 255 about 78 percent duty on EN, it is not full speed.'),
    },
    'm3h5d23-q4': {},
    'm3h5d23-q5': { 0: d('vcc1-vcc2-karisikligi', 'Motor kaynağını çipin mantık gücü olan VCC1\'e bağlayacağını sanıyor.', 'Thinks motor power goes to VCC1, the chip logic supply.', 'Motor gücü VCC2\'den gelir; VCC1 çipin 5 V mantık gücüdür ve 9 V verilirse zarar görebilir.', 'Motor power comes from VCC2; VCC1 is the 5 V logic supply and 9 V could damage it.') },
  }),
  ...tag(5, 'role-guvenlik', {
    'm3h5d24-q1': {},
    'm3h5d24-q2': { 0: d('histerezis-yok-sanma', 'Değer iki eşiğin arasına girince röle durumunun da değiştiğini sanıyor.', 'Thinks the relay changes state as soon as the value is between the two thresholds.', '550 iki eşiğin arasındadır; durum korunur ve röle çekili kalır. Bu histerezisin görevidir.', '550 is between the thresholds; the state is kept and the relay stays on. That is what hysteresis does.') },
    'm3h5d24-q3': {},
    'm3h5d24-q4': { 1: d('no-nc-karisikligi', 'Röle çekilince NO ucunun COM\'dan ayrıldığını sanıyor.', 'Thinks NO disconnects from COM when the relay pulls in.', 'NO normalde açıktır; röle çekince COM\'a bağlanır ve yük çalışır.', 'NO is normally open; when the relay pulls in it connects to COM and the load runs.') },
    'm3h5d24-q5': {},
  }),
  ...tag(5, 'fan-servo-projesi', {
    'm3h5d25-q1': { 2: d('ntc-ters-calisir', 'İki eşiğin NTC direncinin ters çalışmasından kaynaklandığını sanıyor.', 'Thinks two thresholds exist because the NTC works in reverse.', 'İki eşik titreme içindir; hız, direnç ya da seri çıktı ile ilgisi yoktur.', 'Two thresholds prevent chattering; they have nothing to do with speed, resistance or serial output.') },
    'm3h5d25-q2': { 0: d('tek-esik-sanma', 'Sıcaklık 28-30 arasına inince fanın hemen kapandığını sanıyor.', 'Thinks the fan turns off as soon as the temperature drops between 28 and 30.', '29 °C, 28-30 arasındadır; durum korunur ve fan açık kalır. 27,5 < 28 olunca kapanır.', '29 °C is between 28 and 30; the state is kept and the fan stays on. It turns off below 28.') },
    'm3h5d25-q3': {},
    'm3h5d25-q4': {},
    'm3h5d25-q5': {},
  }),
  // Hafta 6
  ...tag(6, 'delay-tuzagi', {
    'm3h6d26-q1': {
      0: d('delay-sadece-led', 'delay\'in yalnızca LED\'i beklettiğini, diğer satırların çalıştığını sanıyor.', 'Thinks delay only holds the LED while other lines keep running.', 'delay bloklayan bir komuttur: süre dolana kadar işlemci sonraki satıra geçmez.', 'delay is blocking: the processor does not move to the next line until the time is up.'),
      1: d('delay-giris-okur', 'delay sırasında giriş pinlerinin okunmaya devam ettiğini sanıyor.', 'Thinks inputs are still read during a delay.', 'delay sırasında butona da bakılmaz.', 'During a delay the button is not checked either.'),
    },
    'm3h6d26-q2': {},
    'm3h6d26-q3': { 1: d('kacan-basis-sayilir', 'Bakış anından önce biten basışın da sayıldığını sanıyor.', 'Thinks a press that ended before the check is still counted.', '100-200 ms\'deki basış bakıştan önce bitmiştir, kaçar; yalnız 600. ms\'deki okuma sayılır.', 'The press at 100-200 ms ended before the check and is missed; only the reading at 600 ms counts.') },
    'm3h6d26-q4': { 1: d('pullup-low-karisikligi', 'Butonun LOW ile karşılaştırılmasının hatalı olduğunu sanıyor.', 'Thinks comparing the button with LOW is the mistake.', 'Pull-up ve LOW karşılaştırması basılı = LOW kuralına uygundur; sorun delay(3000)\'dir.', 'Pull-up with a LOW check follows the pressed = LOW rule; the problem is delay(3000).') },
    'm3h6d26-q5': {},
  }),
  ...tag(6, 'millis-bloklamayan', {
    'm3h6d27-q1': {
      0: d('millis-gercek-saat', 'millis()\'in gerçek saat ve dakikayı verdiğini sanıyor.', 'Thinks millis() returns the real time of day.', 'millis() açılıştan itibaren geçen milisaniyedir, gerçek saati bilmez.', 'millis() is the time since power-up and does not know the real clock time.'),
      1: d('millis-tur-sayaci', 'millis()\'in loop()\'un kaç kez döndüğünü verdiğini sanıyor.', 'Thinks millis() counts how many times loop() ran.', 'millis() tur sayısıyla değil, açılıştan itibaren geçen süreyle ilgilidir.', 'millis() measures time since power-up, not loop count.'),
    },
    'm3h6d27-q2': {},
    'm3h6d27-q3': {},
    'm3h6d27-q4': { 1: d('unsigned-eksi-sanma', 'Taşmadan sonra çıkarmanın eksi bir sayı verdiğini sanıyor.', 'Thinks subtraction after rollover gives a negative number.', 'İşaretsiz çıkarma bu farkı doğru verir; unsigned long eksi tutmaz.', 'Unsigned subtraction gives the right difference; unsigned long cannot hold negatives.') },
    'm3h6d27-q5': {},
  }),
  ...tag(6, 'durum-makinesi', {
    'm3h6d28-q1': {
      2: d('durum-sure-karisikligi', 'Durum değişkeninin geçen süreyi tuttuğunu sanıyor.', 'Thinks the state variable holds elapsed time.', 'Durum değişkeni o anki hâli tutar; geçen süre ayrı bir değişkendedir (durumBasi).', 'The state variable holds the current state; elapsed time is kept separately (durumBasi).'),
      3: d('durum-sayac-karisikligi', 'Durum değişkeninin buton basış sayısını tuttuğunu sanıyor.', 'Thinks the state variable counts button presses.', 'Basış sayısı başka bir sayaçta tutulur; durum değişkeni hangi hâlde olunduğunu söyler.', 'Presses are counted in another counter; the state variable says which state you are in.'),
    },
    'm3h6d28-q2': { 3: d('mod-uc-olur', 'Mod değerinin 3\'e ulaşabileceğini sanıyor.', 'Thinks the mode value can reach 3.', '% 3 işlemi sonucu hiçbir zaman 3 yapmaz; 3\'e ulaşınca 0\'a döner.', '% 3 never gives 3; it wraps back to 0.') },
    'm3h6d28-q3': {},
    'm3h6d28-q4': {},
    'm3h6d28-q5': {},
  }),
  ...tag(6, 'kesme-timer', {
    'm3h6d29-q1': { 1: d('her-pin-kesme', 'Uno\'da tüm dijital pinlerin dış kesme alabildiğini sanıyor.', 'Thinks every digital pin on the Uno can take an external interrupt.', 'Uno\'da dış kesme yalnızca INT0 (D2) ve INT1 (D3) pinlerindedir.', 'On the Uno external interrupts exist only on INT0 (D2) and INT1 (D3).') },
    'm3h6d29-q2': {},
    'm3h6d29-q3': { 1: d('isr-volatile-sanma', 'volatile\'ın kesme fonksiyonuna yazıldığını sanıyor.', 'Thinks volatile goes on the interrupt function.', 'say() bir ISR\'dir; volatile değişkenler için yazılır.', 'say() is an ISR; volatile is written for variables.') },
    'm3h6d29-q4': { 1: d('change-falling-karisikligi', 'CHANGE modunun yalnız basışta kesme ürettiğini sanıyor.', 'Thinks CHANGE only interrupts on the press.', 'CHANGE hem basış hem bırakış için kesme üretir; iki kesme sayacı 2 yapar.', 'CHANGE interrupts on both press and release; two interrupts make the counter 2.') },
    'm3h6d29-q5': { 2: d('isr-degisken-yasak', 'ISR içinde hiçbir değişken kullanılamayacağını sanıyor.', 'Thinks no variables can be used inside an ISR.', 'Değişkenler ISR\'de kullanılabilir (volatile olmaları gerekir); sorun ISR\'nin kısa olması gerektiğidir.', 'Variables can be used in an ISR (they must be volatile); the issue is that an ISR must be short.') },
  }),
  ...tag(6, 'coklu-gorev-paneli', {
    'm3h6d30-q1': {
      0: d('kesme-degisken-yazamaz', 'Kesmelerin değişken yazamadığını sanıyor.', 'Thinks interrupts cannot write variables.', 'Kesmeler değişken yazabilir (volatile olmaları gerekir); ISR kısa tutulur.', 'Interrupts can write variables (they must be volatile); the ISR is just kept short.'),
      3: d('kesme-buton-okuyamaz', 'Butonun yalnızca loop() içinde okunabildiğini sanıyor.', 'Thinks a button can only be read inside loop().', 'Buton kesmeyle de okunabilir; asıl iş uzun olduğu için loop()\'a bırakılır.', 'A button can also be read by an interrupt; the real work is left to loop() because it is long.'),
    },
    'm3h6d30-q2': {},
    'm3h6d30-q3': {},
    'm3h6d30-q4': {},
    'm3h6d30-q5': { 2: d('kart-otomatik-kapatir', 'Bağlantı kopunca kartın çıkışı kendiliğinden kapattığını sanıyor.', 'Thinks the board shuts the output by itself when the link drops.', 'Kart bağlantı kopunca kendiliğinden bir şey yapmaz; kapatma mantığını sen yazarsın.', 'The board does nothing by itself when the link drops; you write the shut-off logic.') },
  }),
  // Hafta 7
  ...tag(7, 'yedi-segment-74hc595', {
    'm3h7d31-q1': {},
    'm3h7d31-q2': {
      0: d('ser-rclk-karisikligi', 'Mandal (RCLK) ucunun veri bitlerini taşıdığını sanıyor.', 'Thinks the latch (RCLK) pin carries the data bits.', 'Bitleri SER teli taşır; RCLK baytı çıkışlara topluca aktarır.', 'The SER wire carries the bits; RCLK transfers the byte to the outputs all at once.'),
      1: d('srclk-rclk-karisikligi', 'Mandal ucunun her biti kaydıran saat darbesi olduğunu sanıyor.', 'Thinks the latch pin is the clock that shifts each bit.', 'Her biti kaydıran SRCLK saat pinidir; RCLK sekiz bit girince çıkışları günceller.', 'SRCLK is the clock that shifts each bit; RCLK updates the outputs after eight bits.'),
    },
    'm3h7d31-q3': { 0: d('bit-sirasi-ters', 'MSBFIRST ile bit 0\'ın QH tarafına gittiğini sanıyor.', 'Thinks MSBFIRST sends bit 0 toward QH.', 'MSBFIRST ile bit 0 en son gider ve QA\'ya yerleşir; QF ve QH, LSBFIRST için olurdu.', 'With MSBFIRST bit 0 goes last and lands on QA; QF and QH would be for LSBFIRST.') },
    'm3h7d31-q4': {},
    'm3h7d31-q5': { 0: d('bit-sirasi-hatasi', 'Ekranın değişmemesinin nedeninin bit sırası olduğunu sanıyor.', 'Thinks the display not changing is a bit-order problem.', 'MSBFIRST yanlış olsaydı ekran değişir ama desen ters görünürdü.', 'A wrong MSBFIRST would change the display but show a reversed pattern.') },
  }),
  ...tag(7, 'lcd-16x2', {
    'm3h7d32-q1': { 0: d('ilk-parametre-e', 'LiquidCrystal\'ın ilk sayısının E ucu olduğunu sanıyor.', 'Thinks the first number of LiquidCrystal is the E pin.', 'Parametre sırası RS, E, D4, D5, D6, D7\'dir; ilk sayı RS, ikinci sayı E\'dir.', 'The order is RS, E, D4, D5, D6, D7; the first number is RS and the second is E.') },
    'm3h7d32-q2': {},
    'm3h7d32-q3': { 0: d('lcd-eski-yazi-silinir', 'Yeni yazının eski karakterleri sildiğini sanıyor.', 'Thinks new text erases the old characters.', 'LCD eski karakteri silmez; yalnız ilk kutuya 7 yazılır ve 750 görünür.', 'The LCD does not erase old characters; only the first cell gets 7 and 750 shows.') },
    'm3h7d32-q4': { 0: d('print-sadece-loop', 'lcd.print komutunun yalnız loop() içinde çalıştığını sanıyor.', 'Thinks lcd.print only works inside loop().', 'print() setup() içinde de çalışır; eksik olan lcd.begin(16, 2) çağrısıdır.', 'print() works in setup() too; the missing piece is lcd.begin(16, 2).') },
    'm3h7d32-q5': { 3: d('lcd-baud-sanma', 'LCD yazısının baud hızına bağlı olduğunu sanıyor.', 'Thinks LCD text depends on the baud rate.', 'Baud hızı seri iletişim ayarıdır, LCD\'yi etkilemez; yazının görünmesi kontrasta bağlıdır.', 'Baud rate is a serial setting and does not affect the LCD; visibility depends on contrast.') },
  }),
  ...tag(7, 'i2c-adres-tarama', {
    'm3h7d33-q1': {},
    'm3h7d33-q2': {
      1: d('sda-scl-ters', 'SDA ve SCL pinlerinin A4 ile A5\'te ters olduğunu sanıyor.', 'Thinks SDA and SCL are swapped between A4 and A5.', 'Veri için A4 (SDA), saat için A5 (SCL) pinleridir.', 'A4 is SDA (data) and A5 is SCL (clock).'),
      2: d('i2c-her-pin', 'I2C için herhangi iki dijital pinin kullanılabileceğini sanıyor.', 'Thinks any two digital pins can be used for I2C.', 'D2-D3 dijital pinlerdir; I2C\'ye ayrılmamıştır.', 'D2-D3 are digital pins not reserved for I2C.'),
    },
    'm3h7d33-q3': {
      0: d('println-hex-sanma', 'Serial.println(adres) komutunun onaltılık yazdırdığını sanıyor.', 'Thinks Serial.println(adres) prints in hexadecimal.', 'println(adres) sayıyı ondalık yazdırır: 63. 3F için println(adres, HEX) gerekir.', 'println(adres) prints decimal: 63. 3F needs println(adres, HEX).'),
      1: d('0x-onek-sanma', 'println\'in 0x önekini kendiliğinden eklediğini sanıyor.', 'Thinks println adds the 0x prefix by itself.', '0x öneki elle yazılmadıkça çıkmaz.', 'The 0x prefix does not appear unless you write it yourself.'),
    },
    'm3h7d33-q4': {},
    'm3h7d33-q5': {
      0: d('ayni-adres-sorun-yok', 'Aynı adresli iki cihaza kartın sırayla yazabileceğini sanıyor.', 'Thinks the board can write to two same-address devices in turn.', 'Kart yalnızca adresle seslenir; ikisi de cevap vermeye çalışır ve hat karışır.', 'The board calls devices only by address; both try to answer and the bus gets confused.'),
      1: d('otomatik-adres-atama', 'I2C hattının çakışan cihazlara otomatik yeni adres atadığını sanıyor.', 'Thinks the I2C bus assigns new addresses automatically.', 'Hat adresleri kendiliğinden atamaz; adres köprüleri değiştirilmelidir.', 'The bus cannot assign addresses by itself; the address jumpers must be changed.'),
    },
  }),
  ...tag(7, 'eeprom-sram', {
    'm3h7d34-q1': {},
    'm3h7d34-q2': { 0: d('bos-eeprom-sifir', 'Boş EEPROM hücresinde 0 yazdığını sanıyor.', 'Thinks an empty EEPROM cell holds 0.', 'Boş hücrede 255 vardır; 0 olduğunu sanmak sık yapılan bir hatadır.', 'An empty cell holds 255; assuming 0 is a common mistake.') },
    'm3h7d34-q3': {
      1: d('int-eeprom-yazilamaz', 'int değişkenin EEPROM\'a hiç yazılamayacağını sanıyor.', 'Thinks an int can never be written to EEPROM.', 'write yalnız bir bayt yazar; iki baytlık değerler için EEPROM.put ve EEPROM.get kullanılır.', 'write stores one byte only; use EEPROM.put and EEPROM.get for two-byte values.'),
      3: d('eeprom-adres-birden', 'EEPROM adreslerinin 1\'den başladığını sanıyor.', 'Thinks EEPROM addresses start at 1.', 'Adresler 0\'dan başlar.', 'Addresses start at 0.'),
    },
    'm3h7d34-q4': {
      0: d('degisken-kalici-sanma', 'Değişkenlerin güç kesilince de kaldığını sanıyor.', 'Thinks variables survive a power cut.', 'Değişkenler SRAM\'dedir ve güç kesilince silinir; kalıcı ayar için EEPROM kullanılır.', 'Variables live in SRAM and are lost at power-off; use EEPROM for lasting settings.'),
      2: d('flash-ayar-yazma', 'Çalışırken ayarı Flash\'a yazmanın doğru yol olduğunu sanıyor.', 'Thinks writing settings to Flash while running is the right way.', 'Flash\'a program yüklenir; çalışırken ayar yazmak için kullanılmaz.', 'Flash holds the uploaded program; it is not used for writing settings at run time.'),
    },
    'm3h7d34-q5': {},
  }),
  ...tag(7, 'termostat-projesi', {
    'm3h7d35-q1': {},
    'm3h7d35-q2': { 2: d('tek-esik-sanma', 'Sıcaklık açma eşiğinin üstüne çıkınca ısıtıcının tekrar açıldığını sanıyor.', 'Thinks the heater turns on again once the temperature rises above the on-threshold.', 'Isıtıcı yalnız 22,5\'te kapanır; 22,2 açma eşiğinin üstünde olduğu için kapalı kalır.', 'The heater turns off only at 22.5; 22.2 is above the on-threshold so it stays off.') },
    'm3h7d35-q3': {},
    'm3h7d35-q4': { 1: d('ntc-yon-ters', 'Kopuk NTC\'nin sıcaklığı çok yüksek gösterdiğini sanıyor.', 'Thinks a broken NTC reads as very hot.', 'Kopuk hatta formül çok büyük direnç bulur; NTC ısındıkça direnci düşer, yani bu çok soğuk demektir.', 'A broken wire gives a huge resistance; NTC resistance falls as it warms, so this means very cold.') },
    'm3h7d35-q5': {},
  }),
]
