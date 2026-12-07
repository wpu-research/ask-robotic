// Kaynaklar: MQTT 3.1.1 (keepalive 1,5 kat §3.1.2.10, yeniden gönderim §4.4, boş yüklü retain §3.3.1.3) https://docs.oasis-open.org/mqtt/mqtt/v3.1.1/mqtt-v3.1.1.html ; ESP32 ADC2/Wi-Fi ve strapping https://docs.espressif.com/projects/esp-idf/en/latest/esp32/api-reference/peripherals/adc_oneshot.html
// Kaynaklar: MQTT 3.1.1 §4.4 yeniden gönderim, §3.1.2.10 keepalive 1,5x, §3.3.1.3 boş retain https://docs.oasis-open.org/mqtt/mqtt/v3.1.1/os/mqtt-v3.1.1-os.html ; MQTT 5 §4.4 https://docs.oasis-open.org/mqtt/mqtt/v5.0/mqtt-v5.0.html
// IoT dersi quiz maddesi etiketleri. Madde kimliği 'iot.uNN.qK'; şık numaraları units-*.ts sırasını izler (0 tabanlı).
import type { ItemTag } from '../../items'
import { courseTagger, d } from '../course-tags'

const tag = courseTagger('iot')

export const IOT_ITEM_TAGS: ItemTag[] = [
  // Ü1 ESP32'ye giriş
  tag(1, 1, ['u01.pin-kisitlari'], {
    0: d('adc2-wifi-cakismasi', 'ADC2 pinini Wi-Fi açıkken de kullanılabilir sanıyor.', 'Thinks an ADC2 pin is usable while Wi-Fi is on.', 'ADC2 Wi-Fi sürücüsüyle paylaşılır; Wi-Fi açıkken okuma başarısız olur, ADC1 (GPIO 32-39) seçilir.', 'ADC2 is shared with the Wi-Fi driver; reads fail while Wi-Fi is on, so pick ADC1 (GPIO 32-39).'),
    2: d('flash-pini-kullanma', 'GPIO 6-11 aralığını serbest GPIO sanıyor.', 'Treats GPIO 6-11 as free GPIOs.', 'GPIO 6 dahili flash\'a bağlıdır; kullanmak kartı çökertir.', 'GPIO 6 is wired to the internal flash; using it crashes the board.'),
    3: d('strapping-pini-analog', 'Açılış pinini sıradan analog giriş sanıyor.', 'Treats a strapping pin as an ordinary analog input.', 'GPIO 12 bir açılış pinidir ve ADC2\'dedir; Wi-Fi açıkken analog okumaya uygun değildir.', 'GPIO 12 is a strapping pin on ADC2; it is unsuitable for analog reads with Wi-Fi on.'),
  }),
  tag(1, 2, ['u01.seviye-3v3'], {
    0: d('esp32-5v-tolerans', 'ESP32 pinlerini 5 V\'a dayanıklı sanıyor (Uno gibi).', 'Believes ESP32 pins tolerate 5 V like the Uno.', 'ESP32 3,3 V mantıklıdır; 5 V doğrudan verilirse pin zarar görebilir.', 'The ESP32 uses 3.3 V logic; feeding 5 V directly can damage the pin.'),
    1: d('besv-3v3-pinine', 'Güç pinine bağlamayı sinyal uyarlaması sanıyor.', 'Thinks wiring to a power pin adapts the signal.', '3V3 pini bir güç çıkışıdır; 5 V\'u oraya vermek kartı bozar ve sinyal seviyesini düzeltmez.', '3V3 is a power pin; applying 5 V there damages the board and does not fix signal level.'),
    3: d('pin-modu-seviye', 'Pin modunu değiştirmenin gerilim sorununu çözdüğünü sanıyor.', 'Thinks changing pin mode solves a voltage problem.', 'Bu sensör çıkışıdır, pini INPUT bırakmak gerekir; sorun mod değil gerilim seviyesidir, bölücü gerekir.', 'It is a sensor output and the pin must stay INPUT; the issue is voltage level, not mode, so a divider is needed.'),
  }),
  tag(1, 3, ['u01.pin-kisitlari'], {
    0: d('strapping-yalniz-giris', 'GPIO 12\'yi yalnız-giriş pini sanıyor.', 'Thinks GPIO 12 is an input-only pin.', 'Yalnız-giriş pinleri GPIO 34-39\'dur; GPIO 12 çıkış da olabilir, sorun açılış anındaki seviyesidir.', 'Input-only pins are GPIO 34-39; GPIO 12 can output, the issue is its level at boot.'),
    1: d('adc1-acilis-karisimi', 'ADC kümesini açılış sorununun nedeni sanıyor.', 'Blames the ADC group for a boot problem.', 'GPIO 12 aslında ADC2\'dedir ve ADC açılışı etkilemez; asıl neden strapping işlevidir.', 'GPIO 12 is actually on ADC2 and ADC does not affect boot; the cause is its strapping role.'),
    2: d('flash-veri-pini-karisimi', 'GPIO 12\'yi flash veri pini sanıyor.', 'Mistakes GPIO 12 for a flash data pin.', 'Flash pinleri GPIO 6-11\'dir; GPIO 12 ise flash gerilimini seçen açılış pinidir.', 'Flash pins are GPIO 6-11; GPIO 12 is the strapping pin that selects flash voltage.'),
  }),
  tag(1, 4, ['u01.micropython-repl'], {
    1: d('micropython-hiz-sanisi', 'Yorumlanan dilin derlenen C++\'tan hızlı olduğunu sanıyor.', 'Believes an interpreted language beats compiled C++ on speed.', 'MicroPython yorumlanır ve C++\'tan yavaştır; avantajı REPL ile anında deneme.', 'MicroPython is interpreted and slower than C++; its advantage is instant REPL trials.'),
    2: d('micropython-bellek-sanisi', 'MicroPython\'un bellekte daha az yer tuttuğunu sanıyor.', 'Thinks MicroPython uses less memory.', 'Yorumlayıcı belleği tüketir; derlenmiş C++ bellekte daha küçüktür.', 'The interpreter consumes memory; compiled C++ is smaller.'),
    3: d('wifi-yalniz-micropython', 'Wi-Fi desteğini yalnız MicroPython\'a bağlıyor.', 'Thinks only MicroPython supports Wi-Fi.', 'Arduino çekirdeği de Wi-Fi destekler; ders ikisini de kullanır.', 'The Arduino core supports Wi-Fi too; the course uses both.'),
  }),

  // Ü2 Wi-Fi
  tag(2, 1, ['u02.geri-cekilme'], {
    0: d('geri-cekilme-yanlis-us', 'Üssü yanlış okuyup 16 s buluyor (k = 4).', 'Misreads the exponent and gets 16 s (k = 4).', 'k = 5 için 1 · 2⁵ = 32 s; 16 s k = 4\'tür. Üst sınırla 30 s olur.', 'For k = 5, 1 · 2⁵ = 32 s; 16 s is k = 4. With the cap it is 30 s.'),
    1: d('ust-siniri-unutma', 'Üst sınırı uygulamayı unutuyor.', 'Forgets to apply the cap.', 'Formül 32 s verir ama bekleme 30 s ile sınırlıdır.', 'The formula gives 32 s but the wait is capped at 30 s.'),
    3: d('sinir-asimi', 'Beklemenin üst sınırı aşabileceğini sanıyor.', 'Thinks the wait can exceed the cap.', 'Üst sınır 30 s; 60 s hiçbir adımda ulaşılan değer değildir.', 'The cap is 30 s; 60 s is never reached.'),
  }),
  tag(2, 2, ['u02.geri-cekilme'], {
    1: d('geri-cekilme-hiz-sanisi', 'Geri çekilmeyi bağlantıyı hızlandıran bir teknik sanıyor.', 'Thinks backoff speeds up connecting.', 'Geri çekilme bekleme sürelerini uzatır; amaç hız değil, sunucuyu aynı anda boğmamaktır.', 'Backoff lengthens waits; the goal is not speed but avoiding a simultaneous flood.'),
    2: d('geri-cekilme-gizlilik', 'Geri çekilmeyi parola gizleme önlemi sanıyor.', 'Mistakes backoff for a password-hiding measure.', 'Geri çekilme zamanlamayla ilgilidir, parolayla ilgisi yoktur.', 'Backoff concerns timing and has nothing to do with the password.'),
    3: d('geri-cekilme-rssi-sanisi', 'Geri çekilmenin sinyal gücünü artırdığını sanıyor.', 'Thinks backoff raises signal strength.', 'RSSI radyo koşullarına bağlıdır; bekleme süresi onu değiştirmez.', 'RSSI depends on radio conditions; wait time does not change it.'),
  }),
  tag(2, 3, ['u02.wifi-durum-kodlari'], {
    0: d('ssid-parola-karisimi', 'Bu kodu yanlış parola sanıyor.', 'Reads this code as a wrong password.', 'Yanlış parola WL_CONNECT_FAILED verir; WL_NO_SSID_AVAIL ağ adının hiç bulunmadığını söyler.', 'A wrong password gives WL_CONNECT_FAILED; WL_NO_SSID_AVAIL means the SSID was not found at all.'),
    2: d('ip-alindi-karisimi', 'Kodu başarılı bağlantı sanıyor.', 'Reads the code as a successful connection.', 'IP alındığında durum WL_CONNECTED olur; bu kod ağın hiç görünmediğini gösterir.', 'When an IP is obtained the status is WL_CONNECTED; this code shows the network was not seen.'),
    3: d('ap-kipi-karisimi', 'Kodu cihazın AP kipinde olduğu anlamına çekiyor.', 'Takes the code to mean the device is in AP mode.', 'Kod kip bilgisi vermez; STA\'nın taramada SSID bulamadığını söyler.', 'The code does not report mode; it says the STA found no SSID in the scan.'),
  }),
  tag(2, 4, ['u02.rssi-yorumu'], {
    0: d('rssi-mutlak-buyuk', 'Büyük sayıyı iyi sinyal sanıyor.', 'Reads a large magnitude as a good signal.', 'RSSI negatiftir; sıfıra yakın olan iyidir, -88 dBm zayıftır.', 'RSSI is negative; closer to zero is better, -88 dBm is weak.'),
    1: d('rssi-video-sanisi', '-88 dBm\'nin yüksek veri hızı için yeterli olduğunu sanıyor.', 'Thinks -88 dBm is enough for high throughput.', 'Bu seviyede kopmalar ve yeniden denemeler olur; video akışı gibi yük taşınamaz.', 'At this level drops and retries occur; a load like video streaming cannot be carried.'),
    2: d('rssi-pozitif-sanisi', 'RSSI\'nın pozitif olması gerektiğini sanıyor.', 'Thinks RSSI must be positive.', 'RSSI dBm cinsindendir ve normalde negatiftir; -88 geçerli bir ölçümdür.', 'RSSI is in dBm and normally negative; -88 is a valid measurement.'),
  }),

  // Ü3 HTTP
  tag(3, 1, ['u03.durum-kodu-secimi'], {
    0: d('olustu-200-sanisi', 'Her başarılı işlemi 200 ile bildiriyor.', 'Reports every successful action with 200.', 'Yeni kaynak oluştuğunda 201 Created ve Location başlığı doğrudur; 200 genel başarıdır.', 'When a new resource is created, 201 Created with a Location header is right; 200 is generic success.'),
    2: d('olustu-204-sanisi', 'Gövdesiz yanıtı oluşturma için uygun sanıyor.', 'Thinks a body-less reply fits creation.', '204 başarılı ama içeriksiz yanıttır; yeni kaynağın adresini veremez, 201 gerekir.', '204 is success with no content and cannot give the new resource address; 201 is needed.'),
    3: d('olustu-202-sanisi', 'İşin sonradan yapılacağını belirten kodu seçiyor.', 'Picks the code meaning work is deferred.', '202 işlemin henüz bitmediğini söyler; burada kayıt oluştu, 201 kullanılır.', '202 says processing is unfinished; here the record exists, so 201.'),
  }),
  tag(3, 2, ['u03.durum-kodu-secimi'], {
    0: d('405-404-karisimi', 'Var olan yolda yöntem desteklenmiyorsa 404 sanıyor.', 'Thinks an unsupported method on an existing path is 404.', '404 yolun bulunmadığını söyler; yol var, yöntem yok olduğundan 405 doğrudur.', '404 says the path is missing; the path exists but the method does not, so 405.'),
    1: d('405-400-karisimi', 'Desteklenmeyen yöntemi hatalı istek (400) sanıyor.', 'Treats an unsupported method as a malformed request (400).', 'İstek biçimce geçerlidir; sorun yöntemdir, bu yüzden 405 ve Allow başlığı gerekir.', 'The request is well-formed; the problem is the method, hence 405 and an Allow header.'),
    2: d('405-401-karisimi', 'Yöntem reddini yetkisizlik sanıyor.', 'Mistakes a method rejection for lack of authentication.', '401 kimlik doğrulaması ister; burada kimlikle ilgili sorun yok, 405 verilir.', '401 asks for authentication; there is no identity issue here, so 405.'),
  }),
  tag(3, 3, ['u03.durum-kodu-secimi'], {
    0: d('422-200-sanisi', 'Geçerli JSON gelince isteği kabul ediyor.', 'Accepts the request because the JSON is valid.', 'JSON biçimi doğru ama "on" boolean değil; değer doğrulaması başarısız, 422.', 'The JSON syntax is fine but "on" is not a boolean; value validation fails, so 422.'),
    1: d('422-400-karisimi', 'Alan türü hatasını sözdizimi hatası (400) sanıyor.', 'Treats a field type error as a syntax error (400).', 'JSON ayrıştırıldı; 400 bozuk gövde içindir. Anlamsal hata 422\'dir.', 'The JSON parsed; 400 is for a malformed body. A semantic error is 422.'),
    3: d('422-500-sanisi', 'İstemci hatasını sunucu hatası sanıyor.', 'Treats a client mistake as a server fault.', '500 sunucunun kendi arızasıdır; hatalı alan değerini istemci gönderdi, 4xx verilmelidir.', '500 is the server\'s own fault; the client sent the bad value, so a 4xx applies.'),
  }),
  tag(3, 4, ['u03.idempotentlik'], {
    1: d('put-idempotent-bilmeme', 'PUT\'un da yan etkili olduğunu sanıyor.', 'Thinks PUT also has accumulating side effects.', 'PUT aynı değeri yazar; kaç kez gönderilirse gönderilsin sonuç aynıdır, idempotenttir.', 'PUT writes the same value; the result is identical however often it is sent, so idempotent.'),
    2: d('delete-idempotent-bilmeme', 'İkinci DELETE\'in başka bir şey sildiğini sanıyor.', 'Thinks a second DELETE removes something else.', 'Silinmiş kaynak zaten yoktur; tekrar silmek durumu değiştirmez, idempotenttir.', 'A deleted resource is already gone; repeating does not change state, so idempotent.'),
    3: d('get-idempotent-bilmeme', 'GET\'in durum değiştirdiğini sanıyor.', 'Thinks GET changes state.', 'GET güvenli ve idempotenttir; yalnız okur.', 'GET is safe and idempotent; it only reads.'),
  }),

  // Ü4 MQTT temelleri
  tag(4, 1, ['u04.joker-eslesme'], {
    1: d('arti-cok-seviye', '+ jokerinin birden çok seviyeyi kapsadığını sanıyor.', 'Thinks + covers several levels.', '+ tek bir seviyeyi tutar; sera/02/kat1/sicaklik dört seviyedir ve eşleşmez, çok seviye için # gerekir.', '+ matches exactly one level; sera/02/kat1/sicaklik has four levels and fails, multi-level needs #.'),
    2: d('arti-sifir-seviye', '+ jokerinin sıfır seviyeyi de kabul ettiğini sanıyor.', 'Thinks + may match zero levels.', '+ tam bir seviye ister; sera/sicaklik ortası boş olduğundan eşleşmez.', '+ needs exactly one level; sera/sicaklik has none in the middle and fails.'),
    3: d('arti-sabit-parca', 'Süzgecin sabit parçalarını yok sayıyor.', 'Ignores the fixed parts of the filter.', 'Başlangıç "sera" sabittir; depo/... ile eşleşmez.', 'The leading "sera" is fixed; depo/... does not match.'),
  }),
  tag(4, 2, ['u04.joker-eslesme'], {
    0: d('diyez-sonda-gecerli', 'Sondaki # kullanımını geçersiz sanıyor.', 'Thinks a trailing # is invalid.', 'sera/# geçerlidir: # son seviyede tek başına yazılabilir.', 'sera/# is valid: # may stand alone as the last level.'),
    1: d('arti-ortada-gecerli', 'Ortadaki + kullanımını geçersiz sanıyor.', 'Thinks a middle + is invalid.', '+ herhangi bir seviyede kullanılabilir; sera/+/nem geçerlidir.', '+ may appear at any level; sera/+/nem is valid.'),
    3: d('arti-basta-gecerli', 'Baştaki + kullanımını geçersiz sanıyor.', 'Thinks a leading + is invalid.', '+/+/nem geçerlidir; yalnız # son seviyede olmak zorundadır.', '+/+/nem is valid; only # must be last.'),
  }),
  tag(4, 3, ['u04.istemci-kimligi'], {
    0: d('ayni-kimlik-cok-baglanti', 'Broker\'ın aynı kimliği birden çok bağlantıya izin verdiğini sanıyor.', 'Thinks the broker allows several connections per ID.', 'Kimlik oturum anahtarıdır; aynı kimlik tek bağlantıda olabilir, yenisi eskisini düşürür.', 'The ID is the session key; one connection per ID, the new one drops the old.'),
    2: d('ayni-kimlik-red', 'Çakışmanın iki tarafı da reddettirdiğini sanıyor.', 'Thinks a clash rejects both clients.', 'Broker yeni bağlantıyı kabul eder ve eskisini kapatır; sonuç sürekli birbirini düşürmedir.', 'The broker accepts the new connection and closes the old; the result is a constant kick loop.'),
    3: d('kimlik-otomatik-ek', 'Broker\'ın kimliği otomatik benzersizleştirdiğini sanıyor.', 'Thinks the broker auto-uniquifies the ID.', 'Broker kimliği değiştirmez; benzersizliği cihaz tarafı sağlamalıdır (ör. MAC ile).', 'The broker does not alter the ID; the device must ensure uniqueness (e.g. via MAC).'),
  }),
  tag(4, 4, ['u04.joker-eslesme'], {
    0: d('diyez-her-seyle', '# jokerinin $ ile başlayanlar dahil her şeyle eşleştiğini sanıyor.', 'Thinks # matches everything including $ topics.', 'Baştaki # $ ile başlayan konuları eşleştirmez; $SYS/# ile açıkça abone olunur.', 'A leading # does not match $-topics; subscribe explicitly with $SYS/#.'),
    1: d('sys-qos-karisimi', 'Sistem konularının QoS koşuluna bağlı olduğunu sanıyor.', 'Thinks system topics depend on QoS.', 'Sorun QoS değil, joker kuralıdır; QoS 2 ile de # $SYS\'i yakalamaz.', 'The issue is the wildcard rule, not QoS; even QoS 2 with # misses $SYS.'),
    2: d('sys-kalici-karisimi', 'Sistem konularının kalıcılığa bağlı olduğunu sanıyor.', 'Thinks system topics depend on retention.', 'Kalıcılık teslimi değil saklamayı belirler; $ konuları baştaki jokerle yine eşleşmez.', 'Retention governs storage, not matching; $ topics still fail a leading wildcard.'),
  }),

  // Ü5 MQTT güvenilirliği
  tag(5, 1, ['u05.qos-teslim'], {
    0: d('qos1-kayip-sanisi', 'QoS 1\'de onay kaybolunca mesajın kaybolduğunu sanıyor.', 'Thinks QoS 1 loses the message when the ack is lost.', 'QoS 1 en az bir kez teslim eder; onay gelmeyince gönderen yeniden yollar.', 'QoS 1 is at-least-once; with no ack the sender resends.'),
    1: d('puback-baglanti-kapama', 'Onay kaybını broker\'ın bağlantıyı kapatma sebebi sanıyor.', 'Thinks a lost ack makes the broker close the link.', 'Onay kaybı bağlantıyı kapatma nedeni değildir; gönderen mesajı onay gelene kadar saklar ve DUP bayrağıyla yeniden yollar (zamanı kütüphaneye bağlıdır: zaman aşımında ya da yeniden bağlanınca).', 'A lost ack is not a reason to close the link; the sender keeps the message until acked and resends it with the DUP flag (timing is library-dependent: on timeout or on reconnect).'),
    2: d('qos1-sessiz-silme', 'Gönderenin onaysız mesajı silip devam ettiğini sanıyor.', 'Thinks the sender drops the message after no ack.', 'Silmek QoS 0 davranışıdır; QoS 1 onay gelene kadar mesajı saklar.', 'Dropping is QoS 0 behavior; QoS 1 keeps the message until acked.'),
  }),
  tag(5, 2, ['u05.qos-teslim'], {
    0: d('abone-qos-yayin-qos', 'Teslimin yayıncının QoS\'uyla yapıldığını sanıyor.', 'Thinks delivery uses the publisher QoS.', 'Aboneye giden QoS min(yayın, abonelik) = min(2, 1) = 1\'dir.', 'Delivery QoS is min(publish, subscription) = min(2, 1) = 1.'),
    2: d('abone-qos-sifira-dusme', 'Düşük QoS\'un sıfıra indiğini sanıyor.', 'Thinks the lower QoS drops to zero.', 'Küçük olan abonelik QoS\'u 1\'dir; sıfır olmaz, mesaj QoS 1 ile gelir.', 'The smaller subscription QoS is 1, not 0; the message arrives at QoS 1.'),
    3: d('qos-uyumsuz-teslim-yok', 'QoS farkının teslimi engellediğini sanıyor.', 'Thinks a QoS mismatch blocks delivery.', 'Broker uyumsuzlukta düşük olana iner ve teslim eder.', 'The broker downgrades to the lower one and delivers.'),
  }),
  tag(5, 3, ['u05.keepalive-sure'], {
    1: d('keepalive-bire-bir', 'Broker\'ın tam keepalive süresinde keserek ölü saydığını sanıyor.', 'Thinks the broker declares death at exactly the keepalive.', 'Broker 1,5 kat bekler: 1,5 · 20 = 30 s; 20 s çok erkendir.', 'The broker waits 1.5x: 1.5 · 20 = 30 s; 20 s is too early.'),
    2: d('keepalive-iki-kat', 'Çarpanı 2 sanıyor.', 'Uses a factor of 2.', 'Çarpan 1,5\'tir: 30 s; 40 s fazladır.', 'The factor is 1.5: 30 s; 40 s is too long.'),
    3: d('keepalive-uc-kat', 'Çarpanı 3 sanıyor.', 'Uses a factor of 3.', 'Çarpan 1,5\'tir: 30 s; 60 s çok uzundur.', 'The factor is 1.5: 30 s; 60 s is far too long.'),
  }),
  tag(5, 4, ['u05.kalici-mesaj'], {
    0: d('retain-qos-ile-silme', 'QoS 2 ile tekrar yayımlamayı silme sanıyor.', 'Thinks republishing with QoS 2 clears it.', 'Aynı yük yeni kalıcı mesajı değiştirir ama silmez; silmek için yük boş olmalı.', 'The same payload merely replaces the retained message; clearing needs an empty payload.'),
    1: d('retain-abonelik-silme', 'Abone olup çıkmanın kalıcı mesajı sildiğini sanıyor.', 'Thinks subscribing and unsubscribing clears it.', 'Abonelik yalnız okur; broker\'daki saklı mesaj değişmez.', 'Subscribing only reads; the stored message is unchanged.'),
    3: d('retain-broker-restart', 'Broker yeniden başlatmanın kalıcı mesajı sileceğini sanıyor.', 'Thinks restarting the broker clears it.', 'Yeniden başlatma sonrası kalıcı mesajın durması broker ayarına bağlıdır (kalıcı depolama açıksa diskten yüklenir) ve silme yöntemi değildir; standart yol boş yüklü retain yayınıdır.', 'Whether a retained message survives a restart depends on broker settings (reloaded from disk if persistence is on) and it is not a deletion method; the standard way is an empty-payload retained publish.'),
  }),

  // Ü6 Sensörden buluta
  tag(6, 1, ['u06.sensor-secimi'], {
    0: d('dht22-i2c-sanisi', 'DHT22\'nin I²C arayüzü kullandığını sanıyor.', 'Thinks the DHT22 uses I²C.', 'DHT11/DHT22 tek hatlı özel protokol kullanır; I²C\'yi BME280 kullanır.', 'DHT11/DHT22 use a one-wire proprietary protocol; I²C is the BME280.'),
    2: d('dht22-hiz-sanisi', 'DHT22\'nin hızlı örneklediğini sanıyor.', 'Thinks the DHT22 samples fast.', 'DHT22 en fazla 0,5 Hz okur (2 s aralık); saniyede 10 okuma yapılamaz.', 'The DHT22 reads at most 0.5 Hz (2 s interval); 10 reads a second is impossible.'),
    3: d('dht22-basinc-sanisi', 'DHT22\'nin basınç da ölçtüğünü sanıyor.', 'Thinks the DHT22 measures pressure too.', 'DHT22 yalnız sıcaklık ve nem ölçer; basıncı BME280 ölçer.', 'The DHT22 measures only temperature and humidity; pressure is the BME280.'),
  }),
  tag(6, 2, ['u06.sensor-secimi'], {
    0: d('i2c-wifi-karisimi', 'Wi-Fi\'ın I²C taramasını engellediğini sanıyor.', 'Thinks Wi-Fi blocks an I²C scan.', 'I²C ayrı bir veriyolu; sorun adres ya da kablolamadır, Wi-Fi değil.', 'I²C is a separate bus; the issue is address or wiring, not Wi-Fi.'),
    1: d('i2c-baud-sanisi', 'Seri baud hızını I²C sorunu için ayar sanıyor.', 'Thinks serial baud rate tunes I²C.', 'Baud hızı seri monitöre aittir; I²C\'de adres 0x76/0x77 ve SDA/SCL bağlantısı denetlenir.', 'Baud rate belongs to the serial monitor; for I²C check address 0x76/0x77 and SDA/SCL wiring.'),
    3: d('i2c-dht-kutuphane', 'DHT kütüphanesinin BME280\'i engellediğini sanıyor.', 'Thinks the DHT library interferes with the BME280.', 'Farklı sensörler farklı kütüphane kullanır; birbirini bozmazlar.', 'Different sensors use different libraries and do not interfere.'),
  }),
  tag(6, 3, ['u06.yayin-trafigi'], {
    0: d('olu-bant-sifir-yayin', 'Değişim yoksa hiç yayın yapılmayacağını sanıyor.', 'Thinks no change means no publishes.', 'Kalp atışı değişim olmasa da 10 dakikada bir yayın zorlar; bu yüzden 0 olmaz.', 'The heartbeat forces a publish every 10 minutes even without change; so not 0.'),
    1: d('kalp-atisi-tek-yayin', 'Saat başına yalnız ilk yayını sayıyor.', 'Counts only the first publish.', 'Her 10 dakikada bir kalp atışı: 60/10 = 6 yayın.', 'A heartbeat every 10 minutes: 60/10 = 6 publishes.'),
    2: d('olu-bant-dakika-sanisi', 'Dakikada bir yayın varsayıyor.', 'Assumes one publish per minute.', 'Ölü bant değişimsiz yayını engeller; yalnız kalp atışı kalır, 60 değil 6.', 'The deadband suppresses unchanged publishes; only the heartbeat remains, 6 not 60.'),
  }),
  tag(6, 4, ['u06.gecersiz-ornek'], {
    1: d('nan-son-deger', 'Eski değeri yeniden yayımlamayı güvenli sanıyor.', 'Thinks republishing the last value is safe.', 'Bayat değer gerçekmiş gibi görünür ve arızayı gizler; örnek atlanmalıdır.', 'A stale value looks real and hides the fault; the sample should be skipped.'),
    2: d('nan-sifir-yayin', 'Okunamayan örneği 0 olarak göndermeyi çözüm sanıyor.', 'Thinks sending 0 for an unreadable sample is fine.', '0 °C geçerli bir ölçüm gibi görünür ve grafiği bozar; uydurma değer yayımlanmaz.', '0 °C looks like a valid reading and corrupts the chart; no invented value is published.'),
    3: d('nan-yeniden-baslatma', 'Tek bir hatalı okumada cihazı yeniden başlatmayı sanıyor.', 'Thinks a single bad read needs a reboot.', 'Geçici okuma hatası için yeniden başlatma aşırıdır; atla ve sayacı artır.', 'A reboot is excessive for a transient read error; skip and increment the counter.'),
  }),

  // Ü7 Eyleyiciler ve pano
  tag(7, 1, ['u07.komut-idempotentligi'], {
    0: d('qos1-toggle-kayip', 'QoS 1\'de PUBACK kaybında mesajın kaybolduğunu sanıyor.', 'Thinks QoS 1 loses the message on a lost PUBACK.', 'QoS 1 mesajı yeniden yollar; sorun kayıp değil, yinelenen teslimdir.', 'QoS 1 resends; the problem is duplicate delivery, not loss.'),
    2: d('broker-tekrar-suzme', 'Broker\'ın yinelenen mesajı süzdüğünü sanıyor.', 'Thinks the broker filters duplicates.', 'QoS 1\'de yinelenen teslim olur; kopyaları broker engellemez, komut idempotent olmalıdır.', 'QoS 1 can deliver duplicates; the broker does not stop them, so commands must be idempotent.'),
    3: d('qos-otomatik-yukselme', 'Cihazın otomatik QoS 2\'ye geçtiğini sanıyor.', 'Thinks the device auto-switches to QoS 2.', 'QoS seviyesi yayın/abonelikte seçilir; otomatik yükselme yoktur.', 'QoS is chosen at publish/subscribe; there is no automatic upgrade.'),
  }),
  tag(7, 2, ['u07.istenen-bildirilen'], {
    0: d('istenen-bildirilen-acik', 'İstenen değeri fiili durum sanıyor.', 'Takes the desired value as the actual state.', 'Bildirilen fan=0; cihaz hâlâ kapalı, "açık" göstermek yanıltıcıdır.', 'Reported fan=0; the device is still off, so showing "on" misleads.'),
    1: d('fark-hata-sanisi', 'İstenen ve bildirilen farkını arıza sanıyor.', 'Treats desired vs reported mismatch as a fault.', 'Fark, komutun yolda olduğunu gösterir; hata ancak uzun süre kapanmazsa düşünülür.', 'The gap means the command is in flight; a fault is considered only if it stays long.'),
    2: d('fark-yok-sayma', 'Farkı panoda göstermeye gerek görmüyor.', 'Sees no need to show the gap.', 'Kullanıcının komutunun uygulanıp uygulanmadığı bilinmeli; "bekliyor" durumu gösterilir.', 'The user must know whether the command applied; a "pending" state is shown.'),
  }),
  tag(7, 3, ['u07.min-max-seyreltme'], {
    1: d('ortalama-tepe-kaybi', 'Ortalamanın tepeleri koruduğunu sanıyor.', 'Thinks averaging preserves peaks.', 'Ortalama kısa tepeyi komşu değerlerle eritir; min/max uç değeri tutar.', 'An average melts a short spike into its neighbors; min/max keeps the extreme.'),
    2: d('atlama-tepe-kaybi', 'Düzenli aralıklı seçimin tepeleri yakalayacağını sanıyor.', 'Thinks every-Nth sampling catches peaks.', 'Tepe seçilmeyen noktalar arasına düşerse kaybolur.', 'A peak falling between picked points is lost.'),
    3: d('son-noktalar-sanisi', 'Yalnız son noktaları göstermenin yeterli olduğunu sanıyor.', 'Thinks showing only the latest points is enough.', 'Bu yöntem geçmişi tamamen atar; 10 000 noktanın özeti olmaz.', 'This discards history entirely; it is not a summary of 10,000 points.'),
  }),
  tag(7, 4, ['u07.histerezis-uyari'], {
    0: d('histerezis-enerji', 'Histerezisi enerji tasarrufu için sanıyor.', 'Thinks hysteresis is for saving energy.', 'Amaç enerji değil, eşik civarındaki gürültüde uyarının titreşmesini önlemektir.', 'The aim is not energy but preventing alert chatter from noise around the threshold.'),
    1: d('histerezis-mqtt-zorunlu', 'MQTT\'nin iki eşik gerektirdiğini sanıyor.', 'Thinks MQTT requires two thresholds.', 'Histerezis bir uygulama tasarımıdır; MQTT protokolü eşik kavramı taşımaz.', 'Hysteresis is an application design; the MQTT protocol has no notion of thresholds.'),
    3: d('histerezis-sensor-duzeltme', 'İkinci eşiğin sensör hatasını giderdiğini sanıyor.', 'Thinks the second threshold fixes sensor error.', 'Histerezis ölçümü düzeltmez; yalnız durum değişimini kararlı yapar.', 'Hysteresis does not correct measurement; it only stabilizes state changes.'),
  }),

  // Ü8 Güç, derin uyku, OTA
  tag(8, 1, ['u08.derin-uyku-uyanma'], {
    0: d('derin-uyku-devam-sanisi', 'Derin uykudan sonra programın kaldığı yerden sürdüğünü sanıyor.', 'Thinks the program resumes where it left off.', 'Derin uyku sonrası uyanış yeniden başlamadır; yalnız RTC_DATA_ATTR değişkenleri kalır.', 'Wake from deep sleep is a restart; only RTC_DATA_ATTR variables survive.'),
    1: d('derin-uyku-yalniz-wifi', 'Yalnız Wi-Fi\'ın yeniden bağlandığını sanıyor.', 'Thinks only Wi-Fi reconnects.', 'Tüm program baştan çalışır; Wi-Fi\'ı da setup içinde yeniden kurman gerekir.', 'The whole program restarts; you must also rebuild Wi-Fi in setup.'),
    3: d('derin-hafif-karisimi', 'Derin uykuyu hafif uykuyla karıştırıyor.', 'Confuses deep sleep with light sleep.', 'Hafif uyku RAM\'i korur ve devam eder; derin uyku yeniden başlatır.', 'Light sleep keeps RAM and resumes; deep sleep restarts.'),
  }),
  tag(8, 2, ['u08.ortalama-akim'], {
    1: d('ortalama-yalniz-uyku', 'Ortalamayı yalnız uyku akımı sanıyor.', 'Takes the average as the sleep current only.', 'Uyanık dönem 120 mA çeker ve ortalamayı belirler: ≈ 2,4 mA.', 'The awake window draws 120 mA and sets the average: ≈ 2.4 mA.'),
    2: d('ortalama-carpma-hatasi', 'Süre oranını hesaba katmadan ölçekliyor.', 'Scales without using the duty ratio.', 'Uyanık oran 1,2/60 = %2; 120 mA × 0,02 ≈ 2,4 mA, 24 mA değil.', 'Awake share is 1.2/60 = 2%; 120 mA × 0.02 ≈ 2.4 mA, not 24 mA.'),
    3: d('ortalama-uyanik-akim', 'Ortalamayı uyanık akım sanıyor.', 'Takes the average as the awake current.', 'Cihaz çoğu zaman uykudadır; ağırlıklı ortalama 120 mA değil ≈ 2,4 mA\'dır.', 'The device mostly sleeps; the weighted average is ≈ 2.4 mA, not 120 mA.'),
  }),
  tag(8, 3, ['u08.devkit-uyku-akimi'], {
    0: d('devkit-wifi-sanisi', 'Derin uykuda Wi-Fi\'ın açık kaldığını sanıyor.', 'Thinks Wi-Fi stays on in deep sleep.', 'Derin uykuda radyo kapalıdır; mA düzeyindeki akım kart üstü bileşenlerden gelir.', 'The radio is off in deep sleep; mA-level current comes from on-board parts.'),
    2: d('devkit-rtc-sanisi', 'RTC belleğinin akımı mA yaptığını sanıyor.', 'Thinks RTC memory pushes current to mA.', 'RTC belleği µA düzeyindedir; mA\'yı regülatör ve USB-seri çip yapar.', 'RTC memory is in the µA range; the regulator and USB-serial chip cause mA.'),
    3: d('devkit-pil-sanisi', 'Pil dolu olmasını akım artışının nedeni sanıyor.', 'Blames a full battery for the extra current.', 'Pil seviyesi çekilen akımı artırmaz; kart üstü regülatör ve USB çipi çeker.', 'Battery level does not raise the draw; the on-board regulator and USB chip do.'),
  }),
  tag(8, 4, ['u08.ota-geri-donus'], {
    0: d('ota-tuglalasma-sanisi', 'Başarısız güncellemenin cihazı çalışmaz bıraktığını sanıyor.', 'Thinks a failed update bricks the device.', 'A/B bölüm tam bu yüzden vardır: eski bölüm sağlam kalır ve geri dönülür.', 'That is exactly why A/B partitions exist: the old slot stays intact and is rolled back to.'),
    1: d('ota-sinamasiz-gecerli', 'Yeni sürümün sınamasız geçerli sayıldığını sanıyor.', 'Thinks the new version is marked valid without a test.', 'Yeni sürüm öz sınamayı geçip açıkça geçerli işaretlenmeden kalıcı olmaz.', 'The new image is not permanent until it passes the self-test and is explicitly marked valid.'),
    2: d('ota-sunucu-silme', 'Sunucunun cihazı sildiğini sanıyor.', 'Thinks the update server wipes the device.', 'Sunucu cihaza hükmetmez; geri dönüşü önyükleyici kendi yapar.', 'The server does not control the device; the bootloader performs the rollback.'),
  }),

  // Ü9 Güvenlik ve BLE
  tag(9, 1, ['u09.tls-dogrulama'], {
    1: d('insecure-pil-sanisi', 'setInsecure()\'ın pil tüketme riski açtığını sanıyor.', 'Thinks setInsecure() opens a battery-drain risk.', 'Risk sunucu kimliğinin doğrulanmamasıdır; araya giren sahte broker bağlantıyı üstlenebilir.', 'The risk is unverified server identity; a rogue broker in the middle can take over.'),
    2: d('insecure-adc-sanisi', 'Güvenlik ayarını ADC2 çakışmasıyla ilişkilendiriyor.', 'Links a security setting to the ADC2 conflict.', 'ADC2 çakışması Wi-Fi ile analog okuma sorunudur, TLS ile ilgisi yoktur.', 'The ADC2 conflict is a Wi-Fi/analog read issue and unrelated to TLS.'),
    3: d('tls-yeterli-sanisi', 'TLS\'in tek başına yeterli olduğunu sanıyor.', 'Thinks TLS alone is enough.', 'Sertifika doğrulanmazsa şifre doğru kişiyle kurulduğunun garantisi yoktur; CA ile doğrulama gerekir.', 'Without certificate verification there is no proof you talk to the right party; verify against the CA.'),
  }),
  tag(9, 2, ['u09.acl-kilitleme'], {
    0: d('acl-tum-sera', 'Kalıbın tüm sera ağacını açtığını sanıyor.', 'Thinks the pattern opens the whole sera tree.', '%u kullanıcı adıyla değişir: yalnız sera/sera-01/# altı yazılabilir.', '%u is replaced by the username: only sera/sera-01/# is writable.'),
    1: d('acl-baska-cihaz', 'Başka cihazın konusuna da yazılabildiğini sanıyor.', 'Thinks writing to another device\'s topic is allowed.', 'sera/sera-02/fan başka cihazındır; kalıp onu kapsamaz.', 'sera/sera-02/fan belongs to another device; the pattern excludes it.'),
    3: d('acl-hic-yazamaz', 'Kalıbın hiçbir konuyu açmadığını sanıyor.', 'Thinks the pattern grants nothing.', 'Kalıp tam olarak kendi alt ağacını açar: sera/sera-01/telemetri yazılabilir.', 'The pattern grants exactly the user\'s own subtree: sera/sera-01/telemetri is writable.'),
  }),
  tag(9, 3, ['u09.ble-bayt-sirasi'], {
    0: d('ble-ondalik-bayt', 'Tam ve kesir kısmını ayrı bayt sanıyor.', 'Treats integer and fraction as separate bytes.', 'Değer 0,01 °C ölçeğinde 2150 tamsayısıdır: 0x0866, iki bayt.', 'The value is the integer 2150 at 0.01 °C scale: 0x0866, two bytes.'),
    1: d('ble-buyuk-endian', 'Baytları büyük-endian sırada yazıyor.', 'Writes bytes big-endian.', '0x0866 doğru ama BLE küçük-endian\'dır; düşük bayt önce: 66 08.', '0x0866 is right but BLE is little-endian; low byte first: 66 08.'),
    2: d('ble-ters-deger', 'Baytları ters ve yanlış değerle çıkarıyor.', 'Produces a wrong, reversed value.', '50 21 = 0x2150 olur; 2150\'nin onaltılık karşılığı 0x0866\'dır, sıra 66 08.', '50 21 would be 0x2150; 2150 in hex is 0x0866, ordered 66 08.'),
  }),
  tag(9, 4, ['u09.ble-reklam-araligi'], {
    0: d('reklam-aralik-akim-ters', 'Aralığı uzatmanın akımı artırdığını sanıyor.', 'Thinks a longer interval raises current.', 'Daha az reklam olayı ortalama akımı düşürür; keşif ise yavaşlar.', 'Fewer advertising events lower average current; discovery gets slower.'),
    2: d('reklam-aralik-etkisiz', 'Reklam aralığının etkisiz olduğunu sanıyor.', 'Thinks the advertising interval has no effect.', 'Olay sayısı 10 kat azalır: akım düşer, bulunma gecikir.', 'Events drop tenfold: current falls, discovery is delayed.'),
    3: d('reklam-sifreleme', 'Aralığın bağlantıyı şifrelediğini sanıyor.', 'Thinks the interval encrypts the link.', 'Şifreleme eşleştirme ile ilgilidir; reklam aralığı yalnızca zamanlamadır.', 'Encryption relates to pairing; the interval is purely timing.'),
  }),

  // Ü10 Kural motoru ve mimari
  tag(10, 1, ['u10.kural-histerezisi'], {
    1: d('kural-hep-acik', 'Üst kuralın her zaman fanı açtığını sanıyor.', 'Thinks the upper rule always turns the fan on.', 'Üst kural yalnız 33 °C üstünde tutar; 31 °C\'de tutmaz.', 'The upper rule fires only above 33 °C; at 31 °C it does not.'),
    2: d('kural-hep-kapali', 'Alt kuralın her zaman fanı kapattığını sanıyor.', 'Thinks the lower rule always turns the fan off.', 'Alt kural yalnız 29 °C altında tutar; 31 °C\'de tutmaz.', 'The lower rule fires only below 29 °C; at 31 °C it does not.'),
    3: d('kural-hata', 'Hiçbir kuralın tutmamasını hata sanıyor.', 'Treats no matching rule as an error.', 'Tutmayan kural hata değildir; eyleyici önceki değerini korur.', 'A non-matching rule is not an error; the actuator keeps its value.'),
  }),
  tag(10, 2, ['u10.bekle-suresi'], {
    0: d('bekle-gormezden-gelme', 'BEKLE süresini yok sayıp kuralı hemen uyguluyor.', 'Ignores WAIT and applies the rule at once.', 'BEKLE son değişimden itibaren 10 dakika zorunlu tutar; 08:04\'te kapanmaz.', 'WAIT enforces 10 minutes since the last change; it does not turn off at 08:04.'),
    1: d('bekle-kural-silme', 'Bekleyen kuralın silindiğini sanıyor.', 'Thinks the waiting rule is discarded.', 'Kural silinmez; süre dolunca hâlâ geçerliyse uygulanır.', 'The rule is not deleted; once the time elapses it applies if still true.'),
    3: d('bekle-alarm', 'Bekleme çatışmasının alarm ürettiğini sanıyor.', 'Thinks the conflict raises an alarm.', 'Alarm üretilmez; röle yalnızca bekleme süresince durumunu korur.', 'No alarm is raised; the relay simply holds its state for the wait period.'),
  }),
  tag(10, 3, ['u10.yerel-kurallar'], {
    0: d('bulut-kurali-bekleme', 'Kritik kararı buluta bırakmanın güvenli olduğunu sanıyor.', 'Thinks leaving critical decisions to the cloud is safe.', 'Bağlantı koptuğunda bulut kuralı çalışmaz; ısıtıcı kontrolsüz kalır.', 'When the link drops, cloud rules stop; the heater is left uncontrolled.'),
    1: d('pano-uyari-yeterli', 'Panoda uyarı göstermeyi güvenlik önlemi sanıyor.', 'Thinks a dashboard warning is a safety measure.', 'Uyarıyı görecek kimse olmayabilir ve pano da çevrim dışıdır; cihaz kendisi korumalıdır.', 'Nobody may see it and the dashboard is offline too; the device must protect itself.'),
    2: d('vasiyet-guvenlik-sanisi', 'Son vasiyeti ısıtıcıyı kapatan bir mekanizma sanıyor.', 'Thinks the last will turns the heater off.', 'Vasiyet yalnız diğer istemcilere bir mesaj yayımlar; röleyi cihazdaki kural kapatır.', 'The will only publishes a message to others; the on-device rule switches the relay.'),
  }),
  tag(10, 4, ['u10.kural-onceligi'], {
    0: d('ilk-kural-kazanir', 'İlk yazılan kuralın öncelikli olduğunu sanıyor.', 'Thinks the first rule written has priority.', 'Kurallar sırayla değerlendirilir ve sonraki kural önceki değeri ezer.', 'Rules run in order and a later rule overrides the earlier value.'),
    2: d('buyuk-deger-kazanir', 'Değeri 1 olanın kazandığını sanıyor.', 'Thinks the rule with value 1 wins.', 'Değerin büyüklüğü belirleyici değildir; listede alttaki kazanır.', 'Value size does not decide; the rule lower in the list wins.'),
    3: d('pencere-degismez', 'Çakışmada hiçbir değişikliğin uygulanmadığını sanıyor.', 'Thinks nothing is applied on a clash.', 'Çakışma iptal etmez; son çalışan kural değeri belirler.', 'A clash does not cancel; the last rule to run sets the value.'),
  }),
]
