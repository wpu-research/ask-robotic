// Seviye 3 yeni üniteler: 10 (Python temelleri, drone API'si) ve 14 (Betaflight eşlemesi).
// 10: macx_drone API'si lib/drone/pyodide/bridge.ts içindeki MACX_DRONE_PY ile birebir; görevler tasks.ts (hover, square, pid-alt).
import type { CodeBlock } from '@/lib/robotik/course'
import type { Lang, Unit } from './course'

type Src = (c: (tr: string, en: string) => string) => string
const block = (lang: Lang, tr: string, en: string, src: Src): CodeBlock => ({ title: lang === 'en' ? en : tr, src: src((a, b) => (lang === 'en' ? b : a)) })

const squarePy = (l: Lang) => block(l, 'Python: kare görevi, döngüyle', 'Python: the square task, with a loop', (c) => `import macx_drone as drone

drone.takeoff(1.0)   # ${c('1 m\'ye kalk', 'climb to 1 m')}
# ${c('köşeler: (x doğu, y kuzey); z yukarı ve hep 1 m', 'corners: (x east, y north); z is up and always 1 m')}
corners = [(2, 0), (2, 2), (0, 2), (0, 0)]
for x, y in corners:
    ok = drone.goto(x, y, 1.0)   # ${c('True: köşeye vardı', 'True: reached the corner')}
    px, py, pz = drone.position()
    print("corner", x, y, "->", round(px, 2), round(py, 2), round(pz, 2), ok)
drone.land()`)

const polygonPy = (l: Lang) => block(l, 'Python: fonksiyonla düzgün çokgen (kare ve üçgen)', 'Python: a regular polygon with a function (square and triangle)', (c) => `import math
import macx_drone as drone

def polygon(n, side):
    # ${c('(0,0)\'dan başlar; her köşede 360/n derece döner', 'starts at (0,0); turns 360/n degrees at every corner')}
    x = y = heading = 0.0
    pts = []
    for _ in range(n):
        x += side * math.cos(math.radians(heading))
        y += side * math.sin(math.radians(heading))
        pts.append((round(x, 3) + 0.0, round(y, 3) + 0.0))
        heading += 360 / n
    return pts

def fly(points, z=1.0):
    drone.takeoff(z)
    for x, y in points:
        drone.goto(x, y, z)
    drone.land()

# ${c('önce kare (görevle aynı), sonra denemek için üçgen', 'square first (same as the task), then a triangle to try')}
print(polygon(4, 2))   # ${c('[(2,0), (2,2), (0,2), (0,0)]', '[(2,0), (2,2), (0,2), (0,0)]')}
print(polygon(3, 2))   # ${c('[(2,0), (1,1.732), (0,0)]', '[(2,0), (1,1.732), (0,0)]')}
fly(polygon(4, 2))`)

const bfPy = (l: Lang) => block(l, 'Python: D terimi gürültüsü, TPA ve feed-forward (çevrimdışı çözümleme)', 'Python: D-term noise, TPA and feed-forward (offline analysis)', (c) => `import math, random

def pt1(xs, fc, dt):
    # ${c('birinci derece alçak geçiren süzgeç (Betaflight\'in PT1 süzgeciyle aynı fikir)', 'first-order low-pass filter (same idea as the PT1 filter in Betaflight)')}
    a = dt / (dt + 1 / (2 * math.pi * fc))
    y, out = xs[0], []
    for x in xs:
        y += a * (x - y)
        out.append(y)
    return out

def rms(v):
    m = sum(v) / len(v)
    return math.sqrt(sum((a - m) ** 2 for a in v) / len(v))

def d_term(gyro, kd, dt, fc):
    # ${c('D: jiroskobun (ölçümün) türevi, sonra süzgeç', 'D: derivative of the gyro (the measurement), then the filter')}
    d = [0.0] + [-(gyro[i] - gyro[i - 1]) / dt for i in range(1, len(gyro))]
    return [kd * v for v in pt1(d, fc, dt)]

def tpa(thr, bp, rate):
    # ${c('gaz eşiğin (bp) üstünde P ve D kazancını doğrusal azalt (basit model)', 'above the throttle breakpoint (bp) scale P and D down linearly (simple model)')}
    return 1.0 if thr <= bp else 1.0 - rate * (thr - bp) / (1.0 - bp)

def ff_term(sp, kf, dt):
    # ${c('feed-forward: hedefin değişim hızı (çubuk ne kadar hızlı oynadı)', 'feed-forward: rate of change of the setpoint (how fast the stick moved)')}
    return [0.0] + [kf * (sp[i] - sp[i - 1]) / dt for i in range(1, len(sp))]

dt = 0.001                                  # ${c('1 kHz', '1 kHz')}
rng = random.Random(1)                      # ${c('sabit tohum: sonuç hep aynı', 'fixed seed: same result every run')}
gyro = [math.radians(rng.gauss(0, 1.0)) for _ in range(2000)]   # ${c('1 °/s gürültü', '1 deg/s of noise')}
for fc in (30, 80, 200):
    print("fc", fc, "Hz  D-term rms", round(rms(d_term(gyro, 0.003, dt, fc)), 4))
print("TPA", tpa(1.0, 0.5, 0.4), tpa(0.3, 0.5, 0.4))   # ${c('0.6 ve 1.0', '0.6 and 1.0')}
sp = [0.0] * 100 + [5.0] * 100              # ${c('ani çubuk hareketi', 'a sudden stick move')}
print("FF tepe", max(ff_term(sp, 0.0005, dt)))`)

