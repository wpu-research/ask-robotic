// Raspberry Pi dersi konu kazanımları (ünite başına 2-4). Satır: [kısa ad, TR, EN, Bloom, önkoşullar].
import type { TopicRows } from '../course-topics'

export const RASPBERRY_PI_TOPICS: TopicRows = {
  1: [
    ['sbc-mcu-farki', 'Tek kartlı bilgisayar ile mikrodenetleyiciyi mimari, güç ve zamanlama açısından ayırt eder', 'Distinguishes a single-board computer from a microcontroller by architecture, power and timing', 'anla', []],
    ['kart-secimi', 'Bir robot projesinin gereksinimlerinden uygun kartı seçer ve gerekçesini yazar', "Selects a suitable board from a robot project's requirements and justifies the choice", 'degerlendir', []],
    ['pi-mcu-is-bolumu', 'Pi ve MCU birlikte mimarisinde görev paylaşımını açıklar', 'Explains the division of tasks in a combined Pi and MCU architecture', 'anla', ['u01.sbc-mcu-farki']],
  ],
  2: [
    ['dosya-sistemi-komutlari', 'Temel komutlarla dosya sisteminde gezinir ve sistem paketlerini kurar', 'Navigates the file system with basic commands and installs system packages', 'uygula', []],
    ['dosya-izinleri', 'Dosya izinlerini (rwx) okur ve chmod ile değiştirir', 'Reads file permissions (rwx) and changes them with chmod', 'uygula', []],
    ['ssh-uzaktan-baglanti', "Ekransız bir Pi'ye ssh ile uzaktan bağlanır", 'Connects remotely to a headless Pi over ssh', 'uygula', []],
  ],
  3: [
    ['sanal-ortam', 'Sanal ortamla Python bağımlılıklarını yönetir ve sistem paketlerini görünür kılar', 'Manages Python dependencies with a virtual environment and exposes system packages', 'uygula', []],
    ['mantik-donanim-ayrimi', 'Donanım okuyan kodu saf mantıktan ayırarak testlenebilir program yazar', 'Writes testable programs by separating hardware access from pure logic', 'anla', []],
    ['dogru-uydurma-olu-bolge', 'Motor ölçümlerine doğru uydurup ölü bölgeyi hesaplar', 'Fits a line to motor measurements and computes the dead zone', 'uygula', []],
  ],
  4: [
    ['pin-numaralandirma', 'Fiziksel pin ile BCM numarasını ayırt eder', 'Tells physical pin numbers apart from BCM numbers', 'anla', []],
    ['led-direnci', 'LED ön direncini hesaplar', 'Computes an LED series resistor', 'uygula', []],
    ['buton-pull-up', 'Butonu dahili pull-up ile okur ve basılı durumu yorumlar', 'Reads a button with the internal pull-up and interprets the pressed state', 'uygula', []],
    ['servo-donanim-pwm', "Servoyu donanım PWM'li pinden sürmenin nedenini açıklar", 'Explains why a servo is driven from a hardware PWM pin', 'anla', []],
  ],
  5: [
    ['ds18b20-crc', 'DS18B20 okumasında CRC sonucunu denetler ve geçersiz ölçümü atar', 'Checks the CRC of a DS18B20 reading and discards invalid measurements', 'uygula', []],
    ['i2c-adres-cakismasi', 'I²C yolundaki adres çakışmasını adres pinleriyle çözer', 'Resolves I²C address conflicts using address pins', 'coz-analiz', []],
    ['adc-ve-spi-secimi', "Analog giriş için SPI'lı ADC kullanır ve SPI'da cihazı chip select ile seçer", 'Uses an SPI ADC for analog input and selects SPI devices with chip select', 'anla', []],
  ],
  6: [
    ['hsv-renk-esikleme', "Renk eşiklemede HSV'nin RGB'ye üstünlüğünü ve H aralığını açıklar", 'Explains the advantage of HSV over RGB for colour thresholding and the H range', 'anla', []],
    ['morfolojik-acma', 'Açma işlemiyle maskedeki gürültü lekelerini temizler', 'Removes noise blobs from a mask with morphological opening', 'uygula', []],
    ['normalize-sapma', 'Hedefin yatay sapmasını normalize ederek hesaplar', "Computes the target's horizontal error in normalised form", 'uygula', []],
  ],
  7: [
    ['h-kopru-kipleri', "H köprüsünün IN1/IN2/EN değerlerine göre kiplerini ayırt eder", 'Distinguishes H-bridge modes from the IN1, IN2 and EN values', 'anla', []],
    ['enkoder-yon-devir', 'Enkoder A/B dizisinden yönü, sayımdan devir/dakikayı hesaplar', 'Computes direction from the encoder A/B sequence and rpm from the counts', 'uygula', []],
    ['pi-windup', 'PI hız denetiminde integral doyumunu (windup) açıklar', 'Explains integral windup in PI speed control', 'anla', []],
  ],
  8: [
    ['kinematik-v-omega', 'Tekerlek hızlarından gövde dönme hızını ω hesaplar ve yerinde dönüşü açıklar', 'Computes body rotation rate ω from wheel speeds and explains turning in place', 'uygula', []],
    ['odometri-hata-kaynaklari', 'Çap hatasının ve tekerlek kaymasının odometriye etkisini değerlendirir', 'Assesses how wheel-diameter error and slip affect odometry', 'coz-analiz', []],
  ],
  9: [
    ['http-durum-kodlari', 'Geçersiz girdi ve yanlış yöntem için doğru HTTP durum kodunu seçer', 'Chooses the right HTTP status code for invalid input and wrong method', 'uygula', []],
    ['watchdog', 'Bağlantı kesilince robotu durduran bekçinin gerekçesini açıklar', 'Explains why a watchdog is needed to stop the robot on connection loss', 'anla', []],
    ['gizli-bilgi-yonetimi', 'Belirteç gibi sırları kod dışında saklar', 'Stores secrets such as tokens outside the source code', 'uygula', []],
  ],
  10: [
    ['ros2-konu-modeli', "ROS 2 düğümlerinin yayıncı/abone modeliyle haberleştiğini açıklar", 'Explains that ROS 2 nodes communicate through a publisher/subscriber model', 'anla', []],
    ['twist-mux', 'Birden fazla hız kaynağını twist_mux ile öncelikli birleştirir', 'Merges multiple velocity sources with priority using twist_mux', 'uygula', []],
    ['systemd-birimi', 'systemd birimini yeniden yükler ve çökünce yeniden başlatmayı ayarlar', 'Reloads a systemd unit and configures restart on failure', 'uygula', []],
  ],
}
