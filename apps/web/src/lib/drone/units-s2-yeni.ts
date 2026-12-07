// Seviye 2 (Garaj) yeni üniteler: 6 (sanal montaj atölyesi), 7 (TWR ve uçuş süresi hesabı), 8 (konfigürasyon), 9 (kendi drone'unu uçur).
// İçerik garaj aracının gerçek kodundan (lib/drone/garaj, components/drone/garaj-*.tsx, fpv-flight.tsx) doğrulanarak yazıldı.
import type { CodeBlock } from '@/lib/robotik/course'
import type { Lang, Unit } from './course'

type Src = (c: (tr: string, en: string) => string) => string
const block = (lang: Lang, tr: string, en: string, src: Src): CodeBlock => ({ title: lang === 'en' ? en : tr, src: src((a, b) => (lang === 'en' ? b : a)) })

const buildTs = (l: Lang) => block(l, 'TypeScript: garaj motoruyla uyumluluk ve kablo denetimi', 'TypeScript: compatibility and wiring checks with the garage engine', (c) => `import { createBuild, wiringFor, type Selection } from '@/lib/drone/garaj'

// ${c('Garajdaki "5\\" freestyle 6S" hazır yapısı: parça kimlikleri katalogdan', 'The garage "5\\" freestyle 6S" preset: part ids from the catalog')}
const sel: Selection = {
  frame: 'frame-5in-225', motor: 'motor-2207-1750', esc: 'esc-45a-305', prop: 'prop-5143',
  battery: 'bat-6s-1300', fc: 'fc-f7-305', rx: 'rx-elrs-24', vtx: 'vtx-analog-800',
}
const build = createBuild(sel, 'Test')
for (const i of build.issues) console.log(i.severity, i.rule, i.en)   // ${c('Hata / uyarı / bilgi', 'error / warning / info')}
console.log('ok =', build.ok, ' TWR =', build.metrics?.twr.toFixed(1))

const w = wiringFor(sel)
console.log('UART', w.uartsUsed + '/' + w.uartsFree)                  // ${c("kullanılan / FC'deki boş", 'used / free on the FC')}
console.log(w.wires.filter((x) => x.error).length, 'wires without a free UART')`)

const rulesPy = (l: Lang) => block(l, 'Python: dört kuralın sade bir kopyası (kendi denetleyicin)', 'Python: a plain copy of four rules (your own checker)', (c) => `# ${c('Garaj motorunun dört kuralının sadeleştirilmiş hali; amaç mantığı görmek', 'A simplified version of four garage-engine rules; the goal is to see the logic')}
def check(frame_stacks, fc_stack, esc_stack, cells, esc_cells, peak_a, esc_burst_a, esc_cont_a, uarts_needed, fc_uarts):
    out = []
    if fc_stack not in frame_stacks or esc_stack not in frame_stacks or fc_stack != esc_stack:
        out.append(("error", "${c('stack deliği uyumsuz', 'stack hole mismatch')}"))
    if not (esc_cells[0] <= cells <= esc_cells[1]):
        out.append(("error", "${c('batarya ESC gerilim aralığında değil', 'battery outside the ESC voltage range')}"))
    if peak_a > esc_burst_a:
        out.append(("error", "${c('tepe akım ESC anlık sınırını aşıyor', 'peak current above the ESC burst limit')}"))
    elif peak_a > esc_cont_a:
        out.append(("warning", "${c('tepe akım ESC sürekli değerinin üstünde', 'peak current above the ESC continuous rating')}"))
    if uarts_needed > fc_uarts:
        out.append(("error", "${c('boş UART yetmiyor', 'not enough free UARTs')}"))
    return out

# ${c('6S + 20x20 FC + 30.5 stack ESC: iki hata beklenir', '6S + 20x20 FC + 30.5 stack ESC: two errors expected')}
print(check([20, 30.5], 20, 30.5, 6, (3, 6), 42, 55, 45, 3, 5))`)

const twrPy = (l: Lang) => block(l, 'Python: garaj hesabının kopyası (TWR, askıda gaz, güç, süre)', 'Python: a copy of the garage calculation (TWR, hover throttle, power, time)', (c) => `import math
G, RHO, INCH = 9.81, 1.225, 0.0254

def twr(table_gf, auw_g, derate=0.15):
    return 4 * table_gf * (1 - derate) / auw_g          # ${c('tablo itkisi %15 düşülür', 'table thrust minus 15%')}

def hover_throttle(t, f=0.3):                            # ${c('f = THR_MDL_FAC benzeri (0 doğrusal, 1 karesel)', 'f = THR_MDL_FAC style (0 linear, 1 quadratic)')}
    r = min(1.0, 1.0 / t)
    return r if f < 1e-9 else (-(1 - f) + math.sqrt((1 - f) ** 2 + 4 * f * r)) / (2 * f)

def hover_w(auw_g, prop_in, fm=0.55, drive=0.75):       # ${c('varsayılan: garaj motorunun FM ve sürücü verimi', 'default: the garage engine FM and drive efficiency')}
    T = auw_g / 1000 * G / 4                             # ${c('motor başına itki, N', 'thrust per motor, N')}
    A = math.pi * (prop_in * INCH / 2) ** 2
    return 4 * T ** 1.5 / math.sqrt(2 * RHO * A) / (fm * drive)

def flight_min(w, mah, cells, other_a=1.2, usable=0.8):  # ${c('varsayılan: FC+alıcı 0,3 A + analog VTX 0,9 A', 'default: FC+receiver 0.3 A + analog VTX 0.9 A')}
    return usable * mah / 1000 / (w / (cells * 3.7) + other_a) * 60

auw = 537.7                                              # ${c('5" freestyle 6S yapısı, g', '5" freestyle 6S build, g')}
t = twr(1850, auw); w = hover_w(auw, 5.1)
print(round(t, 1), round(hover_throttle(t) * 100), round(w), round(flight_min(w, 1300, 6), 1))   # ${c('≈ 11,7  12  82  12,8', '≈ 11.7  12  82  12.8')}`)

