// Seviye 2 (Garaj) yeni üniteler, ikinci yarı: 8 (konfigürasyon), 9 (kendi drone'unu uçur). 6 ve 7 units-s2-yeni.ts'te.
import type { CodeBlock } from '@/lib/robotik/course'
import type { Lang, Unit } from './course'

type Src = (c: (tr: string, en: string) => string) => string
const block = (lang: Lang, tr: string, en: string, src: Src): CodeBlock => ({ title: lang === 'en' ? en : tr, src: src((a, b) => (lang === 'en' ? b : a)) })

const yawPy = (l: Lang) => block(l, 'Python: yaw torku dengesi ve DShot paketi', 'Python: yaw torque balance and a DShot frame', (c) => `CCW, CW = -1, +1
# ${c('Quad X: çapraz motorlar aynı yönde döner (ön sağ + arka sol, ön sol + arka sağ)', 'Quad X: diagonal motors spin the same way (front right + rear left, front left + rear right)')}
dirs = {"fr": CCW, "rl": CCW, "fl": CW, "rr": CW}

def net_yaw(omega, d):
    return sum(d[k] * omega[k] ** 2 for k in d)          # ${c('tepki torkları ~ yön × devir²; toplam sıfırsa gövde dönmez', 'reaction torques ~ direction × rpm^2; a zero sum means no body spin')}

hover = {k: 1500 for k in dirs}
print(net_yaw(hover, dirs))                              # ${c('0: dengeli', '0: balanced')}
wrong = dict(dirs, fr=CW)                                # ${c('tek motor ters yönde', 'one motor in the wrong direction')}
print(net_yaw(hover, wrong))                             # ${c('sıfırdan farklı: drone kendi etrafında döner', 'nonzero: the drone spins around itself')}

def dshot_frame(value, telemetry=False):                 # ${c('16 bit: 11 bit değer, 1 bit telemetri isteği, 4 bit CRC', '16 bits: 11-bit value, 1 telemetry-request bit, 4-bit CRC')}
    assert 48 <= value <= 2047
    packet = (value << 1) | int(telemetry)
    crc = (packet ^ (packet >> 4) ^ (packet >> 8)) & 0x0F
    return (packet << 4) | crc
print(f"{dshot_frame(1000):016b}")`)

const cliTxt = (l: Lang) => block(l, 'Betaflight CLI: tipik konfigürasyon komutları (kendi dronunda)', 'Betaflight CLI: typical configuration commands (on your own drone)', (c) => `# ${c('Bu komutlar gerçek Betaflight CLI için örnektir; garaj sayfasında böyle bir arayüz yoktur.', 'These are examples for the real Betaflight CLI; the garage page has no such interface.')}
# ${c('Ad ve değerler sürüme göre değişir: önce "get <ad>" ile doğrula.', 'Names and values change between versions: verify with "get <name>" first.')}
set motor_pwm_protocol = DSHOT600
set dshot_bidir = ON
feature RX_SERIAL
set serialrx_provider = CRSF
set yaw_motors_reversed = OFF
set failsafe_procedure = DROP
diff all
save`)

const flowTs = (l: Lang) => block(l, 'TypeScript: garajdan uçuşa aktarım (tek yönlü, yalnız kimlikler)', 'TypeScript: garage-to-flight handoff (one way, ids only)', (c) => `import { createBuild, buildToQuadParams, saveForFlight, loadForFlight } from '@/lib/drone/garaj'

const build = createBuild({
  frame: 'frame-5in-225', motor: 'motor-2207-1750', esc: 'esc-45a-305', prop: 'prop-5143',
  battery: 'bat-6s-1300', fc: 'fc-f7-305', rx: 'rx-elrs-24', vtx: 'vtx-analog-800',
}, 'Garaj')

// ${c('Garaj sayfası: yalnız hatasız yapıda "Uçuşta dene" düğmesi görünür', 'Garage page: the "Try in flight" button appears only for an error-free build')}
if (build.ok) saveForFlight(build, window.localStorage)   // ${c('anahtar: macx-drone-garaj-build, içerik {v:1, name, parts}', 'key: macx-drone-garaj-build, content {v:1, name, parts}')}

// ${c('Uçuş sayfası (?garaj=1): kimliklerden yapı katalogdan yeniden hesaplanır', 'Flight page (?garaj=1): the build is recomputed from the catalog ids')}
const got = loadForFlight(window.localStorage)           // ${c('bozuk ya da eski kayıt: null, varsayılan 5" FPV kullanılır', 'broken or old record: null, the default 5" FPV is used')}
const quad = got?.params ?? buildToQuadParams(build)
console.log(quad?.massKg, quad?.maxThrustN, quad?.armM)   // ${c('kg, N/motor, m', 'kg, N per motor, m')}`)

