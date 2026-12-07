// OpenCV quiz maddelerinin konu kazanımı ve çeldirici etiketleri. Madde kimliği: 'opencv.uNN.qK'. Şık numaraları 0 tabanlıdır.
import type { ItemTag } from '../../items'
import { courseTagger, d } from '../course-tags'

const tag = courseTagger('opencv')

export const OPENCV_ITEM_TAGS: ItemTag[] = [
  // Ü1 görüntü bir sayı dizisidir
  tag(1, 1, ['u01.dizi-sekli'], {
    0: d('sekil-genislik-once', 'Genişliği (sütun) yükseklikten önce yazıyor.', 'Writes width (columns) before height.', 'NumPy önce satır sayısını verir: 480 satır, 640 sütun için (480, 640, 3).', 'NumPy lists rows first: for 480 rows and 640 columns it is (480, 640, 3).'),
    2: d('sekil-kanal-once', 'Kanal eksenini başa koyuyor (PyTorch düzeni).', 'Puts the channel axis first (PyTorch layout).', 'OpenCV ve NumPy kanalı en sona koyar: (480, 640, 3). (3, 480, 640) başka kütüphanelerin düzenidir.', 'OpenCV and NumPy put channels last: (480, 640, 3). (3, 480, 640) is another library\'s layout.'),
    3: d('sekil-gri-sanma', 'Renkli görüntünün de kanalsız (gri) şekle sahip olduğunu sanıyor.', 'Thinks a colour image has the channel-free (grayscale) shape.', '(480, 640) gri görüntüdür; renkli görüntüde üçüncü eksen olarak 3 kanal bulunur.', '(480, 640) is grayscale; a colour image has a third axis of 3 channels.'),
  }),
  tag(1, 2, ['u01.bgr-sirasi'], {
    0: d('bgr-rgb-sanma', 'Kanalları RGB sırasında okuyor, sonuncuyu mavi sanıyor.', 'Reads channels as RGB and takes the last as blue.', 'OpenCV BGR kullanır: son değer kırmızıdır; [0, 0, 255] kırmızıdır, mavi [255, 0, 0] olurdu.', 'OpenCV uses BGR: the last value is red; [0, 0, 255] is red, blue would be [255, 0, 0].'),
    1: d('bgr-yesil-ortada', 'Yeşil kanalın değerini yüksek sanıyor.', 'Thinks the green channel is high.', 'Yeşil ortadaki değerdir ve burada 0\'dır; yalnız son kanal (R) 255\'tir.', 'Green is the middle value and is 0 here; only the last channel (R) is 255.'),
    3: d('bgr-siyah-sanma', 'Bir kanalın 255 olmasını yok sayıyor.', 'Ignores that one channel is 255.', 'Siyah için üç kanal da 0 olmalıdır; burada R = 255 olduğu için piksel siyah değildir.', 'Black needs all three channels at 0; here R = 255, so the pixel is not black.'),
  }),
  tag(1, 3, ['u01.hsv-ton'], {
    1: d('hsv-v-golge', 'Gölgede parlaklığın (V) değişmediğini sanıyor.', 'Thinks brightness (V) does not change in shadow.', 'Gölge ışığı azaltır; en çok değişen bileşen V\'dir, ton (H) ise oranlar korunduğu için neredeyse sabit kalır.', 'Shadow reduces light; V changes most, while hue (H) stays nearly constant because the ratios are preserved.'),
    2: d('hsv-b-kanal-sabit', 'BGR kanallarından birinin gölgede sabit kaldığını sanıyor.', 'Thinks one BGR channel stays fixed in shadow.', 'Gölgede B, G ve R üçü birden düşer; bu yüzden BGR renk ayırmada kırılgandır.', 'In shadow B, G and R all drop together, which is why BGR is fragile for colour separation.'),
    3: d('hsv-gri-sabit', 'Gri değerin ışıktan bağımsız olduğunu sanıyor.', 'Thinks the gray value is independent of light.', 'Gri değer parlaklığı doğrudan taşır; gölgede belirgin biçimde azalır.', 'Gray carries brightness directly; it drops clearly in shadow.'),
  }),
  tag(1, 4, ['u01.roi-dilim'], {
    0: d('roi-kopya-sanma', 'Dilimin her zaman bağımsız bir kopya olduğunu sanıyor.', 'Thinks a slice is always an independent copy.', 'NumPy dilimi görünümdür; roi[:] = 0 aynı belleği değiştirdiği için img\'nin o bölgesi de siyah olur.', 'A NumPy slice is a view; roi[:] = 0 changes shared memory, so that region of img turns black too.'),
    1: d('roi-hata-sanma', 'Dilimlenmiş diziye yazmanın hata verdiğini sanıyor.', 'Thinks writing into a sliced array raises an error.', 'Dilime yazmak geçerlidir ve özgün diziye yansır; hata çıkmaz.', 'Writing to a slice is valid and propagates to the original; no error occurs.'),
    3: d('roi-tum-resim', 'Atamanın tüm görüntüyü etkilediğini sanıyor.', 'Thinks the assignment affects the whole image.', 'Yalnız img[10:50, 10:50] bölgesi (40×40 piksel) paylaşılır; kalan görüntü değişmez.', 'Only the img[10:50, 10:50] region (40×40 pixels) is shared; the rest is unchanged.'),
  }),
  // Ü2 nokta işlemleri ve histogram
  tag(2, 1, ['u02.dogrusal-doyurma'], {
    0: d('doyma-yok-sayma', 'Sonucu 255 ile kırpmadan bırakıyor.', 'Leaves the result unclipped at 270.', 'uint8 en çok 255 tutar; doyurmalı aritmetikte 270 yerine 255 çıkar.', 'uint8 holds at most 255; with saturation 270 becomes 255.'),
    1: d('doyma-sarma', 'uint8 taşmasını 256 modunda sarılma sanıyor.', 'Thinks uint8 overflow wraps modulo 256.', '270 − 256 = 14 NumPy\'nin sarmalı aritmetiğidir; OpenCV doyurmalı çalışır ve 255 verir.', '270 − 256 = 14 is NumPy\'s wraparound arithmetic; OpenCV saturates and gives 255.'),
    3: d('doyma-donusum-yok', 'Dönüşümün değeri değiştirmediğini sanıyor.', 'Thinks the transform leaves the value unchanged.', '2·130 + 10 hesaplanır; kazanç 2 ve ofset 10 değeri 270\'e çıkarır, sonra 255\'e kırpılır.', '2·130 + 10 is computed; gain 2 and offset 10 raise it to 270, then it clips to 255.'),
  }),
  tag(2, 2, ['u02.histogram-okuma'], {
    0: d('hist-asiri-pozlama', 'Düşük değerleri aşırı pozlama sanıyor.', 'Mistakes low values for overexposure.', 'Aşırı pozlanmış görüntü histogramı 255 uçta toplanır; 20–70 koyu uçtadır.', 'An overexposed image piles up near 255; 20–70 is the dark end.'),
    2: d('hist-genis-aralik', 'Dar aralığı yüksek karşıtlık sanıyor.', 'Thinks a narrow range means high contrast.', 'Yüksek karşıtlık geniş bir aralık (0–255\'e yakın) ister; 50 değerlik aralık düşük karşıtlıktır.', 'High contrast needs a wide range (near 0–255); a 50-level span is low contrast.'),
    3: d('hist-renk-sanma', 'Histogramın renkliliği anlattığını sanıyor.', 'Thinks the histogram tells whether the image is coloured.', 'Tek kanallı bir histogram parlaklık dağılımını gösterir; renkli olup olmadığını söylemez.', 'A single-channel histogram shows the brightness distribution, not whether it is coloured.'),
  }),
  tag(2, 3, ['u02.gama-donusumu'], {
    1: d('gama-karartir-sanma', 'γ < 1 değerinin karartacağını sanıyor.', 'Thinks γ < 1 darkens.', 'f/255 0–1 arasındadır ve 0,5. kuvveti büyür; γ = 0,5 görüntüyü açar. Karartan γ > 1\'dir.', 'f/255 lies in 0–1 and its 0.5 power grows; γ = 0.5 brightens. Darkening needs γ > 1.'),
    2: d('gama-sadece-acik', 'Etkinin yalnız açık tonlarda olduğunu sanıyor.', 'Thinks only bright tones are affected.', 'Açık tonlar (1\'e yakın) neredeyse sabit kalır; en büyük artış koyu tonlardadır.', 'Bright tones (near 1) barely change; the largest gain is in dark tones.'),
    3: d('gama-etkisiz-sanma', 'Gama ≠ 1 iken dönüşümün etkisiz olduğunu sanıyor.', 'Thinks the transform does nothing when γ ≠ 1.', 'Yalnız γ = 1 özdeşlik verir; γ = 0,5 ara tonları belirgin biçimde yükseltir.', 'Only γ = 1 is the identity; γ = 0.5 clearly raises mid-tones.'),
  }),
  tag(2, 4, ['u02.clahe-secimi'], {
    0: d('clahe-hiz-sanma', 'CLAHE\'nin hız avantajı için kullanıldığını sanıyor.', 'Thinks CLAHE is used for speed.', 'CLAHE karo başına eşitleme yaptığı için global eşitlemeden yavaştır; üstünlüğü yerel ayrıntıdır.', 'CLAHE equalises per tile and is slower than global; its advantage is local detail.'),
    1: d('clahe-renk-sanma', 'CLAHE\'nin renkleri koruduğunu sanıyor.', 'Thinks CLAHE preserves colours.', 'CLAHE tek kanal üzerinde çalışır; renkli görüntüde genelde parlaklık kanalına uygulanır. Renk koruma asıl üstünlüğü değildir.', 'CLAHE works on a single channel; on colour images it is usually applied to luminance. Colour preservation is not its main benefit.'),
    3: d('clahe-histogram-sabit', 'CLAHE\'nin histogramı değiştirmediğini sanıyor.', 'Thinks CLAHE leaves the histogram unchanged.', 'CLAHE tam da histogramı yeniden dağıtır; kırpma sınırıyla sınırlı biçimde.', 'CLAHE redistributes the histogram, limited by the clip limit.'),
  }),
  // Ü3 eşikleme
  tag(3, 1, ['u03.otsu-varyans'], {
    0: d('otsu-beyaz-sayisi', 'Otsu\'nun beyaz piksel sayısını en büyük yaptığını sanıyor.', 'Thinks Otsu maximises the white pixel count.', 'Eşik düşürülürse beyaz sayısı hep artardı; Otsu sınıflar arası varyansı en büyük yapar.', 'Lowering the threshold would always raise the white count; Otsu maximises between-class variance.'),
    2: d('otsu-hist-tepe', 'Eşiği histogramın tepesine koyuyor.', 'Puts the threshold at the histogram peak.', 'İki kipli histogramda iyi eşik iki tepe arasındaki vadidir; tek tepe eşik vermez.', 'In a bimodal histogram a good threshold is the valley between peaks, not a peak.'),
    3: d('otsu-ortalama', 'Eşiği ortalama parlaklık sanıyor.', 'Thinks the threshold is the mean brightness.', 'Ortalama sınıf boyutlarına duyarlı kayar; Otsu iki sınıf ortalamasının ayrışmasını optimize eder.', 'The mean shifts with class sizes; Otsu optimises how far apart the two class means are.'),
  }),
  tag(3, 2, ['u03.adaptif-esik'], {
    0: d('esik-sabit-her-yerde', 'Tek sabit eşiğin her bölgede çalışacağını sanıyor.', 'Thinks one fixed threshold works everywhere.', 'Işık değişince aynı 127 bir yerde yazıyı, başka yerde zemini yok eder; yerel ortalama gerekir.', 'With changing light the same 127 loses text in one place and background in another; a local mean is needed.'),
    1: d('otsu-global-sanma', 'Otsu\'nun yerel uyum sağladığını sanıyor.', 'Thinks Otsu adapts locally.', 'Otsu tüm görüntü için tek global eşik seçer; aydınlatma eğimi iki kipli yapıyı bozar.', 'Otsu picks one global threshold; an illumination gradient destroys the bimodal structure.'),
    3: d('esik-hist-esitleme', 'Histogram eşitlemeyi eşikleme yerine koyuyor.', 'Substitutes histogram equalisation for thresholding.', 'Eşitleme karşıtlığı değiştirir ama ikili görüntü üretmez ve yerel aydınlatma farkını gidermez.', 'Equalisation changes contrast but yields no binary image and does not remove local lighting differences.'),
  }),
  tag(3, 3, ['u03.adaptif-esik'], {
    1: d('c-yon-ters', 'C artınca eşiğin yükseldiğini sanıyor.', 'Thinks a larger C raises the threshold.', 'Koşul f > ortalama − C olduğundan C büyüdükçe eşik düşer ve beyaz piksel artar.', 'The condition is f > mean − C, so a larger C lowers the threshold and adds white pixels.'),
    2: d('c-blok-karisimi', 'C\'yi blok boyuyla karıştırıyor.', 'Confuses C with the block size.', 'Blok boyu ayrı bir parametredir; C ortalamadan çıkarılan sabittir.', 'Block size is a separate parameter; C is a constant subtracted from the mean.'),
    3: d('c-etkisiz', 'C\'nin sonucu değiştirmediğini sanıyor.', 'Thinks C does not change the result.', 'C eşiği doğrudan kaydırır; değeri değiştirmek hangi piksellerin beyaz olacağını değiştirir.', 'C shifts the threshold directly; changing it changes which pixels turn white.'),
  }),
  tag(3, 4, ['u03.ters-esik'], {
    0: d('binary-koyu-yazi', 'THRESH_BINARY\'nin koyuyu beyaz yaptığını sanıyor.', 'Thinks THRESH_BINARY turns dark to white.', 'BINARY eşikten büyükleri 255 yapar; açık zeminde zemin beyaz, yazı siyah kalır.', 'BINARY sets pixels above the threshold to 255; on a light page the background becomes white and the text black.'),
    2: d('trunc-sanma', 'THRESH_TRUNC\'ın ikili görüntü verdiğini sanıyor.', 'Thinks THRESH_TRUNC gives a binary image.', 'TRUNC eşiği aşanları eşik değerine kırpar; koyu pikselleri 255 yapmaz.', 'TRUNC clips values above the threshold to the threshold; it does not set dark pixels to 255.'),
    3: d('tozero-sanma', 'THRESH_TOZERO\'nun ters ikili sonuç verdiğini sanıyor.', 'Thinks THRESH_TOZERO gives an inverted binary result.', 'TOZERO eşik altını 0 yapar, üstünü olduğu gibi bırakır; 255 üretmez.', 'TOZERO zeros values below the threshold and keeps the rest; it does not produce 255.'),
  }),
  // Ü4 evrişim ve filtreler
  tag(4, 1, ['u04.evrisim-hesabi'], {
    0: d('evrisim-agirlik-yok', 'Ağırlığı hiç uygulamadan merkez değeri aynen alıyor.', 'Takes the centre value without applying the weight.', 'Merkez ağırlığı 4/16 = 0,25\'tir; 160 değil 160 · 0,25 = 40 çıkar.', 'The centre weight is 4/16 = 0.25; the output is 160 · 0.25 = 40, not 160.'),
    2: d('evrisim-komsu-agirligi', 'Merkez yerine bir köşe ağırlığını (1/16) kullanıyor.', 'Uses a corner weight (1/16) instead of the centre.', 'Merkez piksele çekirdeğin ortası (4) karşılık gelir; 1/16 · 160 = 10 köşe ağırlığıdır.', 'The kernel centre (4) meets the centre pixel; 1/16 · 160 = 10 is a corner weight.'),
    3: d('evrisim-sifir-sanma', 'Komşular sıfır olduğu için sonucun sıfır olduğunu sanıyor.', 'Thinks zero neighbours make the result zero.', 'Sıfır komşular katkı vermez ama merkez 160 katkı verir: 4/16 · 160 = 40.', 'Zero neighbours add nothing, but the centre contributes: 4/16 · 160 = 40.'),
  }),
  tag(4, 2, ['u04.filtre-secimi'], {
    0: d('kutu-tuz-biber', 'Kutu filtresinin uç değerleri temizlediğini sanıyor.', 'Thinks the box filter removes extreme values.', 'Kutu ortalamadır; bir 255 noktası komşulara yayılıp lekeye dönüşür.', 'The box filter averages; a 255 speck smears into its neighbours as a blotch.'),
    1: d('gauss-tuz-biber', 'Gauss bulanıklığının her gürültüye uygun olduğunu sanıyor.', 'Thinks Gaussian blur suits every noise.', 'Gauss ağırlıklı ortalamadır; uç noktaları silmez, yumuşatıp yayar. Gauss gürültüsüne daha uygundur.', 'Gaussian is a weighted mean; it softens extreme points instead of removing them. It suits Gaussian noise better.'),
    3: d('keskin-gurultu-azaltir', 'Keskinleştirmenin gürültüyü azalttığını sanıyor.', 'Thinks sharpening reduces noise.', 'Keskinleştirme yüksek frekansları güçlendirir; gürültüyü artırır.', 'Sharpening boosts high frequencies and amplifies noise.'),
  }),
  tag(4, 3, ['u04.keskinlestirme-cekirdegi'], {
    0: d('toplam-hiz', 'Toplamın 1 olmasını hızla ilişkilendiriyor.', 'Links the sum of 1 to speed.', 'Toplam 1 şartı parlaklığı korumak içindir; hız çekirdek boyutundan gelir.', 'The sum-1 rule preserves brightness; speed comes from kernel size.'),
    2: d('toplam-gurultu', 'Toplam 1\'in gürültüyü azalttığını sanıyor.', 'Thinks a sum of 1 reduces noise.', 'Gürültü azaltma yumuşatma çekirdeğiyle olur; keskinleştirme gürültüyü artırır.', 'Noise reduction comes from smoothing kernels; sharpening raises noise.'),
    3: d('toplam-opencv-kurali', 'Kuralın OpenCV\'nin dayatması olduğunu sanıyor.', 'Thinks the rule is imposed by OpenCV.', 'Kural matematikseldir: sabit bölgede değer × toplam = değer olması için toplam 1 gerekir.', 'The rule is mathematical: in a flat region value × sum = value only if the sum is 1.'),
  }),
  tag(4, 4, ['u04.gauss-ayrilabilirlik'], {
    1: d('dogrusallik-karisimi', 'Ayrılabilirliği doğrusallıkla karıştırıyor.', 'Confuses separability with linearity.', 'Doğrusallık toplamsallık ve ölçeklemedir; satır ve sütun vektörü çarpımına ayrışma ayrılabilirliktir.', 'Linearity is additivity and scaling; splitting into a row and column vector product is separability.'),
    2: d('simetri-karisimi', 'Çekirdeğin simetrik olmasını hız nedeni sanıyor.', 'Thinks kernel symmetry is the reason for the speed-up.', 'Simetri tek başına 1B geçiş sağlamaz; 2B çekirdeğin iki vektörün çarpımı olması gerekir.', 'Symmetry alone does not allow two 1D passes; the 2D kernel must be a product of two vectors.'),
    3: d('doyum-karisimi', 'Doyum (taşma kırpması) kavramını karıştırıyor.', 'Mixes up the saturation concept.', 'Doyum değerlerin 255\'te kırpılmasıdır; çekirdek ayrıştırmasıyla ilgisi yoktur.', 'Saturation is clipping values at 255; it has nothing to do with kernel factorisation.'),
  }),
  // Ü5 kenar algılama
  tag(5, 1, ['u05.canny-adimlari'], {
    0: d('nms-gurultu', 'NMS\'yi gürültü azaltma adımı sanıyor.', 'Thinks NMS is the noise-reduction step.', 'Gürültü Canny\'nin ilk adımı olan Gauss bulanıklığıyla azaltılır; NMS kenarı inceltir.', 'Noise is reduced by Canny\'s first step, Gaussian blur; NMS thins the edge.'),
    2: d('nms-birlestirme', 'NMS\'nin kopuk kenarları birleştirdiğini sanıyor.', 'Thinks NMS joins broken edges.', 'Kopuk kenarları bağlayan adım histerezistir; NMS yerel en büyük olmayanları siler.', 'The step that links broken edges is hysteresis; NMS removes non-maxima.'),
    3: d('nms-gri-donusum', 'NMS\'yi gri dönüşümle karıştırıyor.', 'Confuses NMS with grayscale conversion.', 'Gri dönüşüm ön hazırlıktır; NMS gradyan büyüklüğü üzerinde çalışır.', 'Grayscale conversion is preparation; NMS operates on gradient magnitude.'),
  }),
  tag(5, 2, ['u05.canny-adimlari'], {
    0: d('histerez-her-zaman', 'Eşikler arasındaki pikselin her zaman kenar olduğunu sanıyor.', 'Thinks a pixel between thresholds is always an edge.', '100, 50 ile 150 arasındadır; zayıf pikseldir ve ancak güçlü bir kenara bağlıysa tutulur.', '100 lies between 50 and 150; it is a weak pixel kept only if connected to a strong edge.'),
    1: d('histerez-hicbir-zaman', 'Üst eşiğin altındaki her pikselin elendiğini sanıyor.', 'Thinks everything below the upper threshold is dropped.', 'Alt eşiğin üstündeki zayıf pikseller güçlü bir kenara bağlıysa kenar olur; bu histerezisin amacıdır.', 'Weak pixels above the lower threshold become edges when linked to a strong edge; that is the point of hysteresis.'),
    3: d('histerez-konum', 'Konumun (görüntünün ortası) belirleyici olduğunu sanıyor.', 'Thinks position (image centre) decides.', 'Karar gradyan değerine ve bağlantıya göre verilir, görüntüdeki konuma göre değil.', 'The decision depends on gradient value and connectivity, not on position in the image.'),
  }),
  tag(5, 3, ['u05.sobel-gradyan'], {
    0: d('sobel-hiz', 'Float seçiminin hız için olduğunu sanıyor.', 'Thinks float is chosen for speed.', 'Float genelde daha yavaştır; gerekçe türevin negatif olabilmesi ve 255\'i aşmasıdır.', 'Float is usually slower; the reason is that the derivative can be negative and exceed 255.'),
    2: d('sobel-renk', 'Veri tipi seçimini renkle ilişkilendiriyor.', 'Links the dtype choice to colour.', 'Sobel tek kanalda çalışır; renkle ilgisi yoktur. Sorun işaretli ve geniş değer aralığıdır.', 'Sobel works on one channel; colour is irrelevant. The issue is signed, wide-ranging values.'),
    3: d('sobel-canny-sarti', 'Canny\'nin Sobel için float şart koştuğunu sanıyor.', 'Thinks Canny requires float for Sobel.', 'Neden Canny değil türevin kendisidir: uint8 negatif değerleri 0\'a kırpar ve kenarın yarısı kaybolur.', 'The cause is the derivative itself, not Canny: uint8 clips negatives to 0 and half the edges vanish.'),
  }),
  tag(5, 4, ['u05.sobel-gradyan'], {
    1: d('gy-gx-karisimi', 'Dikey kenarda G_y\'nin büyük olduğunu sanıyor.', 'Thinks G_y is large on a vertical edge.', 'Dikey kenarda parlaklık yatay yönde (x) değişir; G_y yaklaşık 0\'dır.', 'On a vertical edge brightness changes horizontally (x); G_y is about 0.'),
    2: d('gx-gy-esit', 'İki bileşenin eşit olacağını sanıyor.', 'Thinks both components are equal.', 'Bileşenler yalnız 45° eğik kenarda eşit olur; dikey kenarda G_x baskındır.', 'Components are equal only on a 45° edge; on a vertical edge G_x dominates.'),
    3: d('gradyan-sifir', 'Kenarda gradyanın sıfır olduğunu sanıyor.', 'Thinks the gradient is zero at an edge.', 'Gradyan düz bölgede sıfırdır; kenar tam da parlaklığın hızla değiştiği, gradyanın büyük olduğu yerdir.', 'The gradient is zero in flat regions; an edge is exactly where brightness changes fast and the gradient is large.'),
  }),
  // Ü6 morfoloji
  tag(6, 1, ['u06.acma-kapama'], {
    0: d('genisletme-gurultu', 'Genişletmenin gürültüyü sildiğini sanıyor.', 'Thinks dilation removes noise.', 'Genişletme beyaz bölgeleri büyütür; gürültü noktaları da büyür.', 'Dilation grows white regions; noise specks grow too.'),
    1: d('kapama-gurultu', 'Kapamayı beyaz gürültü silmek için kullanıyor.', 'Uses closing to remove white noise.', 'Kapama küçük siyah delikleri doldurur; beyaz noktaları silmez.', 'Closing fills small black holes; it does not delete white specks.'),
    3: d('gradyan-gurultu', 'Morfolojik gradyanın gürültü temizlediğini sanıyor.', 'Thinks the morphological gradient cleans noise.', 'Gradyan nesnenin sınırını çıkarır; gürültü noktalarının sınırını da çıkarır.', 'The gradient extracts outlines; it would outline the noise specks as well.'),
  }),
  tag(6, 2, ['u06.asindirma-genisletme'], {
    0: d('asindirma-ortalama', 'Aşındırmayı komşuların ortalaması sanıyor.', 'Thinks erosion is a neighbour average.', 'Ortalama bulanıklaştırmadır; aşındırma yapı elemanı altındaki en küçük değeri alır.', 'Averaging is blurring; erosion takes the minimum under the structuring element.'),
    2: d('asindirma-maksimum', 'Aşındırmayı maksimum işlemiyle karıştırıyor.', 'Confuses erosion with the maximum operation.', 'Maksimum genişletmedir; aşındırma minimumdur ve beyaz bölgeyi küçültür.', 'Maximum is dilation; erosion is the minimum and shrinks white regions.'),
    3: d('asindirma-ortanca', 'Aşındırmayı medyan filtresiyle karıştırıyor.', 'Confuses erosion with the median filter.', 'Ortanca medyan filtresidir; morfoloji en küçük ya da en büyük değeri alır.', 'The median is the median filter; morphology takes the smallest or largest value.'),
  }),
  tag(6, 3, ['u06.asindirma-genisletme'], {
    1: d('gradyan-ic', 'Gradyanın nesnenin iç bölgesini verdiğini sanıyor.', 'Thinks the gradient yields the object interior.', 'İç bölge iki biçimde de beyazdır, farkta sıfır olur; fark yalnız sınır şeridini bırakır.', 'The interior is white in both versions, giving zero in the difference; only the border strip remains.'),
    2: d('gradyan-gurultu-sanma', 'Gradyanın gürültüyü çıkardığını sanıyor.', 'Thinks the gradient extracts noise.', 'Gradyan her nesnenin sınırını verir; amacı gürültü ayırmak değildir.', 'The gradient outlines every object; its purpose is not isolating noise.'),
    3: d('gradyan-histogram', 'Gradyanı histogramla karıştırıyor.', 'Confuses the gradient with a histogram.', 'Morfolojik gradyan bir görüntü işlemidir ve görüntü üretir; histogram dağılım özetidir.', 'The morphological gradient is an image operation producing an image; a histogram is a distribution summary.'),
  }),
  tag(6, 4, ['u06.acma-kapama'], {
    0: d('acma-delik', 'Açmanın delik doldurduğunu sanıyor.', 'Thinks opening fills holes.', 'Açma küçük beyaz noktaları siler; siyah delikleri doldurmak kapamanın işidir.', 'Opening removes small white specks; filling black holes is closing.'),
    1: d('asindirma-delik', 'Aşındırmanın delikleri kapattığını sanıyor.', 'Thinks erosion closes holes.', 'Aşındırma beyazı küçültür; delikler büyür. Delik doldurmak için önce genişletme gerekir.', 'Erosion shrinks white, so holes grow. Filling holes needs dilation first.'),
    2: d('tophat-delik', 'Top-hat\'in delik doldurduğunu sanıyor.', 'Thinks top-hat fills holes.', 'Top-hat, girdiden açma sonucunu çıkarır ve küçük parlak ayrıntıları verir; delik doldurmaz.', 'Top-hat subtracts the opening from the input and yields small bright details; it does not fill holes.'),
  }),
  // Ü7 konturlar
  tag(7, 1, ['u07.dairesellik'], {
    0: d('dair-yarim', 'Dairesellik için keyfi bir yarım değeri veriyor.', 'Gives an arbitrary 0.5.', 'A = πr² ve P = 2πr yerine konunca 4πA/P² tam 1 olur.', 'Substituting A = πr² and P = 2πr gives exactly 1.'),
    1: d('dair-kare-karisimi', 'Daire için karenin değerini (π/4) veriyor.', 'Gives the square\'s value (π/4) for the circle.', '0,785 karenin dairesellik değeridir; daire 1 verir.', '0.785 is the square\'s circularity; the circle gives 1.'),
    3: d('dair-pi', 'Formülü yalnız π\'ye indirgiyor.', 'Reduces the formula to π.', 'π\'ler sadeleşir: 4π·πr² / 4π²r² = 1; sonuç 3,14 olamaz.', 'The π factors cancel: 4π·πr² / 4π²r² = 1; it cannot be 3.14.'),
  }),
  tag(7, 2, ['u07.dairesellik'], {
    1: d('kare-daire-sanma', 'Karenin tam daire gibi 1 verdiğini sanıyor.', 'Thinks a square scores 1 like a circle.', 'Aynı çevre için kare daireden daha az alan kaplar; 4π·400/6400 ≈ 0,785.', 'For equal perimeter a square covers less area than a circle: 4π·400/6400 ≈ 0.785.'),
    2: d('kare-yarim', 'Dairesellik için yarım değeri tahmin ediyor.', 'Guesses 0.5.', 'A = 400 ve P = 80 yerine konunca 0,785 çıkar; 0,5 çok düşüktür.', 'With A = 400 and P = 80 the result is 0.785; 0.5 is too low.'),
    3: d('kare-ceyrek', 'Alan ve çevreyi karıştırarak 0,25 buluyor.', 'Mixes up area and perimeter to get 0.25.', 'Formül 4πA/P² olduğundan 4π·400/80² = π/4 ≈ 0,785.', 'The formula is 4πA/P², so 4π·400/80² = π/4 ≈ 0.785.'),
  }),
  tag(7, 3, ['u07.cokgen-yaklasimi'], {
    0: d('eps-hiz', 'ε\'u oran seçmenin hız için olduğunu sanıyor.', 'Thinks the proportional ε is for speed.', 'Oran, ölçek bağımsızlığı içindir; hız belirleyici değildir.', 'The ratio is for scale independence; speed is not the point.'),
    2: d('eps-opencv-sarti', 'Oran seçiminin OpenCV kuralı olduğunu sanıyor.', 'Thinks the ratio is an OpenCV rule.', 'Zorunluluk yoktur; oran, farklı boydaki nesnelerde aynı davranışı sağlamak için seçilir.', 'It is not mandatory; the ratio gives the same behaviour on objects of different sizes.'),
    3: d('eps-daire', 'ε\'u daire bulmaya bağlıyor.', 'Ties ε to circle detection.', 'approxPolyDP çokgen sadeleştirir; daire bulmak için başka yöntemler (dairesellik, Hough) kullanılır.', 'approxPolyDP simplifies polygons; circles are found by other means (circularity, Hough).'),
  }),
  tag(7, 4, ['u07.agirlik-merkezi'], {
    0: d('moment-m00-m11', 'Ağırlık merkezini (m00, m11) sanıyor.', 'Thinks the centroid is (m00, m11).', 'm00 alandır, m11 karma momenttir; merkez x için m10/m00, y için m01/m00\'dır.', 'm00 is area and m11 a mixed moment; the centroid is m10/m00 for x and m01/m00 for y.'),
    2: d('moment-ikinci-mertebe', 'İkinci mertebe momentleri merkez sanıyor.', 'Takes second-order moments for the centroid.', 'm20 ve m02 yayılımı anlatır; konum için birinci mertebe momentler alana bölünür.', 'm20 and m02 describe spread; position uses first-order moments divided by area.'),
    3: d('merkez-kutu-kose', 'Sınırlayıcı kutunun sol üst köşesini merkez sanıyor.', 'Takes the bounding box\'s top-left corner as the centre.', 'Sol üst köşe nesnenin merkezi değildir; kutu merkezi bile şekil asimetrikse ağırlık merkezinden sapar.', 'The top-left corner is not the centre; even the box centre deviates from the centroid for asymmetric shapes.'),
  }),
  // Ü8 renk segmentasyonu
  tag(8, 1, ['u08.kirmizi-iki-uc'], {
    0: d('kirmizi-tek-uc-0', 'Kırmızıyı yalnız 0 civarında arıyor.', 'Looks for red only near 0.', 'Ton çemberde kırmızı 0° çevresindedir ve OpenCV ölçeğinde 179\'a doğru da uzanır; ikinci aralık gerekir.', 'On the hue circle red wraps around 0° and in OpenCV extends toward 179 too; a second range is needed.'),
    1: d('kirmizi-90', '90 civarını kırmızı sanıyor.', 'Thinks ~90 is red.', 'OpenCV ölçeğinde 90 civarı camgöbeğidir; kırmızı 0 ve 179 uçlarındadır.', 'Around 90 in OpenCV is cyan; red is at the 0 and 179 ends.'),
    3: d('kirmizi-60', '60 civarını kırmızı sanıyor.', 'Thinks ~60 is red.', 'OpenCV\'de 60 civarı yeşildir (H ölçeği 0–179).', 'Around 60 in OpenCV is green (H scale 0–179).'),
  }),
  tag(8, 2, ['u08.hsv-esik-ayari'], {
    0: d('golge-h-genislet', 'Gölgede tonun kaydığını sanıp H\'yi genişletiyor.', 'Widens H assuming shadow shifts hue.', 'Gölge tonu büyük ölçüde korur; genişletilen H başka renkleri de maskeye sokar.', 'Shadow largely preserves hue; widening H lets other colours into the mask.'),
    2: d('golge-s-ust', 'S üst sınırını düşürmenin gölgeyi çözeceğini sanıyor.', 'Thinks lowering the S upper bound handles shadow.', 'Gölgede düşen bileşen V\'dir; S üst sınırını düşürmek canlı renkleri dışarıda bırakır.', 'In shadow it is V that drops; lowering the S upper bound excludes vivid colours.'),
    3: d('golge-ayar-gerekmez', 'Aralığın hiç değişmeden çalışacağını sanıyor.', 'Thinks the range works unchanged.', 'Gölgedeki top V alt sınırının altına düşer ve maskeden çıkar; alt sınırı düşürmek gerekir.', 'The ball in shadow falls below the V lower bound and leaves the mask; lower it.'),
  }),
  tag(8, 3, ['u08.hsv-esik-ayari'], {
    0: d('s-parlak-atma', 'S alt sınırının parlak pikselleri attığını sanıyor.', 'Thinks the S lower bound drops bright pixels.', 'Parlaklığı V yönetir; S alt sınırı doygunluğu düşük (soluk) pikselleri çıkarır.', 'V governs brightness; the S lower bound removes low-saturation (washed-out) pixels.'),
    2: d('s-kirmizi', 'S\'yi rengin kendisini seçen parametre sanıyor.', 'Thinks S selects the colour itself.', 'Rengi H seçer; S rengin ne kadar canlı olduğunu söyler.', 'H selects the colour; S says how vivid it is.'),
    3: d('s-gurultu', 'S sınırının gürültü eklediğini sanıyor.', 'Thinks the S bound adds noise.', 'S alt sınırı kararsız tonlu pikselleri çıkardığı için gürültüyü azaltır.', 'The S lower bound removes pixels with unstable hue, so it reduces noise.'),
  }),
  tag(8, 4, ['u08.en-buyuk-leke'], {
    0: d('ilk-kontur', 'İlk bulunan konturu hedef sanıyor.', 'Takes the first found contour as the target.', 'Konturların sırası alan büyüklüğünü yansıtmaz; ilk kontur küçük bir gürültü olabilir.', 'Contour order does not reflect area; the first one may be small noise.'),
    2: d('en-kucuk-kontur', 'En küçük konturu hedef seçiyor.', 'Picks the smallest contour.', 'En küçük leke çoğunlukla gürültüdür; hedef genelde en büyük renkli bölgedir.', 'The smallest blob is mostly noise; the target is usually the largest coloured region.'),
    3: d('rastgele-kontur', 'Rastgele seçimin yeterli olduğunu sanıyor.', 'Thinks random selection is enough.', 'Rastgele seçim kareler arasında tutarsız izleme verir; alan ölçütü kararlıdır.', 'Random choice gives inconsistent tracking between frames; the area criterion is stable.'),
  }),
  // Ü9 geometrik dönüşümler
  tag(9, 1, ['u09.homografi'], {
    0: d('homog-2-nokta', 'İki nokta çiftinin yeterli olduğunu sanıyor.', 'Thinks two point pairs suffice.', 'İki çift 4 denklem verir; 8 bilinmeyen için 8 denklem, yani 4 çift gerekir.', 'Two pairs give 4 equations; 8 unknowns need 8 equations, i.e. 4 pairs.'),
    1: d('homog-3-nokta', 'Üç çiftin (afin için yeterli sayı) homografiye de yettiğini sanıyor.', 'Thinks three pairs (enough for affine) suffice for a homography.', 'Üç çift 6 denklem verir ve afini çözer; homografi 8 serbestlik derecesi için 4 çift ister.', 'Three pairs give 6 equations and solve an affine; a homography needs 4 pairs for 8 degrees of freedom.'),
    3: d('homog-8-nokta', 'Serbest değer sayısını nokta çifti sayısı sanıyor.', 'Mistakes the number of free values for the number of pairs.', '8 serbest değer vardır ama her çift iki denklem verir; 8 değil 4 çift gerekir.', 'There are 8 free values but each pair gives two equations; 4 pairs, not 8, are needed.'),
  }),
  tag(9, 2, ['u09.afin-donusum'], {
    0: d('ters-esleme-bellek', 'Ters eşlemenin bellek tasarrufu için olduğunu sanıyor.', 'Thinks inverse mapping saves memory.', 'Amaç bellek değil, her hedef pikselin bir değer almasıdır.', 'The aim is not memory but that every destination pixel gets a value.'),
    2: d('ters-esleme-renk', 'Ters eşlemenin renkleri koruduğunu sanıyor.', 'Thinks inverse mapping preserves colours.', 'Renk korunumu ara değerleme ile ilgilidir; ters eşleme delik kalmamasını sağlar.', 'Colour fidelity relates to interpolation; inverse mapping ensures no holes.'),
    3: d('ters-esleme-hiz', 'Ters eşlemenin hız için seçildiğini sanıyor.', 'Thinks inverse mapping is chosen for speed.', 'Seçim doğruluk içindir: ileri eşlemede bazı hedef pikseller boş kalırdı.', 'The choice is for correctness: forward mapping would leave some destination pixels empty.'),
  }),
  tag(9, 3, ['u09.afin-donusum'], {
    0: d('afin-aci', 'Afinin açıları koruduğunu sanıyor.', 'Thinks affine preserves angles.', 'Kayma (shear) ve eşit olmayan ölçekleme açıları değiştirir; yalnız benzerlik dönüşümü açıyı korur.', 'Shear and non-uniform scaling change angles; only similarity transforms preserve angles.'),
    1: d('afin-uzunluk', 'Afinin uzunlukları koruduğunu sanıyor.', 'Thinks affine preserves lengths.', 'Ölçekleme ve kayma uzunluğu değiştirir; yalnız katı (rigid) dönüşüm uzunluk korur.', 'Scaling and shear change lengths; only rigid transforms preserve length.'),
    3: d('afin-perspektif', 'Afinin perspektifi koruduğunu sanıyor.', 'Thinks affine preserves perspective.', 'Perspektifte paralel doğrular kaçış noktasında kesişir; afin bunu üretemez ve düzeltemez.', 'In perspective, parallels meet at a vanishing point; an affine cannot produce or fix that.'),
  }),
  tag(9, 4, ['u09.homografi'], {
    0: d('rotation-matrix-sanma', 'Döndürme matrisinin eğik çekimi düzelteceğini sanıyor.', 'Thinks a rotation matrix fixes oblique capture.', 'getRotationMatrix2D düzlem içinde döndürür; yamuk perspektifi düzeltemez.', 'getRotationMatrix2D rotates in-plane; it cannot undo perspective skew.'),
    1: d('affine-transform-sanma', 'Üç noktalı afinin yeterli olduğunu sanıyor.', 'Thinks a three-point affine is enough.', 'Afin paralelliği korur; yamuk sayfanın paralelliği bozulmuştur, 4 noktalı perspektif gerekir.', 'Affine preserves parallelism; a skewed page has lost it, so a 4-point perspective is needed.'),
    3: d('resize-sanma', 'Yeniden boyutlandırmanın geometriyi düzelteceğini sanıyor.', 'Thinks resizing fixes the geometry.', 'resize yalnız boyut değiştirir; eğikliği ve yamukluğu gidermez.', 'resize only changes size; it does not remove skew or keystone distortion.'),
  }),
  // Ü10 öznitelik algılama
  tag(10, 1, ['u10.harris-kose'], {
    0: d('harris-negatif-kose', 'Büyük R değerini köşe sanıyor, işareti yok sayıyor.', 'Calls any large R a corner, ignoring the sign.', 'Köşede iki özdeğer de büyüktür ve R büyük pozitiftir; büyük negatif R kenardır.', 'At a corner both eigenvalues are large and R is large positive; large negative R is an edge.'),
    2: d('harris-duz-bolge', 'Düz bölgenin büyük R verdiğini sanıyor.', 'Thinks a flat region gives large R.', 'Düz bölgede iki özdeğer de küçüktür; |R| küçüktür.', 'In a flat region both eigenvalues are small; |R| is small.'),
    3: d('harris-gurultu', 'Negatif R\'yi gürültü sanıyor.', 'Takes negative R for noise.', 'Büyük negatif R belirli bir yapıyı, yani kenarı gösterir; gürültü rastgele küçük değerler verir.', 'A large negative R indicates structure, an edge; noise gives small random values.'),
  }),
  tag(10, 2, ['u10.orb-eslestirme'], {
    0: d('orb-oklid', 'Her betimleyicinin Öklid uzaklığıyla karşılaştırıldığını sanıyor.', 'Thinks every descriptor uses Euclidean distance.', 'ORB bit dizisidir; Öklid sürekli değerler içindir, ikili için Hamming kullanılır.', 'ORB is a bit string; Euclidean is for real values, binary uses Hamming.'),
    1: d('orb-manhattan', 'Manhattan uzaklığını seçiyor.', 'Chooses Manhattan distance.', 'ORB için standart ölçü Hamming\'dir: XOR ve bit sayımı çok hızlıdır.', 'The standard measure for ORB is Hamming: XOR plus popcount is very fast.'),
    3: d('orb-kosinus', 'Kosinüs benzerliğini seçiyor.', 'Chooses cosine similarity.', 'Kosinüs gerçek değerli vektörler içindir; ikili betimleyici için Hamming uygundur.', 'Cosine is for real-valued vectors; Hamming fits binary descriptors.'),
  }),
  tag(10, 3, ['u10.orb-eslestirme'], {
    0: d('oran-hizli-eler', 'Oran testinin hızlı eşleşmeleri elediğini sanıyor.', 'Thinks the ratio test discards fast matches.', 'Test hızla ilgisizdir; eşleşmenin belirsiz olup olmadığına bakar.', 'The test is unrelated to speed; it checks whether a match is ambiguous.'),
    2: d('oran-kose-eler', 'Oran testinin köşeleri elediğini sanıyor.', 'Thinks the ratio test discards corners.', 'Köşe algılama eşleştirmeden önceki adımdır; oran testi eşleşmeleri süzer.', 'Corner detection precedes matching; the ratio test filters matches.'),
    3: d('oran-donmus-eler', 'Dönmüş görüntüleri elediğini sanıyor.', 'Thinks it discards rotated images.', 'Oran testi dönmeyle ilgisizdir; yalnız en iyi iki adayın uzaklık oranına bakar.', 'The ratio test is unrelated to rotation; it only compares the distances of the two best candidates.'),
  }),
  tag(10, 4, ['u10.ransac-dayaniklilik'], {
    0: d('ransac-ortalama', 'RANSAC\'ın tüm eşleşmelerin ortalamasını aldığını sanıyor.', 'Thinks RANSAC averages all matches.', 'Ortalama aykırıları da içerir ve modeli bozar; RANSAC rastgele küçük örneklerden model kurar.', 'Averaging includes outliers and corrupts the model; RANSAC fits models to small random samples.'),
    2: d('ransac-siler', 'RANSAC\'ın yanlış eşleşmeleri görüntüden sildiğini sanıyor.', 'Thinks RANSAC deletes mismatches from the image.', 'RANSAC görüntüyü değiştirmez; hangi eşleşmelerin modele uyduğunu (iç nokta) işaretler.', 'RANSAC does not change the image; it marks which matches fit the model (inliers).'),
    3: d('ransac-kose', 'RANSAC\'ın daha çok köşe bulduğunu sanıyor.', 'Thinks RANSAC finds more corners.', 'RANSAC öznitelik algılamaz; mevcut eşleşmelerden sağlam bir dönüşüm kestirir.', 'RANSAC does not detect features; it estimates a robust transform from existing matches.'),
  }),
  // Ü11 yüz ve insan algılama
  tag(11, 1, ['u11.integral-goruntu'], {
    0: d('integral-100-kat', 'Maliyetin piksel sayısıyla orantılı olduğunu sanıyor (100 kat).', 'Thinks cost scales with pixel count (100x).', 'Integral görüntüyle maliyet boyuttan bağımsızdır; 2 500 piksel de 25 piksel de dört okumadır.', 'With an integral image cost is size-independent; 2,500 pixels or 25 are both four reads.'),
    2: d('integral-10-kat', 'Maliyetin kenar uzunluğuyla orantılı olduğunu sanıyor (10 kat).', 'Thinks cost scales with side length (10x).', 'Maliyet kenar uzunluğuna da bağlı değildir; dört köşe okuması yeter.', 'Cost does not depend on side length either; four corner reads suffice.'),
    3: d('integral-kucuk-calismaz', 'Integral görüntünün küçük dikdörtgenlerde çalışmadığını sanıyor.', 'Thinks integral images fail on small rectangles.', 'Her boyuttaki dikdörtgen için aynı dört okumalık formül geçerlidir.', 'The same four-read formula holds for rectangles of any size.'),
  }),
  tag(11, 2, ['u11.kademe-hizi'], {
    0: d('kademe-gpu', 'Hızın GPU kullanımından geldiğini sanıyor.', 'Thinks the speed comes from using a GPU.', 'Klasik Haar kademesi CPU\'da çalışır; hız pencerelerin erken elenmesindendir.', 'The classic Haar cascade runs on CPU; speed comes from rejecting windows early.'),
    2: d('kademe-az-piksel', 'Hızın daha az piksel okumaktan geldiğini sanıyor.', 'Thinks the speed comes from reading fewer pixels.', 'Kazanç pencere başına okumadan değil, yüz olmayan pencerelerin çoğunun ilk aşamalarda atılmasından gelir.', 'The gain is not fewer reads per window but dropping most non-face windows in the first stages.'),
    3: d('kademe-renk', 'Hızın renk kullanımından geldiğini sanıyor.', 'Thinks the speed comes from using colour.', 'Haar kademesi çoğunlukla gri görüntüde çalışır; renk hızı belirlemez.', 'Haar cascades mostly run on grayscale; colour does not determine speed.'),
  }),
  tag(11, 3, ['u11.tekrar-birlestirme'], {
    0: d('minneighbors-ters', 'minNeighbors artınca yanlış pozitifin arttığını sanıyor.', 'Thinks more minNeighbors means more false positives.', 'Daha çok komşu penceresi isteyen eşik tekil yanlış bulguları eler; yanlış pozitif azalır.', 'A threshold demanding more neighbouring windows removes isolated false hits; false positives decrease.'),
    2: d('minneighbors-bedava', 'Artışın hiçbir gerçek yüzü kaçırmayacağını sanıyor.', 'Thinks raising it misses no real face.', 'Zayıf yüzler az sayıda örtüşen pencere alır ve elenebilir; yanlış pozitif ile kaçırma arasında bir denge vardır.', 'Weak faces get few overlapping windows and can be dropped; there is a trade-off between false positives and misses.'),
    3: d('minneighbors-goruntu-buyur', 'Parametrenin görüntü boyutunu etkilediğini sanıyor.', 'Thinks the parameter changes image size.', 'minNeighbors yalnız bulguların kabul koşuludur; görüntü boyutuna dokunmaz.', 'minNeighbors is only an acceptance condition for detections; it does not touch image size.'),
  }),
  tag(11, 4, ['u11.modern-algilayici'], {
    0: d('modern-az-kod', 'Derin ağların daha az kodla çalıştığını sanıyor.', 'Thinks deep nets need less code.', 'Kod miktarı belirleyici değildir; asıl üstünlük yan profil, kötü ışık ve örtülmede dayanıklılıktır.', 'Amount of code is not the point; the real advantage is robustness to profile views, poor light and occlusion.'),
    2: d('modern-gri-sanma', 'Renkli görüntü gerektirmemeyi asıl üstünlük sanıyor.', 'Thinks not needing colour is the main advantage.', 'Girdi türü ayırt edici üstünlük değildir; asıl fark genelleme gücüdür.', 'Input type is not the distinguishing advantage; the difference is generalisation.'),
    3: d('modern-integral', 'Derin ağların integral görüntü kullandığını sanıyor.', 'Thinks deep nets use integral images.', 'Integral görüntü Haar kademesinin hız hilesidir; derin ağlar öğrenilmiş evrişimli öznitelikler kullanır.', 'Integral images are the Haar cascade\'s speed trick; deep nets use learned convolutional features.'),
  }),
  // Ü12 video ve arka plan çıkarma
  tag(12, 1, ['u12.kayan-ortalama-alfa'], {
    0: d('alfa-guncellenmez', 'Büyük α\'nın arka planı hiç güncellemediğini sanıyor.', 'Thinks a large α never updates the background.', 'Büyük α güncellemeyi hızlandırır; küçük α yavaş günceller.', 'A large α speeds updating; a small α updates slowly.'),
    2: d('alfa-gurultu', 'Büyük α\'nın gürültüyü azalttığını sanıyor.', 'Thinks a large α reduces noise.', 'Büyük α son karelere ağırlık verdiği için gürültüyü ortalamaz, arttırabilir.', 'A large α weights recent frames, so it averages noise less and can increase it.'),
    3: d('alfa-golge', 'Büyük α\'nın gölgeleri yok ettiğini sanıyor.', 'Thinks a large α removes shadows.', 'α gölgeyi ayırmaz; gölge tanıma MOG2 gibi modellerin işidir.', 'α does not separate shadows; shadow detection is a feature of models such as MOG2.'),
  }),
  tag(12, 2, ['u12.kare-farki'], {
    1: d('fark-gorunmez', 'Aracın hiç algılanmadığını sanıyor.', 'Thinks the vehicle is not detected at all.', 'Ön ve arka kenarlar hareketle değişir ve algılanır; yalnız iç bölge boş kalır.', 'Front and rear edges change with motion and are detected; only the interior is empty.'),
    2: d('fark-renk', 'Yöntemin renkleri değiştirdiğini sanıyor.', 'Thinks the method alters colours.', 'Kare farkı yalnız iki kare arasındaki farktan bir maske üretir; renk dönüşümü yapmaz.', 'Frame differencing only builds a mask from the difference of two frames; no colour conversion.'),
    3: d('fark-yavas', 'Yöntemin çok yavaş olduğunu sanıyor.', 'Thinks the method is very slow.', 'Kare farkı en ucuz yöntemlerden biridir; sorun hız değil, düz iç bölgede farkın sıfır olmasıdır.', 'Frame differencing is among the cheapest methods; the issue is not speed but zero difference in a flat interior.'),
  }),
  tag(12, 3, ['u12.cizgi-sayma'], {
    0: d('sayma-esik', 'Eşiği büyütmenin çift saymayı önleyeceğini sanıyor.', 'Thinks a larger threshold prevents double counting.', 'Eşik leke tespitini etkiler; aynı izin çizgiyi tekrar sayılmasını engellemez.', 'The threshold affects blob detection; it does not stop the same track being counted again.'),
    2: d('sayma-kucuk-goruntu', 'Görüntüyü küçültmenin çift saymayı önleyeceğini sanıyor.', 'Thinks shrinking the image prevents double counting.', 'Çözünürlük sayım mantığını değiştirmez; yineleme iz durumuyla çözülür.', 'Resolution does not change counting logic; repeats are solved with track state.'),
    3: d('sayma-kare-farki', 'Kare farkı kullanmanın çift saymayı önleyeceğini sanıyor.', 'Thinks frame differencing prevents double counting.', 'Kare farkı ön planı bulur; sayım ise izlerin çizgiyi geçişi ve sayıldı bayrağıyla yapılır.', 'Frame differencing finds foreground; counting uses track crossings and a counted flag.'),
  }),
  tag(12, 4, ['u12.mog2-modeli'], {
    0: d('mog2-bellek', 'MOG2\'nin kayan ortalamadan az bellek kullandığını sanıyor.', 'Thinks MOG2 uses less memory than a running average.', 'MOG2 piksel başına birden çok Gauss tutar; daha çok bellek harcar. Üstünlüğü model gücüdür.', 'MOG2 keeps several Gaussians per pixel and uses more memory; its edge is model power.'),
    2: d('mog2-kamera-sabit', 'MOG2\'nin kamerayı sabitlediğini sanıyor.', 'Thinks MOG2 stabilises the camera.', 'MOG2 kamera hareketini düzeltmez; sabit kamera varsayar.', 'MOG2 does not compensate camera motion; it assumes a static camera.'),
    3: d('mog2-gri', 'MOG2\'nin renkli görüntüyü griye çevirdiğini sanıyor.', 'Thinks MOG2 converts colour to gray.', 'MOG2 renkli girdiyi doğrudan işleyebilir; gri dönüşümü bir üstünlük değildir.', 'MOG2 can process colour input directly; gray conversion is not its advantage.'),
  }),
]
