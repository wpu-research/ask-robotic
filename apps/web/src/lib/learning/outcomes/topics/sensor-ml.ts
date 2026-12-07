import type { TopicRows } from '../course-topics'
export const SENSOR_ML_TOPICS: TopicRows = {
  1: [
    ['ornekleme-araligi', 'Bir ölçüm için örnekleme aralığını seçer ve satır sayısını hesaplar', 'Chooses a sampling interval for a measurement and computes the row count', 'uygula', []],
    ['kayma-yok-dongu', 'Kayma biriktirmeyen, zaman damgalı bir kayıt döngüsü yazar', 'Writes a timestamped logging loop that accumulates no drift', 'uygula', []],
    ['eksik-nan', 'Okunamayan örneği NaN olarak saklamanın neden doğru olduğunu açıklar', 'Explains why an unreadable sample should be stored as NaN', 'anla', []],
    ['imkansiz-deger', 'Veri kümesindeki imkânsız değerleri kusur olarak tanımlar', 'Identifies impossible values in the dataset as defects', 'coz-analiz', []],
  ],
  2: [
    ['aykiri-yontemler', 'Aykırı değeri z-skoru, IQR ve Hampel süzgeciyle bulur ve farklarını açıklar', 'Finds outliers with z-score, IQR and Hampel filter and explains their differences', 'coz-analiz', []],
    ['eksik-doldurma', 'Eksik veriyi ileri doldurma ve doğrusal ara değerle doldurur', 'Fills missing data with forward fill and linear interpolation', 'uygula', []],
    ['yumusatma-gecikme', 'Yumuşatma süzgeçlerini gürültü ve gecikme açısından karşılaştırır', 'Compares smoothing filters in terms of noise and lag', 'coz-analiz', []],
  ],
  3: [
    ['kalman-kazanc', 'Q ve R değerlerinin Kalman kazancını nasıl değiştirdiğini açıklar', 'Explains how Q and R change the Kalman gain', 'anla', []],
    ['kalman-adimlar', 'Tek boyutlu Kalman süzgecinin tahmin ve güncelleme adımlarını uygular', 'Applies the predict and update steps of a 1-D Kalman filter', 'uygula', []],
    ['kalman-ema', 'Durağan kazançlı Kalman süzgecini üstel ortalamayla ilişkilendirir', 'Relates a steady-gain Kalman filter to an exponential average', 'anla', []],
  ],
  4: [
    ['istatistik-yorum', 'Tanımlayıcı istatistik ve korelasyonu yorumlayarak veri hakkında hipotez kurar', 'Interprets descriptive statistics and correlation to form hypotheses about the data', 'coz-analiz', []],
    ['welford-cihaz', 'Welford yöntemiyle cihazda diziyi saklamadan ortalama ve varyans hesaplar', 'Computes mean and variance on the device with Welford without storing the series', 'uygula', []],
    ['gecikmeli-iliski', 'Seriler arası gecikmeli ilişkiyi tahmin özelliği olarak yorumlar', 'Interprets a lagged relation between series as a predictive feature', 'coz-analiz', []],
  ],
  5: [
    ['gecikme-ozellik', 'Zaman serisinden gecikme özellikleri üretir ve anlamını açıklar', 'Builds lag features from a time series and explains their meaning', 'uygula', []],
    ['dongusel-kodlama', 'Günün saatini sin/cos çiftiyle döngüsel olarak kodlar', 'Encodes the hour of day cyclically with a sin/cos pair', 'uygula', []],
    ['hedef-satir-kaybi', 'Hedefi h adım sonraki değer olarak tanımlar ve NaN satırları atar', 'Defines the target as the value h steps ahead and drops NaN rows', 'uygula', []],
    ['sizinti-tani', 'Geleceği gören bir özelliği (sızıntıyı) tanır', 'Recognizes a feature that sees the future (leakage)', 'coz-analiz', []],
  ],
  6: [
    ['persistence-beceri', 'Persistence tabanını ve model becerisini hesaplayıp yorumlar', 'Computes and interprets the persistence baseline and model skill', 'coz-analiz', []],
    ['zaman-bolme', 'Rastgele bölme ile zamansal bölme arasındaki farkı açıklar', 'Explains the difference between random and time-based splitting', 'anla', []],
    ['ridge-ceza', 'Ridge regresyonda λ cezasının ağırlıklar üzerindeki etkisini açıklar', 'Explains the effect of the ridge lambda penalty on the weights', 'anla', []],
  ],
  7: [
    ['q-bicimi', 'Ağırlıkları Q-biçiminde sabit noktalı tamsayıya çevirir', 'Converts weights to fixed-point integers in Q format', 'uygula', []],
    ['tasma-payi', 'Nicemleme hatasını ve int32 taşma payını değerlendirir', 'Evaluates quantization error and int32 overflow headroom', 'coz-analiz', []],
    ['fpu-maliyet', 'Float ve sabit noktalı modelin maliyetini FPU açısından karşılaştırır', 'Compares float and fixed-point model cost with respect to the FPU', 'anla', []],
    ['santi-birim', 'Santi-birim girdiyi tamsayı olarak hesaplar', 'Computes centi-unit inputs as integers', 'uygula', []],
  ],
  8: [
    ['artik-zskor', 'Tahmin artığından z-skoru hesaplar ve doğru σ referansını seçer', 'Computes a z-score from the prediction residual and chooses the correct sigma reference', 'uygula', []],
    ['histerezis-durum', 'Histerezisli uyarı durum makinesinin eşiklerini açıklar', 'Explains the thresholds of a hysteresis alert state machine', 'anla', []],
    ['esik-takas', 'Eşik değişiminin gecikme ve yanlış alarm dengesine etkisini değerlendirir', 'Evaluates how threshold changes trade off latency and false alarms', 'degerlendir', []],
    ['mqtt-retained', 'Uyarıyı MQTT retained bayrağıyla yayımlamanın etkisini açıklar', 'Explains the effect of publishing an alert with the MQTT retained flag', 'anla', []],
  ],
}
