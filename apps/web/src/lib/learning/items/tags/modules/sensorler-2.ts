import type { ItemTag } from '../../../items'
import { d } from '../../course-tags'
import { moduleTagger } from '../../module-tags'
export const COURSE = 'sensorler-ve-projeler'
const tag = moduleTagger(COURSE)
export const ITEM_TAGS: ItemTag[] = [
  // Hafta 5, ders 1 'joystick'
  ...tag(5, 'joystick', {
    'm4h5d56-q1': {},
    'm4h5d56-q2': {
      2: d('dugme-eksen-karisimi', 'Düğmenin eksen değerini etkilediğini sanıyor.', 'Thinks the button affects the axis value.', 'Düğme (SW) ayrı bir pindir ve eksen değerini etkilemez.', 'The button (SW) is a separate pin and does not affect the axis value.'),
      3: d('adc-512-baslar', 'ADC\'nin 512\'den başladığını sanıyor.', 'Thinks the ADC starts at 512.', 'ADC 0 ile 1023 arası okur. 512, kol ortadayken silginin yarıda olmasından gelir.', 'The ADC reads 0 to 1023. 512 comes from the wiper being halfway when the stick is centered.'),
    },
    'm4h5d56-q3': {},
    'm4h5d56-q4': {
      3: d('low-kontrol-hatali', 'Basılı düğmenin HIGH okunması gerektiğini sanıyor.', 'Thinks a pressed button should read HIGH.', 'LOW kontrolü doğrudur çünkü basılı düğme GND\'ye bağlanır. Hata pinMode satırındadır.', 'The LOW check is correct because a pressed button connects to GND. The bug is in the pinMode line.'),
    },
    'm4h5d56-q5': {
      1: d('olu-bolge-yok-sanma', 'Küçük bir itmenin de yön sayıldığını sanıyor.', 'Thinks even a small push counts as a direction.', 'fark = 28 ve 28 < 40 olduğundan ölü bölgedir. SAG için fark en az 40 olmalıdır.', 'The difference is 28 and 28 < 40, so it is in the dead zone. It must be at least 40 for SAG.'),
    },
  }),
  // Hafta 5, ders 2 'enkoder-kesme'
  ...tag(5, 'enkoder-kesme', {
    'm4h5d57-q1': {
      0: d('enkoder-yon-tersi', 'Ters yönde de sayacın arttığını sanıyor.', 'Thinks the counter also goes up in the reverse direction.', 'Ters yönde CLK düşerken DT zaten 0\'dır, bu yüzden sayac-- çalışır ve sayı azalır.', 'In reverse, DT is already 0 when CLK falls, so sayac-- runs and the count goes down.'),
    },
    'm4h5d57-q2': {},
    'm4h5d57-q3': {
      1: d('volatile-hata-sanma', 'volatile yazmanın hataya yol açtığını sanıyor.', 'Thinks writing volatile causes the bug.', 'volatile ve INPUT_PULLUP doğrudur. Sorun CLK\'nın kesme pini olmayan D4\'e bağlanmasıdır.', 'volatile and INPUT_PULLUP are correct. The problem is that CLK is on D4, which is not an interrupt pin.'),
      2: d('pullup-hata-sanma', 'DT için INPUT_PULLUP kullanmanın hata olduğunu sanıyor.', 'Thinks using INPUT_PULLUP for DT is the bug.', 'INPUT_PULLUP doğrudur. Uno\'da yalnız D2 ve D3 kesme pinidir; CLK D2\'ye bağlanmalı.', 'INPUT_PULLUP is correct. On the Uno only D2 and D3 are interrupt pins; CLK must go to D2.'),
    },
    'm4h5d57-q4': {
      0: d('clk-hiz-sorunu', 'Yönün bulunamamasının nedeninin CLK\'nın çok hızlı olması olduğunu sanıyor.', 'Thinks direction cannot be found because CLK is too fast.', 'CLK her iki yönde de aynı şekilde düşer. Yönü düşme anındaki DT durumu belirler.', 'CLK falls the same way in both directions. The state of DT at the falling moment decides the direction.'),
    },
    'm4h5d57-q5': {},
  }),
  // Hafta 5, ders 3 'mpu6050-egim'
  ...tag(5, 'mpu6050-egim', {
    'm4h5d58-q1': {},
    'm4h5d58-q2': {
      1: d('rtc-sda-gerekmez', 'RTC\'nin SDA pinine ihtiyaç duymadığını sanıyor.', 'Thinks the RTC does not need the SDA pin.', 'Sorun adres çakışmasıdır: ikisi de 0x68 kullanır. AD0 pini 5 V\'a bağlanırsa MPU6050 0x69 olur.', 'The problem is an address clash: both use 0x68. Wiring AD0 to 5 V makes the MPU6050 0x69.'),
      2: d('i2c-tek-cihaz', 'I2C\'nin aynı anda en çok bir cihazı desteklediğini sanıyor.', 'Thinks I2C supports at most one device at a time.', 'I2C birçok cihazı destekler, yeter ki adresler farklı olsun.', 'I2C supports many devices as long as their addresses differ.'),
    },
    'm4h5d58-q3': {
      3: d('tam-sayi-bolme-gorunmez', 'Ekrandaki 0.00\'ın doğru olabileceğini sanıyor.', 'Thinks the 0.00 on screen could be correct.', 'İki tam sayı bölününce sonuç 0 olur ve float\'a atanınca 0.00 yazılır. 16384.0 yazılmalıdır.', 'Dividing two integers gives 0, and assigning to float prints 0.00. It must be 16384.0.'),
    },
    'm4h5d58-q4': {
      0: d('hizlanma-acidan-bagimsiz', 'Çip eğilmediği için açının 0 çıkacağını sanıyor.', 'Thinks the angle is 0 because the chip is not tilted.', 'İvmeölçer yer çekimi ile çipin kendi hızlanmasını ayıramaz; bu yüzden açı 16,7 derece çıkar.', 'The accelerometer cannot separate gravity from the chip\'s own acceleration, so it shows 16.7 degrees.'),
    },
    'm4h5d58-q5': {},
  }),
  // Hafta 5, ders 4 'jiroskop-filtre'
  ...tag(5, 'jiroskop-filtre', {
    'm4h5d59-q1': {},
    'm4h5d59-q2': {
      0: d('jiroskop-uzun-vade-dogru', 'Jiroskobun uzun vadede doğru, ivmeölçerin kaydığını sanıyor.', 'Thinks the gyroscope is accurate long-term and the accelerometer drifts.', 'İvmeölçer yer çekimine baktığı için kaymaz. Jiroskop hızı ölçer ve sapma zamanla birikir.', 'The accelerometer looks at gravity, so it does not drift. The gyroscope measures rate and its bias builds up.'),
      3: d('sensor-rolleri-ters', 'İvmeölçerin dönüş hızını, jiroskobun açıyı doğrudan verdiğini sanıyor.', 'Thinks the accelerometer gives rotation rate and the gyroscope gives the angle directly.', 'Jiroskop hızı ölçer; açı bu hızın zamanla toplanmasından çıkar.', 'The gyroscope measures rate; the angle comes from adding that rate over time.'),
    },
    'm4h5d59-q3': {},
    'm4h5d59-q4': {
      0: d('duragan-cip-sapma-yok', 'Çip durduğu için açının 0 kalacağını sanıyor.', 'Thinks the angle stays 0 because the chip is still.', 'Sapma her turda birikir; çip dönmediği hâlde açı 10 dereceye uzaklaşır.', 'Bias builds up every step; the angle drifts to 10 degrees though the chip never turns.'),
    },
    'm4h5d59-q5': {
      0: d('micros-yanlis-sanma', 'micros() kullanmanın hata olduğunu sanıyor.', 'Thinks using micros() is the bug.', 'micros() doğru işlevdir. Hata, mikrosaniyeyi saniyeye çevirmek için 1000000.0 yerine 1000.0 kullanılmasıdır.', 'micros() is the right function. The bug is dividing by 1000.0 instead of 1000000.0 to get seconds.'),
      3: d('filtre-formulu-hata-sanma', 'Filtre formülünün yanlış olduğunu sanıyor.', 'Thinks the filter formula is wrong.', 'Filtre formülü doğrudur. Sorun dt\'nin yanlış birimde hesaplanmasıdır.', 'The filter formula is correct. The problem is dt being calculated in the wrong unit.'),
    },
  }),
  // Hafta 5, ders 5 'mini-gimbal'
  ...tag(5, 'mini-gimbal', {
    'm4h5d60-q1': {},
    'm4h5d60-q2': {
      1: d('constrain-etkisiz-sanma', 'constrain\'in değeri değiştirmediğini sanıyor.', 'Thinks constrain does not change the value.', 'constrain 5\'i 10\'a yükseltir, bu yüzden servo 10 dereceye gider.', 'constrain raises 5 to 10, so the servo goes to 10 degrees.'),
      2: d('sinir-bayragi-yanlis', 'Sınır uyarısının constrain\'den sonra hesaplandığını sanıyor.', 'Thinks the limit flag is computed after constrain.', '5 <= 10 olduğundan sinirda constrain\'den önce true olur; çıktı 10 1 olur.', 'Since 5 <= 10, sinirda becomes true before constrain; the output is 10 1.'),
    },
    'm4h5d60-q3': {},
    'm4h5d60-q4': {
      0: d('kapali-cevrim-sanma', 'Yalnız tabanı ölçen sistemin kapalı çevrim olduğunu sanıyor.', 'Thinks a system that only measures the base is closed loop.', 'Platformun açısı ölçülüp hata düzeltilmiyorsa kontrol açık çevrimdir.', 'If the platform angle is not measured and the error corrected, the control is open loop.'),
      3: d('zamanlama-kontrol-karisimi', 'Bloklamayan zamanlamanın bir kontrol türü olduğunu sanıyor.', 'Thinks non-blocking timing is a type of control.', 'Bloklamayan, millis ile zamanlama biçimidir; kontrol türü değildir.', 'Non-blocking is a timing style with millis, not a type of control.'),
    },
    'm4h5d60-q5': {
      1: d('kenar-algilama-hata-sanma', 'Düğmenin kenar algılama satırının hatalı olduğunu sanıyor.', 'Thinks the button edge-detection line is the bug.', 'Kenar algılama satırı doğrudur. Düğme kaçışı ve ağır tepki delay(500) yüzündendir.', 'The edge-detection line is correct. The missed presses and slow response come from delay(500).'),
    },
  }),
  // Hafta 6, ders 1 'ir-kumanda'
  ...tag(6, 'ir-kumanda', {
    'm4h6d1-q1': {
      0: d('ir-bosta-low-sanma', 'IR alıcının taşıyıcı yokken LOW verdiğini sanıyor.', 'Thinks the IR receiver outputs LOW when there is no carrier.', 'Alıcı ters çalışır: taşıyıcı yokken OUT HIGH, geldiğinde LOW olur.', 'The receiver is inverted: OUT is HIGH with no carrier and LOW when it arrives.'),
      3: d('ir-pin-yuzer-sanma', 'IR alıcının çıkış pininin boşta yüzdüğünü sanıyor.', 'Thinks the IR receiver output pin floats when idle.', 'Modülün içinde yükseltme direnci olduğu için pin yüzmez, HIGH okunur.', 'The module has a pull-up inside, so the pin does not float and reads HIGH.'),
    },
    'm4h6d1-q2': {
      0: d('bit-darbe-uzunlugu-sanma', 'Biti darbenin uzunluğunun belirlediğini sanıyor.', 'Thinks the pulse length decides the bit.', 'Darbe her bitte 562,5 µs\'dir. Bit, boşluğun uzunluğuyla belirlenir.', 'The pulse is 562.5 µs in every bit. The bit is decided by the gap length.'),
      2: d('tasiyici-frekansi-bit-sanma', 'Biti taşıyıcının frekansının belirlediğini sanıyor.', 'Thinks the carrier frequency decides the bit.', 'Taşıyıcı frekansı her zaman 38 kHz\'dir ve bit bilgisi taşımaz.', 'The carrier is always 38 kHz and carries no bit information.'),
    },
    'm4h6d1-q3': {},
    'm4h6d1-q4': {
      1: d('or-atama-sanma', '|= işleminin önceki biti silip yalnız son biti bıraktığını sanıyor.', 'Thinks |= erases the earlier bit and keeps only the last one.', '|= iki biti de ekler: 1 + 8 = 9. 8 yalnızca üçüncü biti verirdi.', '|= adds both bits: 1 + 8 = 9. 8 would be only the third bit.'),
    },
    'm4h6d1-q5': {
      0: d('uint32-tanim-hata-sanma', 'veri değişkeninin 32 bitlik tanımlanmadığını sanıyor.', 'Thinks the veri variable is not defined as 32 bits.', 'Satır 1 zaten uint32_t\'dir. Hata, 1 değişmezinin Uno\'da 16 bitlik int olmasıdır.', 'Line 1 is already uint32_t. The bug is that the literal 1 is a 16-bit int on the Uno.'),
      2: d('pulsein-high-low-sanma', 'Boşlukları ölçmek için pulseIn\'in LOW olması gerektiğini sanıyor.', 'Thinks pulseIn should use LOW to measure the gaps.', 'Boşlukları HIGH ölçmek doğrudur; satır 2 de tam 32 tur döner.', 'Measuring gaps as HIGH is correct; line 2 also runs exactly 32 times.'),
    },
  }),
  // Hafta 6, ders 2 'keypad-sifre'
  ...tag(6, 'keypad-sifre', {
    'm4h6d2-q1': {},
    'm4h6d2-q2': {
      0: d('pullup-hep-high-sanma', 'Pull-up\'ın satırı basılı tuşta da HIGH tuttuğunu sanıyor.', 'Thinks the pull-up keeps the row HIGH even when a key is pressed.', 'Basılı tuş satırı LOW olan sütuna bağlar, satır da LOW okunur. Pull-up yalnız basılmamışken HIGH tutar.', 'A pressed key connects the row to the LOW column, so the row reads LOW. The pull-up holds HIGH only when nothing is pressed.'),
    },
    'm4h6d2-q3': {
      0: d('silme-unutma', 'Yıldız tuşunun hiçbir rakamı silmediğini sanıyor.', 'Thinks the star key deletes no digit.', '\'*\' son rakam olan 2\'yi siler; sonuç 479 olur.', 'The star deletes the last digit, 2; the result is 479.'),
      3: d('yanlis-rakam-silme', 'Yıldız tuşunun yanlış rakamı sildiğini sanıyor.', 'Thinks the star key deletes the wrong digit.', '\'*\' o anda son girilen rakamı, yani 2\'yi siler. 4 kalır, sonra 7 ve 9 eklenir.', 'The star deletes the last entered digit, 2. 4 stays, then 7 and 9 are added.'),
    },
    'm4h6d2-q4': {
      0: d('dizi-boyutu-yetmez-sanma', 'Dizinin en az 6 elemanlı olması gerektiğini sanıyor.', 'Thinks the array needs at least 6 elements.', 'Dizi boyutu 5 yeterlidir (4 rakam ve \'\\0\'). Hata == ile karşılaştırmadır.', 'Size 5 is enough (4 digits and \'\\0\'). The bug is comparing with ==.'),
    },
    'm4h6d2-q5': {
      0: d('getkey-tekrar-sanma', 'getKey()\'in basılı tuşu her turda döndürdüğünü sanıyor.', 'Thinks getKey() returns a held key on every loop.', 'getKey() yeni basışta tuşu bir kez verir, sonra \'\\0\' döndürür.', 'getKey() returns the key once on a new press, then returns \'\\0\'.'),
      3: d('getkey-periyodik-sanma', 'getKey()\'in basılı tuşu saniyede bir döndürdüğünü sanıyor.', 'Thinks getKey() returns a held key once per second.', 'getKey() yalnız basış anında bir kez tuş verir; basılı tutmak tekrar üretmez.', 'getKey() gives the key once at the press; holding does not repeat it.'),
    },
  }),
  // Hafta 6, ders 3 'rfid-uid'
  ...tag(6, 'rfid-uid', {
    'm4h6d3-q1': {},
    'm4h6d3-q2': {
      0: d('rc522-5v-sanma', 'RC522\'nin 5V ile beslendiğini sanıyor.', 'Thinks RC522 is powered from 5V.', 'RC522 3,3 V modüldür. 5V pinine bağlamak modülü bozabilir.', 'RC522 is a 3.3 V module. Connecting it to 5V can damage it.'),
      1: d('vin-guc-sanma', 'VIN pininin RC522 için doğru güç pini olduğunu sanıyor.', 'Thinks VIN is the right power pin for RC522.', 'VIN kart girişidir ve gerilimi kaynağa göre değişir; RC522 için 3,3 V pini gerekir.', 'VIN is the board input and its voltage varies with the source; RC522 needs the 3.3 V pin.'),
    },
    'm4h6d3-q3': {
      0: d('hex-yan-yana-sanma', 'Onaltılık iki haneyi onluk rakamları yan yana yazarak birleştiriyor sanıyor.', 'Thinks hex digits are combined by writing decimal numbers side by side.', '12 x 16 = 192, 192 + 5 = 197 (0xC5). 125 rakamları yan yana yazmak olurdu.', '12 x 16 = 192, 192 + 5 = 197 (0xC5). 125 would be writing the numbers side by side.'),
      3: d('hex-toplama-sanma', 'Yüksek ve alçak haneyi yalnız toplamanın yeterli olduğunu sanıyor.', 'Thinks simply adding the high and low digits is enough.', 'Yüksek hane 16 ile çarpılır; 12 + 5 = 17 yanlıştır, doğrusu 197.', 'The high digit is multiplied by 16; 12 + 5 = 17 is wrong, the right answer is 197.'),
    },
    'm4h6d3-q4': {
      3: d('a-harfi-sifir-sanma', 'Onaltılık \'A\' harfinin değerinin 0 olduğunu sanıyor.', 'Thinks the hex letter \'A\' has the value 0.', 'Onaltılık A, değer olarak 10\'dur. Doğrusu c - \'A\' + 10.', 'Hex A has the value 10. The right code is c - \'A\' + 10.'),
    },
    'm4h6d3-q5': {
      0: d('uid-kisa-sanma', 'UID 4 bayt olduğu için okunamayacağını sanıyor.', 'Thinks a 4-byte UID is too short to be read.', 'UID okunabilir ve her okumada aynı kalır. Zayıflığı gizli olmaması ve taklit edilebilmesidir.', 'The UID can be read and stays the same each time. Its weakness is that it is not secret and can be cloned.'),
      3: d('uid-degisir-sanma', 'UID\'nin her okumada değiştiğini sanıyor.', 'Thinks the UID changes on every read.', 'UID her okumada aynı kalır; bu yüzden kopyalanıp taklit edilebilir.', 'The UID stays the same each read; that is why it can be copied and spoofed.'),
    },
  }),
  // Hafta 6, ders 4 'eeprom-yetki'
  ...tag(6, 'eeprom-yetki', {
    'm4h6d4-q1': {},
    'm4h6d4-q2': {
      0: d('isaret-yipranma-sanma', 'En sona yazılan baytın daha az yıprandığını sanıyor.', 'Thinks the last written byte wears out less.', 'İşaret kurulumun bittiğini kanıtlar. Yıpranmayla ilgisi yoktur.', 'The flag proves setup finished. It has nothing to do with wear.'),
      2: d('isaret-buyuk-sanma', '0xA5\'in diğer baytlardan büyük olduğu için sona yazıldığını sanıyor.', 'Thinks 0xA5 is written last because it is larger than other bytes.', 'Değerin büyüklüğü önemli değildir; kurulum yarıda kesilirse işaretin olmaması önemlidir.', 'The size of the value does not matter; what matters is that the flag is missing if setup was cut short.'),
    },
    'm4h6d4-q3': {
      0: d('sira-koruma-sanma', 'Silinen kartın yerine sonrakilerin kaydığını sanıyor.', 'Thinks the later cards shift into the deleted slot.', 'Silinen yere son kart (40) taşınır: 10 40 30. Sıra korunmaz.', 'The last card (40) moves into the deleted slot: 10 40 30. Order is not kept.'),
      2: d('son-kart-silinir-sanma', 'Silinen kartın son kart olduğunu sanıyor.', 'Thinks the deleted card is the last one.', 'Silinen sıra 1\'deki 20\'dir; yerine son kart (40) yazılır.', 'The deleted one is 20 at index 1; the last card (40) is written in its place.'),
    },
    'm4h6d4-q4': {
      1: d('kartyaz-gereksiz-sanma', 'kartYaz çağrısının gereksiz olduğunu sanıyor.', 'Thinks the kartYaz call is unnecessary.', 'kartYaz gereklidir; sorun sayacın kart baytlarından önce artmasıdır.', 'kartYaz is needed; the problem is that the counter goes up before the card bytes.'),
      3: d('update-kullanma-sanma', 'EEPROM.update kullanılmaması gerektiğini sanıyor.', 'Thinks EEPROM.update should not be used.', 'update kullanmak doğrudur. Sayaç en son yazılmalıdır.', 'Using update is right. The counter must be written last.'),
    },
    'm4h6d4-q5': {},
  }),
  // Hafta 6, ders 5 'akilli-kapi'
  ...tag(6, 'akilli-kapi', {
    'm4h6d5-q1': {},
    'm4h6d5-q2': {
      1: d('sifirlama-unutma', 'Doğru girişten sonra hata sayacının sıfırlanmadığını sanıyor.', 'Thinks the error counter is not reset after a correct entry.', 'kabul sayacı sıfırlar, sonraki reddet yine 1 yazar. 1, 2, 3 sıfırlamayı unutmak olurdu.', 'kabul resets the counter, so the next reddet prints 1 again. 1, 2, 3 would mean forgetting the reset.'),
      3: d('kabul-yazdirir-sanma', 'kabul()\'un sıfırlanan sayıyı yazdırdığını sanıyor.', 'Thinks kabul() prints the reset count.', 'kabul çağrısı bir şey yazmaz, bu yüzden 0 görünmez.', 'kabul prints nothing, so 0 never appears.'),
    },
    'm4h6d5-q3': {
      3: d('delay-saniye-sanma', 'delay\'in saniye cinsinden çalıştığını sanıyor.', 'Thinks delay works in seconds.', 'delay\'in birimi milisaniyedir. Asıl sorun, delay\'in 30 sn boyunca programı durdurmasıdır.', 'delay is in milliseconds. The real problem is that delay stops the program for 30 s.'),
    },
    'm4h6d5-q4': {
      0: d('servo-12v-sanma', 'Servonun 12 V istediğini sanıyor.', 'Thinks the servo needs 12 V.', 'Servo 12 V istemez, 4-6 V ile çalışır; sorun kalkış akımının kartın hattını çökertmesidir.', 'A servo does not need 12 V, it runs on 4-6 V; the issue is start-up current dragging down the board\'s rail.'),
      2: d('ayri-kaynak-hizlandirir-sanma', 'Ayrı kaynağın servoyu daha hızlı döndüreceğini sanıyor.', 'Thinks a separate supply makes the servo spin faster.', 'Ayrı kaynak hız için değil, kartın gerilimi düşmesin diye kullanılır.', 'A separate supply is for keeping the board voltage from sagging, not for speed.'),
    },
    'm4h6d5-q5': {},
  }),
  // Hafta 7, ders 1 'rtc-saat'
  ...tag(7, 'rtc-saat', {
    'm4h7d66-q1': {
      1: d('millis-yavas-sanma', 'millis()\'in çok yavaş saydığını sanıyor.', 'Thinks millis() counts too slowly.', 'millis() milisaniye sayar, hız sorunu yoktur. Sorun, her yeniden başlatmada sıfırlanmasıdır.', 'millis() counts milliseconds, so speed is not the issue. The issue is that it resets on every restart.'),
      2: d('rtc-hassas-sanma', 'RTC\'nin farkının daha hassas olması olduğunu sanıyor.', 'Thinks the difference is that RTC is more precise.', 'Hassasiyet asıl fark değildir; RTC gerçek tarihi ve saati tutar.', 'Precision is not the main difference; the RTC keeps the real date and time.'),
    },
    'm4h7d66-q2': {
      1: d('iki-hane-sanma', 'month() ve day()\'in başa sıfır koyduğunu sanıyor.', 'Thinks month() and day() add a leading zero.', 'month() ve day() sayı döndürür, başa sıfır koymaz; çıktı 2027-1-1 olur.', 'month() and day() return numbers with no leading zero; the output is 2027-1-1.'),
      3: d('takvim-bilmez-sanma', 'RTC\'nin takvimi bilmeyip günü 34\'e çıkarabileceğini sanıyor.', 'Thinks the RTC does not know the calendar and could reach day 34.', 'RTC takvimi kendisi bilir; yıl 2027\'ye, tarih 1 Ocak\'a geçer.', 'The RTC knows the calendar itself; it rolls over to 2027, 1 January.'),
    },
    'm4h7d66-q3': {
      0: d('begin-saati-bozar-sanma', 'Serial.begin ya da rtc.begin satırının saati sıfırladığını sanıyor.', 'Thinks Serial.begin or rtc.begin resets the time.', 'Serial.begin ve rtc.begin saatin değerini değiştirmez. Saati derleme anına çeken koşulsuz adjust satırıdır.', 'Serial.begin and rtc.begin do not change the time. The unconditional adjust line pulls the time to compile time.'),
      1: d('begin-saati-bozar-sanma', 'Serial.begin ya da rtc.begin satırının saati sıfırladığını sanıyor.', 'Thinks Serial.begin or rtc.begin resets the time.', 'rtc.begin saatin değerini değiştirmez. Hata koşulsuz çağrılan adjust satırıdır.', 'rtc.begin does not change the time. The bug is the unconditionally called adjust line.'),
    },
    'm4h7d66-q4': {},
    'm4h7d66-q5': {
      0: d('i2c-otomatik-ayirir-sanma', 'I2C\'nin aynı adresli cihazları otomatik ayırdığını sanıyor.', 'Thinks I2C automatically separates devices with the same address.', 'I2C\'de cihazlar adresle seçilir; ikisi de 0x68 kullanırsa hangisinin cevap vereceği belli olmaz.', 'On I2C devices are chosen by address; if both use 0x68 it is unclear which answers.'),
    },
  }),
  // Hafta 7, ders 2 'sd-kart'
  ...tag(7, 'sd-kart', {
    'm4h7d67-q1': {
      0: d('spi-pin-karisimi', 'SCK ile MOSI pinlerini ters hatırlıyor.', 'Mixes up the SCK and MOSI pins.', 'Uno\'da SCK D13, MISO D12, MOSI D11\'dir ve bu pinler sabittir.', 'On the Uno SCK is D13, MISO D12, MOSI D11 and these pins are fixed.'),
      2: d('cs-pini-spi-hatti-sanma', 'D10\'un SPI veri hattı olduğunu sanıyor.', 'Thinks D10 is an SPI data line.', 'D10 bu derste CS için seçildi, SPI hattı değildir.', 'D10 was chosen as CS in this lesson; it is not an SPI line.'),
    },
    'm4h7d67-q2': {},
    'm4h7d67-q3': {
      0: d('dosya-adi-8-3-hata-sanma', 'VERI.CSV adının 8.3 kuralına uymadığını sanıyor.', 'Thinks VERI.CSV breaks the 8.3 rule.', 'VERI.CSV 8.3 kuralına uygundur. Veri kaybı close() ya da flush() olmamasındandır.', 'VERI.CSV follows the 8.3 rule. The data loss is from having no close() or flush().'),
      3: d('println-print-sanma', 'print ile println farkının veri kaybına yol açtığını sanıyor.', 'Thinks the difference between print and println causes data loss.', 'print ile println arasındaki fark yalnız satır sonudur; kayıp tamponda kalan veriden olur.', 'The only difference is the line end; the loss comes from data left in the buffer.'),
    },
    'm4h7d67-q4': {
      0: d('sd-5v-calisir-sanma', 'SD kartların 5 V ile doğrudan çalıştığını sanıyor.', 'Thinks SD cards work directly on 5 V.', 'SD kartlar 3,3 V mantığıyla çalışır; hazır modülde gerilim düzenleyici ve seviye dönüştürücü bulunur.', 'SD cards use 3.3 V logic; ready-made modules have a regulator and level shifter.'),
    },
    'm4h7d67-q5': {
      2: d('kapatinca-hizlanir-sanma', 'Dosyayı kapatmanın kartı hızlandırdığını sanıyor.', 'Thinks closing the file speeds up the card.', 'Aç-yaz-kapat yöntemi hız için değil, tamponda veri kalmasın diye güvenlidir.', 'Open-write-close is safe so no data stays in the buffer, not for speed.'),
      3: d('dosya-adi-gevser-sanma', '8.3 kuralının bu yöntemle ilgili olduğunu sanıyor.', 'Thinks the 8.3 rule relates to this method.', 'Hız ya da dosya adı kuralıyla ilgisi yoktur.', 'It has nothing to do with speed or the file name rule.'),
    },
  }),
  // Hafta 7, ders 3 'csv-zaman-damgasi'
  ...tag(7, 'csv-zaman-damgasi', {
    'm4h7d68-q1': {
      0: d('iki-hane-yok-sanma', 'Ay, gün ve saatin başa sıfır konmadan yazıldığını sanıyor.', 'Thinks month, day and hour are written without a leading zero.', 'ikiHane() ay, gün, saat, dakika ve saniyeyi iki haneye tamamlar.', 'ikiHane() pads month, day, hour, minute and second to two digits.'),
      2: d('nan-sifir-yazilir-sanma', 'NaN olan nemin 0 olarak yazıldığını sanıyor.', 'Thinks a NaN humidity is written as 0.', 'NaN için alan boş kalır; sıfır yazılmaz ve satırın sonundaki virgül sütun sayısını korur.', 'The field is left empty for NaN; 0 is not written and the trailing comma keeps the column count.'),
    },
    'm4h7d68-q2': {},
    'm4h7d68-q3': {},
    'm4h7d68-q4': {
      1: d('csv-sayi-yazilamaz-sanma', 'CSV\'ye sayı yazılamayacağını sanıyor.', 'Thinks numbers cannot be written to CSV.', 'Sayıların CSV\'ye yazılmasında sorun yoktur. Sorun millis()\'in gerçek zamanı vermemesidir.', 'There is no problem writing numbers to CSV. The problem is that millis() does not give real time.'),
      3: d('csv-sayi-yazilamaz-sanma', 'CSV\'de yalnız metin olabileceğini sanıyor.', 'Thinks CSV can only hold text.', 'Sayıların CSV\'ye yazılmasında sorun yoktur; yetersiz olan, millis()\'in gerçek tarihi söylememesidir.', 'Writing numbers to CSV is fine; what falls short is that millis() does not give the real date.'),
    },
    'm4h7d68-q5': {},
  }),
  // Hafta 7, ders 4 'uart-i2c-spi'
  ...tag(7, 'uart-i2c-spi', {
    'm4h7d69-q1': {},
    'm4h7d69-q2': {},
    'm4h7d69-q3': {
      0: d('spi-istenen-hiz-sanma', 'SPI hızının istenen değerle aynen çalıştığını sanıyor.', 'Thinks SPI runs at exactly the requested speed.', 'Uno\'da SCK yalnız 8, 4, 2, 1 MHz gibi değerler alır; istenen hızı aşmayan en yükseği (4 MHz) seçilir.', 'On the Uno SCK can only be 8, 4, 2, 1 MHz...; the highest not above the request (4 MHz) is chosen.'),
      1: d('spi-yukari-yuvarlama-sanma', 'Hızın istenenin üstüne yuvarlandığını sanıyor.', 'Thinks the speed is rounded up above the request.', '8 MHz istenenden büyüktür; SPISettings istenen hızı aşmayan değeri seçer.', '8 MHz is above the request; SPISettings picks a value that does not exceed it.'),
    },
    'm4h7d69-q4': {
      0: d('println-baud-sanma', 'print ile println farkının anlamsız karakter yaptığını sanıyor.', 'Thinks print vs println causes garbled characters.', 'print/println farkı yalnız satır sonudur. Sorun terminalle Arduino baud hızının farklı olmasıdır.', 'The print/println difference is only the line end. The problem is mismatched baud rates.'),
    },
    'm4h7d69-q5': {
      1: d('uart-her-yerde-sanma', 'UART\'ın her cihaz için uygun olduğunu sanıyor.', 'Thinks UART suits every device.', 'UART birebir bağlantı içindir; adresli I2C ve hızlı SPI bu iş için daha uygundur.', 'UART is for point-to-point links; addressed I2C and fast SPI fit this job better.'),
      3: d('ortak-cs-sanma', 'Tüm SPI cihazlarının aynı CS hattını paylaşabildiğini sanıyor.', 'Thinks all SPI devices can share one CS line.', 'Aynı CS hattını kullanan iki SPI cihaz birbirine karışır.', 'Two SPI devices on the same CS line interfere with each other.'),
    },
  }),
  // Hafta 7, ders 5 'veri-kaydedici'
  ...tag(7, 'veri-kaydedici', {
    'm4h7d70-q1': {},
    'm4h7d70-q2': {
      3: d('aralik-30-sanma', 'Aralığı 20 sn yapınca satırların 0 ve 30. saniyede çıktığını sanıyor.', 'Thinks a 20 s interval gives rows at seconds 0 and 30.', '0 ve 30 aralığı 30 saniye olurdu; 20 sn için saniyeler 0, 20 ve 40\'tır.', '0 and 30 would be a 30 s interval; for 20 s the seconds are 0, 20 and 40.'),
    },
    'm4h7d70-q3': {},
    'm4h7d70-q4': {
      1: d('delay-sinir-sanma', 'delay()\'in yalnız 1000 ms\'e kadar çalıştığını sanıyor.', 'Thinks delay() only works up to 1000 ms.', 'delay() 1000 ms ile sınırlı değildir; asıl sorun programı durdurmasıdır.', 'delay() is not limited to 1000 ms; the real problem is that it stops the program.'),
      2: d('delay-rtc-sifirlar-sanma', 'delay()\'in RTC\'yi sıfırladığını sanıyor.', 'Thinks delay() resets the RTC.', 'RTC ve CSV satırı delay\'den etkilenmez; butona basış ve ekran güncellemesi kaçar.', 'The RTC and CSV row are not affected by delay; button presses and display updates are missed.'),
    },
    'm4h7d70-q5': {
      2: d('nan-sifir-yaz-sanma', 'Okuma yoksa sıcaklık sütununa 0 yazıldığını sanıyor.', 'Thinks 0 is written in the temperature column when the reading fails.', 'Sıfır yazmak gerçek 0 °C ölçümüyle karışırdı; bu yüzden alan boş bırakılır.', 'Writing 0 would be confused with a real 0 °C reading, so the field is left empty.'),
      3: d('onceki-olcum-tekrar-sanma', 'Hatalı okumada önceki ölçümün tekrar yazıldığını sanıyor.', 'Thinks the previous measurement is repeated on a failed read.', 'satirOlustur NaN gelen alanı yazmaz ve boş bırakır; böylece eksik ölçüm kayıtta görünür.', 'satirOlustur leaves a NaN field empty, so the missing measurement shows in the log.'),
    },
  }),
  // Hafta 8, ders 1 'adc-gurultu'
  ...tag(8, 'adc-gurultu', {
    'm4h8d1-q1': {
      0: d('lab-gurultu-var-sanma', 'Laboratuvarda potansiyometrenin okumasının titrediğini sanıyor.', 'Thinks the lab shows the potentiometer reading jittering.', 'Laboratuvar yalnız ADC basamağını modeller; gürültü modellenmez.', 'The lab models only the ADC step; noise is not modeled.'),
      3: d('lab-sicrama-var-sanma', 'Laboratuvarda butonun sıçradığını sanıyor.', 'Thinks the lab shows button bounce.', 'Buton sıçraması modellenmez; laboratuvarın gerilimleri kusursuz sabittir.', 'Button bounce is not modeled; the lab voltages are perfectly steady.'),
    },
    'm4h8d1-q2': {},
    'm4h8d1-q3': {
      0: d('bant-icinde-karar-degisir-sanma', 'İki eşiğin arasındaki okumalarda (515, 505) LED\'in her seferinde açılıp kapandığını sanıyor.', 'Thinks that in readings between the two thresholds (515, 505) the LED toggles each time.', '530\'da yanan LED 515 ve 505 bandın içinde olduğu için yanık kalır (1 1); yalnız 500\'ün altında söner.', 'The LED lit at 530 stays lit at 515 and 505 because they are inside the band (1 1); it goes off only below 500.'),
      1: d('bant-icinde-yanik-kalir-sanma', '495\'te LED\'in sönmediğini, yanık kaldığını sanıyor.', 'Thinks the LED stays lit at 495 instead of going off.', '495 < 500 olduğundan LED söner (0). Ardından 520 bandın içindedir ve sönük kalır; yeniden yanması için 524\'ü geçmesi gerekir.', '495 < 500, so the LED goes off (0). Then 520 is inside the band and it stays off; it must pass 524 to light again.'),
      2: d('hic-yanmaz-sanma', 'Hiçbir okumanın LED\'i yakmadığını sanıyor.', 'Thinks no reading lights the LED.', '530 > 524 olduğu için LED yanar; 515 ve 505 bandın içinde olduğundan yanık kalır (1 1).', '530 > 524, so the LED lights; 515 and 505 are inside the band, so it stays lit (1 1).'),
    },
    'm4h8d1-q4': {},
    'm4h8d1-q5': {},
  }),
  // Hafta 8, ders 2 'buton-sicrama'
  ...tag(8, 'buton-sicrama', {
    'm4h8d2-q1': {
      1: d('arduino-iki-kez-okur-sanma', 'Arduino\'nun butonu iki kez okuyacak şekilde tasarlandığını sanıyor.', 'Thinks the Arduino is designed to read the button twice.', 'Arduino butonu iki kez okumaz; kontaklar titrediği için pin tek basışta birkaç kez değişir.', 'The Arduino does not read twice; the contacts vibrate so the pin changes several times in one press.'),
      2: d('pullup-5v-uc-sanma', 'INPUT_PULLUP\'un butonun iki ucunu da 5 V\'a bağladığını sanıyor.', 'Thinks INPUT_PULLUP connects both ends of the button to 5 V.', 'INPUT_PULLUP pini 5 V\'a çeker, butonun ucunu değil.', 'INPUT_PULLUP pulls the pin to 5 V, not the button\'s terminal.'),
    },
    'm4h8d2-q2': {},
    'm4h8d2-q3': {
      2: d('delay-kisa-basis-yakalar-sanma', 'Kısa bir basışın delay\'li programda da yakalanacağını sanıyor.', 'Thinks a short press is caught even with delay in the program.', 'İki okuma arası 500 ms uyunur; 100 ms\'lik basış arada kalırsa hiç görülmez.', 'The program sleeps 500 ms between reads; a 100 ms press between them is never seen.'),
    },
    'm4h8d2-q4': {
      2: d('bekleme-sifir-sanma', 'Bekleme süresini 0 yapmanın sorunu çözeceğini sanıyor.', 'Thinks setting the wait to 0 fixes the problem.', '20\'yi 0 yapmak beklemeyi tamamen kaldırır. Eksik olan sonDegisim = millis(); satırıdır.', 'Setting 20 to 0 removes the wait entirely. The missing line is sonDegisim = millis();.'),
    },
    'm4h8d2-q5': {},
  }),
  // Hafta 8, ders 3 'kalibrasyon-besleme'
  ...tag(8, 'kalibrasyon-besleme', {
    'm4h8d3-q1': {},
    'm4h8d3-q2': {
      0: d('constrain-gereksiz-sanma', 'map\'in sonucunun 100\'ü aşamayacağını sanıyor.', 'Thinks map\'s result cannot exceed 100.', 'map sınırlamaz; ıslak ham değerde yaklaşık 101 verir ve constrain bunu 100\'e keser.', 'map does not clamp; at a wetter raw value it gives about 101 and constrain cuts it to 100.'),
      3: d('map-yuvarlar-sanma', 'map\'in sonucu yuvarladığını sanıyor.', 'Thinks map rounds the result.', 'map tam sayı bölmesi yapar ve kesiri atar: 24,9 yerine 24 olur.', 'map does integer division and drops the fraction: 24.9 becomes 24.'),
    },
    'm4h8d3-q3': {
      0: d('lab-sorun-cikmaz-sanma', 'Laboratuvarda sorun çıkmadıysa gerçek devrede de çıkmaz sanıyor.', 'Thinks no problem in the lab means no problem on real hardware.', 'Laboratuvarın 5V hattı ideal kaynaktır ve gerilim düşmez; bu yüzden sonuç hiçbir şey kanıtlamaz.', 'The lab\'s 5V rail is an ideal source and never sags, so the result proves nothing.'),
      3: d('kesin-sifirlanir-sanma', 'Gerçek devrede kartın kesinlikle sıfırlanacağını sanıyor.', 'Thinks the board will definitely reset on real hardware.', 'Gerçek devrede sorun çıkıp çıkmayacağı kaynağa ve motora bağlıdır; "kesinlikle" demek yanlıştır.', 'Whether it happens on real hardware depends on the supply and motor; saying "definitely" is wrong.'),
    },
    'm4h8d3-q4': {},
    'm4h8d3-q5': {},
  }),
  // Hafta 8, ders 4 'katmanli-hata-ayiklama'
  ...tag(8, 'katmanli-hata-ayiklama', {
    'm4h8d4-q1': {
      1: d('adres-cevap-kimlik-sanma', 'Adres cevap verdiyse cihazın doğru olduğunu sanıyor.', 'Thinks that if the address answers, the device is the right one.', 'Adres tamam, ama kimlik yazmacı beklenen değeri vermiyor; ilk başarısız katman 3\'tür.', 'The address is fine, but the identity register does not return the expected value; layer 3 is the first to fail.'),
      3: d('makullukle-baslama-sanma', 'Kimlik tutmasa da veri makullüğünü sınamanın yeterli olduğunu sanıyor.', 'Thinks checking data sanity is enough even if identity fails.', 'Cihazın kim olduğu bilinmiyorsa katman 4\'ü sınamanın anlamı yoktur.', 'If the device identity is unknown, testing layer 4 is meaningless.'),
    },
    'm4h8d4-q2': {},
    'm4h8d4-q3': {
      0: d('egik-sensor-g-sanma', 'Sensör eğikken de toplam ivmenin 1 g kaldığını sanıyor.', 'Thinks total acceleration stays 1 g even when the sensor is tilted.', 'Burada x, y, z birlikte kareköke girince g ≈ 1,22 olur ve aralığın dışına çıkar; HATA yazılır.', 'Here x, y, z together under the root give g ≈ 1.22, outside the range; HATA is printed.'),
    },
    'm4h8d4-q4': {
      3: d('xor-yerine-toplama-sanma', 'XOR yerine toplama kullanılması gerektiğini sanıyor.', 'Thinks addition should be used instead of XOR.', 'Sağlama baytı N ve veri baytlarının XOR\'udur; toplama başka bir yöntemdir ve tanımla uyuşmaz.', 'The checksum is the XOR of N and the data bytes; addition is a different method and does not match.'),
    },
    'm4h8d4-q5': {
      0: d('aradan-duzeliyor-sorun-yok-sanma', 'Arada düzeldiyse sorunun olmadığını sanıyor.', 'Thinks if it sometimes works, there is no problem.', '"Arada düzeliyor" kararsız bir katmanın işaretidir; kök neden bulunmazsa hata geri gelir.', '"Sometimes works" signals an unstable layer; without the root cause the fault returns.'),
      3: d('sensoru-atma-sanma', 'Sensörü hemen atmanın doğru çözüm olduğunu sanıyor.', 'Thinks throwing the sensor away is the right fix.', 'Hangi katmanın sorunlu olduğu bilinmeden sensörü atmak ölçüsüz bir tepkidir.', 'Throwing the sensor away without knowing which layer is faulty is a disproportionate reaction.'),
    },
  }),
  // Hafta 8, ders 5 'akilli-oda'
  ...tag(8, 'akilli-oda', {
    'm4h8d5-q1': {
      3: d('tek-esik-sanma', 'Fanın tek eşikle (28) açılıp kapandığını sanıyor.', 'Thinks the fan switches on and off at a single threshold (28).', '27 °C\'de fanın açık kalması histerezistir; tek eşik olsaydı 27\'de kapalı olurdu.', 'The fan staying on at 27 °C is hysteresis; with a single threshold it would be off at 27.'),
    },
    'm4h8d5-q2': {},
    'm4h8d5-q3': {
      0: d('eski-olcumu-kullanma-sanma', 'Sensör kopunca son iyi okumayı kullanmanın güvenli olduğunu sanıyor.', 'Thinks using the last good reading is safe when the sensor disconnects.', 'Eski değeri kullanmak gerçekle bağını koparır; fan kapalı kalmalı ve hata gösterilmelidir.', 'Using the old value loses touch with reality; the fan should stay off and the error shown.'),
      2: d('nan-sifir-kabul-sanma', 'Sensör hatasını sessizce 0 °C saymanın uygun olduğunu sanıyor.', 'Thinks silently treating a sensor error as 0 °C is fine.', 'Sessizce 0 °C kabul etmek hatayı gizler; kullanıcı hatadan haberdar edilmelidir.', 'Silently assuming 0 °C hides the error; the user should be told.'),
    },
    'm4h8d5-q4': {},
    'm4h8d5-q5': {},
  }),
]