const quadPy = (l: Lang) => block(l, 'Python: yapıdan fizik parametreleri (buildToQuadParams kopyası)', 'Python: physics parameters from the build (a copy of buildToQuadParams)', (c) => `import math
G = 9.81

def quad(auw_g, motor_g, prop_g, wheelbase_mm, table_gf, prop_in):
    auw = auw_g / 1000
    m_mot = (motor_g + prop_g) / 1000                    # ${c('bir motor + pervane, kg', 'one motor + prop, kg')}
    arm = wheelbase_mm / 2000                            # ${c('kol: motorlar arası çapraz mesafenin yarısı, m', 'arm: half the motor-to-motor diagonal, m')}
    l = arm / math.sqrt(2)                               # ${c('x ve y eksenine uzaklık', 'distance to the x and y axes')}
    m_body = auw - 4 * m_mot
    rb = min(0.06, 0.25 * arm)                           # ${c('gövde disk yarıçapı', 'body disk radius')}
    return dict(
        mass=auw, arm=arm,
        max_thrust_n=table_gf * 0.85 / 1000 * G,         # ${c('motor başına, tablo %15 düşük', 'per motor, table minus 15%')}
        tau=0.02 + 0.004 * prop_in,                      # ${c('motor gecikmesi, s', 'motor lag, s')}
        k_yaw=0.0016 * prop_in,
        ixx=4 * m_mot * l * l + m_body * rb * rb / 4,
        izz=4 * m_mot * arm * arm + m_body * rb * rb / 2,
    )

print(quad(537.7, 32, 4.4, 225, 1850, 5.1))              # ${c('5" freestyle 6S: ≈ 0,538 kg, 15,4 N/motor', '5" freestyle 6S: ≈ 0.538 kg, 15.4 N per motor')}`)