export const UNITS_S3_YENI: Unit[] = [
  {
    n: 10, pillars: ['sim', 'yazilim'], sims: [], parts: ['fc'], labHref: '/muhendislik/drone/lab?asama=bloklar&gorev=ilk-kalkis',
    tr: {
      title: 'Python temelleri: drone API\'siyle ilk kod',
      summary: 'Değişken, döngü ve fonksiyonu drone.takeoff(), drone.goto() ve drone.land() ile öğren; kare ve üçgen yolu kodla.',
      goals: ['Değişken, liste, for döngüsü ve fonksiyonu drone komutlarıyla birlikte yazmak', 'macx_drone API\'sinin koordinatlarını (ENU, z yukarı) ve temel komutlarını bilmek', 'Kare görevini döngüyle çözmek, puan dökümünü okumak', 'Kareyi fonksiyona çevirip üçgene genelleştirmek'],
      notes: `<p>Drone yazılımının dili çoğunlukla C++ ve Python\'dur; hızlı denemek için Python en rahatıdır. Bu derste Python tarayıcının içinde çalışır (Pyodide) ve sanal bir drone\'u kumanda eder: kurulum yok. Kod sayfasında bir görev seçer, kodu yazar, çalıştırır ve drone\'un izini 3B sahnede izlersin.</p>
<h3>Python\'un üç parçası</h3>
<ul><li><b>Değişken</b>: bir değere ad verir (<code>z = 1.0</code>). Liste birden çok değeri tutar (<code>corners = [(2, 0), (2, 2)]</code>).</li><li><b>Döngü</b>: aynı işi tekrarlar. <code>for x, y in corners:</code> her köşe için girintili satırları bir kez çalıştırır. Python\'da <b>girinti</b> (4 boşluk) bloğu belirler.</li><li><b>Fonksiyon</b>: bir işi adlandırıp tekrar kullanılır kılar (<code>def fly(points):</code>).</li></ul>
<h3>macx_drone API\'si</h3>
<p>Kod her zaman <code>import macx_drone as drone</code> ile başlar. Koordinatlar ENU: x doğu, y kuzey, z yukarı (metre). Seviye 1 komutları: <code>drone.takeoff(h)</code> (h metreye kalk), <code>drone.goto(x, y, z)</code> (noktaya git, vardıysa True döner), <code>drone.land()</code>, <code>drone.position()</code> ((x, y, z) döner) ve <code>drone.wait(s)</code>. Her komut bitene kadar benzetim zamanını ilerletir, yani satırlar sırayla ve gerçekten bittikten sonra çalışır.</p>
<p>Kod sayfasındaki görevler: <i>1 m\'ye kalk ve 5 s tut</i>, <i>2 m kare çiz</i> ve (Seviye 3) <i>kendi PID\'inle irtifa tut</i>. Üçgen için ayrı bir görev yoktur; üçgeni aynı sayfada serbestçe dener, izini sahnede görürsün (puan, seçili görevin ölçütüne göre hesaplanır). Kare görevinde 100 puandan 70 geçme notudur: köşelere sırayla uğramak (4 köşe, 48 puan), yoldan sapmamak (22), irtifayı korumak (10), tur sonunda inmek (10) ve çarpmamak (10). Çarpma ya da yarıda kalan tur, geçmeyi engeller.</p>
<div class="eq">d = √((x₂ − x₁)² + (y₂ − y₁)²)</div>
<details class="dr-deep"><summary>Derinleş</summary>
<p>Düzgün çokgeni kodla yazmak için yön açısını kullan. n kenarlı, kenarı s olan bir çokgende drone her köşede dış açı kadar, yani 360°/n döner. k. köşenin konumu bir öncekine kenar vektörü eklenerek bulunur:</p>
<div class="eq">x<sub>k+1</sub> = x<sub>k</sub> + s cos θ<sub>k</sub>, &nbsp; y<sub>k+1</sub> = y<sub>k</sub> + s sin θ<sub>k</sub>, &nbsp; θ<sub>k+1</sub> = θ<sub>k</sub> + 360°/n</div>
<p>Kare için n = 4, s = 2 m: köşeler (2, 0), (2, 2), (0, 2), (0, 0) ve toplam yol 4 × 2 = 8 m. Eşkenar üçgen için n = 3, dönüş 120°: köşeler (2, 0), (1, 1,732), (0, 0); yükseklik s·√3/2 ≈ 1,73 m. Kare görevinde köşe toleransı 25 cm\'dir (görevin kendi ölçütü); sayısal gürültü yüzünden tam (0, 0)\'a değil, ona çok yakın bir noktaya varırsın, bu yüzden <code>==</code> ile değil mesafeyle karşılaştır.</p>
</details>`,
      code: [squarePy('tr'), polygonPy('tr')],
      lab: 'Kod sayfasında (/muhendislik/drone/kod) "2 m kare çiz" görevini seç. Başlangıç kodunu çalıştır ve puan dökümünü oku: kaç köşeye uğradın, yoldan en çok kaç cm saptın? Sonra kodu fonksiyonlu sürüme çevir (polygon ve fly). Son olarak polygon(3, 2) ile üçgen uç: 3B sahnede izi gör, köşelere vardığını drone.position() çıktılarıyla doğrula (puan kare ölçütüne göre olduğu için düşük çıkması normaldir). Üçgeni 3 m kenarla çizersen yol uzunluğu kaç metre olur, hesapla ve tahminini çıktıyla karşılaştır.',
      pitfalls: ['Girintiyi unutmak ya da karıştırmak: for\'un altındaki satırlar döngüye girmez ya da IndentationError çıkar.', 'goto\'da z\'yi 0 bırakmak ya da y ile z\'yi karıştırmak: z yukarıdır, y kuzeydir.', 'drone.land() çağırmadan bitirmek: tur tamamlanmış sayılmaz, iniş puanı kaybolur.', 'Konumu == ile karşılaştırmak: kayan noktalı sayılar ve benzetim toleransı yüzünden tam eşitlik tutmaz; mesafe ve tolerans kullan.', 'Pyodide ilk çalıştırmada internetten indirilir: ilk koşu yavaş olabilir, hata değildir.'],
      se: `<p>Kare ve üçgen aynı işin iki örneğidir: <b>veriyi koddan ayır</b>.</p>
<ul><li>Köşe listesini üreten <code>polygon()</code> saf bir fonksiyondur: drone\'a dokunmaz, bu yüzden benzetim olmadan test edilir (<code>polygon(4, 2)</code> beklenen listeyi vermeli).</li><li><code>fly()</code> yalnız komut gönderir. Mantık ile donanım bağlantısı ayrılınca aynı kod sanal drone\'da da gerçekte de çalışır; bu, gömülü yazılımda temel bir tasarım alışkanlığıdır.</li></ul>`,
      quiz: [
        { q: 'macx_drone\'da (2, 0, 1) noktasına gitmek için hangi çağrı doğrudur?', options: ['drone.goto(2, 0, 1.0)', 'drone.takeoff(2, 0, 1)', 'drone.move(2, 0, 1)', 'drone.position(2, 0, 1)'], answer: 0, why: 'goto(x, y, z) noktaya gider; takeoff yalnız irtifa alır, position konumu okur, move diye bir fonksiyon yoktur.' },
        { q: 'Kenarı 2 m olan düzgün üçgende drone her köşede kaç derece döner?', options: ['60°', '90°', '120°', '180°'], answer: 2, why: 'Dış açı 360° / n = 360° / 3 = 120°.' },
        { q: 'Koordinatlarda z ekseni neyi gösterir?', options: ['Doğuyu', 'Kuzeyi', 'Aşağıyı', 'Yukarıyı (irtifa)'], answer: 3, why: 'ENU düzeninde x doğu, y kuzey, z yukarıdır.' },
        { q: 'Kare görevinde "köşeye vardı mı" kontrolünü neden mesafeyle yaparız?', options: ['Çünkü Python == kullanmayı yasaklar', 'Kayan noktalı sayılar ve benzetim toleransı yüzünden tam eşitlik tutmaz', 'Çünkü mesafe daha hızlı hesaplanır', 'Çünkü drone hiç köşeye varmaz'], answer: 1, why: 'Konum gerçek sayıdır ve tam hedefe oturmaz; bir tolerans yarıçapı (bu görevde 25 cm) içinde olmak yeterlidir.' },
      ],
    },
    en: {
      title: 'Python basics: your first code with the drone API',
      summary: 'Learn variables, loops and functions with drone.takeoff(), drone.goto() and drone.land(); code a square and a triangle path.',
      goals: ['Write variables, lists, for loops and functions together with drone commands', 'Know the macx_drone API coordinates (ENU, z up) and its basic commands', 'Solve the square task with a loop and read the score breakdown', 'Turn the square into a function and generalise it to a triangle'],
      notes: `<p>Drone software is mostly written in C++ and Python; Python is the easiest for quick experiments. In this course Python runs inside the browser (Pyodide) and commands a virtual drone: nothing to install. On the Code page you pick a task, write code, run it and watch the drone\'s trace in a 3D scene.</p>
<h3>Three parts of Python</h3>
<ul><li><b>Variable</b>: gives a value a name (<code>z = 1.0</code>). A list holds several values (<code>corners = [(2, 0), (2, 2)]</code>).</li><li><b>Loop</b>: repeats work. <code>for x, y in corners:</code> runs the indented lines once per corner. In Python <b>indentation</b> (4 spaces) defines the block.</li><li><b>Function</b>: names a job so it can be reused (<code>def fly(points):</code>).</li></ul>
<h3>The macx_drone API</h3>
<p>Code always starts with <code>import macx_drone as drone</code>. Coordinates are ENU: x east, y north, z up (metres). Level 1 commands: <code>drone.takeoff(h)</code> (climb to h metres), <code>drone.goto(x, y, z)</code> (go to the point, returns True if it arrived), <code>drone.land()</code>, <code>drone.position()</code> (returns (x, y, z)) and <code>drone.wait(s)</code>. Each command advances simulation time until it finishes, so lines run in order and really complete before the next one.</p>
<p>Tasks on the Code page: <i>take off to 1 m and hold 5 s</i>, <i>fly a 2 m square</i> and (Level 3) <i>hold altitude with your own PID</i>. There is no separate triangle task; you try the triangle freely on the same page and see its trace in the scene (the score is computed against the selected task\'s criteria). In the square task 70 out of 100 is the pass mark: visiting the corners in order (4 corners, 48 points), staying on the path (22), holding altitude (10), landing at the end of the lap (10) and not crashing (10). A crash or an unfinished lap blocks a pass.</p>
<div class="eq">d = √((x₂ − x₁)² + (y₂ − y₁)²)</div>
<details class="dr-deep"><summary>Go deeper</summary>
<p>To code a regular polygon, use a heading angle. For n sides of length s the drone turns by the exterior angle, 360°/n, at every corner. Each corner is found by adding the side vector to the previous one:</p>
<div class="eq">x<sub>k+1</sub> = x<sub>k</sub> + s cos θ<sub>k</sub>, &nbsp; y<sub>k+1</sub> = y<sub>k</sub> + s sin θ<sub>k</sub>, &nbsp; θ<sub>k+1</sub> = θ<sub>k</sub> + 360°/n</div>
<p>For the square, n = 4 and s = 2 m: corners (2, 0), (2, 2), (0, 2), (0, 0) and a total path of 4 × 2 = 8 m. For an equilateral triangle, n = 3 and the turn is 120°: corners (2, 0), (1, 1.732), (0, 0); the height is s·√3/2 ≈ 1.73 m. The square task\'s corner tolerance is 25 cm (the task\'s own criterion); because of numerical noise you will not land exactly on (0, 0) but very near it, so compare with a distance, not with <code>==</code>.</p>
</details>`,
      code: [squarePy('en'), polygonPy('en')],
      lab: 'On the Code page (/muhendislik/drone/kod) choose the "Fly a 2 m square" task. Run the starter code and read the score breakdown: how many corners did you visit, and how many cm did you stray from the path at most? Then turn the code into the function version (polygon and fly). Finally fly a triangle with polygon(3, 2): watch the trace in the 3D scene and confirm with drone.position() output that it reached the corners (a low score is normal, since scoring follows the square criteria). If you draw the triangle with 3 m sides, how long is the path in metres? Work it out and compare with your guess and the output.',
      pitfalls: ['Forgetting or mixing up indentation: lines under for do not enter the loop, or you get an IndentationError.', 'Leaving z at 0 in goto or mixing up y and z: z is up, y is north.', 'Finishing without drone.land(): the lap does not count as complete and the landing points are lost.', 'Comparing a position with ==: floating-point numbers and simulation tolerance mean exact equality never holds; use a distance and a tolerance.', 'Pyodide is downloaded from the internet on the first run: the first run can be slow, this is not an error.'],
      se: `<p>The square and the triangle are two examples of one job: <b>separate data from code</b>.</p>
<ul><li><code>polygon()</code>, which builds the corner list, is a pure function: it never touches the drone, so it can be tested without a simulation (<code>polygon(4, 2)</code> must return the expected list).</li><li><code>fly()</code> only sends commands. Once logic and hardware access are separated, the same code runs on the virtual drone and on a real one; this is a basic design habit in embedded software.</li></ul>`,
      quiz: [
        { q: 'In macx_drone, which call goes to the point (2, 0, 1)?', options: ['drone.goto(2, 0, 1.0)', 'drone.takeoff(2, 0, 1)', 'drone.move(2, 0, 1)', 'drone.position(2, 0, 1)'], answer: 0, why: 'goto(x, y, z) flies to a point; takeoff only takes an altitude, position reads the position, and there is no move function.' },
        { q: 'On a regular triangle with 2 m sides, by how many degrees does the drone turn at each corner?', options: ['60°', '90°', '120°', '180°'], answer: 2, why: 'The exterior angle is 360° / n = 360° / 3 = 120°.' },
        { q: 'What does the z axis show in the coordinates?', options: ['East', 'North', 'Down', 'Up (altitude)'], answer: 3, why: 'In ENU, x is east, y is north and z is up.' },
        { q: 'Why do we check "did it reach the corner" with a distance in the square task?', options: ['Because Python forbids ==', 'Because floating-point numbers and simulation tolerance make exact equality fail', 'Because distance is faster to compute', 'Because the drone never reaches the corner'], answer: 1, why: 'The position is a real number and never sits exactly on the target; being inside a tolerance radius (25 cm in this task) is enough.' },
      ],
    },
  },
  {
    n: 14, pillars: ['sim', 'yazilim'], sims: ['roll'], parts: ['fc', 'imu', 'esc'], labHref: '/muhendislik/drone/ucus',
    tr: {
      title: 'Betaflight eşlemesi: P/I/D/FF, TPA, filtreler ve blackbox okuma',
      summary: 'Kendi PID\'inin Betaflight karşılıklarını, D terimi gürültüsünü, TPA ve feed-forward\'ı öğren; blackbox grafiğinde gyro, setpoint ve D izlerini oku.',
      goals: ['Kendi kaskad PID terimlerini Betaflight\'in P, I, D ve FF ayarlarına eşlemek', 'D teriminin gürültüyü nasıl büyüttüğünü ve süzgeç kesiminin gecikmeyle takasını anlatmak', 'TPA\'nın ve feed-forward\'ın ne işe yaradığını açıklamak', 'Blackbox grafiğinde gyro ile setpoint izinden ayar sorununu teşhis etmek'],
      notes: `<p>12. ve 13. ünitelerde kendi PID\'ini kurdun. Betaflight aynı fikri uygular, yalnız farklı adlarla ve birimsiz sayılarla: seninki N·m·s/rad gibi fiziksel birimlerle yazılır, Betaflight\'te PID değerleri ölçekli, birimsiz sayılardır. Bu yüzden iki sistemin sayıları doğrudan karşılaştırılmaz; ama <b>kavramlar bire bir eşleşir</b>.</p>
<h3>Eşleme tablosu</h3>
<ul><li><b>P</b> (senin Hız P): hata ne kadar büyükse o kadar tork. Betaflight\'te P, jiroskop hızının hedeften (setpoint) farkına tepki verir. Fazlası titreme, azı yavaş ve gevşek uçuş demektir.</li><li><b>I</b> (Hız I): kalıcı hatayı siler; rüzgâr ve ağırlık dengesizliğine karşı drone\'u hedefte tutar.</li><li><b>D</b> (Hız D): hızın değişimini sönümler, aşımı ve sıçramayı azaltır. Betaflight\'te D jiroskop ölçümünden hesaplanır (hedeften değil), senin implementasyondaki "ölçümün türevi" ile aynı fikir. En çok gürültü büyüten terim budur.</li><li><b>FF</b> (feed-forward): hata oluşmasını beklemeden, kumanda çubuğunun ne kadar hızlı oynadığına göre ek komut verir. Senin kaskadında bu, açı döngüsünün hedef hızına ek bir ileri besleme eklemek gibidir.</li></ul>
<h3>Gürültü, süzgeç ve gecikme</h3>
<p>D türev aldığı için yüksek frekanslı gürültüyü büyütür. Çare süzmektir: gyro süzgeçleri ve D süzgeçleri (alçak geçiren), motor devrinden beslenen RPM süzgeci ve dinamik çentik. Her süzgeç gecikme ekler; kesim ne kadar düşükse gürültü o kadar iyi bastırılır ama gecikme o kadar artar ve kararlılık payı o kadar yenir. Buradaki "30 Hz", "80 Hz" gibi sayılar bu derste kullanılan <b>örnek</b> değerlerdir, Betaflight varsayılanı değildir; kendi kartının sürümündeki ayarlara bak.</p>
<p>Roll simülasyonunda (13. ünite) D süzgeci kesimi varsayılan olarak 30 Hz, Hız D 0,003 N·m·s²/rad; uçuş sayfasındaki FPV drone\'unda ise D süzgeci 80 Hz ve Hız D 0,0006 olarak ayarlıdır (iki ayar farklı bir gövde ve amaç için seçilmiş örneklerdir).</p>
<h3>TPA: gazla P ve D\'yi azaltmak</h3>
<p>TPA (Throttle PID Attenuation), gaz belirli bir eşiğin (breakpoint) üstüne çıkınca P ve D kazancını azaltır. Neden: yüksek gazda pervane daha çok itki ve tork üretir, yani aynı PID sayısı daha güçlü bir döngü kazancı verir ve yüksek gazda titreme çıkabilir. Kazancı gazla düşürmek bunu önler.</p>
<h3>Blackbox grafiğini okumak</h3>
<p>Blackbox, uçuş kontrolcüsünün kaydıdır. Her eksen için temel izler: <b>setpoint</b> (hedef dönüş hızı), <b>gyro</b> (gerçek hız), P/I/D/FF bileşenleri ve motor çıkışları. Önce şuna bak: gyro, setpoint\'i küçük bir gecikmeyle ve aşmadan izlemeli.</p>
<ul><li>Gyro, setpoint\'i geç ve yavaş izliyorsa: P ya da FF az olabilir.</li><li>Ani harekette gyro hedefi aşıp sallanıyorsa: P fazla ya da D az.</li><li>D izi kalın bir "tüy" gibi gürültülüyse ya da motorlar ısınıyorsa: D fazla ya da D süzgeci çok açık.</li><li>Gaz kesip tekrar verince (propwash) salınım varsa: D, süzgeç ve TPA birlikte düşünülür.</li></ul>
<details class="dr-deep"><summary>Derinleş</summary>
<p>Birinci derece alçak geçiren süzgeçte zaman sabiti ve gecikme kesim frekansından gelir:</p>
<div class="eq">τ = 1 / (2π f<sub>c</sub>), &nbsp; α = dt / (dt + τ), &nbsp; y ← y + α (x − y)</div>
<p>f<sub>c</sub> = 30 Hz için τ ≈ 5,3 ms; f<sub>c</sub> = 80 Hz için τ ≈ 2,0 ms. D teriminin gürültü kazancı frekansla artar: a genlikli (rad/s) f frekanslı bir gürültü, D yoluyla</p>
<div class="eq">Δτ<sub>tork</sub> ≈ k<sub>D</sub> · 2π f · a</div>
<p>tork gürültüsü üretir (süzgeçten önce). Örnek: 1 °/s ≈ 0,0175 rad/s, f = 200 Hz, k<sub>D</sub> = 0,003 N·m·s²/rad için yaklaşık 0,066 N·m; 30 Hz\'lik süzgeç bu frekansta yaklaşık 1/√(1 + (200/30)²) ≈ 1/6,7 oranında bastırır. Basit TPA modeli ve feed-forward:</p>
<div class="eq">P<sub>etkin</sub> = P · (1 − r · (gaz − bp) / (1 − bp)), &nbsp; gaz &gt; bp &nbsp;&nbsp;|&nbsp;&nbsp; u<sub>FF</sub> = k<sub>F</sub> · d(setpoint)/dt</div>
<p>Örnek (varsayılan değil): bp = 0,5 ve r = 0,4 ile tam gazda P, 0,6 katına iner. Betaflight\'in gerçek TPA kipi ve sayıları sürüme göre değişir; burada yalnız fikri gösteren sade modeli kullanıyoruz.</p>
</details>`,
      code: [bfPy('tr')],
      lab: 'Önce bu ünitenin roll simülasyonunda: jiroskop gürültüsünü 3 °/s yap, Hız D\'yi 0,01\'e çıkar ve "Tork komutu gürültüsü"nü not et; D süzgeci kesimini 10, 30 ve 200 Hz yap, hem gürültüyü hem aşımı yaz. Sonra /muhendislik/drone/ucus sayfasında uçuş kipini Angle\'dan Acro\'ya (M tuşu) çevir ve yuvarlanma tuşuna (← ya da →) kısa süre bas: Angle\'ın kendini düzeltmesi ile Acro\'daki ham dönüş hızı davranışını karşılaştır. Çıkarım: Betaflight\'te bu çubuk hareketinin hızına tepki veren terim FF\'dir. Son olarak kod örneğindeki fc değerlerini değiştirip D izi rms\'inin nasıl değiştiğini ölç.',
      pitfalls: ['PID değerini başka birinin ayarından birebir kopyalamak: gövde, motor ve pervane farklıysa sayılar da farklı olur.', 'Gürültüyü D\'yi kısarak değil süzgeci kısarak çözüp gecikmeyi görmezden gelmek: kararlılık payı erir.', 'Motorlar ısınıyorsa önce D izine ve süzgeçlere bakmadan P\'yi artırmak.', 'Blackbox\'ta yalnız süzülmüş gyro\'ya bakmak: ham gyro (gürültü) olmadan süzgeci doğru ayarlayamazsın.', 'Bu derste kullanılan sayıları Betaflight varsayılanı sanmak: bunlar örnek ve simülasyon değerleridir.'],
      se: `<p>Ayar bir <b>ölçüm döngüsüdür</b>: kaydet, çözümle, tek parametreyi değiştir, tekrar kaydet.</p>
<ul><li>Blackbox günlüğünü çevrimdışı çözmek, uçmadan test etmenin yoludur: yukarıdaki <code>d_term</code> ve <code>pt1</code> işlevleri aynı kayıtlar üzerinde denenebilir.</li><li>Bir seferde bir değişiklik yap ve her koşuda kaydı sakla (sürüm kontrolü): sonuçlar karşılaştırılabilir olur, regresyonu yakalarsın.</li></ul>`,
      quiz: [
        { q: 'D süzgecinin kesimi 30 Hz ise birinci derece süzgecin zaman sabiti yaklaşık nedir?', options: ['0,53 ms', '5,3 ms', '33 ms', '0,19 s'], answer: 1, why: 'τ = 1 / (2π · 30) ≈ 0,0053 s = 5,3 ms.' },
        { q: 'D süzgecinin kesim frekansını düşürmek ne yapar?', options: ['Gürültüyü azaltır ama gecikmeyi artırır', 'Gürültüyü artırır ve gecikmeyi azaltır', 'Yalnız I terimini etkiler', 'Hiçbir şeyi değiştirmez'], answer: 0, why: 'Daha düşük kesim yüksek frekansları daha çok keser; bunun bedeli faz gecikmesidir.' },
        { q: 'Feed-forward (FF) neye tepki verir?', options: ['Gyro gürültüsüne', 'Setpoint\'in değişim hızına (çubuğun ne kadar hızlı oynadığına)', 'Batarya gerilimine', 'Barometre irtifasına'], answer: 1, why: 'FF, hata oluşmasını beklemeden hedefin türeviyle orantılı ek komut verir.' },
        { q: 'TPA (Throttle PID Attenuation) ne yapar?', options: ['Gazı otomatik artırır', 'Yüksek gazda P ve D kazancını azaltır', 'Pusulayı kalibre eder', 'Blackbox kaydını başlatır'], answer: 1, why: 'Yüksek gazda döngü kazancı arttığı için P ve D eşik üstünde azaltılır; böylece titreme önlenir.' },
      ],
    },
    en: {
      title: 'Betaflight mapping: P/I/D/FF, TPA, filters and reading blackbox',
      summary: 'Map your own PID to Betaflight, understand D-term noise, TPA and feed-forward, and read gyro, setpoint and D traces in a blackbox graph.',
      goals: ['Map your own cascaded PID terms to Betaflight\'s P, I, D and FF settings', 'Explain how the D term amplifies noise and the trade-off between filter cutoff and delay', 'Explain what TPA and feed-forward are for', 'Diagnose a tuning problem from the gyro and setpoint traces in a blackbox graph'],
      notes: `<p>In units 12 and 13 you built your own PID. Betaflight implements the same idea under different names and with unitless numbers: yours is written in physical units like N·m·s/rad, while Betaflight\'s PID values are scaled, unitless numbers. So the numbers of the two systems cannot be compared directly, but <b>the concepts map one to one</b>.</p>
<h3>Mapping table</h3>
<ul><li><b>P</b> (your Rate P): the bigger the error, the more torque. In Betaflight, P reacts to the difference between gyro rate and the setpoint. Too much is shaking, too little is slow and loose flight.</li><li><b>I</b> (Rate I): removes steady error; holds the drone on target against wind and weight imbalance.</li><li><b>D</b> (Rate D): damps the change of rate, reducing overshoot and bounce. In Betaflight, D is computed from the gyro measurement (not from the setpoint), the same idea as the "derivative of the measurement" in your implementation. It is the term that amplifies noise the most.</li><li><b>FF</b> (feed-forward): without waiting for an error to appear, adds a command based on how fast the stick moved. In your cascade it is like adding a feed-forward to the angle loop\'s rate target.</li></ul>
<h3>Noise, filters and delay</h3>
<p>Because D takes a derivative, it amplifies high-frequency noise. The remedy is filtering: gyro filters and D filters (low-pass), the RPM filter fed by motor speed, and the dynamic notch. Every filter adds delay; the lower the cutoff, the better the noise is suppressed but the more delay, and the more stability margin is eaten. Numbers such as "30 Hz" and "80 Hz" here are <b>example</b> values used in this course, not Betaflight defaults; check the settings of your own firmware version.</p>
<p>In the roll simulation (unit 13) the D filter cutoff defaults to 30 Hz and Rate D to 0.003 N·m·s²/rad; the FPV drone on the flight page uses an 80 Hz D filter and a Rate D of 0.0006 (two examples chosen for a different airframe and purpose).</p>
<h3>TPA: reducing P and D with throttle</h3>
<p>TPA (Throttle PID Attenuation) reduces P and D gain when throttle rises above a breakpoint. Why: at high throttle the props make more thrust and torque, so the same PID number gives a stronger loop gain and oscillation can appear at high throttle. Lowering the gain with throttle prevents this.</p>
<h3>Reading a blackbox graph</h3>
<p>Blackbox is the flight controller\'s log. The basic traces per axis are <b>setpoint</b> (target rate), <b>gyro</b> (actual rate), the P/I/D/FF components and the motor outputs. First check this: gyro should follow the setpoint with a small delay and without overshoot.</p>
<ul><li>If gyro follows the setpoint late and slowly: P or FF may be too low.</li><li>If gyro overshoots the target and wobbles on a sudden move: P too high or D too low.</li><li>If the D trace is noisy like a thick fuzz, or the motors get hot: D too high or the D filter too open.</li><li>If there is oscillation when throttle is chopped and reapplied (propwash): consider D, filters and TPA together.</li></ul>
<details class="dr-deep"><summary>Go deeper</summary>
<p>In a first-order low-pass filter the time constant and delay come from the cutoff frequency:</p>
<div class="eq">τ = 1 / (2π f<sub>c</sub>), &nbsp; α = dt / (dt + τ), &nbsp; y ← y + α (x − y)</div>
<p>For f<sub>c</sub> = 30 Hz, τ ≈ 5.3 ms; for f<sub>c</sub> = 80 Hz, τ ≈ 2.0 ms. The noise gain of the D term grows with frequency: noise of amplitude a (rad/s) at frequency f produces, through D,</p>
<div class="eq">Δτ<sub>torque</sub> ≈ k<sub>D</sub> · 2π f · a</div>
<p>torque noise (before the filter). Example: 1 deg/s ≈ 0.0175 rad/s, f = 200 Hz and k<sub>D</sub> = 0.003 N·m·s²/rad give about 0.066 N·m; a 30 Hz filter suppresses that frequency by about 1/√(1 + (200/30)²) ≈ 1/6.7. A simple TPA model and feed-forward:</p>
<div class="eq">P<sub>eff</sub> = P · (1 − r · (throttle − bp) / (1 − bp)), &nbsp; throttle &gt; bp &nbsp;&nbsp;|&nbsp;&nbsp; u<sub>FF</sub> = k<sub>F</sub> · d(setpoint)/dt</div>
<p>Example (not a default): with bp = 0.5 and r = 0.4, P drops to 0.6 times at full throttle. Betaflight\'s real TPA mode and numbers vary by version; here we only use a plain model that shows the idea.</p>
</details>`,
      code: [bfPy('en')],
      lab: 'First in this unit\'s roll simulation: set gyro noise to 3 deg/s, raise Rate D to 0.01 and note the "Torque command noise"; set the D filter cutoff to 10, 30 and 200 Hz and write down both the noise and the overshoot. Then on the /muhendislik/drone/ucus page switch the flight mode from Angle to Acro (M key) and tap the roll key (left or right arrow) briefly: compare Angle\'s self-levelling with the raw rate behaviour in Acro. Takeaway: in Betaflight the term that reacts to how fast you move the stick is FF. Finally change the fc values in the code example and measure how the D trace rms changes.',
      pitfalls: ['Copying a PID setting from someone else verbatim: with a different frame, motor and prop the numbers differ too.', 'Fixing noise by closing the filter rather than reducing D, and ignoring the delay: the stability margin shrinks.', 'Raising P when the motors are hot without first looking at the D trace and filters.', 'Looking only at the filtered gyro in blackbox: without raw gyro (the noise) you cannot tune the filter correctly.', 'Taking the numbers used in this course for Betaflight defaults: they are examples and simulation values.'],
      se: `<p>Tuning is a <b>measurement loop</b>: log, analyse, change one parameter, log again.</p>
<ul><li>Analysing a blackbox log offline is a way to test without flying: the <code>d_term</code> and <code>pt1</code> functions above can be tried on the same recordings.</li><li>Make one change at a time and keep the log of every run (version control): results stay comparable and you catch regressions.</li></ul>`,
      quiz: [
        { q: 'With a D filter cutoff of 30 Hz, what is the time constant of a first-order filter, roughly?', options: ['0.53 ms', '5.3 ms', '33 ms', '0.19 s'], answer: 1, why: 'τ = 1 / (2π · 30) ≈ 0.0053 s = 5.3 ms.' },
        { q: 'What does lowering the D filter cutoff do?', options: ['Reduces noise but increases delay', 'Increases noise and reduces delay', 'Only affects the I term', 'Changes nothing'], answer: 0, why: 'A lower cutoff cuts more high frequencies; the cost is phase delay.' },
        { q: 'What does feed-forward (FF) react to?', options: ['Gyro noise', 'The rate of change of the setpoint (how fast the stick moved)', 'Battery voltage', 'Barometer altitude'], answer: 1, why: 'FF adds a command proportional to the derivative of the target, without waiting for an error to appear.' },
        { q: 'What does TPA (Throttle PID Attenuation) do?', options: ['Raises throttle automatically', 'Reduces P and D gain at high throttle', 'Calibrates the compass', 'Starts the blackbox log'], answer: 1, why: 'Loop gain grows at high throttle, so P and D are reduced above the breakpoint, which prevents oscillation.' },
      ],
    },
  },
]
