import type { TopicRows } from '../course-topics'

// IoT dersi konu kazanımları: 'iot.uNN.<kisa-ad>'. Her ünitenin goals listesinden ve quiz'inin sınadığı konulardan türetildi.
export const IOT_TOPICS: TopicRows = {
  1: [
    ['pin-kisitlari', 'ESP32 pinlerinin (flash, yalnız-giriş, açılış, ADC2) kısıtlarına göre uygun pini seçer', 'Chooses a suitable ESP32 pin given the flash, input-only, strapping and ADC2 restrictions', 'uygula', []],
    ['seviye-3v3', 'ESP32 pinlerinin 3,3 V mantıkla çalıştığını ve 5 V sinyal için seviye uyarlaması gerektiğini açıklar', 'Explains that ESP32 pins use 3.3 V logic and a 5 V signal needs level adaptation', 'anla', []],
    ['micropython-repl', 'MicroPython REPL ile hızlı denemenin avantajını ve C++ ile ödünleşimini açıklar', 'Explains the quick-trial advantage of the MicroPython REPL and its trade-off against C++', 'anla', []],
  ],
  2: [
    ['geri-cekilme', 'Üstel geri çekilme süresini üst sınırla hesaplar ve sarsıntının amacını açıklar', 'Computes exponential backoff with a cap and explains the purpose of jitter', 'uygula', []],
    ['wifi-durum-kodlari', 'WiFi.status() kodlarından hatanın nedenini okur', 'Reads the cause of a failure from WiFi.status() codes', 'coz-analiz', []],
    ['rssi-yorumu', 'RSSI değerine göre bağlantının sağlığını yorumlar', 'Interprets link health from the RSSI value', 'anla', []],
  ],
  3: [
    ['durum-kodu-secimi', 'Duruma uygun HTTP durum kodunu (201, 405, 422 gibi) seçer', 'Selects the right HTTP status code (such as 201, 405, 422) for a situation', 'uygula', []],
    ['idempotentlik', 'HTTP yöntemlerini idempotentlik açısından ayırt eder', 'Distinguishes HTTP methods by idempotency', 'anla', []],
  ],
  4: [
    ['joker-eslesme', 'MQTT + ve # joker süzgeçlerinin hangi konularla eşleştiğini ve geçerliliğini belirler', 'Determines which topics MQTT + and # filters match and whether they are valid', 'uygula', []],
    ['istemci-kimligi', 'Aynı istemci kimliğiyle bağlanan iki cihazın broker\'da yol açtığı sonucu açıklar', 'Explains what happens at the broker when two devices connect with the same client ID', 'anla', []],
  ],
  5: [
    ['qos-teslim', 'QoS 1 ve 2 paket dizisini, yinelenen teslimi ve abone QoS\'unu çözümler', 'Analyzes QoS 1 and 2 packet flow, duplicate delivery and subscriber QoS', 'coz-analiz', []],
    ['keepalive-sure', 'Keepalive değerinden broker\'ın bağlantıyı ölü sayma süresini hesaplar', 'Computes when the broker declares a connection dead from the keepalive value', 'uygula', []],
    ['kalici-mesaj', 'Kalıcı (retained) mesajı boş yükle siler', 'Clears a retained message with an empty payload', 'uygula', []],
  ],
  6: [
    ['sensor-secimi', 'DHT11, DHT22 ve BME280\'i doğruluk ve arayüz açısından karşılaştırıp bağlantı sorununu giderir', 'Compares DHT11, DHT22 and BME280 by accuracy and interface and troubleshoots wiring', 'coz-analiz', []],
    ['yayin-trafigi', 'Ölü bant ve kalp atışıyla saatlik yayın sayısını hesaplar', 'Computes the hourly publish count from deadband and heartbeat', 'uygula', []],
    ['gecersiz-ornek', 'Okunamayan (NaN) sensör örneğini doğru işler', 'Handles an unreadable (NaN) sensor sample correctly', 'degerlendir', []],
  ],
  7: [
    ['komut-idempotentligi', 'Çevir (toggle) ve ayarla (set) komutlarının yinelenen teslimdeki farkını gösterir', 'Shows how toggle and set commands differ under duplicate delivery', 'coz-analiz', []],
    ['istenen-bildirilen', 'İstenen ve bildirilen durum farkından panoda gösterilecek durumu belirler', 'Determines the dashboard state from the desired versus reported difference', 'uygula', []],
    ['min-max-seyreltme', 'Canlı grafikte tepeleri koruyan min/max seyreltmeyi seçer', 'Chooses min/max decimation to preserve peaks in a live chart', 'uygula', []],
    ['histerezis-uyari', 'Histerezisli eşik uyarısının titreşmemesinin nedenini açıklar', 'Explains why a hysteresis threshold alert does not chatter', 'anla', []],
  ],
  8: [
    ['derin-uyku-uyanma', 'Derin uykudan uyanıştaki yeniden başlamayı ve RTC belleğinin korunmasını açıklar', 'Explains the restart on deep-sleep wake-up and RTC memory retention', 'anla', []],
    ['ortalama-akim', 'Uyanık ve uyku akımlarından ortalama akımı hesaplar', 'Computes average current from awake and sleep currents', 'uygula', []],
    ['devkit-uyku-akimi', 'DevKit kartının derin uyku akımını neden bozduğunu açıklar', 'Explains why a DevKit board spoils deep-sleep current', 'anla', []],
    ['ota-geri-donus', 'A/B bölümlü OTA\'da öz sınama başarısızsa geri dönüşü açıklar', 'Explains the rollback when the self-test fails in A/B partition OTA', 'anla', []],
  ],
  9: [
    ['tls-dogrulama', 'Sunucu sertifikası doğrulanmayan TLS\'in açtığı saldırıyı belirler', 'Identifies the attack opened by TLS without server certificate verification', 'coz-analiz', []],
    ['acl-kilitleme', 'Mosquitto ACL\'de %u ile bir kullanıcının yazabileceği konuları belirler', 'Determines which topics a user may write to with %u in a Mosquitto ACL', 'uygula', []],
    ['ble-bayt-sirasi', 'BLE özellik değerini küçük-endian bayt dizisine kodlar', 'Encodes a BLE characteristic value as a little-endian byte sequence', 'uygula', []],
    ['ble-reklam-araligi', 'BLE reklam aralığı ile akım ve keşif gecikmesi arasındaki ödünleşimi açıklar', 'Explains the trade-off between BLE advertising interval, current and discovery delay', 'anla', []],
  ],
  10: [
    ['kural-histerezisi', 'İki eşikli kurallarla oluşan histerezisi ve eşikler arası davranışı tahmin eder', 'Predicts the hysteresis formed by two threshold rules and the behavior between them', 'uygula', []],
    ['bekle-suresi', 'BEKLE ile en kısa bekleme süresinin röle anahtarlamasını nasıl azalttığını izler', 'Traces how WAIT minimum hold time reduces relay switching', 'uygula', []],
    ['yerel-kurallar', 'Kritik güvenlik kurallarını cihaz üstünde çalıştırarak çevrim dışı güvenli varsayılan tanımlar', 'Defines an offline-safe default by running critical safety rules on the device', 'degerlendir', []],
    ['kural-onceligi', 'Aynı eyleyiciyi ayarlayan kurallardan hangisinin kazandığını belirler', 'Determines which rule wins when several set the same actuator', 'uygula', []],
  ],
}