export const UNITS_S2B_YENI: Unit[] = [
  {
    n: 8, pillars: ['parca', 'yazilim'], sims: [], parts: ['motor', 'esc', 'rc', 'fc'],
    labHref: '/muhendislik/drone/lab?asama=ayar',
    tr: {
      title: 'Konfigürasyon: motor yönü, ESC protokolü, alıcı ve failsafe',
      summary: 'Bir dronu uçurmadan önce yazılımda yapılan beş ayarı (motor yönü, pervane yönü, ESC protokolü, alıcı, failsafe) anla; garajda bunların donanım ayağını gör.',
      goals: ['Motor dönüş yönünün yaw torkunu neden dengelediğini açıklamak', 'Pervane yönünü (içe/dışa) ve motor yönü ayarını ayırt etmek', 'DShot paketinin yapısını ve ESC protokolü seçimini anlatmak', 'Alıcı protokolünü (CRSF, SBUS) ve failsafe\'in amacını söylemek'],
      notes: `<p><b>Dürüst not:</b> Garaj sayfasında Betaflight benzeri bir konfigürasyon ekranı yoktur; motor yönünü ya da failsafe'i orada ayarlayamazsın. Bu ünite konfigürasyonu <b>kavram</b> olarak anlatır; garajda gerçekten görebildiğin kısım, her ayarın dayandığı <b>donanım bağlantısıdır</b>: ESC fazları, alıcı protokolü, UART ataması.</p>
<h3>1. Motor yönü</h3>
<p>Her pervane havayı iterken gövdeye ters yönde bir tepki torku uygular. Quad X'te çapraz motorlar aynı yönde döner (iki saat yönü, iki saat tersi), böylece toplam tork askıda sıfırdır. Bir motor ters dönerse denge bozulur ve drone kendi etrafında döner. Yaw komutu tam bu dengeyi bilerek bozar: iki motor yavaşlar, ikisi hızlanır.</p>
<p>Yönü değiştirmenin donanım yolu <b>üç faz kablosunun sırasını</b> değiştirmektir (garajın kablo listesinde "3 faz kablosu (sıra yönü belirler)" yazar); yazılım yolu ESC yazılımı ya da konfigüratördeki ters çevirme ayarıdır.</p>
<h3>2. Pervane yönü: içe mi dışa mı</h3>
<p>Motor yönü ile pervane yönü birbirine bağlıdır: bir pervane yalnız kendi dönüş yönünde itki üretir (saat yönü ve ters yönü pervaneler farklıdır). Dronun hangi köşede hangi yönde döneceğine karar verirsin (kimi yazılımlarda "props in / props out"); seçim hem aerodinamiği hem yaw tepkisini etkiler. Hangisini seçtiysen yazılımdaki motor yönü ayarı ve fiziksel pervane takımı aynı olmalıdır.</p>
<h3>3. ESC protokolü</h3>
<p>Uçuş kontrolcüsü her motora bir sayı yollar. Eski PWM yöntemi analog bir darbe genişliğidir ve kalibrasyon ister; <b>DShot</b> sayısal bir pakettir. Paket 16 bittir: 11 bit değer, 1 bit telemetri isteği ve 4 bit CRC. Değer 48-2047 aralığında gazı anlatır; küçük değerler özel komutlara ayrılmıştır. Hız (DShot150/300/600...) ESC ve FC'nin destekleyebildiği ile seçilir.</p>
<div class="eq">paket = (değer &lt;&lt; 1 | telemetri) &lt;&lt; 4 | CRC &nbsp;&nbsp; CRC = (p ⊕ p&gt;&gt;4 ⊕ p&gt;&gt;8) &amp; 0xF</div>
<h3>4. Alıcıyı bağlama</h3>
<p>Alıcı (ELRS, Crossfire, SBUS) kumandanın komutlarını seri veri olarak FC'nin bir <b>UART</b>'ına verir; FC'de o UART'ın işlevi "seri alıcı" olarak seçilir ve protokol (CRSF ya da SBUS) alıcıyla aynı olmalıdır. Garajda her alıcı kartında protokolü ve bir UART tükettiğini görürsün; kablo şeması "UART1: 5 V, GND, TX→RX, RX→TX (CRSF)" gibi yazar. Eşleştirme (bind) kumanda ile alıcı arasında yapılır ve üreticinin yöntemine bağlıdır.</p>
<h3>5. Failsafe</h3>
<p>Kumandayla bağlantı kesilirse FC'nin <b>önceden tanımlı bir eylemi</b> olmalıdır: motorları kapat, alçal, iniş ya da eve dön (GPS'li yapıda). Failsafe tanımlı değilse ya da yanlışsa kayıp bağlantıda son komutla uçmaya devam edebilirsin; bu yüzden uçuştan önce failsafe'i yerde sınamak gerekir. Hangi eylemin güvenli olduğu ortama ve yasal çerçeveye bağlıdır; ilgili kuralı SHGM'den doğrula (Güncel kuralı SHGM'den doğrula).</p>
<details class="dr-deep"><summary>Derinleş</summary>
<p>Yaw dengesini bir formülle yaz: her motorun tepki torku yön işareti d<sub>i</sub> (±1) ile devrin karesinin çarpımıdır. Askıda dört devir eşit olduğunda toplam tork Σ d<sub>i</sub> ω² = ω² Σ d<sub>i</sub> olur; iki +1, iki −1 için toplam sıfırdır. Yaw komutu, çapraz çiftlerden birinin devrini artırıp ötekini azaltarak toplamı kasıtlı olarak sıfırdan ayırır.</p>
<div class="eq">τ<sub>yaw</sub> ≈ k<sub>Q</sub> · Σ d<sub>i</sub> ω<sub>i</sub>² &nbsp;&nbsp; d = (+1, +1, −1, −1) ⇒ τ<sub>yaw</sub> = 0 (askıda)</div>
<p>DShot'ta CRC, 12 bitlik yükün 4'lü gruplarının XOR'udur: tek bit bozulursa paket reddedilir ve ESC yanlış gaz uygulamaz. Bu, PWM'in bozulmuş bir darbeyi "doğru" sayabilmesine karşı büyük bir güvenlik kazancıdır.</p>
</details>`,
      code: [yawPy('tr'), cliTxt('tr')],
      lab: 'Garaj sayfasında (/muhendislik/drone/garaj) "5 inç freestyle 6S" yapısını yükle ve kablo şemasındaki listeyi oku. Alıcıyı ELRS 2.4 GHz\'ten FrSky R-XSR (SBUS) ile değiştir: UART1 satırındaki protokol nasıl değişti? Telemetrili ESC\'yi telemetrisizle değiştirip UART sayacının değişimini not et. Bu sayfada motor yönü, DShot ya da failsafe ayarlanmaz; bu ayarları kendi dronunda Betaflight\'te ya da kod bloğundaki betikle yap.',
      pitfalls: ['Motor yönünü ters bırakıp pervaneyi o yöne uygun takmamak: itki üretmez ya da ters ürettirir.', 'Alıcı protokolünü (CRSF, SBUS) FC\'de yanlış seçmek: kumanda çalışmıyor gibi görünür.', 'Failsafe\'i hiç denemeden uçmak: bağlantı kesilince drone ne yapacağını bilmez.', 'Garajı bir konfigürasyon arayüzü sanmak: yalnız donanım seçimi ve bağlantı şeması vardır, yazılım ayarı yoktur.'],
      se: `<p>Konfigürasyon bir <b>yapılandırma yönetimi</b> işidir: ayarlar kod gibi sürümlenmelidir.</p>
<ul><li>CLI çıktısını (<code>diff all</code>) kaydet: hangi parametreyi neden değiştirdiğini ve ne zaman değiştirdiğini bir dosyada tut.</li><li>Ayarları uçuştan önce otomatik doğrula: failsafe etkin mi, alıcı protokolü doğru mu, motor yönleri dengeli mi (<code>Σ d<sub>i</sub> = 0</code>) kontrolü bir test olabilir.</li></ul>`,
      quiz: [
        { q: 'Dört motorun hepsi aynı yöne dönerse ne olur?', options: ['Daha çok itki olur', 'Yaw tepki torkları toplanır, gövde dönmeye çalışır', 'Hiçbir şey olmaz', 'Gaz eğrisi doğrusallaşır'], answer: 1, why: 'Quad X\'te çapraz motorlar aynı yönde, komşular ters döner; hepsi aynı yönde dönerse tork dengelenmez.' },
        { q: 'Bir motorun yönünü donanım olarak değiştirmenin yolu nedir?', options: ['Bataryayı çevirmek', 'Üç faz kablosundan ikisinin yerini değiştirmek', 'Alıcıyı değiştirmek', 'Pervane çapını büyütmek'], answer: 1, why: 'Faz sırası motorun dönüş yönünü belirler; garajın kablo listesi de bunu söyler.' },
        { q: 'Bir DShot paketi kaç bittir ve neyi taşır?', options: ['8 bit: değer', '16 bit: 11 bit değer, 1 bit telemetri isteği, 4 bit CRC', '16 bit: tamamı değer', '32 bit: değer ve hız'], answer: 1, why: 'DShot 16 bitlik sayısal pakettir; CRC bozulmuş paketi yakalar.' },
        { q: 'Garaj sayfası hangisini gerçekten gösterir?', options: ['Betaflight benzeri motor yönü ekranı', 'Alıcı protokolü ve UART ataması dahil kablo şeması', 'Failsafe ayar ekranı', 'DShot hız seçimi'], answer: 1, why: 'Garajda yalnız parça seçimi, uyumluluk ve kablo şeması vardır; konfigürasyon yazılımı yoktur.' },
      ],
    },
    en: {
      title: 'Configuration: motor direction, ESC protocol, receiver and failsafe',
      summary: 'Understand the five settings made in software before a drone flies (motor direction, prop direction, ESC protocol, receiver, failsafe) and see their hardware side in the garage.',
      goals: ['Explain why motor spin direction balances yaw torque', 'Tell apart the prop direction (in/out) and the motor direction setting', 'Describe the structure of a DShot frame and choosing an ESC protocol', 'State the receiver protocol (CRSF, SBUS) and the purpose of failsafe'],
      notes: `<p><b>An honest note:</b> The garage page has no Betaflight-style configuration screen; you cannot set motor direction or failsafe there. This unit teaches configuration as a <b>concept</b>; the part you can really see in the garage is the <b>hardware connection</b> each setting rests on: the ESC phases, the receiver protocol, the UART assignment.</p>
<h3>1. Motor direction</h3>
<p>Every propeller pushing air also applies a reaction torque to the body in the opposite direction. On a Quad X the diagonal motors spin the same way (two clockwise, two counter-clockwise), so the total torque is zero in hover. If one motor spins the wrong way the balance breaks and the drone spins around itself. A yaw command knowingly breaks this balance: two motors slow down, two speed up.</p>
<p>The hardware way to change direction is to <b>swap the order of the three phase wires</b> (the garage wire list says "3 phase wires (order sets direction)"); the software way is a reverse setting in the ESC software or configurator.</p>
<h3>2. Prop direction: in or out</h3>
<p>Motor direction and prop direction are tied: a propeller only produces thrust in its own spin direction (clockwise and counter-clockwise props differ). You decide which way each corner spins (some software calls it "props in / props out"); the choice affects both aerodynamics and the yaw response. Whichever you pick, the motor direction setting in software and the physical prop set must match.</p>
<h3>3. ESC protocol</h3>
<p>The flight controller sends each motor a number. Old PWM is an analog pulse width and needs calibration; <b>DShot</b> is a digital frame. The frame is 16 bits: 11 bits of value, 1 telemetry-request bit and a 4-bit CRC. A value in the range 48-2047 describes throttle; small values are reserved for special commands. The speed (DShot150/300/600...) is chosen by what the ESC and FC can support.</p>
<div class="eq">frame = (value &lt;&lt; 1 | telemetry) &lt;&lt; 4 | CRC &nbsp;&nbsp; CRC = (p ⊕ p&gt;&gt;4 ⊕ p&gt;&gt;8) &amp; 0xF</div>
<h3>4. Binding the receiver</h3>
<p>The receiver (ELRS, Crossfire, SBUS) hands the transmitter's commands as serial data to a <b>UART</b> of the FC; on the FC that UART's function is set to "serial receiver" and the protocol (CRSF or SBUS) must match the receiver. In the garage each receiver card shows the protocol and that it uses a UART; the wiring diagram reads like "UART1: 5 V, GND, TX→RX, RX→TX (CRSF)". Binding is done between the transmitter and the receiver and depends on the manufacturer's method.</p>
<h3>5. Failsafe</h3>
<p>If the link with the transmitter is lost, the FC must have a <b>predefined action</b>: stop the motors, descend, land or return home (on a GPS build). Without failsafe, or with a wrong one, you may keep flying on the last command after a link loss; so failsafe must be tested on the ground before flying. Which action is safe depends on the environment and the legal framework; check the relevant rule with SHGM (Check the current rule with SHGM).</p>
<details class="dr-deep"><summary>Go deeper</summary>
<p>Write the yaw balance as a formula: each motor's reaction torque is a direction sign d<sub>i</sub> (±1) times the square of the rpm. When the four rpm are equal in hover, the total torque is Σ d<sub>i</sub> ω² = ω² Σ d<sub>i</sub>; for two +1 and two −1 the sum is zero. A yaw command deliberately lifts the sum off zero by raising the rpm of one diagonal pair and lowering the other.</p>
<div class="eq">τ<sub>yaw</sub> ≈ k<sub>Q</sub> · Σ d<sub>i</sub> ω<sub>i</sub>² &nbsp;&nbsp; d = (+1, +1, −1, −1) ⇒ τ<sub>yaw</sub> = 0 (in hover)</div>
<p>In DShot the CRC is the XOR of the 4-bit groups of the 12-bit payload: if a single bit is corrupted the frame is rejected and the ESC does not apply a wrong throttle. That is a big safety gain over PWM, which may take a corrupted pulse as "valid".</p>
</details>`,
      code: [yawPy('en'), cliTxt('en')],
      lab: 'On the garage page (/muhendislik/drone/garaj) load the "5 inch freestyle 6S" build and read the wiring list. Swap the receiver from ELRS 2.4 GHz to FrSky R-XSR (SBUS): how did the protocol on the UART1 line change? Swap the telemetry ESC for one without telemetry and note how the UART counter changes. This page does not set motor direction, DShot or failsafe; do these on your own drone in Betaflight or with the script in the code block.',
      pitfalls: ['Leaving a motor direction reversed without fitting the prop for that direction: it makes no thrust or the wrong way round.', 'Choosing the wrong receiver protocol (CRSF, SBUS) in the FC: the transmitter appears dead.', 'Flying without ever testing failsafe: after a link loss the drone does not know what to do.', 'Taking the garage for a configuration interface: it only has hardware selection and a wiring diagram, no software settings.'],
      se: `<p>Configuration is a <b>configuration management</b> job: settings should be versioned like code.</p>
<ul><li>Save the CLI output (<code>diff all</code>): keep in a file which parameter you changed, why and when.</li><li>Validate the settings automatically before flight: is failsafe enabled, is the receiver protocol right, are the motor directions balanced (<code>Σ d<sub>i</sub> = 0</code>)? These checks can be a test.</li></ul>`,
      quiz: [
        { q: 'What happens if all four motors spin the same way?', options: ['More thrust', 'The yaw reaction torques add up and the body tries to spin', 'Nothing', 'The throttle curve becomes linear'], answer: 1, why: 'On a Quad X the diagonal motors spin the same way and neighbours opposite; if all spin one way the torque is not balanced.' },
        { q: 'How can you change one motor\'s direction in hardware?', options: ['Flip the battery', 'Swap two of the three phase wires', 'Change the receiver', 'Use a larger propeller'], answer: 1, why: 'Phase order sets the motor spin direction; the garage wire list says so too.' },
        { q: 'How many bits is a DShot frame and what does it carry?', options: ['8 bits: value', '16 bits: 11-bit value, 1 telemetry-request bit, 4-bit CRC', '16 bits: all value', '32 bits: value and speed'], answer: 1, why: 'DShot is a 16-bit digital frame; the CRC catches a corrupted frame.' },
        { q: 'What does the garage page really show?', options: ['A Betaflight-style motor direction screen', 'A wiring diagram including receiver protocol and UART assignment', 'A failsafe settings screen', 'A DShot speed selector'], answer: 1, why: 'The garage only has part selection, compatibility and a wiring diagram; it has no configuration software.' },
      ],
    },
  },
  {
    n: 9, pillars: ['parca', 'sim', 'yazilim'], sims: [], parts: ['frame', 'motor', 'prop', 'lipo', 'fc'],
    labHref: '/muhendislik/drone/lab?asama=ucus',
    tr: {
      title: 'Kendi tasarladığın drone\'u uçur: garajdan uçuş simülasyonuna',
      summary: 'Garajda monte edilen dronun kütle, kol ve itki değerleri fizik modeline aktarılır ve uçuş sayfasındaki kapı parkurunda uçar.',
      goals: ['Garajdan uçuşa geçiş akışını (hatasız yapı, "Uçuşta dene", ?garaj=1) anlatmak', 'Yapıdan fizik parametrelerinin (kütle, kol, itki, atalet) nasıl çıktığını açıklamak', 'Farklı yapıların uçuş hissini TWR ve ataletle ilişkilendirmek', 'Basit modelin sınırlarını (gerçek dronla farkı) söylemek'],
      notes: `<p>Bu ünite Seviye 2'nin kapanışıdır: tasarla (garaj), hesapla (7. ünite), ve <b>uçur</b>. Garajdaki yapı yalnızca bir tablo değildir; uçuş simülatörü onu kendi fizik modelinin parametrelerine çevirir.</p>
<h3>Akış</h3>
<ol><li>Garajda sekiz yuvayı doldur ve hata kalmayana kadar düzelt: yapı "Uçmaya hazır" olunca <b>Uçuşta dene</b> düğmesi görünür (hatalı ya da eksik yapıda görünmez).</li><li>Düğmeye tıklayınca garaj yalnız parça kimliklerini tarayıcının <code>localStorage</code> alanına yazar (anahtar <code>macx-drone-garaj-build</code>, sürüm 1) ve uçuş sayfasını <code>/muhendislik/drone/ucus?garaj=1</code> adresiyle açar.</li><li>Uçuş sayfası kimlikleri katalogdan <b>yeniden hesaplar</b>; saklanan metriklere güvenilmez. Kayıt yoksa, bozuksa ya da yapı hatalıysa sessizce varsayılan 5 inç FPV kullanılır.</li><li>Parametreler uçuş simülasyonuna verilir; sayfada "Garajdaki drone uçuyor: ... g, itki/ağırlık ..." satırı çıkar. Kapı parkurunu klavye ya da gamepad ile uçarsın; kipleri sayfa anlatır.</li></ol>
<h3>Yapıdan fiziğe: ne aktarılır</h3>
<ul><li><b>Kütle</b> = AUW (parçalar + %6 ek kütle).</li><li><b>Kol</b> = çerçevenin motorlar arası çapraz mesafesinin yarısı.</li><li><b>Motor başına azami itki</b> = tablo itkisi × 0,85 (gf'den N'a).</li><li><b>Motor gecikmesi</b> τ = 0,02 + 0,004 · D (D pervane çapı, inç): büyük pervane daha geç tepki verir.</li><li><b>Sapma tork katsayısı</b> = 0,0016 · D.</li><li><b>Atalet:</b> dört motor + pervane kolun ucunda nokta kütle, gövde (kalan kütle) küçük bir disk sayılır.</li></ul>
<div class="eq">I<sub>xx</sub> = 4 m<sub>m</sub> l² + m<sub>g</sub> r<sub>g</sub>² / 4 &nbsp;&nbsp; I<sub>zz</sub> = 4 m<sub>m</sub> a² + m<sub>g</sub> r<sub>g</sub>² / 2</div>
<h3>Hisse çevirmek</h3>
<p>Aynı kumanda girdisi, iki farklı yapıda çok farklı çıkar. 5 inç freestyle yapıda (≈ 538 g, TWR ≈ 11,7) gaz verince hızla yükselirsin ve düşük atalet yüzünden dönüşler keskindir. X500 görüntüleme yapısında (≈ 1273 g, TWR ≈ 3,3) itki payı az, atalet büyüktür: komutlara geç tepki verir ve yukarı çıkış yavaştır. Hislerin nedeni sayılarla görülür: TWR yukarı ivmeyi, atalet dönüş ivmesini, τ ise tepki gecikmesini belirler.</p>
<details class="dr-deep"><summary>Derinleş</summary>
<p>Dönme hareketi τ = I α'dır: aynı tork, atalet büyüdükçe daha küçük açısal ivme verir. Atalet kolun karesiyle büyür (m a²): kol iki katına çıkarsa aynı kütle için atalet dört katına çıkar. Bu yüzden büyük drone aynı oransal itki farkıyla daha ağır döner. Dikey ivme ise (TWR − 1) g kadardır: TWR 3,3 için yaklaşık 2,3 g, TWR 11,7 için yaklaşık 10,7 g.</p>
<div class="eq">α = τ / I &nbsp;&nbsp; a<sub>düşey</sub> = (TWR − 1) · g (tam gazda, yatayken)</div>
<p>Model bilerek basittir: tablo itkisi sabit alınır, rüzgâr ve batarya gerilim düşümü gibi gerçek etkiler gerçek dronla farklıdır. Simülasyon fikri, gerçek uçuşun yerine geçmek değil, tasarım kararının hissini önceden vermektir.</p>
</details>`,
      code: [flowTs('tr'), quadPy('tr')],
      lab: 'Garaj sayfasında (/muhendislik/drone/garaj) "5 inç freestyle 6S" yapısını yükle, "Uçuşta dene" düğmesine tıkla ve uçuş sayfasında (/muhendislik/drone/ucus?garaj=1) etiketteki kütle ve TWR\'yi garajdakilerle karşılaştır. Kapı parkurunda kaç kapıyı geçtiğini say. Sonra "X500 görüntüleme" yapısıyla tekrarla: hangi yapıda daha çok kapıyı geçtin, hissi hangi sayıyla (TWR, kütle) açıklarsın?',
      pitfalls: ['Hatalı ya da eksik yapıda "Uçuşta dene" düğmesini aramak: düğme yalnız hatasız yapıda görünür.', 'Uçuş sayfasını doğrudan ?garaj=1 olmadan açıp garajdaki yapıyı beklemek: o zaman varsayılan 5 inç FPV uçar.', 'Garajdaki hover süresini uçuş simülasyonundaki gerçek uçuş süresi sanmak.', 'Basit modelin sonucunu gerçek drone performansı gibi yorumlamak.'],
      se: `<p>Garajdan uçuşa geçiş bir <b>arayüz sözleşmesidir</b>: iki ekran yalnız küçük, sürümlü bir veriyle (<code>v: 1</code>, ad, parça kimlikleri) konuşur.</p>
<ul><li>Alıcı taraf veriye güvenmez: bozuk ya da eski kaydı sessizce yok sayar, ham metrikleri değil kimlikleri alıp yeniden hesaplar (savunmacı ayrıştırma).</li><li>Sürüm alanı geleceğe dönük uyumluluktur: biçim değişirse eski kayıt hata değil "kayıt yok" olur.</li></ul>`,
      quiz: [
        { q: '"Uçuşta dene" düğmesi ne zaman görünür?', options: ['Her zaman', 'Yapı hatasızsa ve fizik parametreleri hesaplanabiliyorsa', 'Yalnız TWR 8\'den büyükse', 'Yalnız 5 inç çerçevede'], answer: 1, why: 'Düğme, uyumluluk hatası olmayan ve itki hesabı yapılabilen yapı için gösterilir.' },
        { q: 'Garajdan uçuşa tarayıcıda ne taşınır?', options: ['Yalnız parça kimlikleri ve ad (sürümle)', 'Bütün metrikler ve fizik parametreleri', 'Bir video', 'Hiçbir şey, sayfa yeniden hesaplamaz'], answer: 0, why: 'Yalnız kimlikler saklanır; uçuş sayfası yapıyı katalogdan yeniden hesaplar.' },
        { q: 'Tablo itkisi 1850 gf olan motor için uçuş modelindeki azami itki yaklaşık kaçtır?', options: ['18,1 N', '18,5 N', '15,4 N', '1,85 N'], answer: 2, why: '1850 × 0,85 = 1572,5 gf = 1,5725 kgf × 9,81 ≈ 15,4 N.' },
        { q: 'X500 yapı neden freestyle yapıya göre ağır hissettirir?', options: ['Pervanesi çok hızlı döner', 'Kütle ve atalet büyük, itki payı (TWR) küçük', 'Gaz eğrisi doğrusaldır', 'Batarya dolu değildir'], answer: 1, why: 'Büyük kol ve kütle ataleti artırır (τ = I α), düşük TWR de yukarı ivmeyi azaltır.' },
      ],
    },
    en: {
      title: 'Fly the drone you designed: from the garage to the flight simulator',
      summary: 'The mass, arm and thrust values of the drone assembled in the garage are passed to the physics model and it flies the gate course on the flight page.',
      goals: ['Describe the garage-to-flight flow (error-free build, "Try in flight", ?garaj=1)', 'Explain how the physics parameters (mass, arm, thrust, inertia) come from the build', 'Relate the flight feel of different builds to TWR and inertia', 'State the limits of the simple model (how it differs from a real drone)'],
      notes: `<p>This unit closes Level 2: design (garage), calculate (unit 7) and <b>fly</b>. The garage build is not just a table; the flight simulator converts it into parameters of its own physics model.</p>
<h3>The flow</h3>
<ol><li>Fill the eight slots in the garage and fix everything until no error is left: when the build is "Ready to fly" the <b>Try in flight</b> button appears (it does not appear for a broken or incomplete build).</li><li>On click the garage writes only the part ids to the browser's <code>localStorage</code> (key <code>macx-drone-garaj-build</code>, version 1) and opens the flight page at <code>/muhendislik/drone/ucus?garaj=1</code>.</li><li>The flight page <b>recomputes</b> from the ids using the catalog; stored metrics are not trusted. If there is no record, it is broken or the build has errors, the default 5 inch FPV is silently used.</li><li>The parameters go to the flight simulation; the page shows a line like "Flying your garage build: ... g, thrust/weight ...". You fly the gate course with the keyboard or a gamepad; the page explains the modes.</li></ol>
<h3>From build to physics: what is passed</h3>
<ul><li><b>Mass</b> = AUW (parts + 6% extra mass).</li><li><b>Arm</b> = half the frame's motor-to-motor diagonal.</li><li><b>Maximum thrust per motor</b> = table thrust × 0.85 (gf to N).</li><li><b>Motor lag</b> τ = 0.02 + 0.004 · D (D the prop diameter, inch): a bigger prop responds later.</li><li><b>Yaw torque coefficient</b> = 0.0016 · D.</li><li><b>Inertia:</b> four motors + props are point masses at the arm tip, the body (the remaining mass) a small disk.</li></ul>
<div class="eq">I<sub>xx</sub> = 4 m<sub>m</sub> l² + m<sub>g</sub> r<sub>g</sub>² / 4 &nbsp;&nbsp; I<sub>zz</sub> = 4 m<sub>m</sub> a² + m<sub>g</sub> r<sub>g</sub>² / 2</div>
<h3>Turning the feel into numbers</h3>
<p>The same stick input gives very different results in two builds. In the 5 inch freestyle build (≈ 538 g, TWR ≈ 11.7) you climb fast when you add throttle and low inertia makes turns sharp. In the X500 camera build (≈ 1273 g, TWR ≈ 3.3) the thrust margin is small and the inertia large: it responds late and climbs slowly. The reasons show in the numbers: TWR sets climb acceleration, inertia sets turn acceleration and τ sets the response lag.</p>
<details class="dr-deep"><summary>Go deeper</summary>
<p>Rotation obeys τ = I α: the same torque gives a smaller angular acceleration as inertia grows. Inertia grows with the square of the arm (m a²): doubling the arm for the same mass makes inertia four times larger. That is why a big drone turns more heavily for the same relative thrust difference. Vertical acceleration is (TWR − 1) g: about 2.3 g for TWR 3.3, about 10.7 g for TWR 11.7.</p>
<div class="eq">α = τ / I &nbsp;&nbsp; a<sub>vertical</sub> = (TWR − 1) · g (at full throttle, level)</div>
<p>The model is deliberately simple: table thrust is taken as constant, and real effects such as wind and battery voltage drop differ on a real drone. The simulation is not meant to replace real flight but to give the feel of a design decision in advance.</p>
</details>`,
      code: [flowTs('en'), quadPy('en')],
      lab: 'On the garage page (/muhendislik/drone/garaj) load the "5 inch freestyle 6S" build, click "Try in flight" and on the flight page (/muhendislik/drone/ucus?garaj=1) compare the mass and TWR in the label with the garage values. Count how many gates you pass on the gate course. Then repeat with the "X500 camera" build: in which build did you pass more gates, and which number (TWR, mass) explains the feel?',
      pitfalls: ['Looking for the "Try in flight" button on a broken or incomplete build: the button only appears for an error-free build.', 'Opening the flight page directly without ?garaj=1 and expecting your garage build: then the default 5 inch FPV flies.', 'Taking the hover time in the garage for the real flight time in the flight simulation.', 'Reading the simple model\'s result as real drone performance.'],
      se: `<p>The garage-to-flight handoff is an <b>interface contract</b>: two screens talk only through a small, versioned piece of data (<code>v: 1</code>, name, part ids).</p>
<ul><li>The receiving side does not trust the data: it silently ignores a broken or old record, and takes ids rather than raw metrics and recomputes (defensive parsing).</li><li>The version field is forward compatibility: if the format changes, an old record becomes "no record", not an error.</li></ul>`,
      quiz: [
        { q: 'When does the "Try in flight" button appear?', options: ['Always', 'When the build has no errors and the physics parameters can be computed', 'Only when TWR is above 8', 'Only on a 5 inch frame'], answer: 1, why: 'The button is shown for a build with no compatibility errors whose thrust can be computed.' },
        { q: 'What is carried from the garage to the flight page in the browser?', options: ['Only part ids and a name (versioned)', 'All metrics and physics parameters', 'A video', 'Nothing, the page recomputes'], answer: 0, why: 'Only the ids are stored; the flight page recomputes the build from the catalog.' },
        { q: 'For a motor with table thrust 1850 gf, about what is the maximum thrust in the flight model?', options: ['18.1 N', '18.5 N', '15.4 N', '1.85 N'], answer: 2, why: '1850 × 0.85 = 1572.5 gf = 1.5725 kgf × 9.81 ≈ 15.4 N.' },
        { q: 'Why does the X500 build feel heavier than the freestyle build?', options: ['Its propellers spin very fast', 'Mass and inertia are large and the thrust margin (TWR) is small', 'Its throttle curve is linear', 'Its battery is not full'], answer: 1, why: 'A large arm and mass raise inertia (τ = I α) and a low TWR reduces climb acceleration.' },
      ],
    },
  },
]