const whatIfTs = (l: Lang) => block(l, 'TypeScript: "bataryayı değiştirirsen ne olur" taraması', 'TypeScript: a "what if I swap the battery" sweep', (c) => `import { BATTERIES, createBuild, type Selection } from '@/lib/drone/garaj'

const base: Selection = {
  frame: 'frame-5in-225', motor: 'motor-2207-1750', esc: 'esc-45a-305', prop: 'prop-5143',
  fc: 'fc-f7-305', rx: 'rx-elrs-24', vtx: 'vtx-analog-800',
}
// ${c('Aynı yapıda yalnız 6S bataryaları dene: AUW, TWR ve askıda süre nasıl değişiyor?', 'Try only the 6S batteries in the same build: how do AUW, TWR and hover time change?')}
for (const b of BATTERIES.filter((x) => x.cells === 6)) {
  const m = createBuild({ ...base, battery: b.id }).metrics
  if (m) console.log(b.name, Math.round(m.auwG) + ' g', 'TWR', m.twr.toFixed(1), m.flightMin.toFixed(1) + ' min')
}`)

export const UNITS_S2_YENI: Unit[] = [
  {
    n: 6, pillars: ['parca', 'sim', 'yazilim'], sims: [], parts: ['frame', 'motor', 'esc', 'prop', 'lipo', 'fc', 'rc', 'camera'],
    labHref: '/muhendislik/drone/lab?asama=elektronik',
    tr: {
      title: 'Sanal montaj atölyesi: sürükle-bırak, uyumluluk ve kablolama',
      summary: 'Garaj sayfasında sekiz yuvaya parça tak; motor stack deliği, gerilim, akım ve UART kurallarını ve kablo şemasını canlı oku.',
      goals: ['Sekiz yuvalı garajda parçaları sürükle-bırak ya da tıklayarak takmak', 'Uyumluluk panelindeki hata, uyarı ve bilgi mesajlarını nedenine bağlamak', 'Stack deliği, gerilim aralığı, akım sınırları ve UART sayısı kurallarını açıklamak', 'Kablo şemasındaki güç, faz, sinyal ve UART bağlantılarını okumak'],
      notes: `<p>Gerçek bir drone toplarken çoğu hata parçaların kendisinde değil, birbirine uymamasındadır: vidalanmayan bir FC, 6S bataryayı kaldırmayan bir ESC, UART'ı yetmeyen bir uçuş kontrolcüsü. Garaj bu hataları lehimlemeden önce görmen için bir <b>kural motoru</b>dur. Kuralların hepsi <code>lib/drone/garaj</code> altında, ekrandan bağımsız saf fonksiyonlardır.</p>
<h3>Atölye nasıl çalışır</h3>
<ul><li><b>Sekiz yuva:</b> çerçeve, motor, ESC, pervane, batarya, uçuş kontrolcüsü (FC), alıcı, VTX/kamera. Her yuvanın katalogda 4-5 parçası vardır.</li><li><b>Takma:</b> parça kartını yuvasına sürükle (başka yuvaya bırakılmaz) ya da karta tıkla. Yuvadaki ✕ parçayı çıkarır; "Listeden seç" açılır listeleri verir.</li><li><b>Hazır yapılar:</b> "5 inç freestyle 6S", "7 inç uzun menzil", "X500 görüntüleme" ve bilerek bozuk "Hatalı örnek (dene, düzelt)"; "Temizle" hepsini boşaltır.</li><li><b>Önizleme:</b> 3B sahne WebGL ister; yoksa seçim ve hesaplar yine çalışır.</li></ul>
<h3>Uyumluluk kuralları</h3>
<p>Her kural bir <b>hata</b> (uçamaz ya da yanar), <b>uyarı</b> (uçar ama riskli) ya da <b>bilgi</b> olarak çıkar. Yapı "Uçmaya hazır" olabilmesi için sekiz yuva dolu ve hiç hata olmamalıdır; uyarı kalabilir.</p>
<ul><li><b>Stack deliği:</b> FC ve ESC'nin delik aralığı (20×20 ya da 30,5×30,5 mm) aynı olmalı ve çerçevenin desteklediği aralıklardan biri olmalı; aksi halde vidalanmaz (hata).</li><li><b>Pervane:</b> çerçevenin en büyük pervane boyunu aşarsa kola çarpar (hata); motorun önerilen aralığı dışındaysa itki tablosu geçersizdir (uyarı).</li><li><b>Gerilim:</b> batarya hücre sayısı ESC'nin ve motorun aralığının dışındaysa hata (fazlası ESC'yi yakar, azı çalıştırmaz).</li><li><b>Akım:</b> motor tepe akımı ESC'nin anlık sınırını aşarsa hata, sürekli değerini aşarsa uyarı. Dört motorun toplam tepe akımı bataryanın C × Ah sınırını aşarsa uyarı, 1,5 katını aşarsa hata.</li><li><b>UART:</b> alıcı, VTX ve ESC telemetrisinin istediği UART sayısı FC'nin boş UART sayısından çoksa hata.</li><li><b>TWR ve şampiyona:</b> düşük itki/ağırlık için uyarı; TEKNOFEST Drone Şampiyonası ölçüleri dışında kalan yapı için bilgi amaçlı uyarı.</li></ul>
<div class="eq">UART<sub>gerek</sub> = alıcı + VTX + ESC telemetrisi ≤ UART<sub>FC</sub> &nbsp;&nbsp; 4 · I<sub>tepe</sub> ≤ C · Ah</div>
<h3>Kablo şeması</h3>
<p>Seçimden otomatik çizilir; her bağlantı numaralıdır ve renk bir tür gösterir: <b>güç</b> (XT60, en çok hücre × 4,2 V), <b>motor fazı</b> (üç kablo, sırası dönüş yönünü belirler), <b>sinyal</b> (ESC ile FC arası çok pinli kablo) ve <b>UART</b>. UART'lar sırayla alıcıya, VTX'e, ESC telemetrisine verilir; FC'de boş UART kalmayınca ilgili kablo koyu kırmızı kesikli çizilir ve "boş UART yok!" yazar.</p>
<details class="dr-deep"><summary>Derinleş</summary>
<p>Kural motoru bir <b>kısıt denetleyicisidir</b>: her kural parça özelliklerinden (stack, hücre aralığı, akım) çıkan bir eşitsizliktir. Akım örneği, katalogdaki 6S 1300 mAh 100C batarya ile 2207 1750KV motor için: motor 6S'te 42 A tepe çeker (katalog tablosu), dört motor 168 A eder; batarya sınırı 100 × 1,3 = 130 A. 168 > 130 olduğu için uyarı çıkar, ama 168 < 1,5 × 130 = 195 olduğundan hata değildir.</p>
<div class="eq">I<sub>toplam</sub> = 4 · 42 = 168 A &nbsp;&nbsp; I<sub>sınır</sub> = 100 · 1,3 = 130 A &nbsp;&nbsp; 130 &lt; 168 &lt; 195</div>
<p>Katalog sayıları tipik değerlerdir; üretici tablosu her zaman önce gelir. Kodda sayılar parça verisindedir, kurallarda değil: yeni parça eklemek kural yazmayı gerektirmez.</p>
</details>`,
      code: [buildTs('tr'), rulesPy('tr')],
      lab: 'Garaj sayfasını aç (/muhendislik/drone/garaj). "Hatalı örnek" yapısını yükle ve uyumluluk panelindeki her hatayı tek tek düzelt (stack deliği, pervane, gerilim, UART). "Uçmaya hazır" rozeti çıkınca kablo şemasında UART sayacını (kullanılan/boş) not et. Sonra FC\'yi 2 UART\'lı F4 AIO ile değiştir: hangi kablo koyu kırmızı çiziliyor ve neden?',
      pitfalls: ['Yalnız "uyarı yok" diye yapının sağlam olduğunu sanmak: katalog değerleri tipiktir, gerçek parçanın üretici tablosunu oku.', 'Stack deliğini yalnız FC ile ESC arasında karşılaştırıp çerçevenin desteklediği aralığı atlamak.', 'UART sayısını unutmak: ESC telemetrisi, SmartAudio ya da dijital VTX ve alıcı birlikte üç UART ister.', 'Bataryanın C değerine körü körüne güvenmek: üretici değerleri çoğu zaman iyimserdir, tam gazı kısa tut.'],
      se: `<p>Garaj bir <b>kural motoru</b> örneğidir: girdi (parça seçimi) aynı olunca çıktı (hata listesi, metrikler) aynıdır ve arayüz bu saf fonksiyonların üstünde ince bir katmandır.</p>
<ul><li>Veri (katalog) ile mantık (kurallar) ayrı tutulur; yeni parça eklemek kodu değiştirmez.</li><li>Saf fonksiyonlar birim testlenir: her kural için "hata verir" ve "vermez" durumu bir test olur.</li></ul>`,
      quiz: [
        { q: 'FC deliği 30,5×30,5 mm, ama çerçeve yalnız 20×20 mm destekliyor. Garaj ne söyler?', options: ['Uyarı verir, ama yine de takılır', 'Hata verir: FC çerçeveye vidalanamaz', 'Hiçbir şey söylemez', 'Yalnız TWR\'yi düşürür'], answer: 1, why: 'Stack deliği uyuşmazlığı fiziksel bir engeldir; kural bunu hata olarak işaretler.' },
        { q: '6S 1300 mAh 100C bataryada dört motor 42 A tepe çekiyor. Sonuç nedir?', options: ['168 A çeker, sınır 130 A: uyarı', '42 A çeker, sınır 130 A: sorun yok', '168 A çeker, sınır 1300 A: sorun yok', '130 A çeker, sınır 168 A: hata'], answer: 0, why: 'Toplam 4 × 42 = 168 A, sınır C × Ah = 130 A. 168 sınırın 1,5 katından (195 A) azdır: uyarı.' },
        { q: 'F4 AIO FC\'nin 2 boş UART\'ı var. ELRS alıcı (1), SmartAudio\'lu analog VTX (1) ve telemetrili ESC (1) istiyorsun. Ne olur?', options: ['Sorun yok', 'Uyarı: 2 UART gerekir', 'Hata: 1 UART gerekir', 'Hata: 3 UART gerekir, 2 var'], answer: 3, why: 'İhtiyaç 1 + 1 + 1 = 3 > 2: UART kuralı hata verir ve son kablo "boş UART yok!" ile işaretlenir.' },
        { q: 'Yapı hangi koşulda "Uçmaya hazır" olur?', options: ['TWR 8\'den büyükse', 'Hiç uyarı yoksa', 'Sekiz yuva doluysa ve hata yoksa (uyarı olabilir)', 'Çerçeve 5 inçse'], answer: 2, why: 'Kural: yapı tam (sekiz yuva dolu) ve hiçbir mesaj "hata" değil. Uyarılar uçmayı engellemez ama riski anlatır.' },
      ],
    },
    en: {
      title: 'The virtual assembly workshop: drag-and-drop, compatibility and wiring',
      summary: 'Fit parts into eight slots on the garage page and read the stack-hole, voltage, current and UART rules and the wiring diagram live.',
      goals: ['Fit parts into the eight-slot garage by drag-and-drop or by clicking', 'Trace each error, warning and info message in the compatibility panel to its cause', 'Explain the rules for stack holes, voltage range, current limits and UART count', 'Read the power, phase, signal and UART connections in the wiring diagram'],
      notes: `<p>When you build a real drone, most mistakes are not in the parts themselves but in parts that do not fit each other: an FC that will not bolt on, an ESC that cannot take a 6S battery, a flight controller that runs out of UARTs. The garage is a <b>rule engine</b> that shows you these mistakes before you solder. All the rules live in <code>lib/drone/garaj</code> as pure functions, independent of the screen.</p>
<h3>How the workshop works</h3>
<ul><li><b>Eight slots:</b> frame, motor, ESC, propeller, battery, flight controller (FC), receiver, VTX/camera. Each slot has 4-5 parts in the catalog.</li><li><b>Fitting:</b> drag a part card onto its slot (it will not drop on another slot) or click the card. The ✕ in a slot removes the part; "Pick from lists" gives drop-down lists.</li><li><b>Presets:</b> "5 inch freestyle 6S", "7 inch long range", "X500 camera" and the deliberately broken "Broken example (fix it)"; "Clear" empties everything.</li><li><b>Preview:</b> the 3D scene needs WebGL; without it selection and calculations still work.</li></ul>
<h3>Compatibility rules</h3>
<p>Each rule appears as an <b>error</b> (cannot fly or burns out), a <b>warning</b> (flies but risky) or an <b>info</b>. For the build to be "Ready to fly" all eight slots must be filled and there must be no errors; warnings may remain.</p>
<ul><li><b>Stack holes:</b> the FC and ESC hole spacing (20×20 or 30.5×30.5 mm) must match each other and be one the frame supports; otherwise it cannot be bolted on (error).</li><li><b>Propeller:</b> larger than the frame's maximum prop size and it hits the arms (error); outside the motor's recommended range the thrust table is invalid (warning).</li><li><b>Voltage:</b> a battery cell count outside the ESC or motor range is an error (too high burns the ESC, too low will not run).</li><li><b>Current:</b> motor peak current above the ESC burst limit is an error, above its continuous rating a warning. If the total peak current of four motors exceeds the battery's C × Ah limit it is a warning, above 1.5 times that an error.</li><li><b>UART:</b> if the UARTs wanted by the receiver, VTX and ESC telemetry exceed the FC's free UARTs, it is an error.</li><li><b>TWR and championship:</b> a warning for low thrust-to-weight; an informational warning for builds outside the TEKNOFEST Drone Championship limits.</li></ul>
<div class="eq">UART<sub>need</sub> = receiver + VTX + ESC telemetry ≤ UART<sub>FC</sub> &nbsp;&nbsp; 4 · I<sub>peak</sub> ≤ C · Ah</div>
<h3>Wiring diagram</h3>
<p>It is drawn automatically from the selection; every connection is numbered and the colour shows the kind: <b>power</b> (XT60, up to cells × 4.2 V), <b>motor phase</b> (three wires, their order sets the spin direction), <b>signal</b> (the multi-pin cable between ESC and FC) and <b>UART</b>. UARTs are handed out in order to the receiver, the VTX and ESC telemetry; once the FC has no free UART left, that wire is drawn dark red and dashed and says "no free UART!".</p>
<details class="dr-deep"><summary>Go deeper</summary>
<p>The rule engine is a <b>constraint checker</b>: every rule is an inequality that comes from part properties (stack, cell range, current). A current example with the catalog's 6S 1300 mAh 100C battery and the 2207 1750KV motor: the motor draws 42 A peak on 6S (catalog table), four motors make 168 A; the battery limit is 100 × 1.3 = 130 A. Since 168 > 130 a warning appears, but since 168 < 1.5 × 130 = 195 it is not an error.</p>
<div class="eq">I<sub>total</sub> = 4 · 42 = 168 A &nbsp;&nbsp; I<sub>limit</sub> = 100 · 1.3 = 130 A &nbsp;&nbsp; 130 &lt; 168 &lt; 195</div>
<p>The catalog numbers are typical values; the manufacturer's table always comes first. In the code the numbers live in the part data, not in the rules: adding a part needs no new rule.</p>
</details>`,
      code: [buildTs('en'), rulesPy('en')],
      lab: 'Open the garage page (/muhendislik/drone/garaj). Load the "Broken example" build and fix every error in the compatibility panel one by one (stack hole, propeller, voltage, UART). When the "Ready to fly" badge appears, note the UART counter (used/free) in the wiring diagram. Then swap the FC for the 2-UART F4 AIO: which wire is drawn dark red, and why?',
      pitfalls: ['Believing a build is sound just because there is no warning: catalog values are typical, read the real part\'s manufacturer table.', 'Comparing the stack hole only between FC and ESC and skipping the spacing the frame supports.', 'Forgetting the UART count: ESC telemetry, SmartAudio or a digital VTX and the receiver together want three UARTs.', 'Trusting the battery C rating blindly: manufacturer values are often optimistic, keep full throttle short.'],
      se: `<p>The garage is an example of a <b>rule engine</b>: with the same input (part selection) the output (issue list, metrics) is always the same, and the interface is a thin layer on top of those pure functions.</p>
<ul><li>Data (catalog) and logic (rules) are kept apart; adding a part does not change the code.</li><li>Pure functions are unit-tested: for every rule, the "raises an error" and "does not" cases each become a test.</li></ul>`,
      quiz: [
        { q: 'The FC holes are 30.5×30.5 mm but the frame only supports 20×20 mm. What does the garage say?', options: ['A warning, but it can still be fitted', 'An error: the FC cannot be bolted to the frame', 'Nothing', 'It only lowers the TWR'], answer: 1, why: 'A stack hole mismatch is a physical obstacle; the rule marks it as an error.' },
        { q: 'On a 6S 1300 mAh 100C battery four motors draw 42 A peak each. What is the result?', options: ['It draws 168 A, the limit is 130 A: a warning', 'It draws 42 A, the limit is 130 A: fine', 'It draws 168 A, the limit is 1300 A: fine', 'It draws 130 A, the limit is 168 A: an error'], answer: 0, why: 'Total 4 × 42 = 168 A, limit C × Ah = 130 A. 168 is below 1.5 times the limit (195 A): a warning.' },
        { q: 'The F4 AIO FC has 2 free UARTs. You want an ELRS receiver (1), an analog VTX with SmartAudio (1) and a telemetry ESC (1). What happens?', options: ['Fine', 'A warning: 2 UARTs needed', 'An error: 1 UART needed', 'An error: 3 UARTs needed, 2 available'], answer: 3, why: 'The need is 1 + 1 + 1 = 3 > 2: the UART rule raises an error and the last wire is marked "no free UART!".' },
        { q: 'When does a build become "Ready to fly"?', options: ['When TWR is above 8', 'When there are no warnings', 'When all eight slots are filled and there are no errors (warnings allowed)', 'When the frame is 5 inch'], answer: 2, why: 'The rule: the build is complete (eight slots filled) and no message is an "error". Warnings do not block flight but describe risk.' },
      ],
    },
  },
  {
    n: 7, pillars: ['parca', 'sim', 'yazilim'], sims: ['twr', 'flight'], parts: ['frame', 'motor', 'prop', 'lipo'],
    labHref: '/muhendislik/drone/lab?asama=ayar',
    tr: {
      title: 'TWR ve uçuş süresi hesabı: parçayı değiştirirsen ne olur',
      summary: 'Verilen parçalarla itki/ağırlık oranını, askıda gazı ve uçuş süresini tahmin et; bir parçayı değiştirince hangi sayının nasıl oynadığını karar olarak gör.',
      goals: ['TWR = 4 · itki / AUW hesabını tablo itkisinden (−%15) yapmak', 'Askıda kalma gazını ve gücünü, oradan uçuş süresini tahmin etmek', 'Bir parçayı değiştirmenin AUW, TWR ve süreye etkisini karşılaştırmak', 'Sonucu hedefle (çevik mi, uzun menzil mi) kıyaslayıp karar vermek'],
      notes: `<p>5. ünitede itki ve güç zincirinin <i>neden</i> öyle çalıştığını gördün. Bu ünite <b>hesap ve karar</b> ünitesidir: parçalar verilince bir drone'un ne kadar çevik olacağını ve ne kadar havada kalacağını önceden söyleyebilmek, ve "şunu değiştirsem ne olur?" sorusuna sayıyla cevap vermek.</p>
<h3>Altı adımlık hesap</h3>
<ol><li><b>AUW:</b> bütün parçaların kütlesi. Garaj, kablo, vida ve konnektör için toplamın %6'sını ayrıca ekler.</li><li><b>Tablo itkisi:</b> motorun, bataryanın hücre sayısına karşılık gelen satırı (gf, tek motor). Gerçek pervane, ısınma ve gerilim düşümü payı için tablo değerinden %15 düşülür.</li><li><b>TWR</b> = 4 · kullanılan itki / AUW.</li><li><b>Askıda gaz:</b> askıda itki kütleye eşit olmalıdır, yani bağıl itki 1/TWR. Gaz eğrisi doğrusal değildir (THR_MDL_FAC benzeri model, 5. ünitede anlatıldı); garaj varsayılan olarak 0,3 kullanır.</li><li><b>Askıda güç:</b> momentum teorisi (disk alanı büyüdükçe güç azalır), pervane başarım katsayısı ve motor + ESC verimiyle düzeltilir. Garaj motorunun varsayılanları 0,55 ve 0,75'tir.</li><li><b>Süre:</b> bataryanın %80'i kullanılabilir sayılır; çekilen akım askıda güç / gerilim artı FC, alıcı ve VTX akımıdır.</li></ol>
<div class="eq">TWR = 4 · T<sub>tablo</sub> · (1 − 0,15) / AUW &nbsp;&nbsp; t = 0,8 · C / I<sub>askı</sub></div>
<h3>Sonuçlar ne anlama gelir</h3>
<p>Garaj aracının eşikleri: TWR 1,2'nin altı hata (havalanamaz ya da kontrol payı yok), 4'ün altı uyarı (uçar ama çevik değil, görüntü ve yük sınıfı), 8'in altı bilgi (sinematik ve uzun menzil için yeterli), freestyle için 8:1 ve üstü hedeflenir. Garajın iki hazır yapısı (araçta hesaplanan, yaklaşık değerler): 5 inç freestyle 6S yaklaşık 538 g, TWR ≈ 11,7, askıda gaz ≈ %12, ≈ 82 W, ≈ 12,8 dk. X500 görüntüleme yaklaşık 1273 g, TWR ≈ 3,3 (uyarı), ≈ 19,4 dk. Bu süreler <b>askıda</b> süredir; gazı sürekli açan freestyle uçuşunda çok daha kısadır.</p>
<h3>Parçayı değiştirirsen</h3>
<ul><li><b>Daha büyük batarya:</b> kütle artar, TWR düşer; süre artar ama orantısız. Aynı 5 inç yapıda 1300 mAh yerine 6S 2200 mAh: TWR ≈ 11,7 → 9,4, süre ≈ 12,8 → 16,7 dk (aşağıdaki betikle üretilir).</li><li><b>Daha çok hücre:</b> tablo satırı değişir, itki artar, ama tepe akım da artar: 6. ünitenin akım kuralları devreye girer.</li><li><b>Daha büyük pervane:</b> disk alanı artar, askıda güç düşer; ama çerçeve ve motorun pervane aralığı sınırlar.</li><li><b>Ağır VTX ya da çerçeve:</b> yalnız AUW'yi artırır; TWR ve süre ikisi birden kaybeder.</li></ul>
<details class="dr-deep"><summary>Derinleş</summary>
<p>Askıda güç AUW'nin 1,5. kuvvetiyle büyüdüğü için kütledeki küçük bir artış gücü daha çok artırır: AUW %10 artarsa güç yaklaşık %15, %15 artarsa yaklaşık %23 artar. Disk alanı A ise güçle ters orantılıdır (P ∝ 1/√A): pervane çapı %20 büyürse A %44 büyür ve güç yaklaşık %17 düşer.</p>
<div class="eq">P<sub>askı</sub> = n · (m g / n)<sup>1,5</sup> / (√(2 ρ A) · FM · η) &nbsp;&nbsp; P ∝ m<sup>1,5</sup> / D</div>
<p>Süre, güç gerilime bölünüp sabit akımlarla toplanarak akıma çevrilir: I = P / (hücre · 3,7) + I<sub>FC+alıcı+VTX</sub>. Sabit akımlar küçük bataryalı, düşük güçlü yapılarda süreyi daha çok kısaltır. Bu yüzden iki sayıyı kıyaslarken hangi varsayımın (FM, verim, %80, %6 ek kütle) değiştiğine bak.</p>
</details>`,
      code: [twrPy('tr'), whatIfTs('tr')],
      lab: 'Garaj sayfasında (/muhendislik/drone/garaj) "5 inç freestyle 6S" yapısını yükle; AUW, TWR, askıda gaz ve uçuş süresini yaz. Bataryayı 6S 2200 mAh ile değiştir ve beş sayının nasıl oynadığını not et. Sonra çerçeveyi X500 yapıp parçaları "X500 görüntüleme" ile eşleştir: hangisi freestyle (TWR ≥ 8), hangisi uzun süre için daha uygun? Karşılaştırmayı uçuş süresi ve itki/ağırlık simülasyonlarındaki sonuçlarla da karşılaştır.',
      pitfalls: ['Tablo itkisini %15 düşmeden kullanmak: TWR olduğundan yüksek çıkar.', 'Askıda uçuş süresini gerçek uçuş süresi sanmak: gaz açıldıkça akım hızla artar.', 'Yalnız TWR için büyük hücre sayısı seçip tepe akım ve ESC kurallarını denetlememek.', 'Modelin sabit varsayımlarını (FM, verim, %80, %6) unutup iki yapıyı karşılaştırmak: sonuçlar bu varsayımlara bağlıdır.'],
      se: `<p>Bu hesap bir <b>parametrik model</b>dir; sabitleri koddan çıkarıp adlandırırsan (derate, FM, verim, kullanılabilir kapasite) model hem okunur hem test edilir.</p>
<ul><li>Taramalar (<code>for</code> döngüsüyle bütün bataryalar) elle denemeden hızlı ve tekrarlanabilirdir; sonuçları tablo olarak sakla.</li><li>Modeli gerçek uçuş kaydıyla karşılaştırıp hatayı raporla: doğrulanmamış model karar aracı değildir.</li></ul>`,
      quiz: [
        { q: 'Dört motor, tablo itkisi motor başına 1000 gf, AUW 400 g. Tablodan %15 düşersen TWR nedir?', options: ['10', '8,5', '7,5', '2,1'], answer: 1, why: '4 × 1000 × 0,85 / 400 = 8,5. Düşmeseydin 10 bulurdun.' },
        { q: 'AUW %15 artarsa (P ∝ m^1,5) askıda güç yaklaşık ne kadar artar?', options: ['%15', '%23', '%32', '%7,5'], answer: 1, why: '1,15^1,5 ≈ 1,23: yaklaşık %23.' },
        { q: 'Doğrusal gaz modelinde (f = 0) TWR = 10 ise askıda gaz nedir?', options: ['%10', '%31', '%50', '%100'], answer: 0, why: 'Doğrusal modelde gaz itkiyle orantılıdır: gerekli bağıl itki 1/TWR = %10.' },
        { q: 'Garaj, tablo itkisinden neden %15 düşer?', options: ['Batarya kütlesi için', 'Rüzgâr için', 'Gaz eğrisi için', 'Gerçek pervane, ısınma ve gerilim düşümü payı için'], answer: 3, why: 'Üretici tablosu ideal koşullardadır; gerçek uçuşta bu kayıplar itkiyi düşürür.' },
      ],
    },
    en: {
      title: 'TWR and flight-time calculation: what if you change a part',
      summary: 'Estimate thrust-to-weight, hover throttle and flight time from given parts, and see which number moves how when you swap one part, as a decision.',
      goals: ['Compute TWR = 4 · thrust / AUW from the thrust table (minus 15%)', 'Estimate hover throttle and power, and from them flight time', 'Compare how swapping one part changes AUW, TWR and time', 'Check the result against a goal (agile or long range) and decide'],
      notes: `<p>In unit 5 you saw <i>why</i> the thrust and power chain works as it does. This unit is a <b>calculation and decision</b> unit: given parts, say in advance how agile a drone will be and how long it will stay up, and answer "what if I change this?" with a number.</p>
<h3>The six-step calculation</h3>
<ol><li><b>AUW:</b> the mass of all parts. The garage adds 6% of the total for wires, screws and connectors.</li><li><b>Table thrust:</b> the row of the motor table for the battery's cell count (gf, one motor). 15% is subtracted from the table value for real propeller, heating and voltage-drop margin.</li><li><b>TWR</b> = 4 · used thrust / AUW.</li><li><b>Hover throttle:</b> in hover thrust equals weight, so the relative thrust is 1/TWR. The throttle curve is not linear (a THR_MDL_FAC style model, covered in unit 5); the garage uses 0.3 by default.</li><li><b>Hover power:</b> momentum theory (power falls as disk area grows), corrected by the propeller figure of merit and motor + ESC efficiency. The garage engine defaults are 0.55 and 0.75.</li><li><b>Time:</b> 80% of the battery is counted as usable; the current is hover power / voltage plus the FC, receiver and VTX current.</li></ol>
<div class="eq">TWR = 4 · T<sub>table</sub> · (1 − 0.15) / AUW &nbsp;&nbsp; t = 0.8 · C / I<sub>hover</sub></div>
<h3>What the results mean</h3>
<p>The garage tool's thresholds: TWR below 1.2 is an error (cannot lift off or no control margin), below 4 a warning (flies but not agile, camera and payload class), below 8 an info (fine for cinematic and long range), and freestyle aims for 8:1 and above. The garage's two presets (computed in the tool, approximate values): the 5 inch freestyle 6S is about 538 g, TWR ≈ 11.7, hover throttle ≈ 12%, ≈ 82 W, ≈ 12.8 min. The X500 camera build is about 1273 g, TWR ≈ 3.3 (a warning), ≈ 19.4 min. These times are <b>hover</b> times; with freestyle flying at open throttle they are much shorter.</p>
<h3>If you change a part</h3>
<ul><li><b>A bigger battery:</b> mass goes up, TWR falls; time rises but not in proportion. In the same 5 inch build, a 6S 2200 mAh pack instead of 1300 mAh: TWR ≈ 11.7 → 9.4, time ≈ 12.8 → 16.7 min (produced by the script below).</li><li><b>More cells:</b> the table row changes, thrust rises, but so does peak current: the current rules of unit 6 kick in.</li><li><b>A bigger propeller:</b> disk area grows and hover power falls; but the frame and the motor's prop range limit it.</li><li><b>A heavy VTX or frame:</b> only adds AUW; TWR and time both lose.</li></ul>
<details class="dr-deep"><summary>Go deeper</summary>
<p>Because hover power grows with AUW to the power 1.5, a small rise in mass raises power more: AUW +10% raises power by about 15%, +15% by about 23%. Disk area A is inversely related to power (P ∝ 1/√A): if the prop diameter grows 20%, A grows 44% and power falls by about 17%.</p>
<div class="eq">P<sub>hover</sub> = n · (m g / n)<sup>1.5</sup> / (√(2 ρ A) · FM · η) &nbsp;&nbsp; P ∝ m<sup>1.5</sup> / D</div>
<p>Time is converted to current by dividing power by voltage and adding the constant currents: I = P / (cells · 3.7) + I<sub>FC+receiver+VTX</sub>. The constant currents shorten the time more in small-battery, low-power builds. So when you compare two numbers, check which assumption (FM, efficiency, 80%, 6% extra mass) changed.</p>
</details>`,
      code: [twrPy('en'), whatIfTs('en')],
      lab: 'On the garage page (/muhendislik/drone/garaj) load the "5 inch freestyle 6S" build and write down AUW, TWR, hover throttle and flight time. Swap the battery for 6S 2200 mAh and note how the five numbers move. Then make the frame the X500 and match the parts to "X500 camera": which is the freestyle build (TWR ≥ 8), and which suits long endurance better? Also compare the result with the flight-time and thrust-to-weight simulations.',
      pitfalls: ['Using table thrust without subtracting 15%: TWR comes out higher than it is.', 'Taking hover flight time for real flight time: current rises quickly as throttle opens.', 'Choosing a high cell count for TWR alone without checking peak current and ESC rules.', 'Forgetting the model\'s fixed assumptions (FM, efficiency, 80%, 6%) when comparing two builds: results depend on them.'],
      se: `<p>This calculation is a <b>parametric model</b>; if you pull the constants out of the code and name them (derate, FM, efficiency, usable capacity) the model is both readable and testable.</p>
<ul><li>Sweeps (a <code>for</code> loop over all batteries) are faster and more repeatable than trying by hand; keep the results as a table.</li><li>Compare the model with a real flight log and report the error: an unvalidated model is not a decision tool.</li></ul>`,
      quiz: [
        { q: 'Four motors, table thrust 1000 gf per motor, AUW 400 g. What is the TWR after subtracting 15% from the table?', options: ['10', '8.5', '7.5', '2.1'], answer: 1, why: '4 × 1000 × 0.85 / 400 = 8.5. Without the subtraction you would get 10.' },
        { q: 'If AUW rises 15% (P ∝ m^1.5), by about how much does hover power rise?', options: ['15%', '23%', '32%', '7.5%'], answer: 1, why: '1.15^1.5 ≈ 1.23: about 23%.' },
        { q: 'With the linear throttle model (f = 0) and TWR = 10, what is the hover throttle?', options: ['10%', '31%', '50%', '100%'], answer: 0, why: 'In the linear model throttle is proportional to thrust: the needed relative thrust is 1/TWR = 10%.' },
        { q: 'Why does the garage subtract 15% from the table thrust?', options: ['For battery mass', 'For wind', 'For the throttle curve', 'For real propeller, heating and voltage-drop margin'], answer: 3, why: 'The manufacturer table is for ideal conditions; in real flight these losses lower thrust.' },
      ],
    },
  },
]
