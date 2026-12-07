import type { ModWeeks } from '../course-modules'
export const COURSE = 'sensorler-ve-projeler'
export const WEEKS: ModWeeks = {
  5: { tr: 'Joystick, enkoder, ivmeölçer ve jiroskop okuyarak eğimle servo kontrol eden bir devrenin mantığını kurabilir.', en: 'Can build the logic of a circuit that controls a servo by tilt using a joystick, encoder, accelerometer and gyroscope.', bloom: 'uygula', lessons: [
    ['joystick', 'Joystick eksenini merkez ve ölü bölgeyle okuyup map() ile ölçekleyebilir, düğmeyi INPUT_PULLUP ile okuyabilir.', 'Can read a joystick axis with a center and dead zone, scale it with map(), and read the button with INPUT_PULLUP.', 'uygula'],
    ['enkoder-kesme', 'Döner enkoderde CLK ve DT sinyalinden dönüş yönünü bulup kesmeyle sayabilir.', 'Can find the rotation direction of an encoder from CLK and DT and count it with an interrupt.', 'uygula'],
    ['mpu6050-egim', 'MPU6050 ham ivme değerini g\'ye çevirip atan2 ile eğim açısını hesaplayabilir.', 'Can convert raw MPU6050 acceleration to g and calculate the tilt angle with atan2.', 'uygula'],
    ['jiroskop-filtre', 'Jiroskop sapmasının açıyı nasıl kaydırdığını hesaplayıp tamamlayıcı filtreyle düzeltebilir.', 'Can calculate how gyroscope drift shifts the angle and correct it with a complementary filter.', 'coz-analiz'],
    ['mini-gimbal', 'Ofset, ters yön, constrain ve bloklamayan döngüyle eğimi izleyen mini gimbal servosunu sürebilir.', 'Can drive a mini gimbal servo that follows tilt using offset, inversion, constrain and a non-blocking loop.', 'yarat'],
  ] },
  6: { tr: 'IR kumanda, keypad ve RFID ile giriş alıp EEPROM\'da yetki saklayan bir kapı kilidi tasarlayabilir.', en: 'Can design a door lock that takes input from IR remote, keypad and RFID and stores permissions in EEPROM.', bloom: 'yarat', lessons: [
    ['ir-kumanda', 'IR alıcının ters çıkışını ve NEC bit boşluklarını kullanarak kumanda kodunu okuyabilir.', 'Can read a remote code using the inverted IR receiver output and NEC bit gaps.', 'uygula'],
    ['keypad-sifre', 'Keypad matrisinin pin sayısını hesaplayıp getKey() ile alınan tuşlardan şifreyi strcmp ile denetleyebilir.', 'Can calculate the pin count of a keypad matrix and check a password built from getKey() keys with strcmp.', 'uygula'],
    ['rfid-uid', 'RC522 ile kart UID\'sini okuyup güvenliğini ve pin bütçesini değerlendirebilir.', 'Can read a card UID with RC522 and evaluate its security and pin budget.', 'degerlendir'],
    ['eeprom-yetki', 'EEPROM\'da kart listesi adreslerini hesaplayıp kurulum işaretini ve sayacı güvenli sırayla yazabilir.', 'Can calculate card list addresses in EEPROM and write the setup flag and counter in a safe order.', 'uygula'],
    ['akilli-kapi', 'Durum tablosu, bloklamayan zamanlama ve ayrı servo beslemesiyle kapı kilidini tamamlayabilir.', 'Can complete the door lock using a state table, non-blocking timing and a separate servo supply.', 'yarat'],
  ] },
  7: { tr: 'RTC saatiyle zaman damgalı veriyi SD karta CSV olarak kaydeden bir veri kaydedici kurabilir.', en: 'Can build a data logger that saves timestamped data to an SD card as CSV using an RTC clock.', bloom: 'yarat', lessons: [
    ['rtc-saat', 'RTC ile gerçek tarih ve saati okuyup saatin her açılışta sıfırlanmasını önleyebilir.', 'Can read the real date and time with an RTC and prevent the clock from resetting on every start.', 'uygula'],
    ['sd-kart', 'SD karta SPI ile dosya yazıp veri kaybını close() ya da flush() ile önleyebilir.', 'Can write a file to an SD card over SPI and prevent data loss with close() or flush().', 'uygula'],
    ['csv-zaman-damgasi', 'Ölçümü iki haneli zaman damgasıyla CSV satırı olarak yazıp sütun sayısını doğru tutabilir.', 'Can write a measurement as a CSV row with a two-digit timestamp and keep the column count correct.', 'uygula'],
    ['uart-i2c-spi', 'UART, I2C ve SPI aktarım sürelerini hesaplayıp bir cihaz için uygun protokolü seçebilir.', 'Can calculate UART, I2C and SPI transfer times and choose a suitable protocol for a device.', 'coz-analiz'],
    ['veri-kaydedici', 'RTC saniyesine bağlı, tekrarsız ve hataya dayanıklı kayıt yapan veri kaydediciyi kurabilir.', 'Can build a data logger that records by RTC second, without repeats, and tolerates sensor errors.', 'yarat'],
  ] },
  8: { tr: 'Simülasyonda görünmeyen gürültü, sıçrama ve besleme düşmesini düşünerek sağlam bir akıllı oda programı yazabilir.', en: 'Can write a robust smart room program by considering noise, bounce and supply drops that a simulation does not show.', bloom: 'yarat', lessons: [
    ['adc-gurultu', 'ADC basamağını hesaplayıp ortalama alma ve histerezisle gürültülü okumayı kararlı hâle getirebilir.', 'Can calculate the ADC step and stabilize a noisy reading with averaging and hysteresis.', 'uygula'],
    ['buton-sicrama', 'Butonun sıçramasını millis() ile bloklamayan debounce kodu yazarak giderebilir.', 'Can fix button bounce by writing non-blocking debounce code with millis().', 'uygula'],
    ['kalibrasyon-besleme', 'İki nokta kalibrasyonu ve constrain ile okumayı ölçekleyip geçersiz okumada güvenli davranabilir.', 'Can scale a reading with two-point calibration and constrain and behave safely on an invalid reading.', 'uygula'],
    ['katmanli-hata-ayiklama', 'Hatayı katman katman (hat, adres, kimlik, makullük) sınayıp XOR sağlamasıyla çerçeve doğrulayabilir.', 'Can test a fault layer by layer (wiring, address, identity, sanity) and verify a frame with an XOR checksum.', 'coz-analiz'],
    ['akilli-oda', 'Girdi-durum-çıkış düzeniyle iki bantlı kararlar ve güvenli varsayılan kullanan akıllı oda yapabilir.', 'Can build a smart room with the input-state-output pattern, two-band decisions and safe defaults.', 'yarat'],
  ] },
}
