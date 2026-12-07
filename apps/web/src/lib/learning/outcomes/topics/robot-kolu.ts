import type { TopicRows } from '../course-topics'

// Robot kolu dersi konu kazanımları. Satır: [kısa ad, TR, EN, Bloom, önkoşullar]. Kimlik: 'robot-kolu.uNN.kisa-ad'.
export const ROBOT_KOLU_TOPICS: TopicRows = {
  1: [
    ['serbestlik-derecesi', 'Altı eksenin üç konum ve üç yönelim için gerektiğini gerekçelendirir', 'Justifies why six axes are needed for three positions and three orientations', 'anla', []],
    ['bilek-merkezi-tcp', 'Bilek merkezini ve TCP\'yi birbirinden ayırt eder', 'Distinguishes the wrist center from the TCP', 'anla', []],
    ['yatay-erisim', 'Aşağı bakan tutucunun belirli yükseklikteki yatay erişimini hesaplar', 'Computes the horizontal reach of a downward-facing gripper at a given height', 'uygula', []],
  ],
  2: [
    ['sifir-durusu', 'Sıfır duruşunda TCP konumunu uzuv uzunluklarından elle bulur', 'Finds the TCP position at the zero pose by hand from link lengths', 'uygula', []],
    ['donus-zinciri', 'Dönüş matrislerinin zincir sırasıyla çarpılmasının nedenini açıklar', 'Explains why rotation matrices are multiplied in chain order', 'anla', []],
    ['bilek-yonelimi', 'Bilekteki dönüşlerin tutucu yönünü ve TCP konumunu nasıl etkilediğini açıklar', 'Explains how wrist rotations affect gripper direction and TCP position', 'coz-analiz', []],
  ],
  3: [
    ['konum-yonelim-ayrimi', 'Küresel bilekte konum ve yönelim çözümünün neden ayrıldığını açıklar', 'Explains why position and orientation solutions separate for a spherical wrist', 'anla', []],
    ['erisim-siniri', 'Kosinüs teoremi sonucundan hedefin erişim dışı olduğunu yorumlar', 'Interprets the cosine-law result to tell a target is out of reach', 'coz-analiz', []],
    ['coklu-cozum', 'Omuz, dirsek ve bilek seçeneklerinden çözüm sayısını türetir', 'Derives the number of solutions from shoulder, elbow and wrist choices', 'uygula', []],
    ['bilek-tekilligi', 'q5 sıfıra yakınken oluşan tekilliği ve sonucunu açıklar', 'Explains the singularity that occurs when q5 is near zero and its consequence', 'coz-analiz', []],
  ],
  4: [
    ['ptp-egri-iz', 'PTP hareketinde TCP izinin neden eğri olduğunu açıklar', 'Explains why the TCP path is curved in PTP motion', 'anla', []],
    ['yamuk-profil-suresi', 'Yamuk hız profilinin süresini mesafe, hız ve ivmeden hesaplar', 'Computes trapezoidal velocity profile duration from distance, speed and acceleration', 'uygula', []],
    ['lin-basarisizlik', 'LIN hareketinin başarısız olduğu durumları ayırt eder', 'Identifies the cases where LIN motion fails', 'coz-analiz', []],
    ['ptp-lin-secimi', 'Bir görev için PTP ya da LIN seçer', 'Chooses PTP or LIN for a given task', 'degerlendir', []],
  ],
  5: [
    ['tutucu-modeli', 'Tutucunun açıklık, tutma yarıçapı ve eğim sınırını uygular', 'Applies the gripper opening, grip radius and tilt limit', 'uygula', []],
    ['tutma-denetimi', 'Boş kapanmanın hata vermediğini ve holding() ile denetlenmesi gerektiğini açıklar', 'Explains that closing empty raises no error and must be checked with holding()', 'anla', []],
    ['dikey-yaklasma-yukseklik', 'Dikey yaklaşmanın nedenini ve üst üste parçaların bırakma yüksekliğini hesaplar', 'Explains vertical approach and computes release height for stacked parts', 'uygula', []],
  ],
  6: [
    ['hedef-bicimleri', 'joints ve pose hedef biçimlerinin birim ve yöneliş farkını ayırt eder', 'Distinguishes the units and orientation of joints and pose targets', 'anla', []],
    ['degisken-tanimi', 'var ile değişken tanımlama kuralını ve atamadaki hatayı açıklar', 'Explains the var declaration rule and the assignment error', 'anla', []],
    ['kosul-turu', 'Koşulların doğru/yanlış türünde olması gerektiğini ve tür hatasını yorumlar', 'Interprets the requirement that conditions be boolean and the type error', 'coz-analiz', []],
  ],
  7: [
    ['yerel-kapsam', 'Yordam içinde var ile tanımlanan değişkenin yerel kapsamını açıklar', 'Explains the local scope of a variable declared with var inside a procedure', 'anla', []],
    ['sensor-okuma', 'item_x(i) gibi sensör işlevlerinin ne okuduğunu belirler', 'Determines what sensor functions such as item_x(i) read', 'uygula', []],
    ['yalitim-adim-siniri', 'Kullanıcı kodunun tarayıcıda çalışma ve adım sınırı gerekçelerini açıklar', 'Explains why user code runs in the browser and why a step limit exists', 'anla', []],
  ],
  8: [
    ['kapsul-modeli', 'Uzuvların kapsül, engellerin kutu olarak modellendiğini belirtir', 'States that links are modeled as capsules and obstacles as boxes', 'hatirla', []],
    ['yol-boyu-carpisma', 'Uç noktalar boşken doğrudan eklem hareketinin neden çarpışabildiğini açıklar', 'Explains why direct joint motion can collide even when endpoints are free', 'anla', []],
    ['rrt-connect', 'RRT-Connect\'in iki ağaç büyütmesinin nedenini açıklar', 'Explains why RRT-Connect grows two trees', 'anla', []],
    ['plan-basarisizligi', 'plan-failed sonucunu olasılıksal tamlık açısından yorumlar', 'Interprets a plan-failed result in terms of probabilistic completeness', 'coz-analiz', []],
  ],
  9: [
    ['hiz-mesafe-izleme', 'İnsan uzaklığından hız ölçeğini yavaşlama ve durdurma eşikleriyle belirler', 'Determines the speed scale from human distance using slow-down and stop thresholds', 'uygula', []],
    ['mandalli-acil-durdurma', 'Acil durdurmanın neden mandallı olduğunu açıklar', 'Explains why the emergency stop is latching', 'anla', []],
    ['model-siniri', 'Uygulama yazılımı güvenliğinin gerçek güvenlik donanımından farkını açıklar', 'Explains how application-software safety differs from real safety hardware', 'degerlendir', []],
  ],
  10: [
    ['plan-ve-lin-kullanimi', 'Hücre programında plan ve lin komutlarının yerini gerekçelendirir', 'Justifies where plan and lin commands belong in a cell program', 'degerlendir', []],
    ['sayisal-dogrulama', 'Programı parça, bırakma, düşürme ve plan sayılarıyla doğrular', 'Verifies a program using counts of parts, drops, releases and plans', 'uygula', []],
    ['rapor-sinirlari', 'Raporda modelin sınırlarının belirtilmesi gerektiğini açıklar', 'Explains that a report must state the limits of the model', 'degerlendir', []],
  ],
}
