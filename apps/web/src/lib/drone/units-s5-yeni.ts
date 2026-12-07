// Seviye 5 yeni üniteler: 19 (görüntü işleme ve ArUco ile hassas iniş) ve 20 (nesne tanıma: IoU, NMS, güven eşiği).
// Araç sayfası: /muhendislik/drone/gorus (#kamera, #nesne). Sayılar araçların varsayılanlarıdır (lib/drone/vision). Araçta gerçek YOLO yoktur.
import type { Unit } from './course'
import { arucoPy } from './code'
import { colorTrackPy, detectPy } from './code-s456'

export const UNITS_S5_YENI: Unit[] = [
  {
    n: 19, pillars: ['parca', 'sim', 'yazilim'], sims: ['mission'], simCfg: { mission: { landing: 'vision' } }, parts: ['camera', 'range', 'fc'], labHref: '/muhendislik/drone/gorus#kamera',
    tr: {
      title: `Görüntü işleme: renk, kenar ve ArUco ile hassas iniş`,
      summary: `HSV renk maskesi, Sobel kenarı, pikselden metreye çeviri ve işaretleyiciye hassas iniş denetimi.`,
      goals: [`Bir renk maskesinden hedef merkezini bulmak ve neden HSV kullanıldığını söylemek`, `Piksel hatasını yükseklik ve odak uzaklığıyla metreye çevirmek`, `ArUco benzeri bir işaretin algılanma adımlarını ve solvePnP'nin rolünü açıklamak`, `Hassas iniş denetimini (orantılı + integral hız komutu, işaret kaybolunca yükselme) yorumlamak`],
      notes: `<p>Gören bir drone, kameradan gelen piksellerle karar verir. Aşağı bakan bir kamera için iki soru vardır: "hedef nerede?" ve "hedefe kaç metre uzaktayım?". İkisini de sanal kamerada (160×120 piksel, 90° yatay görüş açısı) denersin.</p>
<h3>Renk ve kenar</h3>
<p>Her piksel RGB'den HSV'ye (ton, doygunluk, parlaklık) çevrilir; ton, doygunluk ve parlaklık aralığına girenler bir <b>maske</b> olur ve en büyük bağlı parçanın merkezi hedeftir. HSV kullanılır çünkü ton, ışık şiddeti değişse de kabaca sabit kalır; RGB'de ise bir rengin üç kanalı birlikte değişir. Kırmızı ton 0° çizgisini sarar (340°-20°). Kenar için <b>Sobel</b> çekirdeği yatay ve düşey gradyanı hesaplar; gradyan büyüklüğü eşiklenince kenar haritası çıkar.</p>
<h3>Pikselden metreye</h3>
<p>Odak uzaklığı piksel cinsinden f = (W/2) / tan(FOV/2)'dir: 160 piksel ve 90° için 80 piksel. Aşağı bakan kamerada yerdeki bir noktanın görüntü merkezinden uzaklığı e<sub>px</sub> ise gerçek ofset, z yüksekliğiyle:</p>
<div class="eq">e<sub>m</sub> = e<sub>px</sub> · z / f, &nbsp; f = (W / 2) / tan(FOV / 2)</div>
<p>Aynı piksel hatası yüksekte daha çok metre eder; denetleyici hatayı önce metreye çevirir, sonra kazançla çarpar. Bu yüzden yükseklik (barometre, mesafe sensörü) görüntü işlemenin parçasıdır.</p>
<h3>ArUco ile hassas iniş</h3>
<p>İniş işareti, ikili kodlu kare bir etikettir (ArUco). Algılayıcı koyu kare bölgeyi bulur, 4 köşesini çıkarır, içini ızgaraya böler ve bitleri sözlükte arar; böylece <b>kimlik</b> ve <b>yön</b> bulunur. Araçtaki işaret 6×6 hücreli (4×4 bit) bir ArUco benzeridir. Gerçek OpenCV'de <code>solvePnP</code>, bilinen işaret boyutundan ve kamera kalibrasyonundan işaretin kameraya göre konumunu verir.</p>
<p>Denetim: işaret merkezinin görüntü hatası metreye çevrilir ve orantılı + integral hız komutu üretilir. Hata küçükse drone alçalır; işaret kaybolursa durup yükselir. İntegral terim sabit rüzgârı (araçta 0,3 ve 0,15 m/s) yener. GPS ile inişte metrelerce olan hata böylece santimetrelere iner. İki uygulama yolu vardır: görev bilgisayarı hız komutu üretir (görsel servo) ya da konum <code>LANDING_TARGET</code> mesajıyla PX4'e verilir ve yerleşik Precision Land kipi gerisini yapar.</p>
<details class="dr-deep"><summary>Derinleş</summary>
<p>Çözünürlük sınırı: 1 piksel, z yükseklikte z / f metredir; z = 2 m'de 2,5 cm. 50 cm'lik işaret 2 m'de 0,5 · 80 / 2 = 20 piksel kaplar ve 6 hücreli ızgarada hücre başına yaklaşık 3,3 piksel düşer. Hücre başına 2 pikselin altında bitler güvenilir okunamaz; bu sınır 50 cm'lik işaret için yaklaşık 3,3 m'dir. Bu yüzden işaret boyutu başlangıç yüksekliğinden seçilir.</p>
<p>Tersi de var: alçakta işaret kadrajı doldurur ve dışına taşar. Araç bu yüzden çok alçakta (0,6 m altında) işareti göremese de alçalmayı sürdürür. Gerçek sistemlerde sorun, iç içe iki boyutlu işaretle (büyük ve küçük) çözülür.</p>
</details>`,
      code: [colorTrackPy('tr'), arucoPy('tr')],
      lab: `Gören drone laboratuvarında (/muhendislik/drone/gorus#kamera) "Kırmızı" ön ayarını seç ve yüksekliği 1 m'den 3 m'ye çıkar: "Hedef pikseli" ve "Yerde: sağ / ön" değerleri nasıl değişiyor? Formülle (f = 80 px) bir satırı elle doğrula. Ton aralığını daralt ve genişlet, kenar eşiğini oynat: maske ve kenarlar nasıl bozuluyor? İşaretleyici kadrajdayken "İşaretleyici: ID 3" görünür; yönü çevirip köşe sırasının nasıl değiştiğine bak. Sonra "İnişi başlat" ile üç başlangıçtan in: (x 0,2, y −0,1, z 2,0), (−1, −2, 1,5) ve (0, 0, 1,0); her seferinde son hatayı (cm) ve süreyi tabloya yaz. İşaret kadrajın dışında kalan bir başlangıçta (örneğin x −2, y 1,5, z 2,5) ne oluyor ve neden? İsteğe bağlı: sayfadaki Python görevinde kendi renk takip kodunu yaz ve TypeScript sonucuyla karşılaştır (Pyodide ilk seferde indirilir, internet gerekir). Aşağıdaki görev simülasyonunda iniş kaynağını "ArUco kamerası" yap ve iniş hatasını GPS'li iniş (Ünite 16) ile karşılaştır.`,
      pitfalls: [`Kamera kalibrasyonu yapmadan solvePnP kullanmak: mesafe ve konum hatalı çıkar.`, `HSV eşiğini tek bir ışıkta ayarlayıp gölgede ve güneşte denememek.`, `Yüksekliği bilmeden pikseli metreye çevirmek: yükseklik hatası doğrudan ofset hatasına dönüşür.`, `İşaret boyutunu başlangıç yüksekliğine göre seçmemek: yüksekten bitler okunamaz.`, `Kamera ekseni ve işaretleri karıştırmak: görüntü yukarısı gövde ilerisi değilse drone hedeften uzaklaşır.`],
      se: `<p>Algılama ve denetim <b>ayrı düğümlerdir</b>; aralarındaki sözleşme küçüktür: (piksel, kimlik, güven, zaman damgası).</p>
<ul><li>Algılayıcıyı kayıtlı ya da sentetik karelerle sına: bu dersteki sanal kamera sabit tohumlu olduğu için sonuç her çalıştırmada aynıdır ve testte kullanılabilir.</li><li>Kabul ölçütünü sayıya bağla: "5 başlangıçtan iniş hatası ≤ 12 cm ve ≤ 20 s". Gerçek uçuştan önce aynı ölçütü kayıtlı kamera karelerinde de koştur.</li></ul>`,
      quiz: [
        { q: `Odak uzaklığı 80 px, yükseklik 2 m ve hedef görüntü merkezinden 10 px uzaktaysa yerdeki ofset yaklaşık nedir?`, options: [`0,125 m`, `0,25 m`, `0,5 m`, `2,5 m`], answer: 1, why: `e = 10 · 2 / 80 = 0,25 m.` },
        { q: `Renk takibinde neden RGB yerine HSV kullanılır?`, options: [`Ton, ışık şiddeti değişse de kabaca sabit kalır`, `HSV daha az bellek kullanır`, `RGB renkleri ayıramaz`, `Kameralar yalnız HSV verir`], answer: 0, why: `HSV'de renk (ton) ile aydınlık (parlaklık) ayrıdır; eşik bu yüzden ışığa daha az duyarlıdır.` },
        { q: `Aynı piksel hatası daha yüksekte yerde kaç metreye karşılık gelir?`, options: [`Daha az`, `Aynı`, `Sıfır`, `Daha çok`], answer: 3, why: `e = e_px · z / f: yükseklik z büyüdükçe aynı piksel daha uzun bir yer mesafesidir.` },
        { q: `ArUco işaretinin kameraya göre konumunu OpenCV ile bulmak için neye ihtiyaç vardır?`, options: [`GPS`, `Barometre`, `Pusula`, `Kamera kalibrasyonu ve işaretin gerçek boyutu`], answer: 3, why: `solvePnP, bilinen 3B köşe noktaları ve görüntüdeki 2B karşılıklarından, kamera matrisini kullanarak konumu hesaplar.` },
      ],
    },
    en: {
      title: `Image processing: colour, edges and precision landing with ArUco`,
      summary: `An HSV colour mask, Sobel edges, converting pixels to metres and precision-landing control on a marker.`,
      goals: [`Find a target's centre from a colour mask and say why HSV is used`, `Convert a pixel error to metres using altitude and focal length`, `Explain the detection steps of an ArUco-like marker and the role of solvePnP`, `Interpret precision-landing control (proportional + integral velocity command, climbing when the marker is lost)`],
      notes: `<p>A drone that sees decides from the pixels of its camera. For a downward camera there are two questions: "where is the target?" and "how many metres away is it?". You try both in a virtual camera (160×120 pixels, 90° horizontal field of view).</p>
<h3>Colour and edges</h3>
<p>Each pixel goes from RGB to HSV (hue, saturation, value); those inside the hue, saturation and value ranges form a <b>mask</b>, and the centre of the largest connected blob is the target. HSV is used because hue stays roughly constant when the light level changes, whereas in RGB all three channels of a colour change together. Red hue wraps through 0° (340°-20°). For edges the <b>Sobel</b> kernel computes horizontal and vertical gradients; thresholding the gradient magnitude gives an edge map.</p>
<h3>From pixels to metres</h3>
<p>The focal length in pixels is f = (W/2) / tan(FOV/2): 80 pixels for 160 pixels and 90°. If a ground point is e<sub>px</sub> pixels from the image centre of a downward camera, the real offset at altitude z is:</p>
<div class="eq">e<sub>m</sub> = e<sub>px</sub> · z / f, &nbsp; f = (W / 2) / tan(FOV / 2)</div>
<p>The same pixel error means more metres at altitude; the controller converts the error to metres before applying the gain. That is why the altitude (barometer, range sensor) is part of image processing.</p>
<h3>Precision landing with ArUco</h3>
<p>The landing marker is a square tag with a binary code (ArUco). The detector finds the dark square region, extracts its 4 corners, divides the inside into a grid and looks the bits up in a dictionary; that gives the <b>ID</b> and the <b>orientation</b>. The marker in the tool is a 6×6-cell (4×4 bit) ArUco-like tag. In real OpenCV, <code>solvePnP</code> gives the marker's pose relative to the camera from the known marker size and the camera calibration.</p>
<p>Control: the pixel error of the marker centre is turned into metres and a proportional + integral velocity command is produced. The drone descends only while the error is small; if the marker is lost it stops and climbs. The integral term beats a steady wind (0.3 and 0.15 m/s in the tool). An error of metres with a GPS landing shrinks to centimetres. There are two ways to implement it: the companion computer produces the velocity command (visual servoing), or the pose is sent to PX4 as a <code>LANDING_TARGET</code> message and the built-in Precision Land mode does the rest.</p>
<details class="dr-deep"><summary>Go deeper</summary>
<p>The resolution limit: 1 pixel is z / f metres at altitude z; 2.5 cm at z = 2 m. A 50 cm marker covers 0.5 · 80 / 2 = 20 pixels at 2 m, which is about 3.3 pixels per cell on a 6-cell grid. Below 2 pixels per cell the bits cannot be read reliably; for a 50 cm marker that limit is about 3.3 m. So the marker size is chosen from the starting altitude.</p>
<p>The opposite also holds: low down the marker fills the frame and spills out of it. That is why the tool keeps descending very low (below 0.6 m) even when it cannot see the marker. Real systems solve this with two nested markers of different sizes (large and small).</p>
</details>`,
      code: [colorTrackPy('en'), arucoPy('en')],
      lab: `In the seeing-drone lab (/muhendislik/drone/gorus#kamera) pick the "Red" preset and raise the altitude from 1 m to 3 m: how do "Target pixels" and "On ground: right / forward" change? Check one row by hand with the formula (f = 80 px). Narrow and widen the hue range and move the edge threshold: how do the mask and edges degrade? While the marker is in the frame "Marker: ID 3" shows; turn the heading and see how the corner order changes. Then land from three starts with "Start landing": (x 0.2, y −0.1, z 2.0), (−1, −2, 1.5) and (0, 0, 1.0); write the final error (cm) and time in a table each time. What happens from a start where the marker is outside the frame (for example x −2, y 1.5, z 2.5) and why? Optional: in the Python task on the page write your own colour-tracking code and compare it with the TypeScript result (Pyodide downloads on first use, internet needed). In the mission simulation below set the landing source to "ArUco camera" and compare the landing error with the GPS landing (Unit 16).`,
      pitfalls: [`Using solvePnP without camera calibration: distance and position come out wrong.`, `Tuning an HSV threshold under one light and never testing it in shade and in sun.`, `Converting pixels to metres without knowing the altitude: an altitude error turns directly into an offset error.`, `Not choosing the marker size from the starting altitude: from high up the bits cannot be read.`, `Mixing up camera axes and signs: if image-up is not body-forward the drone moves away from the target.`],
      se: `<p>Perception and control are <b>separate nodes</b>; the contract between them is small: (pixel, ID, confidence, timestamp).</p>
<ul><li>Test the detector with recorded or synthetic frames: the virtual camera in this course has a fixed seed, so the result is the same every run and can be used in a test.</li><li>Tie the acceptance criterion to a number: "landing error ≤ 12 cm and ≤ 20 s from 5 starts". Before real flight run the same criterion on recorded camera frames.</li></ul>`,
      quiz: [
        { q: `With a focal length of 80 px, an altitude of 2 m and a target 10 px from the image centre, what is the ground offset, roughly?`, options: [`0.125 m`, `0.25 m`, `0.5 m`, `2.5 m`], answer: 1, why: `e = 10 · 2 / 80 = 0.25 m.` },
        { q: `Why is HSV used instead of RGB for colour tracking?`, options: [`Hue stays roughly constant when the light level changes`, `HSV uses less memory`, `RGB cannot separate colours`, `Cameras only output HSV`], answer: 0, why: `In HSV the colour (hue) is separate from brightness (value), so the threshold is less sensitive to lighting.` },
        { q: `The same pixel error corresponds to how many metres on the ground when higher up?`, options: [`Fewer`, `The same`, `Zero`, `More`], answer: 3, why: `e = e_px · z / f: as altitude z grows, the same pixel is a longer ground distance.` },
        { q: `What does finding an ArUco marker's pose with OpenCV need?`, options: [`GPS`, `A barometer`, `A compass`, `Camera calibration and the marker's real size`], answer: 3, why: `solvePnP computes the pose from the known 3D corner points and their 2D matches in the image, using the camera matrix.` },
      ],
    },
  },
  {
    n: 20, pillars: ['sim', 'yazilim'], sims: [], parts: ['camera', 'fc'], labHref: '/muhendislik/drone/gorus#nesne',
    tr: {
      title: `Nesne tanıma: IoU, NMS ve güven eşiği`,
      summary: `Kutu, sınıf ve skor; IoU, NMS, kesinlik ve anma; eşik seçimi ve takipte gecikme. Araçta gerçek model yoktur.`,
      goals: [`Sınıflandırma ile nesne tespitini ayırt etmek`, `İki kutunun IoU'sunu hesaplamak ve NMS'in çalışmasını anlatmak`, `Güven eşiğinin kesinlik ve anma üzerindeki etkisini yorumlamak`, `Görevin hata maliyetine (kaçırma ya da yanlış alarm) göre çalışma noktası seçmek`],
      notes: `<p>Bir drone'un görevi çoğu zaman "şu nesneyi bul" olur: arama kurtarmada kişi, trafik izlemede araç, TEKNOFEST Avcı Drone'da hedef uçak. <b>Sınıflandırma</b> görüntüye tek bir etiket verir; <b>nesne tespiti</b> her nesne için bir <b>kutu</b> (x, y, genişlik, yükseklik), bir <b>sınıf</b> ve bir <b>güven skoru</b> verir. YOLO gibi tek geçişli ağlar kareyi bir kez işler ve yüzlerce aday kutu üretir; adayları süzmek senin işindir.</p>
<h3>IoU</h3>
<p>IoU (kesişim bölü birleşim) iki kutunun ne kadar çakıştığını 0 ile 1 arasında ölçer. İki işte kullanılır: tahminin gerçeği tutturup tutturmadığı (çoğu zaman IoU ≥ 0,5) ve iki adayın aynı nesne olup olmadığı.</p>
<div class="eq">IoU = |A ∩ B| / |A ∪ B|</div>
<h3>Güven eşiği ve NMS</h3>
<p>Önce skoru eşiğin altında kalanlar atılır. Kalanlar skora göre sıralanır; en yüksek skorlu tutulur ve aynı sınıftan, onunla IoU'su eşikten büyük kutular bastırılır (<b>NMS</b>, non-maximum suppression); sonraki en yüksek skorlu için tekrarlanır. NMS IoU eşiği çok yüksekse aynı nesne için çift kutu kalır; çok düşükse yan yana duran gerçek nesneler birbirini bastırır.</p>
<h3>Kesinlik ve anma</h3>
<p>Tutulan kutular doğru (TP), yanlış alarm (FP) ya da kaçan gerçek nesne (FN) olarak sayılır. <b>Kesinlik</b> = TP / (TP + FP): tutulanların ne kadarı doğru. <b>Anma</b> = TP / (TP + FN): gerçek nesnelerin ne kadarı bulundu. Eşiği yükseltmek FP'yi azaltır ama zayıf doğruları da atar (FN artar). Dengeyi görevin maliyeti belirler: arama kurtarmada kaçırmak (FN) pahalıdır; hatalı kilidin ceza getirdiği bir yarışmada yanlış alarm (FP) pahalıdır (Avcı Drone'da hatalı kilit şartnameye göre −30 puan).</p>
<h3>Bu derste gerçek model yok</h3>
<p>Araçtaki kutular gerçek bir ağdan gelmez: her nesne için titreşimli birkaç aday ve düşük skorlu birkaç yanlış alarm tohumlu rastgelelikle üretilir. IoU, NMS ve ölçüm kodu ise gerçektir. İleride gerçek bir YOLO modeli ONNX Runtime Web ile tarayıcıda (WebGPU varsa GPU, yoksa WASM) çalışacak ve çıktısı aynı IoU ve NMS koduyla süzülecek. Gerçek modeli şimdilik kendi bilgisayarında dene.</p>
<details class="dr-deep"><summary>Derinleş</summary>
<p><b>mAP:</b> eşik 0'dan 1'e taranır ve (anma, kesinlik) eğrisi çizilir; eğrinin altındaki alan AP'dir, sınıflar üzerindeki ortalaması mAP'tir. Modelleri karşılaştırmak için iyidir; görevde ise tek bir çalışma noktası (eşik) seçersin.</p>
<p><b>Takip ve gecikme:</b> kutu merkezinin görüntü merkezine hatası, Ünite 19'daki gibi bir yön ya da hız komutuna çevrilir. Gecikme önemlidir: kare yakalama ve çıkarım toplam 0,1 s ise 10 m/s ile giden hedef bu sürede 1 m yol alır. Kilit kuralları da kutuya bağlıdır: Avcı Drone'da hedef ekranın ortadaki %50 × %80'inde olmalı ve en az %5 yer kaplamalıdır (kaplamanın genişlik mi alan mı olduğunu şartnameden doğrula).</p>
</details>`,
      code: [detectPy('tr')],
      lab: `Gören drone laboratuvarında (/muhendislik/drone/gorus#nesne) IoU laboratuvarında düşey kaymayı 0, ölçeği 1 yap: IoU'nun 0,5'e inmesi için kutuyu yatayda kaç piksel kaydırman gerekiyor? (Kutu 100 × 80 ise IoU = (100 − dx) / (100 + dx), yani dx ≈ 33.) Sonra sentetik sahnede güven eşiği 0,5 ve NMS IoU eşiği 0,5 ile başla, "Elenen kutuları göster"i aç ve her kutu türünü (eşik altı, NMS'in bastırdığı, tutulan) say. Güven eşiğini 0,2'ye indir: yanlış alarm kaç oldu? 0,8'e çıkar: kaçan nesne? "Yeni sahne" ile en az üç sahnede tek bir ayar bul: kesinlik ve anma ≥ 0,9. NMS IoU eşiğini 0,1 ve 0,95 yap, ne olduğunu açıkla. Kutu gürültüsünü 0,12'den 0,3'e çıkar ve aynı ayarla sonuçları tabloya yaz.`,
      pitfalls: [`Güven eşiğini tek bir sahnede ayarlayıp genellemek: üç farklı sahnede aynı ayarı dene.`, `NMS'i sınıfa bakmadan uygulamak: yan yana duran kişi ve araç birbirini bastırabilir.`, `Tek bir "doğruluk" sayısına bakmak: kesinlik ve anma farklı hatalardır, görevin maliyeti hangisinin önemli olduğunu belirler.`, `Kare ve çıkarım gecikmesini hesaba katmamak: hızlı hedefte kutu eski konumu gösterir.`, `Modeli yalnız eğitim aydınlığında denemek: sahada ışık, açı ve yükseklik değişir.`],
      se: `<p>Değerlendirme kodunu (IoU, NMS, TP/FP/FN) <b>saf fonksiyonlar</b> olarak yaz ve model değişse de aynı kalsın; böylece iki model aynı cetvelle ölçülür.</p>
<ul><li>Sabit tohumlu sentetik sahnelerle test et ve her sürüm için kesinlik ve anma sayısını kaydet; düşüş bir regresyondur.</li><li>Kabul ölçütünü açık yaz: "üç sahnede, tek ayarla, kesinlik ve anma ≥ 0,9".</li></ul>`,
      quiz: [
        { q: `İki 100 × 80 kutu yalnız yatayda 33 piksel kaymışsa (düşeyde aynı) IoU yaklaşık nedir?`, options: [`0,1`, `0,8`, `0,5`, `0,33`], answer: 2, why: `IoU = (100 − 33) / (100 + 33) ≈ 0,50.` },
        { q: `NMS IoU eşiği çok düşük seçilirse ne olur?`, options: [`Aynı nesne için çift kutu kalır`, `Yan yana duran gerçek nesneler birbirini bastırır`, `Hiçbir kutu elenmez`, `Kesinlik her zaman 1 olur`], answer: 1, why: `Düşük eşik, hafif çakışan komşu nesnelerin kutularını da "aynı nesne" sayıp bastırır.` },
        { q: `Güven eşiği yükseltilirse genellikle ne olur?`, options: [`Yanlış alarm azalır, kaçan nesne artabilir`, `Yanlış alarm artar`, `Anma her zaman artar`, `Hiçbir şey değişmez`], answer: 0, why: `Düşük skorlu kutular atılır: yanlış alarmlar da zayıf doğrular da gider.` },
        { q: `Kesinlik (precision) nasıl hesaplanır?`, options: [`TP / (TP + FN)`, `FP / (TP + FP)`, `TP / (FP + FN)`, `TP / (TP + FP)`], answer: 3, why: `Tutulan kutuların kaçta kaçı doğru: TP / (TP + FP). TP / (TP + FN) anmadır.` },
      ],
    },
    en: {
      title: `Object detection: IoU, NMS and the confidence threshold`,
      summary: `Box, class and score; IoU, NMS, precision and recall; choosing a threshold and latency in tracking. The tool has no real model.`,
      goals: [`Tell classification and object detection apart`, `Compute the IoU of two boxes and describe how NMS works`, `Interpret the effect of the confidence threshold on precision and recall`, `Choose an operating point from the cost of an error (a miss or a false alarm) in the task`],
      notes: `<p>A drone's job is often "find this object": a person in search and rescue, a vehicle in traffic monitoring, the target aircraft in the TEKNOFEST Hunter Drone. <b>Classification</b> gives the image a single label; <b>object detection</b> gives each object a <b>box</b> (x, y, width, height), a <b>class</b> and a <b>confidence score</b>. Single-pass networks such as YOLO process a frame once and produce hundreds of candidate boxes; filtering the candidates is your job.</p>
<h3>IoU</h3>
<p>IoU (intersection over union) measures how much two boxes overlap, between 0 and 1. It is used for two jobs: whether a prediction hit the truth (often IoU ≥ 0.5) and whether two candidates are the same object.</p>
<div class="eq">IoU = |A ∩ B| / |A ∪ B|</div>
<h3>Confidence threshold and NMS</h3>
<p>First, boxes with a score below the threshold are dropped. The rest are sorted by score; the highest is kept and same-class boxes whose IoU with it is above the threshold are suppressed (<b>NMS</b>, non-maximum suppression); then repeat for the next highest. If the NMS IoU threshold is too high, duplicate boxes remain for one object; if too low, real objects standing side by side suppress each other.</p>
<h3>Precision and recall</h3>
<p>The kept boxes are counted as true positives (TP), false alarms (FP) or missed real objects (FN). <b>Precision</b> = TP / (TP + FP): how many of the kept ones are right. <b>Recall</b> = TP / (TP + FN): how many of the real objects were found. Raising the threshold cuts FP but also drops weak true boxes (FN rises). The cost of the task sets the balance: in search and rescue a miss (FN) is expensive; in a competition where a false lock is penalised a false alarm (FP) is expensive (in the Hunter Drone a false lock is −30 points by the rulebook).</p>
<h3>No real model in this course</h3>
<p>The boxes in the tool do not come from a real network: for each object a few jittered candidates and a few low-score false alarms are generated with seeded randomness. The IoU, NMS and metric code is real. Later a real YOLO model will run in the browser with ONNX Runtime Web (GPU via WebGPU if available, otherwise WASM) and its output will be filtered by the same IoU and NMS code. For now try a real model on your own computer.</p>
<details class="dr-deep"><summary>Go deeper</summary>
<p><b>mAP:</b> sweep the threshold from 0 to 1 and draw the (recall, precision) curve; the area under it is AP and the mean over classes is mAP. It is good for comparing models; in a task you pick a single operating point (threshold).</p>
<p><b>Tracking and latency:</b> the error of the box centre from the image centre is turned into a heading or velocity command as in Unit 19. Latency matters: if frame capture and inference total 0.1 s, a target moving at 10 m/s has covered 1 m in that time. Lock rules also depend on the box: in the Hunter Drone the target must be inside the central 50% × 80% of the screen and cover at least 5% (check in the rulebook whether coverage means width or area).</p>
</details>`,
      code: [detectPy('en')],
      lab: `In the seeing-drone lab (/muhendislik/drone/gorus#nesne) set the vertical shift to 0 and the scale to 1 in the IoU lab: how many pixels must you shift the box horizontally for the IoU to fall to 0.5? (For a 100 × 80 box IoU = (100 − dx) / (100 + dx), so dx ≈ 33.) Then start in the synthetic scene with confidence threshold 0.5 and NMS IoU threshold 0.5, turn on "Show discarded boxes" and count each kind of box (below threshold, suppressed by NMS, kept). Lower the confidence threshold to 0.2: how many false alarms? Raise it to 0.8: how many missed objects? With "New scene" find a single setting that gives precision and recall ≥ 0.9 on at least three scenes. Set the NMS IoU threshold to 0.1 and 0.95 and explain what happens. Raise the box noise from 0.12 to 0.3 and write the results at the same setting in a table.`,
      pitfalls: [`Tuning the confidence threshold on a single scene and generalising: test the same setting on three different scenes.`, `Applying NMS without looking at the class: a person and a vehicle side by side may suppress each other.`, `Looking at one "accuracy" number: precision and recall are different errors and the cost of the task decides which matters.`, `Ignoring frame and inference latency: on a fast target the box shows an old position.`, `Testing the model only in the training lighting: light, angle and altitude change in the field.`],
      se: `<p>Write the evaluation code (IoU, NMS, TP/FP/FN) as <b>pure functions</b> and keep it the same when the model changes, so two models are measured with the same ruler.</p>
<ul><li>Test with fixed-seed synthetic scenes and record precision and recall for each release; a drop is a regression.</li><li>Write the acceptance criterion explicitly: "on three scenes, with one setting, precision and recall ≥ 0.9".</li></ul>`,
      quiz: [
        { q: `If two 100 × 80 boxes are shifted only 33 pixels horizontally (same vertically), what is the IoU, roughly?`, options: [`0.1`, `0.8`, `0.5`, `0.33`], answer: 2, why: `IoU = (100 − 33) / (100 + 33) ≈ 0.50.` },
        { q: `What happens if the NMS IoU threshold is set too low?`, options: [`Duplicate boxes remain for one object`, `Real objects side by side suppress each other`, `No box is removed`, `Precision is always 1`], answer: 1, why: `A low threshold treats slightly overlapping neighbours as "the same object" and suppresses them.` },
        { q: `What usually happens when the confidence threshold is raised?`, options: [`False alarms drop, misses may rise`, `False alarms rise`, `Recall always rises`, `Nothing changes`], answer: 0, why: `Low-score boxes are discarded: both false alarms and weak true boxes go.` },
        { q: `How is precision computed?`, options: [`TP / (TP + FN)`, `FP / (TP + FP)`, `TP / (FP + FN)`, `TP / (TP + FP)`], answer: 3, why: `What share of the kept boxes is right: TP / (TP + FP). TP / (TP + FN) is recall.` },
      ],
    },
  },
]
