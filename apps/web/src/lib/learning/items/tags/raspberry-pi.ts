// Raspberry Pi dersi quiz maddesi etiketleri. Madde kimliği: 'raspberry-pi.uNN.qK'. Şık indeksleri 0 tabanlı; doğru şıka çeldirici yazılmaz.
import type { ItemTag } from '../../items'
import { courseTagger, d } from '../course-tags'

const tag = courseTagger('raspberry-pi')

export const RASPBERRY_PI_ITEM_TAGS: ItemTag[] = [
  // Ünite 1
  tag(1, 1, ['u01.kart-secimi'], {
    0: d('uno-kamera-sanma', 'Arduino Uno ile kamera görüntüsü işlenebileceğini sanıyor.', 'Thinks an Arduino Uno can process camera images.', "Uno'nun 2 KB RAM'i vardır ve Linux çalıştırmaz; kamera, OpenCV ve web sunucusu Pi sınıfı bir kart ister.", 'The Uno has 2 KB of RAM and runs no Linux; camera, OpenCV and a web server need a Pi-class board.'),
    2: d('555-programlanabilir-sanma', "555 zamanlayıcının görüntü işleyebileceğini sanıyor.", 'Thinks a 555 timer can process images.', '555 yalnız darbe üreten bir devredir; programlanamaz, görüntü işleyemez.', 'A 555 is only a pulse-generating circuit; it is not programmable and cannot process images.'),
    3: d('pico-linux-sanma', "Pico'nun Linux çalıştırıp web paneli ve görüntü işleme yapabileceğini sanıyor.", 'Thinks the Pico can run Linux with a web panel and image processing.', "Pico bir mikrodenetleyicidir; Linux ve OpenCV çalıştıracak RAM'i yoktur, zamanlama işlerinde güçlüdür.", 'The Pico is a microcontroller without the RAM to run Linux and OpenCV; it excels at timing tasks.'),
  }),
  tag(1, 2, ['u01.sbc-mcu-farki'], {
    0: d('gpio-5v-sanma', "Pi GPIO'larının Arduino gibi 5 V çalıştığını sanıyor.", 'Thinks Pi GPIOs run at 5 V like an Arduino.', "Pi GPIO mantık seviyesi 3,3 V'tur ve 5 V'a dayanıklı değildir.", 'Pi GPIO logic level is 3.3 V and it is not 5 V tolerant.'),
    1: d('gpio-12v-sanma', "GPIO'nun 12 V mantık seviyesi kullandığını sanıyor.", 'Thinks GPIO uses 12 V logic.', "12 V bir güç rayı değeridir; Pi GPIO 3,3 V'tur ve 12 V pini yakar.", 'Twelve volts is a power-rail value; Pi GPIO is 3.3 V and 12 V would destroy the pin.'),
    3: d('gpio-1v8-sanma', "GPIO mantık seviyesinin 1,8 V olduğunu sanıyor.", 'Thinks the GPIO logic level is 1.8 V.', "Başlıktaki GPIO'lar 3,3 V'tur; 1,8 V iç çekirdek gibi yerler içindir.", 'Header GPIOs are 3.3 V; 1.8 V applies to internal parts.'),
  }),
  tag(1, 3, ['u01.sbc-mcu-farki'], {
    0: d('python-pwm-bilmez', "Python'un PWM üretemediğini sanıyor.", 'Thinks Python cannot produce PWM.', 'Python ile PWM yazılabilir; sorun dilde değil, işletim sisteminin zamanlamayı garanti etmemesindedir.', 'PWM can be written in Python; the issue is the OS not guaranteeing timing, not the language.'),
    2: d('pi-saat-yok', "Pi'de saat olmadığını sanıyor.", 'Thinks the Pi has no clock.', "Pi'nin zamanlayıcıları vardır; 20 kHz için gereken 50 µs hassasiyeti çok görevli Linux garanti edemez.", 'The Pi has timers; the 50 µs precision needed for 20 kHz cannot be guaranteed by multitasking Linux.'),
    3: d('gpio-yalniz-giris', "GPIO'ların yalnız giriş olabileceğini sanıyor.", 'Thinks GPIOs can only be inputs.', "GPIO'lar giriş ya da çıkış olarak yapılandırılır; asıl sorun zamanlama garantisinin olmamasıdır.", 'GPIOs can be configured as input or output; the real issue is the lack of timing guarantees.'),
  }),
  tag(1, 4, ['u01.pi-mcu-is-bolumu'], {
    0: d('rol-ters', "MCU'nun görüntü işleyip Pi'nin motor PWM'i üretmesi gerektiğini sanıyor.", 'Thinks the MCU should process images and the Pi generate motor PWM.', "Roller tersine çevrilmiş: görüntü Pi'nin, kesin zamanlı PWM MCU'nun işidir.", "The roles are reversed: images are the Pi's job, precisely timed PWM is the MCU's."),
    2: d('yedekli-ayni-is', 'İki kartın aynı işi yedekli yapmasının amaç olduğunu sanıyor.', 'Thinks both boards are meant to do the same job redundantly.', 'Amaç yedeklilik değil, güçlü yanlara göre iş bölümüdür: Pi karar verir, MCU zamanlamayı tutar.', 'The aim is not redundancy but splitting work by strength: the Pi decides, the MCU keeps timing.'),
    3: d('pi-yalniz-guc', "Pi'nin yalnız güç sağladığını sanıyor.", 'Thinks the Pi only supplies power.', 'Pi güç kaynağı değil, üst düzey karar ve görüntü işleyen bilgisayardır; MCU ile UART ya da I²C konuşur.', 'The Pi is not a power source but the computer doing high-level decisions and vision; it talks to the MCU over UART or I²C.'),
  }),
  // Ünite 2
  tag(2, 1, ['u02.dosya-izinleri'], {
    1: d('sudo-calistirir-sanma', "sudo'nun çalıştırma bitinin yerini tuttuğunu sanıyor.", 'Thinks sudo substitutes for the execute bit.', "sudo yetki yükseltir ama x biti yoksa dosya doğrudan çalışmaz; önce chmod +x gerekir.", 'sudo raises privileges but without the x bit the file cannot run directly; chmod +x is needed first.'),
    2: d('cat-calistirir-sanma', "cat'in betiği çalıştırdığını sanıyor.", 'Thinks cat runs the script.', 'cat yalnız içeriği ekrana yazar, çalıştırmaz.', 'cat only prints the contents; it does not execute the file.'),
    3: d('mkdir-dosya-sanma', 'mkdir ile betiğin çalışacağını sanıyor.', 'Thinks mkdir makes the script run.', 'mkdir yeni dizin oluşturur; mevcut dosyayı çalıştırmaz.', 'mkdir creates a new directory; it does not run an existing file.'),
  }),
  tag(2, 2, ['u02.dosya-sistemi-komutlari'], {
    0: d('apt-yavas-sanma', "sudo'nun apt yavaş olduğu için gerektiğini sanıyor.", 'Thinks sudo is needed because apt is slow.', "sudo hız için değil yetki içindir: paketler root'a ait /usr ve /etc dizinlerine yazılır.", 'sudo is for privilege, not speed: packages write to root-owned /usr and /etc.'),
    2: d('internet-icin-sanma', "sudo'nun internet erişimi için gerektiğini sanıyor.", 'Thinks sudo is needed for internet access.', 'İndirme yetkisiz de yapılabilir; yetki gerektiren kısım sistem dizinlerine kurulumdur.', 'Downloading works without privileges; the privileged part is installing into system directories.'),
    3: d('python-icin-sanma', "sudo'nun Python için gerektiğini sanıyor.", 'Thinks sudo is needed for Python.', 'sudo, yazılacak dizinin sahipliğine bağlıdır; Python ile ilgisi yoktur.', 'sudo depends on who owns the target directory; Python is irrelevant.'),
  }),
  tag(2, 3, ['u02.dosya-izinleri'], {
    0: d('herkes-her-sey-sanma', "754'ün herkese tam yetki verdiğini sanıyor.", 'Thinks 754 gives everyone full access.', "Herkese tam yetki 777'dir; 754'te yalnız sahip rwx (7) alır, diğerleri kısıtlıdır.", 'Full access for all is 777; in 754 only the owner has 7 (rwx), the rest are restricted.'),
    2: d('izin-sirasi-ters', 'Rakam sırasını diğerleri, grup, sahip diye okuyor.', 'Reads the digit order as others, group, owner.', "Sıra sahip, grup, diğerleri'dir: 7 sahip, 5 grup, 4 diğerleri.", 'The order is owner, group, others: 7 is owner, 5 is group, 4 is others.'),
    3: d('chmod-siler-sanma', "chmod'un dosyayı sildiğini sanıyor.", 'Thinks chmod deletes the file.', 'chmod yalnız izinleri değiştirir; silme rm ile yapılır.', 'chmod only changes permissions; deletion is done with rm.'),
  }),
  tag(2, 4, ['u02.ssh-uzaktan-baglanti'], {
    0: d('bluetooth-klavye-sanma', 'Bluetooth klavyenin uzaktan bağlantı yöntemi olduğunu sanıyor.', 'Thinks a Bluetooth keyboard is a remote-connection method.', 'Klavye bir girdi aygıtıdır, ağ üzerinden uzak kabuk açmaz; bunu SSH yapar.', 'A keyboard is an input device, not a remote shell over the network; SSH does that.'),
    2: d('usb-bellek-sanma', 'USB bellekle uzaktan bağlanılabileceğini sanıyor.', 'Thinks a USB stick gives remote access.', 'USB bellek dosya taşır, oturum açmaz; uzak kabuk için ağ üzerinden SSH kullanılır.', 'A USB stick carries files, not sessions; a remote shell uses SSH over the network.'),
    3: d('hdmi-uzak-sanma', 'HDMI kablosunun dizüstünden uzaktan bağlantı olduğunu sanıyor.', 'Thinks an HDMI cable is a remote connection from the laptop.', 'HDMI bir ekran çıkışıdır ve ekran gerektirir; soru ekransız bağlantıyı soruyor.', 'HDMI is a display output needing a screen; the question asks about headless access.'),
  }),
  // Ünite 3
  tag(3, 1, ['u03.sanal-ortam'], {
    0: d('sudo-pip-sanma', 'sudo pip install komutunun önerilen yol olduğunu sanıyor.', 'Thinks sudo pip install is the recommended way.', "PEP 668 gereği Bookworm sistem Python'una pip ile yazmayı engeller; sudo ile zorlamak sistemi bozabilir.", 'Under PEP 668 Bookworm blocks pip writes to system Python; forcing it with sudo can break the system.'),
    2: d('usr-kopyalama-sanma', "Paketleri /usr'ye elle kopyalamanın çözüm olduğunu sanıyor.", 'Thinks copying packages into /usr by hand is a solution.', 'Elle kopyalama apt ile çakışır ve sistemi bozar; proje başına izole venv kullanılır.', 'Manual copying clashes with apt and breaks the system; a per-project venv keeps things isolated.'),
    3: d('pip-kullanma-sanma', 'pip kullanılmayıp kodun kopyalanması gerektiğini sanıyor.', 'Thinks pip should be avoided and code copied instead.', 'pip bırakılmaz, yalnız venv içinde kullanılır; kopyalama sürümleri ve bağımlılıkları izlenemez kılar.', 'pip is not abandoned, only used inside a venv; copying makes versions and dependencies untraceable.'),
  }),
  tag(3, 2, ['u03.sanal-ortam'], {
    0: d('internet-kapatir-sanma', 'Seçeneğin interneti kapattığını sanıyor.', 'Thinks the option turns off the internet.', 'Seçenek ağla ilgisizdir; yalnız sistem site-packages dizinini sanal ortamda görünür kılar.', 'It has nothing to do with the network; it only exposes system site-packages inside the venv.'),
    2: d('python-yukseltir-sanma', 'Seçeneğin Python sürümünü yükselttiğini sanıyor.', 'Thinks the option upgrades Python.', 'Sürüm, sanal ortamı oluşturan yorumlayıcıya bağlıdır; seçenek sürümü değiştirmez.', 'The version is fixed by the interpreter that created the venv; the option does not change it.'),
    3: d('paket-siler-sanma', 'Seçeneğin paketleri sildiğini sanıyor.', 'Thinks the option deletes packages.', 'Seçenek hiçbir şey silmez; tersine mevcut apt paketlerini görünür kılar.', 'The option deletes nothing; on the contrary it exposes existing apt packages.'),
  }),
  tag(3, 3, ['u03.mantik-donanim-ayrimi'], {
    0: d('hiz-icin-ayirma', 'Ayırmanın kodu hızlandırdığını sanıyor.', 'Thinks separating makes the code faster.', 'Ayırma hız getirmez; amacı mantığı Pi olmadan dizüstünde pytest ile test edebilmektir.', 'Separating brings no speed; the aim is to test logic on a laptop with pytest without a Pi.'),
    2: d('python-zorunlu-sanma', "Python'un bu ayrımı zorunlu kıldığını sanıyor.", 'Thinks Python forces this separation.', 'Python böyle bir zorunluluk getirmez; bu bir tasarım tercihidir ve test kolaylığı sağlar.', 'Python enforces nothing like this; it is a design choice that eases testing.'),
    3: d('dosya-kucultme-sanma', 'Amacın dosyayı küçültmek olduğunu sanıyor.', 'Thinks the goal is a smaller file.', 'Ayırma genelde daha fazla dosya ve fonksiyon üretir; kazanç boyut değil testlenebilirliktir.', 'Separating usually yields more files and functions; the gain is testability, not size.'),
  }),
  tag(3, 4, ['u03.dogru-uydurma-olu-bolge'], {
    0: d('olu-bolge-a-sanma', 'Ölü bölgenin eğim a olduğunu sanıyor.', 'Thinks the dead zone equals the slope a.', 'a eğimdir (PWM başına hız); hızı sıfır yapan PWM, a·PWM + b = 0 denkleminden −b/a bulunur.', 'a is the slope (speed per PWM); the PWM giving zero speed solves a·PWM + b = 0, i.e. −b/a.'),
    2: d('olu-bolge-b-sanma', 'Ölü bölgenin kesişim b olduğunu sanıyor.', 'Thinks the dead zone equals the intercept b.', 'b, PWM = 0 iken uydurulan hız değeridir; sıfır hıza karşılık gelen PWM −b/a olur.', 'b is the fitted speed at PWM = 0; the PWM at zero speed is −b/a.'),
    3: d('olu-bolge-sifir-sanma', 'Ölü bölgenin PWM = 0 olduğunu sanıyor.', 'Thinks the dead zone is at PWM = 0.', 'Doğru a·PWM + b = 0 çözümüdür: PWM = −b/a; PWM = 0 yalnız b = 0 ise hız sıfırdır.', 'The right answer solves a·PWM + b = 0: PWM = −b/a; PWM = 0 gives zero speed only if b = 0.'),
  }),
  // Ünite 4
  tag(4, 1, ['u04.pin-numaralandirma'], {
    0: d('bcm-fiziksel-karistirma', "LED(17)'deki sayıyı fiziksel pin numarası sanıyor.", 'Reads the number in LED(17) as the physical pin number.', 'gpiozero BCM (GPIO) numarasını kullanır; GPIO17 başlıkta fiziksel 11. pindir.', 'gpiozero uses BCM (GPIO) numbers; GPIO17 sits on physical pin 11.'),
    2: d('yakin-gpio-karistirma', 'GPIO17 ile GPIO27 numarasını karıştırıyor.', 'Mixes GPIO17 up with GPIO27.', 'GPIO27 fiziksel 13. pindir; GPIO17 fiziksel 11. pindir.', 'GPIO27 is physical pin 13; GPIO17 is physical pin 11.'),
  }),
  tag(4, 2, ['u04.led-direnci'], {
    0: d('r-33-hatasi', 'Direnci olması gerekenden çok küçük (33 Ω) seçiyor.', 'Picks a resistor far too small (33 Ω).', 'R = (3,3 − 2) / 0,010 = 130 Ω; 33 Ω yaklaşık 40 mA akıtır ve GPIO sınırını aşar.', 'R = (3.3 − 2) / 0.010 = 130 Ω; 33 Ω would pass about 40 mA and exceed the GPIO limit.'),
    2: d('r-330-aliskanlik', 'Her LED için alışılmış 330 Ω değerini kullanıyor.', 'Uses the habitual 330 Ω for every LED.', '330 Ω güvenlidir ama 10 mA hedefi için fazladır (yaklaşık 4 mA); hesap 130 Ω verir.', '330 Ω is safe but too large for a 10 mA target (about 4 mA); the calculation gives 130 Ω.'),
    3: d('r-1k-guvenli-sanma', 'Büyük direncin her zaman doğru olduğunu sanıyor.', 'Thinks a big resistor is always correct.', '1 kΩ ile akım yaklaşık 1,3 mA olur ve LED çok sönük yanar; hedef akımdan 130 Ω çıkar.', 'With 1 kΩ the current is about 1.3 mA and the LED is very dim; the target current gives 130 Ω.'),
  }),
  tag(4, 3, ['u04.buton-pull-up'], {
    0: d('pull-down-varsayilan-sanma', "Varsayılanın dahili pull-down ve 3,3 V'a bağlı buton olduğunu sanıyor.", 'Thinks the default is an internal pull-down with the button to 3.3 V.', "gpiozero Button varsayılan olarak pull_up=True kullanır; buton GND'ye bağlanır ve basılıyken 0 okunur.", 'gpiozero Button defaults to pull_up=True; the button goes to GND and reads 0 when pressed.'),
    2: d('buton-5v-sanma', "Butonun 5 V'a bağlanabileceğini sanıyor.", 'Thinks the button can go to 5 V.', "GPIO 5 V'a dayanıklı değildir; buton GND'ye bağlanır.", 'GPIOs are not 5 V tolerant; the button goes to GND.'),
    3: d('pin-cikis-sanma', 'Buton pininin çıkış olduğunu ve direnç gerekmediğini sanıyor.', 'Thinks the button pin is an output so no resistor is needed.', 'Buton pini giriştir; yüzen girişi önlemek için dahili pull-up direnci gerekir.', 'The button pin is an input; an internal pull-up is needed to avoid a floating input.'),
  }),
  tag(4, 4, ['u04.servo-donanim-pwm'], {
    0: d('en-hizli-pin-sanma', "GPIO18'in en hızlı pin olduğu için seçildiğini sanıyor.", 'Thinks GPIO18 is chosen because it is the fastest pin.', "Neden hız değil, GPIO18'in donanım PWM kanalı olmasıdır; zamanlama işletim sisteminden bağımsızdır.", 'The reason is not speed but that GPIO18 is a hardware PWM channel, independent of OS timing.'),
    2: d('diger-pinler-cikis-degil', 'Diğer pinlerin çıkış olamayacağını sanıyor.', 'Thinks other pins cannot be outputs.', "Çoğu GPIO çıkış olabilir; fark, yazılımsal PWM'in zamanlama titremesi yapmasıdır.", 'Most GPIOs can be outputs; the difference is that software PWM suffers timing jitter.'),
    3: d('fark-etmez-sanma', 'Servo için pin seçiminin fark etmediğini sanıyor.', 'Thinks the pin choice does not matter for a servo.', "Yazılımsal PWM 50 Hz darbeyi titretir ve servo oynar; donanım PWM'li GPIO12/13/18/19 seçilmeli.", 'Software PWM makes the 50 Hz pulse jitter and the servo shakes; use hardware PWM GPIO12/13/18/19.'),
  }),
  // Ünite 5
  tag(5, 1, ['u05.ds18b20-crc'], {
    0: d('crc-no-yok-sayma', 'CRC NO olsa da değerin kullanılabileceğini sanıyor.', 'Thinks the value is usable even with CRC NO.', 'NO, CRC\'nin tutmadığını gösterir; veri bozulmuş olabilir ve kullanılırsa yanlış sıcaklık alınır.', 'NO means the CRC failed; the data may be corrupted and using it gives a wrong temperature.'),
    2: d('sensor-arizali-sanma', 'Tek bir CRC hatasında sensörün bozuk olduğunu sanıyor.', 'Thinks a single CRC error means a broken sensor.', 'Gürültüyle ara sıra CRC hatası olabilir; yeniden okumak yeterlidir, sensörü değiştirmek gerekmez.', 'Occasional CRC errors from noise happen; re-reading is enough, no need to replace the sensor.'),
    3: d('16-bolme-sanma', "CRC hatasının sıcaklığı 16'ya bölerek düzeltilebileceğini sanıyor.", 'Thinks a CRC error can be fixed by dividing by 16.', "16'ya bölme ham değeri °C'ye çevirir; bozuk veriyi düzeltmez.", 'Dividing by 16 converts a raw value to °C; it does not repair corrupt data.'),
  }),
  tag(5, 2, ['u05.i2c-adres-cakismasi'], {
    0: d('hiz-artirma-sanma', 'Yol hızını artırmanın adres çakışmasını çözeceğini sanıyor.', 'Thinks raising the bus speed fixes the address clash.', 'Hız adresi değiştirmez; iki cihaz yine 0x68\'e cevap verir. Adres pini gerekir.', 'Speed does not change addresses; both devices still answer at 0x68. An address pin is needed.'),
    2: d('spi-a-baglama-sanma', 'İki I²C cihazını SPI hattına bağlayabileceğini sanıyor.', 'Thinks the two I²C devices can just be wired to SPI.', 'Bu çipler I²C arayüzlüdür; SPI konuşmazlar.', 'These chips only speak I²C, not SPI.'),
    3: d('pull-up-sokme-sanma', "Pull-up'ı sökmenin çakışmayı çözeceğini sanıyor.", 'Thinks removing the pull-up resolves the conflict.', 'Pull-up olmadan I²C hattı çalışmaz; çakışma adres kaynaklıdır.', 'Without pull-ups I²C does not work at all; the clash is about addresses.'),
  }),
  tag(5, 3, ['u05.adc-ve-spi-secimi'], {
    0: d('gpio-analog-sanma', "GPIO'nun doğrudan analog okuyabileceğini sanıyor.", 'Thinks a GPIO can read analog values directly.', 'GPIO yalnız 0 ya da 1 okur; analog gerilim için harici ADC şarttır.', 'A GPIO only reads 0 or 1; an external ADC is required for analog voltage.'),
    2: d('led-adc-sanma', "Bir LED'in potansiyometre okumaya yardım edeceğini sanıyor.", 'Thinks an LED can help read a potentiometer.', 'LED bir çıkış elemanıdır, gerilimi sayıya çevirmez; bu ADC işidir.', "An LED is an output device and does not convert voltage to a number; that is an ADC's job."),
    3: d('pull-up-yeter-sanma', "Yalnız pull-up direncinin analog okumaya yettiğini sanıyor.", 'Thinks a pull-up alone suffices for analog reading.', 'Pull-up girişi yalnız yüksek seviyeye çeker; analog değeri sayısallaştırmaz.', 'A pull-up only biases an input high; it does not digitise an analog value.'),
  }),
  tag(5, 4, ['u05.adc-ve-spi-secimi'], {
    0: d('spi-7bit-adres-sanma', "SPI'da I²C'deki gibi 7 bitlik adres olduğunu sanıyor.", 'Thinks SPI uses 7-bit addresses like I²C.', 'SPI\'da adres yoktur; cihaz CE (chip select) hattı düşük çekilerek seçilir.', 'SPI has no addresses; a device is selected by pulling its CE (chip select) line low.'),
    2: d('baud-ile-secme-sanma', 'Cihazların farklı baud hızıyla seçildiğini sanıyor.', 'Thinks devices are selected by different baud rates.', 'Hız ortak yolda cihaz seçmez; seçimi ayrı CE hatları yapar.', 'Speed does not select a device on a shared bus; separate CE lines do.'),
    3: d('secilemez-sanma', "SPI'da birden fazla cihazın kullanılamayacağını sanıyor.", 'Thinks multiple devices cannot be used on SPI.', "Her cihaza ayrı CE hattı verilince birden fazla cihaz kullanılabilir.", 'With a separate CE line per device, several devices can share SPI.'),
  }),
  // Ünite 6
  tag(6, 1, ['u06.hsv-renk-esikleme'], {
    0: d('hsv-bellek-sanma', "HSV'nin bellek tasarrufu için seçildiğini sanıyor.", 'Thinks HSV is chosen to save memory.', 'HSV de 3 kanallıdır, RGB ile aynı bellek; asıl kazanç tonun ışıktan az etkilenmesidir.', 'HSV also has 3 channels, the same memory as RGB; the real gain is hue being less sensitive to light.'),
    2: d('kamera-hsv-sanma', 'Kameraların doğrudan HSV ürettiğini sanıyor.', 'Thinks cameras output HSV directly.', 'Kamera BGR/RGB verir; HSV, cvtColor ile sonradan dönüştürülür.', 'The camera gives BGR/RGB; HSV comes from a later cvtColor conversion.'),
    3: d('opencv-rgb-bilmez', "OpenCV'nin RGB bilmediğini sanıyor.", 'Thinks OpenCV does not know RGB.', 'OpenCV RGB ve BGR\'yi bilir ve dönüştürebilir; HSV seçimi dayanıklılık içindir.', 'OpenCV handles RGB and BGR and can convert; HSV is chosen for robustness.'),
  }),
  tag(6, 2, ['u06.hsv-renk-esikleme'], {
    0: d('h-360-sanma', "H aralığının 0–360 derece olduğunu sanıyor.", 'Thinks H spans 0 to 360 degrees.', "360 teorik derecedir; OpenCV 8 bitte saklamak için ikiye böler: 0–179.", 'The theoretical range is 360 degrees; OpenCV halves it to fit 8 bits: 0 to 179.'),
    1: d('h-255-sanma', "H'nin de S ve V gibi 0–255 olduğunu sanıyor.", 'Thinks H is 0 to 255 like S and V.', "S ve V 0–255'tir ama H 0–179'dur.", 'S and V are 0 to 255 but H is 0 to 179.'),
    3: d('h-100-sanma', "H'nin yüzde gibi 0–100 olduğunu sanıyor.", 'Thinks H is a percentage, 0 to 100.', "H bir açıdır, yüzde değil; OpenCV'de 0–179 aralığındadır.", 'H is an angle, not a percentage; in OpenCV it ranges 0 to 179.'),
  }),
  tag(6, 3, ['u06.morfolojik-acma'], {
    0: d('acma-kapama-karistirma', 'Açmanın önce genişletip sonra aşındırdığını sanıyor.', 'Mixes opening up with closing.', 'Bu kapama (closing) işlemidir ve delikleri kapatır; açma önce aşındırır, sonra genişletir.', 'That is closing, which fills holes; opening erodes first, then dilates.'),
    2: d('acma-dondurme-sanma', 'Açmanın görüntüyü döndürdüğünü sanıyor.', 'Thinks opening rotates the image.', 'Açma morfolojik bir işlemdir, geometrik dönüşüm değildir.', 'Opening is a morphological operation, not a geometric transform.'),
    3: d('acma-renk-sanma', 'Açmanın rengi değiştirdiğini sanıyor.', 'Thinks opening changes colour.', 'Açma ikili maske üzerinde çalışır; rengi değiştirmez, küçük lekeleri siler.', 'Opening works on a binary mask; it does not change colour, it removes small specks.'),
  }),
  tag(6, 4, ['u06.normalize-sapma'], {
    0: d('isaret-hatasi-sanma', 'Hedef sağdayken sapmanın negatif çıkacağını sanıyor.', 'Thinks the error is negative when the target is on the right.', '(240 − 160) / 160 = +0,5; merkezin sağı pozitiftir.', '(240 − 160) / 160 = +0.5; right of centre is positive.'),
    1: d('merkezde-sanma', 'cx = 240 noktasının merkez olduğunu sanıyor.', 'Thinks cx = 240 is the centre.', 'Merkez 320/2 = 160 pikseldir; 240 merkezin 80 piksel sağındadır.', 'The centre is 320/2 = 160; 240 is 80 pixels right of it.'),
    3: d('sag-kenar-sanma', "Hedefin sağ kenarda olduğunu sanıyor (+1).", 'Thinks the target is at the right edge (+1).', '+1 yalnız sağ kenarda (cx = 320) olur; 240 yarı yoldadır: +0,5.', '+1 occurs only at the right edge (cx = 320); 240 is halfway: +0.5.'),
  }),
  // Ünite 7
  tag(7, 1, ['u07.h-kopru-kipleri'], {
    0: d('in-ileri-sanma', 'IN1 = IN2 = 1 iken motorun ileri döndüğünü sanıyor.', 'Thinks IN1 = IN2 = 1 drives the motor forward.', 'İleri için uçlar farklı seviyede olmalı; ikisi 1 ise gerilim farkı yoktur ve motor frenlenir.', 'Forward needs different levels at the ends; with both 1 there is no voltage difference and the motor brakes.'),
    1: d('in-geri-sanma', 'IN1 = IN2 = 1 iken motorun geri döndüğünü sanıyor.', 'Thinks IN1 = IN2 = 1 drives the motor in reverse.', 'Geri yönde de uçlar zıt seviyededir; aynı seviyede fren olur.', 'Reverse also needs opposite levels; equal levels mean braking.'),
    3: d('fren-serbest-karistirma', 'Fren ile serbest bırakmayı karıştırıyor.', 'Confuses braking with coasting.', 'Serbest kalma EN = 0 ile olur; EN = 1 ve IN1 = IN2 iken uçlar kısa devre olur ve motor frenlenir.', 'Coasting happens with EN = 0; with EN = 1 and IN1 = IN2 the terminals are shorted and the motor brakes.'),
  }),
  tag(7, 2, ['u07.enkoder-yon-devir'], {
    0: d('yon-ters-sanma', 'Verilen sırayı ileri sanıyor.', 'Reads the given sequence as forward.', 'İleri sıra 00 → 01 → 11 → 10\'dur; verilen sıra tersidir, yani geri.', 'The forward sequence is 00 → 01 → 11 → 10; the given one is its reverse, so backward.'),
    2: d('durma-sanma', 'Durumlar değişirken motorun durduğunu sanıyor.', 'Thinks the motor is stopped despite changing states.', 'Duruyorsa durum değişmez; burada her adımda değişiyor, yani motor dönüyor.', 'If stopped the state would not change; here it changes every step, so it rotates.'),
    3: d('gecersiz-sira-sanma', 'Sıranın geçersiz olduğunu ve hata verdiğini sanıyor.', 'Thinks the sequence is invalid and an error.', 'Geçerli bir Gray kod sırasıdır, yalnız ters yöndedir; hata 00 → 11 gibi atlamada olurdu.', 'It is a valid Gray-code sequence, just reversed; an error would be a jump such as 00 → 11.'),
  }),
  tag(7, 3, ['u07.enkoder-yon-devir'], {
    0: d('rpm-30-sanma', 'Sonucu yarıya düşürüp 30 rpm buluyor.', 'Halves the result and gets 30 rpm.', '70/1400 = 0,05 tur; 50 ms\'de 0,05 tur = 1 tur/s = 60 rpm.', '70/1400 = 0.05 rev; 0.05 rev in 50 ms = 1 rev/s = 60 rpm.'),
    2: d('rpm-120-sanma', 'Sonucu iki katına çıkarıp 120 rpm buluyor.', 'Doubles the result and gets 120 rpm.', 'Doğru hesap 60 rpm; 120 rpm için 50 ms\'de 140 sayım gerekirdi.', 'The correct result is 60 rpm; 120 rpm would need 140 counts in 50 ms.'),
    3: d('cpr-rpm-sanma', 'CPR değerini devir/dakika sanıyor.', 'Mistakes the CPR value for rpm.', '1400 tur başına sayımdır, hız değil; hız, sayımın süreye oranından çıkar.', '1400 is counts per revolution, not speed; speed comes from counts over time.'),
  }),
  tag(7, 4, ['u07.pi-windup'], {
    0: d('windup-isinma-sanma', "Windup'un motorun ısınması olduğunu sanıyor.", 'Thinks windup is motor heating.', 'Windup bir denetim olgusudur: çıkış doyumdayken integralin birikmesi.', 'Windup is a control phenomenon: integral accumulating while the output is saturated.'),
    2: d('windup-enkoder-tasma', "Windup'u enkoder sayısının taşması sanıyor.", 'Mistakes windup for encoder counter overflow.', 'Sayaç taşması ayrı bir sorundur; windup integral teriminin doyumda şişmesidir.', 'Counter overflow is a separate issue; windup is the integral term inflating during saturation.'),
    3: d('windup-pwm-frekansi', "Windup'u PWM frekansının değişmesi sanıyor.", 'Thinks windup is PWM frequency drift.', 'PWM frekansı sabittir; windup denetleyicinin integralindeki birikimdir.', 'PWM frequency stays fixed; windup is accumulation in the controller integral.'),
  }),
  // Ünite 8
  tag(8, 1, ['u08.kinematik-v-omega'], {
    0: d('omega-bolmeyi-unutma', "ω'yı L'ye bölmeden hız farkı olarak (0,2) bırakıyor.", 'Leaves ω as the raw speed difference (0.2) without dividing by L.', 'ω = (v_R − v_L)/L = 0,2/0,2 = 1 rad/s; 0,2 yalnız hız farkıdır (m/s).', 'ω = (v_R − v_L)/L = 0.2/0.2 = 1 rad/s; 0.2 is only the speed difference (m/s).'),
    2: d('omega-iki-kat-sanma', "ω'yı iki katı (2 rad/s) buluyor.", 'Gets double the value (2 rad/s).', 'Fark 0,2 m/s; L = 0,2 m\'ye bölünce 1 rad/s çıkar, 2 değil.', 'The difference is 0.2 m/s; divided by L = 0.2 m it gives 1 rad/s, not 2.'),
    3: d('omega-karistirma', "ω'yı farkın L ile değil başka bir değerle bölünmüş hali (0,5) buluyor.", 'Gets 0.5 by dividing by the wrong quantity.', 'ω hız farkının iz genişliği L\'ye bölümüdür: 0,2 / 0,2 = 1 rad/s.', 'ω is the speed difference divided by track width L: 0.2 / 0.2 = 1 rad/s.'),
  }),
  tag(8, 2, ['u08.kinematik-v-omega'], {
    0: d('ayni-yon-sanma', 'Aynı yönde eşit hızın robotu döndürdüğünü sanıyor.', 'Thinks equal speed in the same direction turns the robot.', 'Aynı yönde eşit hız düz gitmektir (ω = 0).', 'Equal speeds in the same direction mean straight motion (ω = 0).'),
    2: d('tek-teker-sanma', 'Yalnız bir tekerleğin dönmesinin yerinde dönüş olduğunu sanıyor.', 'Thinks one turning wheel gives a turn in place.', 'Tek tekerlekle robot dönen tekerleğin etrafında yay çizer, merkezi ilerler (v ≠ 0).', 'With one wheel the robot arcs around the stopped wheel; its centre moves (v ≠ 0).'),
    3: d('ikisi-durmali-sanma', 'İki tekerleğin de durması gerektiğini sanıyor.', 'Thinks both wheels must stop.', 'İkisi de dururken robot dönmez; dönüş için zıt yönde dönmeleri gerekir.', 'With both stopped the robot does not turn; turning needs opposite wheel directions.'),
  }),
  tag(8, 3, ['u08.odometri-hata-kaynaklari'], {
    0: d('hata-cok-kucuk-sanma', "%2'lik çap hatasını 1 cm sanıyor.", 'Underestimates a 2% diameter error as 1 cm.', 'Yol çapla orantılıdır: 5 m × %2 = 10 cm.', 'Distance scales with diameter: 5 m × 2% = 10 cm.'),
    2: d('hata-cok-buyuk-sanma', 'Hatanın 50 cm olacağını sanıyor.', 'Overestimates the error as 50 cm.', '%2 için 5 m × 0,02 = 10 cm; 50 cm %10 hataya karşılık gelir.', 'For 2%, 5 m × 0.02 = 10 cm; 50 cm would correspond to 10%.'),
    3: d('hata-olmaz-sanma', 'Çap hatasının odometriyi etkilemediğini sanıyor.', 'Thinks diameter error does not affect odometry.', 'Mesafe = sayım × çevre olduğundan çap hatası mesafeyi aynı oranda kaydırır (sistematik hata).', 'Distance = counts × circumference, so diameter error shifts distance proportionally (a systematic error).'),
  }),
  tag(8, 4, ['u08.odometri-hata-kaynaklari'], {
    0: d('enkoder-gormez-sanma', 'Odometrinin enkoder sayımını göremeyeceğini sanıyor.', 'Thinks odometry cannot see the encoder counts.', 'Odometri tam olarak enkoder sayımlarından hesaplanır; göremediği şey kaymadır.', 'Odometry is computed from encoder counts; what it cannot see is slip.'),
    2: d('tekerlek-hizi-gorulmez-sanma', 'Odometrinin tekerlek hızını göremeyeceğini sanıyor.', 'Thinks odometry cannot see wheel speed.', 'Tekerlek hızı enkoderden türetilir; odometri bunu görür, kaymayı göremez.', 'Wheel speed is derived from the encoder; odometry sees it but not slip.'),
    3: d('yon-gorulmez-sanma', 'Odometrinin dönüş yönünü göremeyeceğini sanıyor.', 'Thinks odometry cannot see turn direction.', 'A/B kanal sırası yönü verir; odometri dönüş yönünü görür.', 'The A/B channel order gives direction; odometry sees turn direction.'),
  }),
  // Ünite 9
  tag(9, 1, ['u09.http-durum-kodlari'], {
    0: d('200-sanma', 'Geçersiz komuta da 200 dönülebileceğini sanıyor.', 'Thinks an invalid command may still return 200.', '200 başarı demektir; geçersiz "jump" komutu için istemci hatası 400 dönülmelidir.', '200 means success; an invalid "jump" command should return client error 400.'),
    2: d('404-sanma', 'Geçersiz içerik için 404 döneceğini sanıyor.', 'Thinks invalid content returns 404.', '404 kaynak bulunamadı demektir; uç nokta vardır, sorun içeriktedir, bu yüzden 400.', '404 means resource not found; the endpoint exists and the content is the issue, hence 400.'),
    3: d('500-sanma', 'Kullanıcı hatasına 500 dönüleceğini sanıyor.', 'Thinks user error returns 500.', '500 sunucu hatasıdır; kullanıcının hatalı girdisi 4xx (400) ile bildirilir.', '500 is a server error; bad user input is reported with 4xx (400).'),
  }),
  tag(9, 2, ['u09.http-durum-kodlari'], {
    0: d('get-200-sanma', 'Tanımsız yönteme 200 dönüleceğini sanıyor.', 'Thinks an unsupported method returns 200.', 'Yöntem desteklenmiyorsa 405 Method Not Allowed döner.', 'An unsupported method returns 405 Method Not Allowed.'),
    1: d('get-401-sanma', 'Yanlış yöntemi yetki sorunu sanıyor.', 'Mistakes a wrong method for an authorisation problem.', '401 kimlik doğrulama eksikliğidir; burada yöntem yanlış olduğu için 405.', '401 is missing authentication; here the method is wrong, so 405.'),
    3: d('get-302-sanma', 'Yanlış yöntemin yönlendirme (302) ürettiğini sanıyor.', 'Thinks a wrong method yields a redirect (302).', '302 yönlendirmedir; Flask desteklenmeyen yönteme 405 döndürür.', '302 is a redirect; Flask returns 405 for unsupported methods.'),
  }),
  tag(9, 3, ['u09.watchdog'], {
    0: d('watchdog-hiz-sanma', 'Bekçinin sunucuyu hızlandırdığını sanıyor.', 'Thinks the watchdog speeds up the server.', 'Bekçi hız getirmez; belirli süre komut gelmezse robotu durdurur.', 'A watchdog adds no speed; it stops the robot if no command arrives within a set time.'),
    2: d('watchdog-pil-sanma', 'Bekçinin pil ölçtüğünü sanıyor.', 'Thinks the watchdog measures the battery.', 'Pil ölçümü ayrı bir işlevdir; bekçi komut zaman aşımını izler.', 'Battery measurement is a separate function; the watchdog monitors command timeout.'),
    3: d('watchdog-html-sanma', 'Bekçinin HTML ürettiğini sanıyor.', 'Thinks the watchdog generates HTML.', 'HTML arayüz işidir; bekçi arka planda güvenlik için durdurma yapar.', 'HTML is a UI matter; the watchdog performs safety stops in the background.'),
  }),
  tag(9, 4, ['u09.gizli-bilgi-yonetimi'], {
    0: d('token-kodda-sanma', 'Belirteci kaynak kodda saklamanın uygun olduğunu sanıyor.', 'Thinks storing the token in source code is fine.', 'Kod depoya gider ve sızar; sırlar ortam değişkeninden okunmalı.', 'Code goes into the repository and leaks; secrets should be read from the environment.'),
    2: d('token-html-sanma', 'Belirteci HTML sayfasında saklamanın uygun olduğunu sanıyor.', 'Thinks storing the token in the HTML page is fine.', 'Sayfa istemciye gönderilir ve herkes görür; sır sunucu tarafında kalmalı.', 'The page is sent to the client and visible to all; secrets must stay server-side.'),
    3: d('token-url-sanma', "Belirteci URL'de taşımanın güvenli olduğunu sanıyor.", 'Thinks carrying the token in the URL is safe.', 'URL günlüklere ve tarayıcı geçmişine düşer; belirteç ortamda ya da kısıtlı dosyada tutulur.', 'URLs end up in logs and browser history; keep the token in the environment or a restricted file.'),
  }),
  // Ünite 10
  tag(10, 1, ['u10.ros2-konu-modeli'], {
    0: d('global-degisken-sanma', 'Düğümlerin ortak global değişkenle haberleştiğini sanıyor.', 'Thinks nodes communicate through a shared global variable.', 'Düğümler ayrı süreçlerdir, bellek paylaşmaz; konulara mesaj yayınlar.', 'Nodes are separate processes without shared memory; they publish messages to topics.'),
    2: d('dosya-ile-sanma', 'Düğümlerin dosyaya yazarak haberleştiğini sanıyor.', 'Thinks nodes communicate by writing files.', 'ROS 2 dosya değil, konu tabanlı yayıncı/abone mesajlaşması kullanır.', 'ROS 2 uses topic-based publisher/subscriber messaging, not files.'),
    3: d('eposta-sanma', 'Düğümlerin e-postayla haberleştiğini sanıyor.', 'Thinks nodes communicate by email.', 'E-posta ROS 2 mekanizması değildir; haberleşme konu yayıncı/abone modeliyle olur.', 'Email is not a ROS 2 mechanism; communication uses the publisher/subscriber topic model.'),
  }),
  tag(10, 2, ['u10.twist-mux'], {
    0: d('ikisi-cmd-vel-sanma', "İki kaynağı da doğrudan /cmd_vel'e bağlamanın yettiğini sanıyor.", 'Thinks wiring both sources straight to /cmd_vel is enough.', 'İki yayıncı aynı konuya karışık komut yollar ve robot titrer; twist_mux öncelik ve zaman aşımı verir.', 'Two publishers send mixed commands to one topic and the robot jitters; twist_mux adds priority and timeout.'),
    2: d('birini-silme-sanma', 'Kaynaklardan birini silmenin çözüm olduğunu sanıyor.', 'Thinks deleting one source is the solution.', 'Amaç ikisini de kullanabilmektir; twist_mux ikisini öncelikle birleştirir.', 'The goal is to keep both usable; twist_mux merges them by priority.'),
    3: d('hizli-yayin-sanma', 'Daha hızlı yayınlamanın çakışmayı çözdüğünü sanıyor.', 'Thinks publishing faster resolves the conflict.', 'Hız çakışmayı çözmez, yalnız rastgele birinin baskın olmasına yol açar.', 'Speed does not resolve the conflict; it only lets an arbitrary source dominate.'),
  }),
  tag(10, 3, ['u10.systemd-birimi'], {
    0: d('reboot-sanma', 'Yeni birim sonrası ilk adımın yeniden başlatma olduğunu sanıyor.', 'Thinks the first step after a new unit is a reboot.', 'Yeniden başlatmak gerekmez; daemon-reload birim dosyalarını yeniden okutur.', 'A reboot is unnecessary; daemon-reload makes systemd re-read unit files.'),
    2: d('rm-service-sanma', 'Birim dosyasını silmenin ilk adım olduğunu sanıyor.', 'Thinks deleting the unit file is the first step.', 'Silmek yeni yazdığınız birimi yok eder; önce systemd\'ye değişikliği bildirmek gerekir.', 'Deleting destroys the unit you just wrote; first tell systemd about the change.'),
    3: d('apt-update-sanma', 'apt update ile birimin tanınacağını sanıyor.', 'Thinks apt update registers the unit.', 'apt update paket listesini yeniler, systemd birimlerini değil.', 'apt update refreshes package lists, not systemd units.'),
  }),
  tag(10, 4, ['u10.systemd-birimi'], {
    0: d('wantedby-restart-sanma', 'WantedBy satırının yeniden başlatmayı sağladığını sanıyor.', 'Thinks WantedBy provides restarts.', 'WantedBy hizmeti hedefe bağlayıp açılışta başlatır; çökünce yeniden başlatma Restart= ile olur.', 'WantedBy attaches the service to a target for boot start; restart on crash is done by Restart=.'),
    2: d('after-restart-sanma', 'After satırının yeniden başlatma sağladığını sanıyor.', 'Thinks After provides restarts.', 'After yalnız başlatma sırasını belirler (ağ hazır olduktan sonra); yeniden başlatmayı değil.', 'After only sets start ordering (after the network is up), not restarts.'),
    3: d('user-restart-sanma', 'User=pi satırının yeniden başlatma sağladığını sanıyor.', 'Thinks User=pi provides restarts.', 'User hizmetin hangi kullanıcıyla çalışacağını belirler; çökme davranışı değil.', 'User sets which account runs the service; it does not control crash behaviour.'),
  }),
]
