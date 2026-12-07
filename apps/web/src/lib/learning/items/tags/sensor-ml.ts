import type { ItemTag } from '../../items'
import { courseTagger, d } from '../course-tags'

const tag = courseTagger('sensor-ml')

export const SENSOR_ML_ITEM_TAGS: ItemTag[] = [
  tag(1, 1, ['u01.ornekleme-araligi'], {
    0: d('gunluk-sayi-sanma', 'Günlük örnek sayısını tüm haftanın satır sayısı sanıyor.', 'Thinks the per-day sample count is the whole week row count.', '144 yalnız bir günün satırıdır; 7 gün için 144 × 7 = 1008 satır olur.', '144 is one day only; for 7 days 144 x 7 = 1008 rows.'),
    1: d('yarim-gun-hesabi', 'Günde 72 örnek varmış gibi hesaplıyor.', 'Computes as if there were 72 samples per day.', 'Günde 1440 dakika / 10 = 144 örnek vardır; 504 = 7 × 72 yanlış tabandır.', 'A day has 1440 minutes / 10 = 144 samples; 504 = 7 x 72 uses a wrong base.'),
    3: d('dakika-satir-karisim', 'Haftanın dakika sayısını satır sayısı sanıyor.', 'Mistakes the weekly minute count for the row count.', '10080 haftadaki dakika sayısıdır; 10 dakikada bir örnekle satır sayısı 1008 olur.', '10080 is minutes in a week; at one sample per 10 minutes the row count is 1008.'),
  }),
  tag(1, 2, ['u01.eksik-nan'], {
    0: d('sifir-ile-doldurma', 'Okunamayan örneği 0 yazmanın güvenli olduğunu sanıyor.', 'Thinks writing 0 for an unreadable sample is safe.', '0 gerçek bir sıcaklık gibi görünür ve analizi bozar; eksik değer NaN olarak saklanmalıdır.', '0 looks like a real temperature and corrupts analysis; a missing value must be stored as NaN.'),
    1: d('erken-doldurma', 'Eksik veriyi kayıt anında doldurmanın doğru olduğunu sanıyor.', 'Thinks missing data should be filled at logging time.', 'Kayıt sırasında doldurmak gerçeği gizler; nasıl dolduracağına temizleme aşamasında bilerek karar verilir.', 'Filling at logging time hides the truth; how to fill is decided deliberately during cleaning.'),
    3: d('gecmis-kopya', 'Önceki günün değerinin makul bir tahmin olduğunu sanıyor.', 'Thinks the previous day value is a fair guess.', 'Bu uydurma bir ölçümdür ve gerçek veriyle karışır; eksik NaN olarak kalmalıdır.', 'This is a fabricated measurement mixed into real data; the gap should stay NaN.'),
  }),
  tag(1, 3, ['u01.kayma-yok-dongu'], {
    0: d('delay-kayma', 'delay(600000) tam 10 dakikalık aralık verir sanıyor.', 'Thinks delay(600000) gives an exact 10-minute interval.', 'delay() her turda okuma ve yazma süresini üstüne ekler, aralık 600 s + kod süresi olur ve kayma birikir.', 'delay() adds the read and write time every loop, so the period is 600 s plus code time and drift accumulates.'),
    2: d('yeniden-baslatma', 'Yeniden başlatmanın zamanlamayı düzelteceğini sanıyor.', 'Thinks a restart fixes timing.', 'Yeniden başlatma zamanlamayla ilgisizdir; sabit çizelge next += STEP_MS ile tutulur.', 'Restarting is unrelated to timing; a fixed schedule is kept with next += STEP_MS.'),
    3: d('seri-hiz-karisim', 'Seri port hızının örnekleme zamanını belirlediğini sanıyor.', 'Thinks the serial speed sets the sampling time.', 'Baud hızı yalnız veri aktarım hızıdır; örnekleme zamanı next += STEP_MS ile hesaplanır.', 'Baud rate only sets transfer speed; sampling time is computed with next += STEP_MS.'),
  }),
  tag(1, 4, ['u01.imkansiz-deger'], {
    0: d('gercek-isinma', 'Aşırı değerleri gerçek bir fiziksel olay sanıyor.', 'Thinks the extreme values are a real physical event.', 'Bir serada birkaç dakikada 60 derecelik sıçrama imkânsızdır; bu gevşek kablo ya da bozuk okumadır.', 'A 60-degree jump in minutes in a greenhouse is impossible; it is a loose wire or bad read.'),
    2: d('aralik-suclama', 'Kısa örnekleme aralığının imkânsız değer ürettiğini sanıyor.', 'Thinks a short sampling interval produces impossible values.', 'Aralık yalnız ne sıklıkta ölçüldüğünü belirler; 85 ve −40 değerleri okuma hatasıdır.', 'The interval only sets how often samples are taken; 85 and -40 are read errors.'),
    3: d('yanlis-sensor', 'Sıcaklık sütunundaki hatayı basınç sensörüne bağlıyor.', 'Blames the pressure sensor for an error in the temperature column.', 'Sorun sıcaklık sütunundadır; basınç ölçümü bu değerleri üretmez.', 'The problem is in the temperature column; pressure measurement does not produce these values.'),
  }),

  tag(2, 1, ['u02.aykiri-yontemler'], {
    0: d('yalniz-negatif', 'z-skorunun yalnız negatif değerlere baktığını sanıyor.', 'Thinks z-score only looks at negative values.', 'z-skoru her iki yöndeki sapmaya bakar; sorun uç değerlerin σ\'yı büyütmesidir.', 'The z-score looks at deviation in both directions; the issue is extremes inflating sigma.'),
    2: d('nan-sayma', 'z-skorunun NaN değerleri saydığını sanıyor.', 'Thinks z-score counts NaN values.', 'NaN yöntemin kaçırma nedeni değildir; maskeleme uç değerlerin ortalamayı ve σ\'yı büyütmesinden gelir.', 'NaN is not why it misses outliers; masking comes from extremes inflating mean and sigma.'),
    3: d('medyan-karisim', 'z-skorunun medyan kullandığını sanıyor.', 'Thinks z-score uses the median.', 'Klasik z-skoru ortalama ve σ kullanır, bu yüzden duyarlıdır; medyan kullanan Hampel\'dir.', 'Classic z-score uses mean and sigma, hence the sensitivity; the median-based one is Hampel.'),
  }),
  tag(2, 2, ['u02.aykiri-yontemler'], {
    0: d('hesap-yuku', 'Hampel\'in üstünlüğünü daha az hesap sanıyor.', 'Thinks Hampel advantage is less computation.', 'Hampel her nokta için pencere medyanı ve MAD hesaplar, daha pahalıdır; üstünlüğü yerel olmasıdır.', 'Hampel computes a window median and MAD per point, costing more; its edge is being local.'),
    2: d('hampel-doldurur', 'Hampel\'in eksik veriyi de doldurduğunu sanıyor.', 'Thinks Hampel also fills missing data.', 'Hampel aykırı değeri bulur; doldurma ayrı bir adımdır.', 'Hampel detects outliers; filling is a separate step.'),
    3: d('kusursuz-sanma', 'Hampel\'in hiç yanlış işaretleme yapmadığını sanıyor.', 'Thinks Hampel never flags wrongly.', 'Hiçbir süzgeç kusursuz değildir; Hampel\'in farkı yerel komşuluğa göre karar vermesidir.', 'No filter is perfect; the difference is that Hampel decides against the local neighborhood.'),
  }),
  tag(2, 3, ['u02.eksik-doldurma'], {
    0: d('interpolasyon-canli', 'Doğrusal ara değerin canlı akışta da kullanılabildiğini sanıyor.', 'Thinks linear interpolation works on a live stream.', 'Ara değer bir sonraki geçerli örneği gerektirir; canlı akışta o henüz yoktur.', 'Interpolation needs the next valid sample, which does not yet exist on a live stream.'),
    1: d('merkezli-canli', 'Merkezli ortalamanın cihazda hesaplanabildiğini sanıyor.', 'Thinks a centered average can be computed on the device.', 'Merkezli pencere gelecekteki örneklere bakar; cihaz yalnız geçmişi bilir.', 'A centered window looks at future samples; the device knows only the past.'),
    3: d('gelecek-deger', 'Sonraki günün değerinin kullanılabileceğini sanıyor.', 'Thinks the next day value can be used.', 'Gelecek değer canlı akışta mevcut değildir; yalnız son geçerli değer (ileri doldurma) kullanılabilir.', 'Future values do not exist on a live stream; only the last valid value (forward fill) is available.'),
  }),
  tag(2, 4, ['u02.yumusatma-gecikme'], {
    0: d('ortalama-gurultu-artirir', 'Hareketli ortalamanın gürültüyü artırdığını sanıyor.', 'Thinks a moving average increases noise.', 'Ortalama gürültüyü azaltır; hata artışı nedensel pencerenin yaklaşık iki örnek gecikmesinden gelir.', 'Averaging reduces noise; the added error comes from the causal window lagging about two samples.'),
    2: d('pencere-kisa', 'Hatanın pencerenin çok kısa olmasından geldiğini sanıyor.', 'Thinks the error comes from too short a window.', 'Pencere kısaldıkça gecikme azalır; asıl neden 5\'li pencerenin gecikmesidir, genişletmek onu artırır.', 'A shorter window lags less; the cause is the 5-sample window lag, and widening it adds more.'),
    3: d('rmse-hatali', 'RMSE\'nin yanlış hesaplandığını sanıyor.', 'Thinks RMSE was miscalculated.', 'Hesapta hata yok; 0,25 → 0,46 artışı gecikmenin hızlı değişimlerde ürettiği gerçek hatadır.', 'No calculation error; the 0.25 to 0.46 rise is real error from lag during fast changes.'),
  }),

  tag(3, 1, ['u03.kalman-kazanc'], {
    0: d('r-k-ayni-yon', 'R büyüyünce süzgecin ölçüme daha çok güveneceğini sanıyor.', 'Thinks a larger R makes the filter trust the measurement more.', 'R büyük demek ölçüm gürültülü demektir; K = P / (P + R) küçülür ve süzgeç modele güvenir.', 'Large R means a noisy measurement; K = P / (P + R) shrinks and the filter trusts the model.'),
    2: d('k-sabit', 'Kazancın R\'den bağımsız olduğunu sanıyor.', 'Thinks the gain is independent of R.', 'K formülünde R paydadadır; R değişince K de değişir.', 'R is in the denominator of K, so changing R changes K.'),
    3: d('k-negatif', 'Kazancın negatif olabildiğini sanıyor.', 'Thinks the gain can go negative.', 'P ve R pozitiftir; K 0 ile 1 arasında kalır.', 'P and R are positive; K stays between 0 and 1.'),
  }),
  tag(3, 2, ['u03.kalman-adimlar'], {
    0: d('nan-sifir', 'NaN ölçümü 0 olarak işlenebilir sanıyor.', 'Thinks a NaN measurement can be treated as 0.', '0 gerçek bir ölçümdür ve tahmini aşağı çeker; NaN\'de güncelleme yapılmaz.', '0 would be a real measurement pulling the estimate down; no update is done on NaN.'),
    1: d('sifirlama', 'Eksik ölçümde süzgecin sıfırlanması gerektiğini sanıyor.', 'Thinks the filter must reset on a missing measurement.', 'Sıfırlamak birikmiş bilgiyi atar; yalnız tahmin adımı yapılır, x aynı kalır, P Q kadar büyür.', 'Resetting discards accumulated knowledge; only the predict step runs, x stays and P grows by Q.'),
    3: d('son-olcum-tekrar', 'Son ölçümün tekrar kullanılması gerektiğini sanıyor.', 'Thinks the last measurement should be reused.', 'Eski ölçümü yeni gibi saymak belirsizliği olduğundan düşük gösterir; P büyütülmelidir.', 'Treating an old measurement as new understates uncertainty; P must grow.'),
  }),
  tag(3, 3, ['u03.kalman-ema'], {
    0: d('medyan-esdeger', 'Kalman\'ın medyan süzgeciyle aynı olduğunu sanıyor.', 'Thinks Kalman equals a median filter.', 'Medyan doğrusal olmayan bir sıralama işlemidir; sabit K\'li güncelleme doğrusal bir EMA\'dır.', 'Median is a nonlinear order statistic; a constant-K update is a linear EMA.'),
    1: d('hareketli-ortalama-esdeger', 'Kalman\'ın hareketli ortalamaya eşdeğer olduğunu sanıyor.', 'Thinks Kalman equals a moving average.', 'Hareketli ortalama sonlu pencere kullanır; x += K(z − x) üstel olarak azalan ağırlık verir.', 'A moving average uses a finite window; x += K(z - x) gives exponentially decaying weights.'),
    3: d('ara-deger-esdeger', 'Kalman\'ın doğrusal ara değerle aynı olduğunu sanıyor.', 'Thinks Kalman equals linear interpolation.', 'Ara değer eksik noktayı doldurur; Kalman ölçümü yumuşatır, bunlar farklı işlerdir.', 'Interpolation fills gaps; Kalman smooths measurements, which are different jobs.'),
  }),
  tag(3, 4, ['u03.kalman-adimlar'], {
    0: d('yenilik-rastgele', 'Arıza varken de yeniliğin sıfır etrafında rastgele kaldığını sanıyor.', 'Thinks innovation stays random around zero even during a fault.', 'Sağlıklı sistemde öyledir; arızada model gerçeğin gerisinde kalır ve yenilik çoğunlukla pozitiftir.', 'That holds for a healthy system; in a fault the model lags reality and innovation is mostly positive.'),
    2: d('yenilik-negatif', 'Isınırken yeniliğin negatif olacağını sanıyor.', 'Thinks innovation is negative while heating.', 'Sıcaklık modelin öngördüğünden hızlı arttığı için z büyüktür, z − x pozitif çıkar.', 'Temperature rises faster than the model predicts, so z is larger and z - x is positive.'),
    3: d('yenilik-nan', 'Arızada yeniliğin NaN olduğunu sanıyor.', 'Thinks innovation is NaN in a fault.', 'Ölçüm geldiği sürece yenilik bir sayıdır; arıza onu NaN yapmaz.', 'As long as measurements arrive, innovation is a number; a fault does not make it NaN.'),
  }),

  tag(4, 1, ['u04.istatistik-yorum'], {
    0: d('pozitif-korelasyon', 'Sıcaklık arttıkça bağıl nemin de arttığını sanıyor.', 'Thinks relative humidity rises with temperature.', 'Aynı su buharı için hava ısınınca bağıl nem düşer; korelasyon güçlü negatiftir.', 'For the same water vapor, warmer air has lower relative humidity; correlation is strongly negative.'),
    2: d('korelasyon-sifir', 'İki ölçümün ilişkisiz olduğunu sanıyor.', 'Thinks the two measurements are unrelated.', 'Fiziksel ilişki vardır; gerçek veride tam sıfır korelasyon neredeyse hiç görülmez.', 'A physical relation exists; exactly zero correlation almost never occurs in real data.'),
    3: d('korelasyon-tanimsiz', 'Korelasyonun bu seriler için tanımsız olduğunu sanıyor.', 'Thinks correlation is undefined for these series.', 'Her iki seri de değişkendir (varyans sıfır değil), korelasyon hesaplanabilir.', 'Both series vary (nonzero variance), so correlation is computable.'),
  }),
  tag(4, 2, ['u04.welford-cihaz'], {
    0: d('welford-medyan', 'Welford\'un medyanı da verdiğini sanıyor.', 'Thinks Welford also gives the median.', 'Welford yalnız n, ortalama ve M2 tutar; medyan için değerlerin kendisi gerekir.', 'Welford keeps only n, mean and M2; the median needs the values themselves.'),
    2: d('welford-aykiri-siler', 'Welford\'un aykırı değerleri otomatik sildiğini sanıyor.', 'Thinks Welford deletes outliers automatically.', 'Welford her örneği olduğu gibi işler; aykırı değer ayıklaması ayrı bir adımdır.', 'Welford processes every sample as is; outlier removal is a separate step.'),
    3: d('welford-tamsayi', 'Welford\'un yalnız tamsayı kullandığını sanıyor.', 'Thinks Welford uses integers only.', 'Welford float ile çalışır; avantajı sabit bellek ve büyük sayı çıkarmaması sayesinde kararlılıktır.', 'Welford works in float; its advantage is constant memory and stability without subtracting large numbers.'),
  }),
  tag(4, 3, ['u04.gecikmeli-iliski'], {
    0: d('sensor-bozuk', 'Tepelerin kayık olmasını ışık sensörü arızası sanıyor.', 'Thinks the shifted peaks mean a broken light sensor.', 'Gecikme ısıl atalettendir, normaldir; ışık sensörü doğru çalışıyor olabilir.', 'The lag comes from thermal inertia and is normal; the light sensor can be fine.'),
    2: d('aralik-yanlis', 'Gecikmenin örnekleme aralığından kaynaklandığını sanıyor.', 'Thinks the lag is caused by the sampling interval.', 'Aralık ölçüm sıklığını belirler, fiziksel gecikmeyi değil; üç saatlik fark gerçek bir olgudur.', 'The interval sets measurement rate, not physical delay; a three-hour shift is a real phenomenon.'),
    3: d('tahmin-edilemez', 'Sıcaklığın tahmin edilemeyeceğini sanıyor.', 'Thinks temperature cannot be predicted.', 'Tersine, ışığın önde gitmesi gecikmeli özelliklerle tahmini kolaylaştırır.', 'On the contrary, light leading temperature makes prediction easier with lagged features.'),
  }),
  tag(4, 4, ['u04.istatistik-yorum'], {
    0: d('hemen-egitme', 'Veriye bakmadan modeli eğitmenin yeterli olduğunu sanıyor.', 'Thinks training right away without inspection is fine.', 'Büyük ortalama-medyan farkı veri kusurunu gösterir; eğitmeden önce nedeni bulunmalıdır.', 'A big mean-median gap signals a data defect; find the cause before training.'),
    2: d('aralik-ikiye-katla', 'Örnekleme aralığını değiştirmenin farkı gidereceğini sanıyor.', 'Thinks changing the sampling interval removes the gap.', 'Fark dağılımla ilgilidir, ölçüm sıklığıyla değil; aralık değişince aykırı değerler yok olmaz.', 'The gap concerns distribution, not rate; changing the interval does not remove outliers.'),
    3: d('medyan-sil', 'Medyanı silmenin sorunu çözeceğini sanıyor.', 'Thinks deleting the median solves it.', 'Medyan sorunun nedeni değil, ölçüsüdür; sorun veride aranmalıdır.', 'The median is the probe, not the cause; the problem is in the data.'),
  }),

  tag(5, 1, ['u05.gecikme-ozellik'], {
    0: d('lag-ortalama', 'lag özelliğini örneklerin ortalaması sanıyor.', 'Thinks a lag feature is an average of samples.', 'lag tek bir geçmiş değerdir; ortalama pencere (rolling) özelliğidir.', 'A lag is a single past value; an average is a rolling-window feature.'),
    1: d('adim-dakika-karisim', 'Gecikme sayısını doğrudan dakika sanıyor.', 'Thinks the lag number is minutes directly.', 'lag6 altı adımdır; 10 dakikalık adımla 6 × 10 = 60 dakika.', 'lag6 is six steps; with 10-minute steps that is 6 x 10 = 60 minutes.'),
    3: d('adim-saat-karisim', 'Gecikme sayısını saat sanıyor.', 'Thinks the lag number is hours.', '6 adım 10 dakikalıkta 60 dakika yani 1 saattir, 6 saat değil.', '6 steps of 10 minutes is 60 minutes, 1 hour, not 6.'),
  }),
  tag(5, 2, ['u05.dongusel-kodlama'], {
    1: d('negatif-sevmez', 'Sin/cos\'un modelin negatif sayı sevmemesi için kullanıldığını sanıyor.', 'Thinks sin/cos is used because the model dislikes negatives.', 'Sin ve cos zaten negatif olabilir; amaç 23:50 ile 00:10\'u komşu kılmaktır.', 'Sin and cos can be negative anyway; the goal is making 23:50 and 00:10 neighbors.'),
    2: d('bellek-tasarrufu', 'Sin/cos\'un bellek tasarrufu sağladığını sanıyor.', 'Thinks sin/cos saves memory.', 'Bir yerine iki sütun kullanılır, bellek artar; kazanç doğru mesafedir.', 'Two columns replace one, so memory grows; the gain is correct distance.'),
    3: d('saat-islevsiz', 'Saat bilgisinin işe yaramadığını sanıyor.', 'Thinks hour information is useless.', 'Günlük döngü tahminde çok işe yarar; sin/cos onu doğru kodlar.', 'The daily cycle is very useful for prediction; sin/cos encodes it properly.'),
  }),
  tag(5, 3, ['u05.sizinti-tani'], {
    0: d('gecmis-ortalama-sizinti', 'Son 6 örneğin ortalamasının sızıntı olduğunu sanıyor.', 'Thinks the mean of the last 6 samples leaks.', 'Yalnız geçmişe bakar, cihazda hesaplanabilir; sızıntı değildir.', 'It looks only at the past and is computable on the device; no leak.'),
    1: d('onceki-olcum-sizinti', 'Bir önceki ölçümün sızıntı olduğunu sanıyor.', 'Thinks the previous measurement leaks.', 'Önceki ölçüm geçmiştir; t anında bilinir.', 'The previous measurement is the past, known at time t.'),
    2: d('simdiki-isik-sizinti', 'Şu anki ışık değerinin sızıntı olduğunu sanıyor.', 'Thinks the current light level leaks.', 'Şu anki değer t anında ölçülür; gelecekten bilgi taşımaz.', 'The current value is measured at time t and carries no future information.'),
  }),
  tag(5, 4, ['u05.hedef-satir-kaybi'], {
    0: d('satir-siniri', 'Modelin 1000\'den fazla satırı kabul etmediğini sanıyor.', 'Thinks the model rejects more than 1000 rows.', 'Böyle bir sınır yoktur; kayıp lag ve hedef kaymasından gelir.', 'There is no such limit; the loss comes from lag and target shifts.'),
    2: d('gece-atilir', 'Gece satırlarının atıldığını sanıyor.', 'Thinks night rows are dropped.', 'Günün saati satır atma nedeni değildir; eksik lag, eksik hedef ve NaN atılır.', 'Time of day is no reason to drop; missing lag, missing target and NaN rows are dropped.'),
    3: d('rastgele-ornekleme', 'Satırların rastgele örneklendiğini sanıyor.', 'Thinks rows are randomly sampled.', 'Atma kuralı deterministiktir: ilk 6 satırda lag6, son 6 satırda hedef yoktur.', 'The rule is deterministic: the first 6 rows lack lag6 and the last 6 lack the target.'),
  }),

  tag(6, 1, ['u06.persistence-beceri'], {
    0: d('ortalama-taban', 'Persistence tabanını eğitim ortalaması sanıyor.', 'Thinks persistence is the training mean.', 'Ortalama tabanı ayrı bir yöntemdir; persistence x(t + h) ≈ x(t) der.', 'A mean baseline is a different method; persistence says x(t + h) is about x(t).'),
    2: d('dun-ayni-saat', 'Persistence tabanını dünün aynı saati sanıyor.', 'Thinks persistence is the same hour yesterday.', 'Bu mevsimsel taban olur; persistence şimdiki değeri ileri taşır.', 'That is a seasonal baseline; persistence carries the current value forward.'),
    3: d('sifir-taban', 'Persistence tabanını sıfır tahmini sanıyor.', 'Thinks persistence predicts zero.', 'Sıfır tahmini sıcaklık için anlamsızdır; persistence şimdiki ölçümü kullanır.', 'Predicting zero is meaningless for temperature; persistence uses the current measurement.'),
  }),
  tag(6, 2, ['u06.zaman-bolme'], {
    0: d('hiz-sorunu', 'Rastgele bölmenin sorununun hız olduğunu sanıyor.', 'Thinks random splitting is a speed problem.', 'Hız aynıdır; sorun komşu satırların eğitime sızması ve hatanın iyimser çıkmasıdır.', 'Speed is the same; the issue is neighbors leaking into training and optimistic error.'),
    1: d('kucuk-egitim', 'Rastgele bölmenin eğitim kümesini küçülttüğünü sanıyor.', 'Thinks random splitting shrinks the training set.', 'Boyut bölme oranına bağlıdır, yönteme değil; asıl sorun komşu sızıntısıdır.', 'Size depends on the split ratio, not the method; the real issue is neighbor leakage.'),
    2: d('basit-model', 'Rastgele bölmenin modeli basitleştirdiğini sanıyor.', 'Thinks random splitting makes the model simpler.', 'Model karmaşıklığı değişmez; yalnız ölçülen hata gerçeği yansıtmaz.', 'Model complexity does not change; only the measured error misrepresents reality.'),
  }),
  tag(6, 3, ['u06.persistence-beceri'], {
    1: d('beceri-tamamlayici', 'Hata oranını beceri sanıyor (0,68 / 1,24).', 'Takes the error ratio as the skill (0.68/1.24).', '0,68 / 1,24 ≈ 0,55 hata oranıdır; beceri bunun tamamlayıcısı 1 − 0,55 ≈ 0,45\'tir.', '0.68/1.24 is about 0.55, the error ratio; skill is its complement 1 - 0.55, about 0.45.'),
    2: d('rmse-beceri', 'RMSE değerini doğrudan beceri yüzdesi sanıyor.', 'Thinks the RMSE value is directly the skill percent.', 'Beceri iki hatanın oranından hesaplanır; 0,68 yüzde olarak beceri değildir.', 'Skill is computed from the ratio of two errors; 0.68 is not a skill percent.'),
    3: d('taban-beceri', 'Persistence RMSE değerini beceri sanıyor.', 'Thinks the persistence RMSE is the skill.', '1,24 tabanın hatasıdır; beceri tabana göre iyileşme oranıdır, yaklaşık %45.', '1.24 is the baseline error; skill is relative improvement, about 45%.'),
  }),
  tag(6, 4, ['u06.ridge-ceza'], {
    0: d('sabit-sifirlar', 'λ cezasının sabit terimi sıfırladığını sanıyor.', 'Thinks the lambda penalty zeros the intercept.', 'Ceza ağırlıkların büyüklüğünü sınırlar; sabit terim genelde cezalandırılmaz.', 'The penalty limits weight size; the intercept is typically not penalized.'),
    1: d('satir-azaltir', 'λ cezasının satır sayısını azalttığını sanıyor.', 'Thinks lambda reduces the row count.', 'Ceza satırları değil ağırlıkları etkiler.', 'The penalty affects weights, not rows.'),
    3: d('siniflandirma-ceza', 'Cezanın sınıflandırmayı mümkün kıldığını sanıyor.', 'Thinks the penalty makes classification possible.', 'Ridge bir regresyon düzenlemesidir; sınıflandırmayı mümkün kılmakla ilgisi yoktur.', 'Ridge regularizes regression; it has nothing to do with enabling classification.'),
  }),

  tag(7, 1, ['u07.q-bicimi'], {
    0: d('yuzle-carpma', '0,75 değerini 100 ile çarpıp 75 buluyor.', 'Multiplies 0.75 by 100 and gets 75.', 'Q biçiminde ölçek 2^q = 4096\'dır, 100 değil; 0,75 · 4096 = 3072.', 'Q format scale is 2^q = 4096, not 100; 0.75 x 4096 = 3072.'),
    1: d('bine-carpma', '0,75 değerini 1000 ile çarpıp 750 buluyor.', 'Multiplies 0.75 by 1000 and gets 750.', 'Ölçek ikinin kuvvetidir: q = 12 için 4096; sonuç 3072.', 'The scale is a power of two: 4096 for q = 12; result 3072.'),
    2: d('olcek-kendisi', 'Ölçek değerinin (2^q = 4096) kendisini cevap sanıyor.', 'Thinks the scale itself (2^q = 4096) is the answer.', '4096 ağırlık 1,0\'ın temsilidir; 0,75 için 0,75 · 4096 = 3072.', '4096 represents weight 1.0; for 0.75 it is 0.75 x 4096 = 3072.'),
  }),
  tag(7, 2, ['u07.fpu-maliyet'], {
    0: d('daha-dogru', 'Sabit noktanın float\'tan daha doğru olduğunu sanıyor.', 'Thinks fixed point is more accurate than float.', 'Sabit nokta nicemleme hatası ekler, daha az doğrudur; tercih sebebi hızdır.', 'Fixed point adds quantization error and is less accurate; the reason is speed.'),
    2: d('c-float-yok', 'C dilinin float desteklemediğini sanıyor.', 'Thinks C does not support float.', 'C float\'ı destekler; ATmega328P\'de FPU olmadığı için yazılımla yavaş çalışır.', 'C supports float; the ATmega328P lacks an FPU so it runs slowly in software.'),
    3: d('agirlik-yer', 'Sabit nokta ağırlıkların daha az yer kapladığını sanıyor.', 'Thinks fixed-point weights take less space.', 'Asıl neden bellek değil, FPU eksikliğinden doğan yavaş float çarpmasıdır.', 'The main reason is not memory but slow float multiplication from the missing FPU.'),
  }),
  tag(7, 3, ['u07.tasma-payi'], {
    0: d('derleme-hatasi', 'q büyüyünce kodun derlenmeyeceğini sanıyor.', 'Thinks code will not compile for large q.', 'Derleme sorunu yoktur; taşma çalışma zamanında sessizce olur.', 'There is no compile issue; overflow happens silently at run time.'),
    1: d('hata-artar', 'q büyüdükçe nicemleme hatasının arttığını sanıyor.', 'Thinks quantization error grows with q.', 'q büyüdükçe çözünürlük artar ve nicemleme hatası azalır; risk taşmadır.', 'A larger q gives finer resolution and less quantization error; the risk is overflow.'),
    3: d('girdi-olcegi', 'q\'nun girdi ölçeğini değiştirdiğini sanıyor.', 'Thinks q changes the input scale.', 'q ağırlık ölçeğidir; girdi ölçeği (ör. santi-birim) ayrıdır.', 'q is the weight scale; the input scale (e.g. centi-units) is separate.'),
  }),
  tag(7, 4, ['u07.santi-birim'], {
    1: d('tam-kisim', 'Ondalık kısmı atıp yalnız 23 yazıyor.', 'Drops the decimals and writes only 23.', 'Santi-birimde ×100 yapılır; ondalık kayıp olmaz: 2345.', 'Centi-units multiply by 100; no decimals are lost: 2345.'),
    2: d('on-ile-carpma', 'Ölçeği 10 sanıp 234 buluyor.', 'Takes the scale as 10 and gets 234.', '×10 desi-birimdir; santi ×100 olduğundan 2345.', 'x10 is deci-units; centi is x100, giving 2345.'),
    3: d('bin-ile-carpma', 'Ölçeği 1000 sanıp 23450 buluyor.', 'Takes the scale as 1000 and gets 23450.', '×1000 mili-birimdir; santi ×100 olduğundan 2345.', 'x1000 is milli-units; centi is x100, so 2345.'),
  }),

  tag(8, 1, ['u08.artik-zskor'], {
    1: d('sicaklik-sigma', 'Sıcaklık serisinin σ\'sını kullanmayı doğru sanıyor.', 'Thinks using the temperature series sigma is right.', 'Sıcaklığın σ\'sı günlük döngüyü içerir ve artığın dağılımını yansıtmaz; artıkların σ\'sı gerekir.', 'The temperature sigma includes the daily cycle and does not reflect the residual spread; residual sigma is needed.'),
    2: d('belge-dogrulugu', 'Sensör belgesindeki doğruluğun yeterli olduğunu sanıyor.', 'Thinks the datasheet accuracy is enough.', 'Belge yalnız sensör hatasını söyler; modelin kendi artık dağılımı eğitimden ölçülür.', 'The datasheet gives only sensor error; the model residual spread is measured on training.'),
    3: d('test-sigma', 'Test dönemi artıklarının σ\'sını kullanmayı sanıyor.', 'Thinks using the test-period residual sigma is right.', 'Test dönemi arızalıysa σ büyür ve uyarıyı bastırır; referans arızasız eğitim artıklarıdır.', 'If the test period has a fault, sigma grows and suppresses the alert; the reference is fault-free training residuals.'),
  }),
  tag(8, 2, ['u08.histerezis-durum'], {
    0: d('yakalamama', 'Histerezisin arızanın hiç yakalanmamasını sağladığını sanıyor.', 'Thinks hysteresis prevents faults from ever being caught.', 'Histerezis yakalamayı engellemez; yalnız eşik çevresindeki gidip gelmeyi önler.', 'Hysteresis does not block catching; it only prevents toggling near the threshold.'),
    1: d('asiri-ogrenme', 'Histerezisin modelin aşırı öğrenmesiyle ilgili olduğunu sanıyor.', 'Thinks hysteresis relates to model overfitting.', 'Histerezis uyarı mantığıdır; modelin eğitimiyle ilgisi yoktur.', 'Hysteresis is alert logic; it has nothing to do with model training.'),
    3: d('tasma-karisimi', 'Histerezisin taşmayı önlediğini sanıyor.', 'Thinks hysteresis prevents overflow.', 'Taşma sabit nokta aritmetiğinin sorunudur; histerezis açma ve kapama eşiğini ayırır.', 'Overflow is a fixed-point issue; hysteresis separates the on and off thresholds.'),
  }),
  tag(8, 3, ['u08.esik-takas'], {
    0: d('ters-yon', 'Eşiği düşürünce gecikmenin arttığını sanıyor.', 'Thinks lowering the threshold increases latency.', 'Düşük eşik sapmayı daha erken aşar; gecikme kısalır, yanlış alarm artar.', 'A lower threshold is crossed earlier; latency drops and false alarms rise.'),
    2: d('etkisiz-esik', 'Eşiğin sonuçları değiştirmediğini sanıyor.', 'Thinks the threshold changes nothing.', 'Eşik gecikme ve yanlış alarm dengesini doğrudan belirler.', 'The threshold directly sets the latency and false-alarm trade-off.'),
    3: d('yeniden-egitim', 'Eşik değişince modelin yeniden eğitildiğini sanıyor.', 'Thinks changing the threshold retrains the model.', 'Eşik uyarı mantığında bir parametredir; model aynı kalır.', 'The threshold is an alert-logic parameter; the model stays the same.'),
  }),
  tag(8, 4, ['u08.mqtt-retained'], {
    0: d('retained-sifreler', 'Retained bayrağının mesajı şifrelediğini sanıyor.', 'Thinks the retained flag encrypts the message.', 'Şifreleme TLS ile sağlanır; retained yalnız son mesajı saklatır.', 'Encryption comes from TLS; retained only stores the last message.'),
    1: d('iki-kez-teslim', 'Retained\'in mesajı iki kez teslim ettiğini sanıyor.', 'Thinks retained delivers the message twice.', 'Teslim sayısını QoS belirler; retained yeni abone için son mesajı saklar.', 'QoS sets delivery count; retained keeps the last message for new subscribers.'),
    2: d('broker-siler', 'Retained\'in broker\'ın mesajı sildiği anlamına geldiğini sanıyor.', 'Thinks retained means the broker deletes the message.', 'Tam tersi: broker mesajı saklar ve yeni aboneye hemen iletir.', 'The opposite: the broker stores the message and delivers it to new subscribers immediately.'),
  }),
]
