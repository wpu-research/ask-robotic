import type { TopicRows } from '../course-topics'

// OpenCV dersi konu düzeyi kazanımları: [kısa ad, TR, EN, Bloom, önkoşullar].
export const OPENCV_TOPICS: TopicRows = {
  1: [
    ['dizi-sekli', 'Bir görüntünün NumPy şeklini (satır, sütun, kanal) ve veri tipini okur', 'Reads an image\'s NumPy shape (rows, columns, channels) and dtype', 'hatirla', []],
    ['bgr-sirasi', 'OpenCV\'nin BGR kanal sırasına göre bir piksel değerinin rengini söyler', 'Names a pixel\'s colour from OpenCV\'s BGR channel order', 'anla', []],
    ['hsv-ton', 'Gölge gibi parlaklık değişimlerinde HSV tonunun neden korunduğunu açıklar', 'Explains why HSV hue is preserved under brightness changes such as shadow', 'anla', []],
    ['roi-dilim', 'Dilimlemeyle ROI okur ve değiştirir; görünüm ile kopya farkını ayırt eder', 'Reads and modifies an ROI by slicing and tells a view from a copy', 'uygula', ['u01.dizi-sekli']],
  ],
  2: [
    ['dogrusal-doyurma', 'Doğrusal parlaklık-karşıtlık dönüşümünü uint8 doyurmasıyla hesaplar', 'Computes a linear brightness-contrast transform with uint8 saturation', 'uygula', []],
    ['histogram-okuma', 'Histogramdan görüntünün karanlık, aydınlık ya da düşük karşıtlıklı olduğunu okur', 'Reads from a histogram whether an image is dark, bright or low-contrast', 'coz-analiz', []],
    ['gama-donusumu', 'Gama değerinin koyu ve açık tonlar üzerindeki etkisini açıklar', 'Explains the effect of the gamma value on dark and bright tones', 'anla', []],
    ['clahe-secimi', 'Global eşitleme ile CLAHE arasında yerel ayrıntı ve gürültü açısından seçim yapar', 'Chooses between global equalisation and CLAHE by local detail and noise', 'degerlendir', ['u02.histogram-okuma']],
  ],
  3: [
    ['otsu-varyans', 'Otsu yönteminin sınıflar arası varyansı en büyük yapan eşiği seçtiğini açıklar', 'Explains that Otsu picks the threshold maximising between-class variance', 'anla', []],
    ['adaptif-esik', 'Düzensiz aydınlatmada uyarlamalı eşiği seçer ve C parametresinin etkisini söyler', 'Selects adaptive thresholding for uneven lighting and states the effect of C', 'uygula', []],
    ['ters-esik', 'Koyu nesneyi beyaz almak için ters eşik bayrağını seçer', 'Chooses the inverse threshold flag to turn dark objects white', 'uygula', []],
  ],
  4: [
    ['evrisim-hesabi', '3×3 bir çekirdeğin bir bölgedeki evrişim sonucunu elle hesaplar', 'Computes by hand the result of a 3×3 kernel convolution on a region', 'uygula', []],
    ['filtre-secimi', 'Gürültü türüne göre kutu, Gauss ve medyan filtrelerinden birini seçer', 'Chooses among box, Gaussian and median filters by noise type', 'degerlendir', []],
    ['keskinlestirme-cekirdegi', 'Keskinleştirme çekirdeği ağırlıklarının toplamının neden 1 olduğunu açıklar', 'Explains why sharpening kernel weights sum to 1', 'anla', ['u04.evrisim-hesabi']],
    ['gauss-ayrilabilirlik', 'Gauss çekirdeğinin ayrılabilirliğini ve işlem sayısına katkısını açıklar', 'Explains Gaussian separability and its saving in operations', 'anla', []],
  ],
  5: [
    ['sobel-gradyan', 'Sobel türevlerinden gradyan bileşenlerini ve işaretli veri tipi gereksinimini açıklar', 'Explains gradient components from Sobel derivatives and the need for a signed dtype', 'coz-analiz', []],
    ['canny-adimlari', 'Canny\'nin NMS ve çift eşik histerezisi adımlarının işlevini açıklar', 'Explains the roles of Canny\'s NMS and double-threshold hysteresis steps', 'anla', ['u05.sobel-gradyan']],
  ],
  6: [
    ['asindirma-genisletme', 'Aşındırma ve genişletmeyi minimum ve maksimum işlemi olarak açıklar; gradyanın etkisini söyler', 'Explains erosion and dilation as min and max operations and states the gradient\'s effect', 'anla', []],
    ['acma-kapama', 'Gürültü silmek için açmayı, delik doldurmak için kapamayı seçer', 'Chooses opening to remove noise and closing to fill holes', 'uygula', ['u06.asindirma-genisletme']],
  ],
  7: [
    ['dairesellik', 'Daire ve kare için dairesellik değerini (4πA/P²) hesaplar', 'Computes circularity (4πA/P²) for a circle and a square', 'uygula', []],
    ['cokgen-yaklasimi', 'approxPolyDP\'de eşiğin çevre oranı olarak seçilmesinin gerekçesini açıklar', 'Explains why the approxPolyDP epsilon is chosen as a fraction of perimeter', 'anla', []],
    ['agirlik-merkezi', 'Ağırlık merkezini görüntü momentlerinden hesaplar', 'Computes the centroid from image moments', 'uygula', []],
  ],
  8: [
    ['kirmizi-iki-uc', 'Kırmızının HSV ton çemberinin iki ucunda olduğunu ve iki maske gerektirdiğini açıklar', 'Explains that red sits at both ends of the HSV hue circle and needs two masks', 'anla', []],
    ['hsv-esik-ayari', 'Gölge ve soluk renk durumlarında V ve S sınırlarını ayarlar', 'Adjusts V and S bounds for shadow and washed-out colours', 'uygula', []],
    ['en-buyuk-leke', 'Maskedeki birden çok lekeden en büyük kontura göre hedefi seçer', 'Selects the target from several mask blobs by largest contour', 'uygula', []],
  ],
  9: [
    ['afin-donusum', 'Afin dönüşümün ters eşlemesini ve koruduğu özelliği (paralellik) açıklar', 'Explains the affine transform\'s inverse mapping and what it preserves (parallelism)', 'anla', []],
    ['homografi', 'Homografinin 8 serbestlik derecesinden en az 4 nokta çifti gerektiğini ve perspektif düzeltmeyi açıklar', 'Explains that a homography has 8 degrees of freedom needing 4 point pairs, and perspective correction', 'uygula', ['u09.afin-donusum']],
  ],
  10: [
    ['harris-kose', 'Harris yanıtının işaretinden köşe, kenar ve düz bölgeyi ayırt eder', 'Tells corner, edge and flat region apart from the sign of the Harris response', 'coz-analiz', []],
    ['orb-eslestirme', 'İkili betimleyicileri Hamming uzaklığı ve Lowe oran testiyle eşleştirir', 'Matches binary descriptors with Hamming distance and Lowe\'s ratio test', 'uygula', []],
    ['ransac-dayaniklilik', 'RANSAC\'ın aykırı eşleşmelere neden dayanıklı olduğunu açıklar', 'Explains why RANSAC is robust to outlier matches', 'anla', ['u10.orb-eslestirme']],
  ],
  11: [
    ['integral-goruntu', 'Integral görüntüyle dikdörtgen toplamının dört okumayla bulunduğunu gösterir', 'Shows that integral images give any rectangle sum with four reads', 'uygula', []],
    ['kademe-hizi', 'Kademenin hızını erken eleme ile açıklar', 'Explains the cascade\'s speed through early rejection', 'anla', []],
    ['tekrar-birlestirme', 'minNeighbors\'in yanlış pozitif ve kaçırma dengesi üzerindeki etkisini söyler', 'States the effect of minNeighbors on the false-positive and miss trade-off', 'coz-analiz', ['u11.kademe-hizi']],
    ['modern-algilayici', 'Derin ağ algılayıcılarının Haar kademesine göre üstünlüğünü değerlendirir', 'Evaluates deep-network detectors against Haar cascades', 'degerlendir', []],
  ],
  12: [
    ['kayan-ortalama-alfa', 'Kayan ortalama arka planda öğrenme oranının etkisini açıklar', 'Explains the effect of the learning rate in a running-average background', 'coz-analiz', []],
    ['kare-farki', 'Kare farkının tek renkli büyük nesnede neden yalnız kenar verdiğini açıklar', 'Explains why frame differencing yields only edges on a large uniform object', 'coz-analiz', []],
    ['cizgi-sayma', 'İz bayrağı ve konum karşılaştırmasıyla çizgi geçişini bir kez sayar', 'Counts a line crossing once using a track flag and position comparison', 'uygula', []],
    ['mog2-modeli', 'MOG2\'nin çok kipli arka plan modelini ve gölge tanımasını açıklar', 'Explains MOG2\'s multimodal background model and shadow detection', 'anla', ['u12.kayan-ortalama-alfa']],
  ],
}
