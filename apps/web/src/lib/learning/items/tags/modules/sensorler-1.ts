import type { ItemTag } from '../../../items'
import { d } from '../../course-tags'
import { moduleTagger } from '../../module-tags'
export const COURSE = 'sensorler-ve-projeler'
const tag = moduleTagger(COURSE)
export const ITEM_TAGS: ItemTag[] = [
  // Hafta 1, ders 1 'ultrasonik-prensip'
  ...tag(1, 'ultrasonik-prensip', {
    'm4h1d36-q1': {},
    'm4h1d36-q2': {},
    'm4h1d36-q3': {
      2: d('ses-yari-hizla-gider', 'Sesin havada yarı hızla gittiği için sonucun ikiye bölündüğünü sanıyor.', 'Thinks the result is halved because sound travels at half speed in air.', 'Ses yarıya düşmez. İkiye bölmenin nedeni, ölçülen sürenin hem gidiş hem dönüş yolunu içermesidir.', 'Sound does not slow to half. We halve because the measured time covers both the trip there and back.'),
      3: d('echo-sureyi-iki-kat-gosterir', 'ECHO bacağının süreyi kendiliğinden iki kat uzun gösterdiğini sanıyor.', 'Thinks the ECHO pin shows the time twice as long by itself.', 'ECHO bacağı süreyi doğru verir; sensör süreyi iki katına çıkarmaz. Süre sesin gidiş-dönüş yolunu içerdiği için ikiye bölünür.', 'The ECHO pin gives the time correctly and does not double it. It is halved because the time covers the round trip.'),
    },
    'm4h1d36-q4': {
      0: d('sicaklik-yonu-ters', 'Soğuk havada sesin daha hızlı gittiğini sanıyor.', 'Thinks sound travels faster in cold air.', "0 °C'de ses 343 m/s'den yavaştır, bu yüzden program mesafeyi büyük bulur. 96,5 sıcak havada çıkardı.", 'At 0 °C sound is slower than 343 m/s, so the program finds the distance too large. 96.5 would come out in hot air.'),
    },
    'm4h1d36-q5': {},
  }),
  // Hafta 1, ders 2 'pulsein-trig-echo'
  ...tag(1, 'pulsein-trig-echo', {
    'm4h1d37-q1': {
      0: d('zaman-asimi-sinirini-dondurur', "Zaman aşımında pulseIn'in zaman aşımı sınırını (30000) döndürdüğünü sanıyor.", 'Thinks pulseIn returns the timeout limit (30000) when it times out.', 'Zaman aşımı dolunca pulseIn 0 döndürür; bu ölçüm yok demektir. Sınır değeri döndürmez.', 'When the timeout expires pulseIn returns 0, which means no measurement. It does not return the limit value.'),
      3: d('zaman-asimi-sonsuz-bekler', "Yankı gelmezse pulseIn'in sonsuza kadar beklediğini sanıyor.", 'Thinks pulseIn waits forever if no echo comes.', 'Program sonsuza kadar beklemez; zaman aşımının amacı zaten bunu önlemektir.', 'The program does not wait forever; preventing that is the purpose of the timeout.'),
    },
    'm4h1d37-q2': {},
    'm4h1d37-q3': {
      0: d('zaman-asimi-cok-kucuk', "Yankı yokken LED'in yanmasının nedeninin zaman aşımı değerinin küçük olması olduğunu sanıyor.", 'Thinks the LED lights with no echo because the timeout value is too small.', "Zaman aşımı değeri yeterlidir. Sorun, yankı gelmeyince çıkan 0 değerinin 0 cm sayılıp 30'dan küçük bulunmasıdır.", 'The timeout value is fine. The problem is that the 0 returned with no echo is treated as 0 cm and found smaller than 30.'),
    },
    'm4h1d37-q4': {
      0: d('gidis-donus-unutma', 'Gidiş-dönüş süresini ikiye bölmenin gerekmediğini sanıyor.', 'Thinks the round-trip time does not need to be halved.', '150.0 ikiye bölmeyi unutmaktır. Süre gidiş ve dönüşü içerdiği için sonuç ikiye bölünür.', '150.0 comes from forgetting to halve. The time covers the trip there and back, so the result is halved.'),
      2: d('println-keser', "println'in ondalık basamağı yuvarlamak yerine kestiğini sanıyor.", 'Thinks println truncates the decimal instead of rounding.', 'Arduino yuvarlar: 74,98 bir ondalık basamakla 75.0 yazılır, 74.9 değil.', 'Arduino rounds: 74.98 prints as 75.0 with one decimal, not 74.9.'),
    },
    'm4h1d37-q5': {},
  }),
  // Hafta 1, ders 3 'medyan-filtre'
  ...tag(1, 'medyan-filtre', {
    'm4h1d38-q1': {},
    'm4h1d38-q2': {},
    'm4h1d38-q3': {
      3: d('medyan-tek-dogru-yeter', 'Pencerede tek bir doğru değer kalsa bile medyanın doğru çıkacağını sanıyor.', 'Thinks the median is right even if just one correct value is left in the window.', 'Yanlışlar çoğunluk olunca ortadaki değer de yanlış çıkar. 7 elemanlı pencerede en çok 3 yanlış affedilir.', 'When the wrong values are the majority the middle value is wrong too. A 7-element window forgives at most 3 wrong values.'),
    },
    'm4h1d38-q4': {
      0: d('medyan-aykiri-hep-eler', 'Medyanın aykırı değerleri her zaman elediğini sanıyor.', 'Thinks the median always removes outliers.', '3 elemanlı pencerede iki yanlış değer çoğunluk olur ve medyan da yanılır. Bu pencere en çok 1 yanlışı affeder.', 'In a 3-element window two wrong values are the majority and the median is wrong too. This window forgives at most 1 wrong value.'),
      2: d('medyan-ortalama-karisimi', 'Medyan ile ortalamayı aynı şey sanıyor.', 'Thinks the median and the mean are the same thing.', "150 ortalama olurdu; kod medyan hesaplıyor ve ortadaki değer 200'dür.", '150 would be the mean; the code computes the median and the middle value is 200.'),
    },
    'm4h1d38-q5': {},
  }),
  // Hafta 1, ders 4 'servo-sonar'
  ...tag(1, 'servo-sonar', {
    'm4h1d39-q1': {},
    'm4h1d39-q2': {},
    'm4h1d39-q3': {
      2: d('medyan-ortalama-karisimi', 'Üç ölçümün ortancasını ortalama sanıyor.', 'Thinks the median of three readings is their mean.', '157 ortalamadır. Medyan sıralamada ortadaki değerdir, yani 36.', '157 is the mean. The median is the middle value when sorted, which is 36.'),
    },
    'm4h1d39-q4': {},
    'm4h1d39-q5': {
      0: d('servo-adimda-durmaz', 'Servonun 30° adımlarda hiç durmadığı için ince nesneyi kaçırdığını sanıyor.', 'Thinks the servo misses the thin object because it never stops at the 30° steps.', 'Servo her adımda durur ve ölçüm yapılır; sorun durma değil, ışının konisinin adımlar arasındaki açıyı kapsamamasıdır.', 'The servo does stop at each step and a measurement is taken; the problem is not stopping but that the beam cone does not cover the angle between steps.'),
      3: d('delay-olcumu-iptal-eder', 'delay(300) beklemesinin ölçümü iptal ettiğini sanıyor.', 'Thinks the delay(300) wait cancels the measurement.', 'delay yalnız programı bekletir; ölçümü iptal etmez. İnce nesnenin kaçması açı adımının koniden büyük olmasından gelir.', 'delay only makes the program wait; it does not cancel the measurement. The thin object is missed because the angle step is larger than the cone.'),
      2: d('ince-nesne-hep-400', "HC-SR04'ün ince nesneleri her zaman 400 cm gösterdiğini sanıyor.", 'Thinks the HC-SR04 always shows thin objects as 400 cm.', 'Sorun sensörün sabit bir değer göstermesi değil; ışın koni biçimindedir ve adımlar arasında kör bölge kalabilir.', 'The problem is not a fixed value from the sensor; the beam is cone-shaped and blind gaps can remain between steps.'),
    },
  }),
  // Hafta 1, ders 5 'park-sensoru'
  ...tag(1, 'park-sensoru', {
    'm4h1d40-q1': {},
    'm4h1d40-q2': {
      0: d('delay-bloklamaz', 'delay(40) kullanmanın programı durdurmadığını sanıyor.', 'Thinks using delay(40) does not stop the program.', 'delay() programı bloklar. Bip sırasında ölçüm ve ekran çalışamaz; çözüm millis() farkına bakmaktır.', 'delay() blocks the program. During the beep the measurement and display cannot run; the fix is to check the millis() difference.'),
    },
    'm4h1d40-q3': {},
    'm4h1d40-q4': {},
    'm4h1d40-q5': {
      0: d('lcd-eskiyi-siler', "LCD'nin yeni yazıdan önce eski satırı kendiliğinden sildiğini sanıyor.", 'Thinks the LCD erases the old line by itself before new text.', 'LCD yazılan karakterlerin üstüne yazar, kalanları silmez. Bu yüzden eski yazının sonu ekranda kalır.', 'The LCD writes over characters and does not erase the rest. So the end of the old text stays on the screen.'),
      2: d('lcd-yeni-yazi-gorunmez', 'İkinci yazının ekranda hiç görünmeyeceğini sanıyor.', 'Thinks the second text will never appear on the screen.', 'Yeni yazı ilk dört karakterin üstüne yazılır ve görünür; yalnız eski yazının kalan harfleri de durur.', 'The new text is written over the first four characters and is visible; only the rest of the old text also remains.'),
    },
  }),
  // Hafta 2, ders 1 'pir-hareket'
  ...tag(2, 'pir-hareket', {
    'm4h2d1-q1': {
      0: d('pir-ses-gonderir', "PIR'ın HC-SR04 gibi ses gönderip yankısını dinlediğini sanıyor.", 'Thinks the PIR sends sound and listens for the echo like an HC-SR04.', "PIR pasiftir: kendisi bir şey göndermez, yalnız kızılötesi ışınımdaki değişimi dinler. Yankı bekleyen sensör HC-SR04'tür.", 'The PIR is passive: it sends nothing and only listens for changes in infrared radiation. The echo-based sensor is the HC-SR04.'),
    },
    'm4h2d1-q2': {
      0: d('pullup-her-sorunu-cozer', 'INPUT_PULLUP kullanmanın her giriş sorununu çözdüğünü sanıyor.', 'Thinks INPUT_PULLUP fixes every input problem.', "INPUT_PULLUP pini etkilemez; PIR'ın çıkışını modül sürer. Sorun ısınma sırasındaki güvenilmez çıkıştır.", 'INPUT_PULLUP does not matter here; the module drives the PIR output. The problem is the unreliable output during warm-up.'),
      3: d('delay-her-sorunu-cozer', 'Her tura delay(1000) koymanın ısınma sorununu çözdüğünü sanıyor.', 'Thinks adding delay(1000) to every loop fixes the warm-up problem.', 'delay(1000) sorunu çözmez, yalnız programı bloklar. Isınma süresi dolana kadar okuma yok sayılmalıdır.', 'delay(1000) does not fix it and only blocks the program. The reading must be ignored until warm-up is over.'),
    },
    'm4h2d1-q3': {},
    'm4h2d1-q4': {
      0: d('seviye-kenar-karisimi', 'Kodun HIGH kaldığı her tur için satır yazdığını sanıyor.', 'Thinks the code prints a line for every loop while the pin stays HIGH.', 'Kod seviyeyi değil kenarı (değişimi) yazdırır. HIGH üç tur sürse bile yalnız geçişte bir kez A yazılır.', 'The code prints the edge (the change), not the level. Even if HIGH lasts three loops, A is printed once at the transition.'),
    },
    'm4h2d1-q5': {},
  }),
  // Hafta 2, ders 2 'ir-engel-esik'
  ...tag(2, 'ir-engel-esik', {
    'm4h2d2-q1': {
      0: d('ir-engel-mesafe-verir', 'IR engel modülünün santimetre cinsinden mesafe verdiğini sanıyor.', 'Thinks the IR obstacle module gives distance in centimetres.', "IR engel modülünün dijital çıkışı yalnız engel var/yok der. Mesafeyi santimetre veren HC-SR04'tür.", "The IR obstacle module's digital output only says obstacle present/absent. The HC-SR04 gives distance in centimetres."),
      2: d('ir-ses-karisimi', 'IR engel modülünün ses kullandığını sanıyor.', 'Thinks the IR obstacle module uses sound.', 'IR engel modülü kızılötesi ışık kullanır, ses değil. HC-SR04 ise ses kullanır.', 'The IR obstacle module uses infrared light, not sound. The HC-SR04 uses sound.'),
    },
    'm4h2d2-q2': {
      0: d('ir-ses-karisimi', 'IR engel modülünün ses dalgasıyla çalıştığını sanıyor.', 'Thinks the IR obstacle module works with sound waves.', 'Modül ışığın yansımasına bakar. Koyu ve parlak yüzey ışığı geri döndürmez, yansıma eşiği aşamaz.', 'The module looks at reflected light. A dark, shiny surface does not reflect light back, so the reflection cannot pass the threshold.'),
      2: d('pullup-her-sorunu-cozer', 'INPUT_PULLUP eksikliğinin siyah kutuyu algılamamayı açıkladığını sanıyor.', 'Thinks a missing INPUT_PULLUP explains why the black box is not detected.', 'Sorun kodda değil yüzeydedir: siyah yüzey az yansıtır. Yüzey etkisi donanımın bilinen bir özelliğidir.', 'The problem is the surface, not the code: a black surface reflects little. The surface effect is a known property of the hardware.'),
    },
    'm4h2d2-q3': {},
    'm4h2d2-q4': {
      0: d('yakinlik-okuma-ters', 'AO okumasının yakınlık arttıkça azaldığını sanıyor.', 'Thinks the AO reading decreases as proximity increases.', "Bu parçada AO gerilimi yakınlıkla artar. Yakınlık 0,4 iken okuma 600'ün altındadır (N), 0,8 iken üstündedir (Y).", 'On this part the AO voltage rises with proximity. At 0.4 the reading is below 600 (N), at 0.8 it is above (Y).'),
    },
    'm4h2d2-q5': {},
  }),
  // Hafta 2, ders 3 'reed-limit-anahtar'
  ...tag(2, 'reed-limit-anahtar', {
    'm4h2d3-q1': {
      0: d('pullup-kapali-kontak-high', 'Kontak kapanınca INPUT_PULLUP pininin HIGH okuduğunu sanıyor.', 'Thinks an INPUT_PULLUP pin reads HIGH when the contact closes.', "Mıknatıs kontağı kapatınca pin GND'ye bağlanır ve LOW okunur. HIGH, kontak açıkken iç pull-up ile okunur.", 'When the magnet closes the contact the pin connects to GND and reads LOW. HIGH is read with the contact open, through the internal pull-up.'),
    },
    'm4h2d3-q2': {
      0: d('nc-kablo-kesilmesi-fark-etmez', 'NC kontağın kablosu kesilince sistemin hiçbir şey fark etmediğini sanıyor.', 'Thinks the system notices nothing when an NC contact wire is cut.', 'Kablo kopunca devre açılır, pin HIGH okur ve sistem bunu ihlal sayar; alarm çalar.', 'When the wire is cut the circuit opens, the pin reads HIGH and the system counts it as a violation; the alarm sounds.'),
      1: d('nc-kopuk-kablo-low', 'Kopan kablonun pini LOW yaptığını sanıyor.', 'Thinks a cut wire makes the pin read LOW.', "Kablo kopunca pin GND'ye bağlı kalmaz; INPUT_PULLUP pini HIGH yapar ve bu ihlal sayılır.", 'A cut wire no longer connects the pin to GND; INPUT_PULLUP makes it HIGH and that counts as a violation.'),
    },
    'm4h2d3-q3': {},
    'm4h2d3-q4': {
      0: d('pullup-ters-okuma', 'Kontak açıkken INPUT_PULLUP pininin LOW okuduğunu sanıyor.', 'Thinks an INPUT_PULLUP pin reads LOW when the contact is open.', 'İşaretsizken kontak açıktır ve pin HIGH okunur (acik). Kutu işaretlenince pin LOW olur (kapali).', 'With the box unchecked the contact is open and the pin reads HIGH (acik). When checked the pin goes LOW (kapali).'),
    },
    'm4h2d3-q5': {},
  }),
  // Hafta 2, ders 4 'vl53l0x-tof'
  ...tag(2, 'vl53l0x-tof', {
    'm4h2d4-q1': {
      0: d('i2c-adres-karisimi', "VL53L0X'in adresinin BMP280'ininkiyle (0x76) aynı olduğunu sanıyor.", 'Thinks the VL53L0X has the same address as the BMP280 (0x76).', "VL53L0X'in varsayılan adresi 0x29'dur. 0x76 BMP280'e aittir.", 'The VL53L0X default address is 0x29. 0x76 belongs to the BMP280.'),
      2: d('i2c-adres-karisimi', "VL53L0X'in adresinin I2C LCD'ninkiyle (0x27) aynı olduğunu sanıyor.", 'Thinks the VL53L0X has the same address as the I2C LCD (0x27).', "0x27 LCD'ye aittir. VL53L0X 0x29'da görünür; adresler farklı olduğu için hepsi aynı hatta bulunabilir.", '0x27 belongs to the LCD. The VL53L0X shows at 0x29; since addresses differ they can all share the same bus.'),
    },
    'm4h2d4-q2': {},
    'm4h2d4-q3': {},
    'm4h2d4-q4': {
      3: d('serial-i2c-karisimi', "Serial.begin(9600) çağrısının I2C'yi kapattığını sanıyor.", 'Thinks Serial.begin(9600) turns off I2C.', 'Seri port ile I2C ayrı iş görür. Eksik olan, I2C hattını başlatan Wire.begin() çağrısıdır.', 'Serial and I2C do separate jobs. What is missing is the Wire.begin() call that starts the I2C bus.'),
    },
    'm4h2d4-q5': {
      0: d('zaman-asimli-okuma-gecerli', 'timeoutOccurred() true olsa bile dönen sayının gerçek mesafe olduğunu sanıyor.', 'Thinks the returned number is a real distance even when timeoutOccurred() is true.', 'Zaman aşımında okuma zamanında bitmemiştir; dönen sayı gerçek bir mesafe değildir. O turdaki karar atlanmalıdır.', 'On timeout the reading did not finish in time; the returned number is not a real distance. The decision for that loop must be skipped.'),
    },
  }),
  // Hafta 2, ders 5 'hirsiz-alarmi'
  ...tag(2, 'hirsiz-alarmi', {
    'm4h2d5-q1': {
      0: d('alarm-sensor-normale-donunce-susar', 'Sensörler normale dönünce alarmın hemen kapandığını sanıyor.', 'Thinks the alarm switches off at once when the sensors return to normal.', 'ALARM mandal gibi çalışır: şifre girilene ya da süre dolana kadar sürer. Böylece hırsız kapıyı kapatsa bile alarm susmaz.', 'ALARM works like a latch: it lasts until the password is entered or the time runs out. So it does not stop even if the thief closes the door.'),
      1: d('alarm-sensor-normale-donunce-susar', 'Hırsız kaçınca sistemin kendiliğinden devre dışı kaldığını sanıyor.', 'Thinks the system disables itself once the thief leaves.', 'Sistem şifre ya da süre dolmadan devre dışı kalmaz; alarm çalmaya devam eder.', 'The system does not disable itself before the password or the time limit; the alarm keeps sounding.'),
    },
    'm4h2d5-q2': {},
    'm4h2d5-q3': {
      0: d('sifre-penceresi-ilk-basistan-sayilir', 'Üçüncü basışın hâlâ ilk basışın penceresi içinde sayıldığını sanıyor.', 'Thinks the third press still counts inside the window of the first press.', 't = 3200 ms ilk basıştan 3000 ms\'den fazla sonradır; pencere dışıdır ve sayaç 1\'den yeniden başlar.', 't = 3200 ms is more than 3000 ms after the first press; it is outside the window and the counter restarts from 1.'),
      1: d('sifre-her-basista-acilir', 'Her basışta tamam() çağrıldığı için şifrenin hemen kabul edildiğini sanıyor.', 'Thinks the code is accepted at once because tamam() is called on every press.', 'tamam() yalnız basis >= 3 olunca true döndürür. İlk iki basışta sayaç 1 ve 2 olduğundan çıktı H olur.', 'tamam() returns true only when basis >= 3. On the first two presses the counter is 1 and 2, so the output is H.'),
      3: d('sifre-yeni-pencere-basisi-atlama', 'Pencere dışı basışın yeni pencerede sayılmadığını, 3500 ms basışında şifrenin tamamlandığını sanıyor.', 'Thinks the press outside the window is not counted, and the code completes at the 3500 ms press.', 't = 3200 ms basışı yeni pencerenin ilk basışıdır (basis = 1); t = 3500 ms ikinci basış olur, E için üçüncü basış gerekir ve o t = 4000 ms\'de gelir.', 'The t = 3200 ms press is the first press of the new window (basis = 1); t = 3500 ms is only the second, and the third needed for E comes at t = 4000 ms.'),
    },
    'm4h2d5-q4': {},
    'm4h2d5-q5': {},
  }),
  // Hafta 3, ders 1 'dht-sicaklik-nem'
  ...tag(3, 'dht-sicaklik-nem', {
    'm4h3d46-q1': {
      0: d('dht-hata-sifir-doner', "Başarısız DHT okumasında readTemperature()'ın 0 döndürdüğünü sanıyor.", 'Thinks readTemperature() returns 0 on a failed DHT reading.', 'Başarısız okumada kütüphane NaN döndürür, 0 değil. Bu yüzden isnan() ile denetlenir.', 'On a failed reading the library returns NaN, not 0. That is why it is checked with isnan().'),
      2: d('dht-hata-programi-durdurur', 'Başarısız okumanın programı durdurduğunu sanıyor.', 'Thinks a failed reading stops the program.', 'Program durmaz; yalnız NaN döner. Değer kullanılmadan önce isnan() ile denetlenmelidir.', 'The program does not stop; only NaN is returned. The value must be checked with isnan() before use.'),
    },
    'm4h3d46-q2': {
      2: d('dht-hata-sifir-doner', 'Sensör cevap vermeyince 0.00 yazılacağını sanıyor.', 'Thinks 0.00 will be printed when the sensor does not answer.', 'Kütüphane 0 değil NaN döndürür ve program HATA yazar; 0.00 görünmez.', 'The library returns NaN, not 0, and the program prints HATA; 0.00 does not appear.'),
      3: d('nan-yazdirilir', 'Sensör cevap vermese de ekrana nan yazılacağını sanıyor.', 'Thinks nan will be printed even if the sensor does not answer.', 'isnan(t) doğru olduğundan HATA yazılır; t * 2 satırına hiç gelinmez, bu yüzden nan görünmez.', 'Since isnan(t) is true, HATA is printed; the t * 2 line is never reached, so nan does not appear.'),
    },
    'm4h3d46-q3': {
      2: d('isnan-gereksiz', 'isnan denetiminin gereksiz olduğunu sanıyor.', 'Thinks the isnan check is unnecessary.', "isnan denetimi tam tersine gereklidir; başarısız okumada NaN gelir. Hata 500 ms'lik kısa bekleme aralığındadır.", 'The isnan check is in fact needed; a failed reading gives NaN. The error is the short 500 ms interval.'),
    },
    'm4h3d46-q4': {},
    'm4h3d46-q5': {
      0: d('basamak-sayisi-dogruluk-sanma', 'Ekranda görülen basamak sayısının sensörün doğruluğunu gösterdiğini sanıyor.', 'Thinks the number of digits on the screen shows how accurate the sensor is.', 'Basamak sayısı ayrıntıyı gösterir, gerçeğe yakınlığı değil. Doğruluk için veri sayfasına bakılır.', 'The digit count shows detail, not closeness to the truth. Accuracy comes from the datasheet.'),
    },
  }),
  // Hafta 3, ders 2 'bmp280-basinc'
  ...tag(3, 'bmp280-basinc', {
    'm4h3d47-q1': {
      0: d('bmp-varsayilan-adres', "Yalnız bmp.begin() yazılınca 0x76 adresindeki sensörün bulunacağını sanıyor.", 'Thinks bmp.begin() alone will find a sensor at address 0x76.', "Kütüphanenin varsayılan adresi 0x77'dir. Sensör 0x76'daysa begin() onu göremez; bmp.begin(0x76) yazmak gerekir.", 'The library default address is 0x77. If the sensor is at 0x76 begin() cannot see it; bmp.begin(0x76) is needed.'),
      2: d('bmp-adres-kendiliginden-degisir', 'Sensörün adresini kendiliğinden değiştirebildiğini sanıyor.', 'Thinks the sensor can change its address by itself.', 'Sensör adres değiştirmez. Adres kodda doğru verilmelidir.', 'The sensor does not change its address. The address must be given correctly in the code.'),
    },
    'm4h3d47-q2': {},
    'm4h3d47-q3': {
      1: d('bulunamayan-sensor-sifir-okur', 'Sensör yokken her saniye 0.0 yazılacağını sanıyor.', 'Thinks 0.0 is printed every second when the sensor is missing.', 'hazir false olduğu için loop() return ile çıkar; okuma yapılmaz ve sayı yazılmaz.', 'Because hazir is false, loop() exits with return; no reading is made and no number is printed.'),
      2: d('setup-her-saniye-calisir', 'setup() içindeki mesajın her saniye tekrarlandığını sanıyor.', 'Thinks the message in setup() is repeated every second.', 'setup() yalnız bir kez çalışır; mesaj bir kez yazılır. Tekrar eden loop() ise return ile çıkar.', 'setup() runs only once, so the message prints once. The repeating loop() exits with return.'),
    },
    'm4h3d47-q4': {
      0: d('pa-hpa-bolme-gereksiz', "Pa'dan hPa'ya bölmenin gereksiz olduğunu sanıyor.", 'Thinks dividing to convert Pa to hPa is unnecessary.', "Satır 1'deki bölme Pa'dan hPa'ya doğru çevirmedir. Hata, readAltitude'a hPa yerine Pa verilmesindedir.", 'The division in line 1 is the correct Pa-to-hPa conversion. The error is giving readAltitude Pa instead of hPa.'),
    },
    'm4h3d47-q5': {},
  }),
  // Hafta 3, ders 3 'analog-toprak-yagmur'
  ...tag(3, 'analog-toprak-yagmur', {
    'm4h3d48-q1': {
      0: d('islakta-deger-hep-artar', 'Toprak nemi sensörünün ıslandıkça değerinin her zaman arttığını sanıyor.', "Thinks a soil moisture sensor's value always rises as it gets wet.", 'Sensör yönü modülden modüle değişir. Bu modül ıslandıkça değer düşen türdendir ve bozuk değildir.', 'The direction differs from module to module. This module drops as it gets wet and is not faulty.'),
    },
    'm4h3d48-q2': {},
    'm4h3d48-q3': {
      0: d('esik-yonu-karisimi', 'Yağmur okuması 700 iken VAR yazılacağını sanıyor.', 'Thinks VAR is printed when the rain reading is 700.', "Bu sensörde yağmurda değer düşer; 700, 600'den küçük olmadığı için YOK yazılır.", 'On this sensor the value drops in rain; 700 is not below 600, so YOK is printed.'),
    },
    'm4h3d48-q4': {},
    'm4h3d48-q5': {
      1: d('esigi-bir-oynatmak-yeter', 'Eşiği 1 birim kaydırmanın titremeyi bitireceğini sanıyor.', 'Thinks moving the threshold by 1 unit will stop the jitter.', 'Eşiği 1 birim oynatmak aynı sorunu başka bir değerde yaşatır. İki eşik arasında durum korunur ve titreme kesilir.', 'Moving the threshold by 1 unit gives the same problem at another value. With two thresholds the state is kept in between and the jitter stops.'),
    },
  }),
  // Hafta 3, ders 4 'sayfali-ekran'
  ...tag(3, 'sayfali-ekran', {
    'm4h3d49-q1': {},
    'm4h3d49-q2': {
      0: d('uno-snprintf-float', "Uno'da snprintf'in %f ile ondalık sayı yazabildiğini sanıyor.", 'Thinks snprintf on the Uno can print decimals with %f.', "Uno'nun snprintf'i %f ile ondalık yazamaz, yerine ? koyar. Ondalık sayı için önce dtostrf kullanılır.", 'The Uno snprintf cannot print decimals with %f and puts ? instead. For decimals dtostrf is used first.'),
    },
    'm4h3d49-q3': {},
    'm4h3d49-q4': {},
    'm4h3d49-q5': {},
  }),
  // Hafta 3, ders 5 'hava-istasyonu'
  ...tag(3, 'hava-istasyonu', {
    'm4h3d50-q1': {},
    'm4h3d50-q2': {},
    'm4h3d50-q3': {
      0: d('acma-esigi-ust-sanma', 'Açma koşulunda da üst eşiğin kullanılması gerektiğini sanıyor.', 'Thinks the upper threshold should also be used in the opening condition.', 'Açma koşulu (satır 1) doğrudur. Hata, kapatma koşulunun da ESIK_ALT kullanmasıdır; doğrusu ESIK_UST olmalı.', 'The opening condition (line 1) is correct. The error is that the closing condition also uses ESIK_ALT; it must use ESIK_UST.'),
    },
    'm4h3d50-q4': {},
    'm4h3d50-q5': {
      0: d('tone-delay-ses-yok', "tone ile delay birlikte kullanılınca buzzer'ın hiç ses çıkarmayacağını sanıyor.", 'Thinks the buzzer makes no sound when tone is used with delay.', "Buzzer ses çıkarır; sorun delay'in programı 200 ms bekletip buton ve ölçümü durdurmasıdır.", 'The buzzer does make sound; the problem is that delay holds the program for 200 ms and stops the button and measurement.'),
    },
  }),
  // Hafta 4, ders 1 'isik-histerezis'
  ...tag(4, 'isik-histerezis', {
    'm4h4d1-q1': {
      1: d('ldr-isikla-deger-azalir', 'Işık artınca analogRead değerinin küçüldüğünü sanıyor.', 'Thinks the analogRead value gets smaller as light increases.', "Işık artınca LDR'nin direnci düşer, A1'e giden gerilim yükselir ve değer büyür. LDR GND tarafında olsaydı yön tersine dönerdi.", 'With more light the LDR resistance drops, the voltage at A1 rises and the value grows. With the LDR on the GND side the direction would reverse.'),
    },
    'm4h4d1-q2': {},
    'm4h4d1-q3': {
      3: d('ters-esik-derleme-hatasi', 'Açma ve kapama eşikleri ters yazılırsa kodun derlenmeyeceğini sanıyor.', 'Thinks the code will not compile if the opening and closing thresholds are swapped.', 'Kod derlenir; hata yalnız davranıştadır. Ters eşikler ölü bölgeyi tersine çevirir ve LED her turda değişir.', 'The code compiles; the error is only in behaviour. Swapped thresholds reverse the dead band and the LED changes every loop.'),
    },
    'm4h4d1-q4': {
      2: d('analog-pin-digitalread', 'Analog bir sensörü digitalRead ile okumanın doğru olduğunu sanıyor.', 'Thinks reading an analog sensor with digitalRead is right.', 'Sensör analog okunur; analogRead doğrudur. Hata karşılaştırma yönünün ters olmasıdır.', 'The sensor is read with analogRead, which is correct. The error is the reversed comparison direction.'),
    },
    'm4h4d1-q5': {
      0: d('tek-esik-yeter', 'Gürültülü ortamda tek eşiğin yeterli olduğunu sanıyor.', 'Thinks a single threshold is enough in a noisy environment.', 'Tek eşikte (0 birim bant) gürültü titremeyi sürdürür. Bant gürültünün genişliğinden büyük olmalıdır.', 'With a single threshold (a 0-unit band) the noise keeps the jitter going. The band must be wider than the noise.'),
      1: d('bant-gurultuden-dar', 'Gürültüden dar bir bandın titremeyi bitirdiğini sanıyor.', 'Thinks a band narrower than the noise stops the jitter.', '30 birim 80 birimlik gürültüden dardır; titreme sürer. Bant gürültüden büyük olmalıdır.', '30 units is narrower than the 80-unit noise; the jitter continues. The band must be bigger than the noise.'),
    },
  }),
  // Hafta 4, ders 2 'ses-alkis'
  ...tag(4, 'ses-alkis', {
    'm4h4d2-q1': {},
    'm4h4d2-q2': {},
    'm4h4d2-q3': {
      1: d('abs-eksik-sapma-negatif', 'Alkış süresinin 0 çıkmasının abs() eksikliğinden olduğunu sanıyor.', 'Thinks the clap duration coming out as 0 is due to a missing abs().', 'Sorun sapmanın işareti değil; sonYuksek yalnız olay başında ayarlandığı için süre hep 0 olur.', 'The problem is not the sign of the deviation; sonYuksek is set only at the start of the event so the duration is always 0.'),
    },
    'm4h4d2-q4': {
      1: d('aralik-baslangic-karisimi', "İlk alkıştan 5 saniye sonra gelen ikinci alkışın LED'i değiştireceğini sanıyor.", 'Thinks a second clap 5 seconds after the first will toggle the LED.', "Başlangıçlar arası süre 5000 ms, ARALIK'tan (3000) uzundur; LED değişmez.", 'The time between starts is 5000 ms, longer than ARALIK (3000); the LED does not change.'),
      2: d('gec-alkis-unutulur', 'Geç gelen ikinci alkışın tamamen yok sayıldığını sanıyor.', 'Thinks a late second clap is completely ignored.', 'İkinci alkış da bir alkıştır: yeni ilk alkış olarak kaydedilir ve 3 saniye içinde gelecek alkışla çift oluşturabilir.', 'The second clap is still a clap: it is saved as a new first clap and can form a pair with a clap within 3 seconds.'),
    },
    'm4h4d2-q5': {},
  }),
  // Hafta 4, ders 3 'mq2-gaz'
  ...tag(4, 'mq2-gaz', {
    'm4h4d3-q1': {},
    'm4h4d3-q2': {
      0: d('yumusatma-aninda-yetisir', "Yumuşatılmış değerin ilk adımda hemen 300'e çıktığını sanıyor.", 'Thinks the smoothed value jumps to 300 in the first step.', 'Yumuşatma değeri her adımda yalnız bir kısım yaklaştırır: 140, 172, 198. Bu yüzden tek sıçramada değil kalıcı artışta alarm verir.', 'Smoothing moves the value only part of the way each step: 140, 172, 198. So it alarms on a lasting rise, not a single spike.'),
    },
    'm4h4d3-q3': {
      2: d('baz-fabrikada-olculur', 'Baz değerin yalnız fabrikada ölçüldüğünü sanıyor.', 'Thinks the baseline is measured only at the factory.', 'Baz, ısınma bittikten sonra sensörün bulunduğu temiz havada ölçülür.', 'The baseline is measured in the clean air where the sensor sits, after warm-up.'),
      3: d('analogread-isinmadan-calismaz', "analogRead'in sensör ısınmadan çalışmadığını sanıyor.", 'Thinks analogRead does not work before the sensor warms up.', 'analogRead her zaman çalışır; sorun ısınmamış sensörün kararsız değer vermesi ve bazın yanlış çıkmasıdır.', 'analogRead always works; the problem is that an unwarmed sensor gives unstable values and the baseline comes out wrong.'),
    },
    'm4h4d3-q4': {},
    'm4h4d3-q5': {
      0: d('okuma-ppm-sanma', 'Analog okumanın doğrudan ppm değeri olduğunu sanıyor.', 'Thinks the analog reading is directly a ppm value.', 'ppm için veri sayfası eğrisi, gaz türü ve kalibrasyon gerekir. Bu devrede yalnız bazın kaç katı olduğu söylenebilir.', 'ppm needs a datasheet curve, the gas type and calibration. In this circuit only how many times the baseline it is can be said.'),
      1: d('okuma-ppm-sanma', "Okumayı 100'e bölünce ppm elde edildiğini sanıyor.", 'Thinks dividing the reading by 100 gives ppm.', 'Böyle bir dönüşüm uydurmadır; kalibrasyon yoksa ppm söylenemez.', 'Such a conversion is made up; without calibration ppm cannot be given.'),
    },
  }),
  // Hafta 4, ders 4 'alev-coklu-esik'
  ...tag(4, 'alev-coklu-esik', {
    'm4h4d4-q1': {},
    'm4h4d4-q2': {
      0: d('histerezis-yok-tek-esik', "Seviyenin 300'ün altına inince hemen NORMAL'e döndüğünü sanıyor.", 'Thinks the level returns to NORMAL as soon as it drops below 300.', "UYARI'dan çıkmak için kapama eşiği olan 250'nin altına inmek gerekir; 280'de UYARI sürer.", 'To leave WARNING the value must drop below the closing threshold of 250; at 280 WARNING continues.'),
      1: d('seviye-hic-dusmez', 'Seviyenin bir kez yükselince hiç düşmediğini sanıyor.', 'Thinks the level never falls once it has risen.', "Değer kapama eşiğinin altına inince seviye düşer: 240'ta NORMAL, 480'de TEHLIKE'den UYARI'ya.", 'The level falls once the value drops below the closing threshold: NORMAL at 240, WARNING from DANGER at 480.'),
    },
    'm4h4d4-q3': {
      0: d('acma-esigi-kucuk-suclu', "UYARI LED'inin yanıp sönmesinden açma eşiğinin küçük olmasının sorumlu olduğunu sanıyor.", 'Thinks the warning LED blinks because the opening threshold is too small.', 'uyariAc sorun değildir. Sorun, kapama eşiğinin (350) açma eşiğinden (300) büyük yazılmasıdır.', 'uyariAc is not the problem. The problem is that the closing threshold (350) is larger than the opening threshold (300).'),
      2: d('kapama-acmadan-kucuk-olmali', 'Tehlike kapama eşiğinin açma eşiğinden küçük olmasının yanlış olduğunu sanıyor.', 'Thinks the danger closing threshold being smaller than the opening threshold is wrong.', 'tehlikeKapat < tehlikeAc doğru yazılmıştır; kapama eşiği açma eşiğinden küçük olmalıdır.', 'tehlikeKapat < tehlikeAc is correct; the closing threshold must be smaller than the opening threshold.'),
    },
    'm4h4d4-q4': {
      1: d('yon-farki-icin-kodu-yeniden-yazma', "Farklı yönlü modül için seviyeBul'u baştan yazmak gerektiğini sanıyor.", 'Thinks a module with a different direction needs seviyeBul rewritten.', 'Yön farkı siddet() içinde tek yerde çözülür. ALEVDE_DUSER false olunca geri kalan kod aynen çalışır.', 'The direction difference is solved in one place in siddet(). With ALEVDE_DUSER false the rest of the code runs unchanged.'),
      2: d('yon-farki-icin-kodu-yeniden-yazma', 'Yön farkı için bütün eşikleri tek tek ters çevirmek gerektiğini sanıyor.', 'Thinks every threshold must be flipped one by one to handle a different direction.', 'Eşikleri çevirmek hata ve tekrar demektir. Yön siddet() içinde bir kez düzeltilir.', 'Flipping thresholds means errors and repetition. The direction is fixed once inside siddet().'),
    },
    'm4h4d4-q5': {
      2: d('enum-karsilastirilamaz', 'enum değerlerinin karşılaştırılamayacağını sanıyor.', 'Thinks enum values cannot be compared.', 'enum değerleri 0, 1, 2 sayılarıdır ve sayı gibi karşılaştırılır; derleme hatası olmaz.', 'enum values are the numbers 0, 1, 2 and compare like numbers; there is no compile error.'),
    },
  }),
  // Hafta 4, ders 5 'yangin-gaz-paneli'
  ...tag(4, 'yangin-gaz-paneli', {
    'm4h4d5-q1': {
      0: d('genel-durum-diger-sensorlere-bakar', 'Diğer sensörler normalse alev TEHLIKE olsa bile genel durumun normal olduğunu sanıyor.', 'Thinks the overall state is normal if the other sensors are normal, even when flame is DANGER.', 'Genel durum en kötü seviyedir: TEHLIKE. Kırmızı LED yanar ve buzzer sürekli çalar.', 'The overall state is the worst level: DANGER. The red LED lights and the buzzer sounds continuously.'),
      3: d('role-alev-icin-calisir', 'Rölenin alev seviyesine göre de açıldığını sanıyor.', 'Thinks the relay is also switched on by the flame level.', 'Röle yalnızca gaz seviyesine bağlıdır; gaz NORMAL olduğu için fan çalışmaz.', 'The relay depends only on the gas level; the gas is NORMAL so the fan does not run.'),
    },
    'm4h4d5-q2': {},
    'm4h4d5-q3': {
      0: d('mod-esigi-ters-okuma', "Bip koşulunu ters okuyup her saniyenin ilk 150 ms'inde sessiz kaldığını sanıyor.", 'Reads the beep condition backwards and thinks it is silent during the first 150 ms of each second.', 'Koşul (simdi % 1000) < 150 olduğunda bip çalar: 100 ve 50 için 1, 200 ve 999 için 0.', 'The buzzer beeps when (simdi % 1000) < 150: 1 for 100 and 50, 0 for 200 and 999.'),
    },
    'm4h4d5-q4': {
      2: d('enum-karsilastirilamaz', "enKotu'nun enum değerlerini karşılaştıramayacağını sanıyor.", 'Thinks enKotu cannot compare enum values.', "enum değerleri sayı gibi karşılaştırılabilir. Hata, ısı seviyesinin enKotu'ya hiç verilmemesidir.", 'enum values can be compared like numbers. The error is that the heat level is never given to enKotu.'),
    },
    'm4h4d5-q5': {
      2: d('baz-nerede-olculurse-olculsun', 'Bazın gazlı ortamda ölçülmesinin sonucu değiştirmediğini sanıyor.', 'Thinks measuring the baseline in a gassy environment does not change the result.', 'Baz gazlı ortamda ölçülünce eşikler yukarı kayar (947) ve 655 TEHLIKE sayılmaz; gerçek tehlike hafife alınır.', 'When the baseline is measured in a gassy environment the thresholds shift up (947) and 655 is not DANGER; a real danger is underrated.'),
    },
  }),
]
