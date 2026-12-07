// Seviye 1 (Drone'u tanı) yeni üniteler: 1 (türler, güvenlik, mevzuat), 3 (kumanda ve modlar), 4 (uçuş eğitimi parkuru).
// Kural ve sayılar lib/drone/sim (controller, params, fpv-sim, course, input) ve fpv-flight.tsx'ten alınmıştır; simülatörde puan yoktur.
import type { CodeBlock } from '@/lib/robotik/course'
import type { Lang, Unit } from './course'

type Src = (c: (tr: string, en: string) => string) => string
const block = (lang: Lang, tr: string, en: string, src: Src): CodeBlock => ({ title: lang === 'en' ? en : tr, src: src((a, b) => (lang === 'en' ? b : a)) })

const checklistPy = (l: Lang) => block(l, 'Python: uçuş öncesi kontrol listesi ve basit risk matrisi', 'Python: pre-flight checklist and a simple risk matrix', (c) => `# ${c('Tek bir "hayır" varsa kalkış yok. Risk = olasılık x şiddet; 1-5 ölçeği ve eşikler varsayılan, kendi kuralınla değiştir.', 'A single "no" means no take-off. Risk = likelihood x severity; the 1-5 scale and thresholds are defaults, change them to your own rules.')}
ITEMS = [
    (${"'"}${c('Pervaneler sağlam, CW ve CCW doğru motorda', 'Props intact, CW and CCW on the right motors')}${"'"}, True),
    (${"'"}${c('Batarya dolu, şişmemiş, sıkı bağlı', 'Battery charged, not swollen, strapped down')}${"'"}, True),
    (${"'"}${c('Failsafe ve kumanda bağlantısı denendi', 'Failsafe and radio link tested')}${"'"}, True),
    (${"'"}${c('Açık alan, yakında kimse yok, drone görüş hattında', 'Open area, nobody close, drone in line of sight')}${"'"}, True),
    (${"'"}${c('Güncel kural ve izin durumu SHGM kaynağından kontrol edildi', 'Current rule and permit status checked at SHGM')}${"'"}, False),
]

def risk(likelihood, severity):
    score = likelihood * severity            # 1..25
    if score >= 15:
        return 'STOP'
    if score >= 8:
        return 'MITIGATE'
    return 'OK'

for text, ok in ITEMS:
    print('[x]' if ok else '[ ]', text)
print(${"'"}${c('Kalkış izni:', 'Cleared to fly:')}${"'"}, all(ok for _, ok in ITEMS))
print(${"'"}${c('Pervane kırığı, yakında insan:', 'Prop failure, person nearby:')}${"'"}, risk(2, 5))
print(${"'"}${c('Rüzgâr nedeniyle sert iniş, açık alan:', 'Hard landing in wind, open field:')}${"'"}, risk(3, 2))`)

const modesPy = (l: Lang) => block(l, 'Python: çubuktan Angle ve Acro hedefine (simülatörle aynı eğri)', 'Python: stick to Angle and Acro setpoints (same curve as the simulator)', (c) => `# ${c('Simülatörün varsayılanları: azami dönüş 650/650/450 °/s, expo 0,45, azami eğim 40°, Angle sapması 120 °/s.', 'Simulator defaults: max rates 650/650/450 deg/s, expo 0.45, max tilt 40 deg, Angle yaw 120 deg/s.')}
MAX_DPS = (650, 650, 450)
EXPO = 0.45
MAX_ANGLE = 40
ANGLE_YAW = 120

def expo(x, e=EXPO):
    return (1 - e) * x + e * x ** 3          # ${c('merkez yumuşak, uç tam', 'soft centre, full at the end')}

def acro(roll, pitch, yaw):
    # ${c('Çubuk = dönüş HIZI (°/s). İleri yunuslama burun aşağıdır: işaret eksi.', 'Stick = rotation RATE (deg/s). Forward pitch is nose down: negative sign.')}
    return (expo(roll) * MAX_DPS[0], -expo(pitch) * MAX_DPS[1], expo(yaw) * MAX_DPS[2])

def angle(roll, pitch, yaw):
    # ${c('Çubuk = eğim AÇISI (°); bırakınca 0, yani düz. Sapma yine hızdır.', 'Stick = tilt ANGLE (deg); released means 0, i.e. level. Yaw is still a rate.')}
    return (roll * MAX_ANGLE, -pitch * MAX_ANGLE, yaw * ANGLE_YAW)

for s in (0.25, 0.5, 1.0):
    print(s, ${"'"}acro${"'"}, round(acro(s, 0, 0)[0]), ${"'"}angle${"'"}, round(angle(s, 0, 0)[0]))`)

const scorePy = (l: Lang) => block(l, 'Python: iniş kuralı ve kendi puanlama formülün', 'Python: the landing rule and your own scoring formula', (c) => `# ${c('Simülatörün kuralları: sert iniş = dikey hız > 3,5 m/s, yatay hız > 6 m/s ya da eğim > 1,0 rad (57,3°). Puanlama simülatörde YOK.', 'Simulator rules: hard landing = sink rate > 3.5 m/s, horizontal speed > 6 m/s or tilt > 1.0 rad (57.3 deg). There is NO scoring in the simulator.')}
GATES = 10

def landing_ok(sink, hspeed, tilt_deg):
    return sink <= 3.5 and hspeed <= 6 and tilt_deg <= 57.3

# ${c('Aşağıdaki ağırlıklar ve 60 s hedef süre varsayılandır: kendi puanını sen tasarlarsın.', 'The weights and the 60 s target time below are defaults: you design your own score.')}
def score(passed, crashes, seconds, target=60):
    base = 100 * passed / GATES
    if passed == GATES:
        base += max(0, target - seconds)      # ${c('süre ödülü', 'time bonus')}
    return max(0, base - 10 * crashes)

print(landing_ok(1.2, 0.5, 5), landing_ok(4.0, 0.5, 5))
print(score(10, 1, 52), score(6, 0, 40))`)

export const UNITS_S1_YENI: Unit[] = [
  {
    n: 1, pillars: ['parca', 'yazilim'], sims: [], parts: ['frame', 'lipo'], labHref: '/muhendislik/drone/lab?asama=mekanik',
    tr: {
      title: 'Drone türleri, kullanım alanları, güvenlik ve mevzuat',
      summary: 'Multirotor, sabit kanat ve VTOL farkı; kalkıştan önce güvenlik alışkanlıkları; SHGM kuralları ve kayıt konusunda genel çerçeve.',
      goals: ['Multirotor, sabit kanat ve VTOL türlerini görev ihtiyacına göre ayırt etmek', 'Kalkıştan önce uygulanacak bir güvenlik kontrol listesi hazırlamak', 'Olasılık ve şiddetle basit bir risk matrisi kurmak', 'Mevzuat sorusunda güncel kuralı SHGM\'den nasıl doğrulayacağını bilmek'],
      notes: `<p>Drone, pilotsuz hava aracı demektir; ama tek bir tür yoktur. Hangi türün seçileceği görevden çıkar: ne kadar süre havada kalacak, ne taşıyacak, nereden kalkıp nereye inecek.</p>
<h3>Türler ve kullanım alanları</h3>
<ul><li><b>Multirotor</b>: dört ya da daha çok pervane; askıda durur, dikey kalkar. Fotoğraf, denetim, FPV yarış ve bu dersin konusu. Verimi düşüktür, uçuş süresi kısadır.</li><li><b>Sabit kanat</b>: kanat kaldırma üretir; ilerlerken verimlidir, uzun menzillidir. Askıda duramaz, kalkış ve iniş için pist ya da fırlatma ister.</li><li><b>VTOL (hibrit)</b>: dikey kalkar, kanatla ilerler. İkisinin artısını ve karmaşıklığını birlikte taşır.</li><li><b>Tek rotorlu helikopter</b>: büyük rotor verimlidir ama mekanik olarak karmaşık ve bakımı pahalıdır.</li></ul>
<p>Kullanım alanları: haritalama ve fotogrametri, tarım, enerji hattı ve köprü denetimi, arama kurtarma, kargo, film çekimi ve FPV yarış. Aynı drone her işe uymaz: haritalama için uzun menzilli sabit kanat, bina içi denetim için küçük multirotor akla gelir.</p>
<h3>Güvenlik: kalkıştan önce</h3>
<ul><li><b>Pervane</b>: masada test ederken pervaneleri çıkar; yanlış bir komut motoru tam gazla döndürür. Çatlak pervaneyi değiştir.</li><li><b>LiPo batarya</b>: şişmiş, ezilmiş ya da hasarlı bataryayı kullanma; şarj edilirken başında ol, yanmaz bir yüzeyde şarj et.</li><li><b>Failsafe</b>: kumanda sinyali kesilirse drone ne yapacak? Kalkıştan önce ayarla ve dene.</li><li><b>Alan</b>: açık, insanlardan uzak, drone her zaman görüş hattında. Binaların, ağaçların ve elektrik hatlarının yakını risklidir.</li></ul>
<h3>Mevzuat: genel çerçeve</h3>
<p>Türkiye'de sivil insansız hava aracı kuralları SHGM (Sivil Havacılık Genel Müdürlüğü) tarafından belirlenir. SHGM İHA talimatı drone'ları sınıflara ayırır; sınıfların adları ve ölçütleri talimat değiştikçe değişebilir. Kayıt, izin, pilot şartı ve yaş gibi konular sınıfa ve uçuş türüne göre değişebilir ve zaman içinde güncellenir. <b>Güncel kuralı SHGM'den doğrula.</b> Bu derste kesin bir ağırlık, mesafe, yükseklik ya da yaş sayısı verilmez; böyle bir sayıyı eski bir kaynaktan ezberlemek yanlış karar vermeye yol açar.</p>
<details class="dr-deep"><summary>Derinleş</summary><p>Risk iki şeyin çarpımıdır: ne kadar olası ve ne kadar ağır. Küçük olasılıklı ama ağır sonuçlu bir olay (pervane kırılırken yakında insan olması), sık olan ama zararsız bir olaydan (çimde yumuşak iniş) önemli olabilir.</p>
<div class="eq">risk = olasılık × şiddet, &nbsp; her ikisi 1..5 (varsayılan ölçek)</div>
<p>Çarpışmanın şiddeti hareket enerjisiyle büyür ve hızla karesel artar. 0,65 kg'lık bir drone için (varsayılan örnek değerler):</p>
<div class="eq">E = ½ m v² &nbsp;→&nbsp; ½ · 0,65 · 20² = 130 J</div>
<p>Hız iki katına çıkınca enerji dört katına çıkar. Bu yüzden insanlardan uzak ve yavaş uçmak, risk matrisinde şiddeti doğrudan düşürür.</p></details>`,
      code: [checklistPy('tr')],
      lab: 'Önce koddaki listeye kendi bir maddeni ekle ve çalıştır. Sonra /muhendislik/drone/ucus sayfasında R ile sıfırla, W ile gazı yavaşça artır ve yaklaşık 2 m irtifada 5 saniye askıda kal; HUD\'daki İrtifa değerini oku. S ile yumuşakça in: alttaki "0 çarpma" yazısı değişmemeli. Son olarak bir kez bilerek hızla alçal ve "Sert iniş: sıfırlandı" iletisini gör; gerçek drone\'da bunun neye mal olacağını (pervane, motor, çevre) listele.',
      pitfalls: ['Pervaneleri takılı bırakıp masada test etmek: istemeden gelen bir gaz komutu yaralanma nedenidir.', 'Şişmiş ya da darbe almış LiPo bataryayı "hâlâ çalışıyor" diye kullanmak.', 'Failsafe\'i denemeden ilk uçuşa çıkmak: sinyal kesilince drone ne yapacağını bilmez.', 'Mevzuatı arkadaştan ya da eski bir yazıdan öğrenip SHGM\'den doğrulamamak: sınıf, kayıt ve izin kuralları değişebilir.'],
      se: `<p>Kontrol listesi, yazılım mühendisliğinde <b>kabul ölçütü</b> ve <b>yayın öncesi kontrol</b> ile aynı fikirdir.</p>
<ul><li>Güvenlik adımlarını kodla ya da dosyaya yaz (tek doğruluk kaynağı); bir madde "hayır" ise süreç dursun, kimse "bir kerelik" geçmesin.</li><li>Risk matrisi, hata önceliklendirmenin (severity × likelihood) aynısıdır: önce şiddeti yüksek ve olası olanı düzelt.</li></ul>`,
      quiz: [
        { q: 'Bu ünitedeki risk matrisinde olasılık 4, şiddet 5 ise sonuç nedir (eşikler varsayılan: 15 ve üstü DUR)?', options: ['Kabul, uç', 'Önlem al, sonra uç', 'DUR: skor 20, kalkış yok', 'Skor 9, uyarıyla uç'], answer: 2, why: 'Risk = 4 × 5 = 20; eşik 15 olduğundan kalkış yapılmaz.' },
        { q: 'Türkiye\'de sivil drone kuralları hangi kurum tarafından belirlenir ve yeni bir uçuştan önce ne yapılmalı?', options: ['Belediye; kural hiç değişmez', 'SHGM; güncel kuralı SHGM\'den doğrulamak', 'Üretici firma; kutudaki kılavuza bakmak', 'Kimse; kural yoktur'], answer: 1, why: 'Sivil hava aracı kurallarını SHGM belirler ve kurallar zamanla güncellenir; kesin bilgi için güncel kaynağa bakılır.' },
        { q: 'Neden masada motor testi yaparken pervaneler çıkarılır?', options: ['Pil daha uzun dayanır', 'Yanlış bir gaz komutu pervaneyi tam hızda döndürür ve yaralayabilir', 'Motor daha soğuk kalır', 'Pervane takılıyken motor dönmez'], answer: 1, why: 'Masada drone bağlı değilse, istemeden gelen komut dönen pervaneyi tehlikeli yapar; pervanesiz test güvenlidir.' },
        { q: '0,65 kg\'lık bir drone 20 m/s hızla çarparsa hareket enerjisi yaklaşık kaç joule\'dür (E = ½ m v²)?', options: ['6,5 J', '13 J', '65 J', '130 J'], answer: 3, why: 'E = 0,5 × 0,65 × 400 = 130 J. Hız ikiye katlanınca enerji dört katına çıkar.' },
      ],
    },
    en: {
      title: 'Drone types, uses, safety and regulation',
      summary: 'Multirotor, fixed wing and VTOL compared; safety habits before take-off; the general framework of SHGM rules and registration.',
      goals: ['Tell multirotor, fixed-wing and VTOL types apart by mission need', 'Prepare a safety checklist to apply before take-off', 'Build a simple risk matrix from likelihood and severity', 'Know how to verify the current rule with SHGM when a regulation question comes up'],
      notes: `<p>A drone is an unmanned aircraft, but there is no single type. The mission picks the type: how long it must stay up, what it carries, where it takes off and where it lands.</p>
<h3>Types and uses</h3>
<ul><li><b>Multirotor</b>: four or more propellers; it hovers and takes off vertically. Photography, inspection, FPV racing and the subject of this course. Efficiency is low and flight time is short.</li><li><b>Fixed wing</b>: the wing makes the lift; efficient in forward flight with long range. It cannot hover and needs a runway or a launcher.</li><li><b>VTOL (hybrid)</b>: takes off vertically and flies forward on the wing. It carries the benefits and the complexity of both.</li><li><b>Single-rotor helicopter</b>: a large rotor is efficient but mechanically complex and expensive to maintain.</li></ul>
<p>Uses: mapping and photogrammetry, agriculture, power line and bridge inspection, search and rescue, cargo, filming and FPV racing. One drone does not fit every job: a long-range fixed wing comes to mind for mapping, a small multirotor for indoor inspection.</p>
<h3>Safety: before take-off</h3>
<ul><li><b>Propellers</b>: remove them when testing on the bench; a wrong command spins the motor at full throttle. Replace a cracked propeller.</li><li><b>LiPo battery</b>: do not use a swollen, crushed or damaged battery; stay with it while charging and charge on a non-flammable surface.</li><li><b>Failsafe</b>: what will the drone do if the radio signal is lost? Set it and test it before flying.</li><li><b>Site</b>: open, away from people, the drone always in line of sight. The area around buildings, trees and power lines is risky.</li></ul>
<h3>Regulation: the general framework</h3>
<p>In Turkey the rules for civil unmanned aircraft are set by SHGM (the Directorate General of Civil Aviation). The SHGM UAV instruction divides drones into classes; the class names and criteria can change when the instruction changes. Registration, permits, pilot requirements and age rules can differ by class and type of flight, and they are updated over time. <b>Check the current rule with SHGM.</b> This course gives no exact weight, distance, height or age number; memorising such a number from an old source leads to a wrong decision.</p>
<details class="dr-deep"><summary>Go deeper</summary><p>Risk is the product of two things: how likely and how severe. A rare but severe event (a person nearby when a propeller breaks) can matter more than a frequent but harmless one (a soft landing on grass).</p>
<div class="eq">risk = likelihood × severity, &nbsp; both 1..5 (default scale)</div>
<p>The severity of an impact grows with kinetic energy, and that grows with the square of speed. For a 0.65 kg drone (default example values):</p>
<div class="eq">E = ½ m v² &nbsp;→&nbsp; ½ · 0.65 · 20² = 130 J</div>
<p>Double the speed and the energy is four times larger. That is why flying slowly and away from people lowers severity directly in the risk matrix.</p></details>`,
      code: [checklistPy('en')],
      lab: 'First add one item of your own to the list in the code and run it. Then on the /muhendislik/drone/ucus page reset with R, raise throttle slowly with W and hover for 5 seconds at about 2 m altitude; read the Alt value on the HUD. Come down gently with S: the "0 crashes" text at the bottom must not change. Finally descend fast on purpose once and see the "Crash landing: reset" message; list what that would cost on a real drone (propeller, motor, surroundings).',
      pitfalls: ['Leaving propellers on and testing on the bench: an accidental throttle command is a cause of injury.', 'Using a swollen or knocked LiPo because it still works.', 'Going on a first flight without testing failsafe: when the signal drops the drone does not know what to do.', 'Learning the regulation from a friend or an old post and not checking SHGM: class, registration and permit rules can change.'],
      se: `<p>A checklist is the same idea as <b>acceptance criteria</b> and a <b>pre-release check</b> in software engineering.</p>
<ul><li>Write the safety steps in code or a file (one source of truth); if an item is "no" the process stops and nobody skips it "just this once".</li><li>A risk matrix is the same as bug triage (severity × likelihood): fix the severe and likely ones first.</li></ul>`,
      quiz: [
        { q: 'In this unit\'s risk matrix, likelihood is 4 and severity is 5 (default thresholds: 15 and above is STOP). What is the result?', options: ['Accept, fly', 'Mitigate, then fly', 'STOP: score 20, no take-off', 'Score 9, fly with a warning'], answer: 2, why: 'Risk = 4 × 5 = 20; the threshold is 15, so there is no take-off.' },
        { q: 'Which body sets the civil drone rules in Turkey, and what should you do before a new flight?', options: ['The municipality; the rules never change', 'SHGM; check the current rule with SHGM', 'The manufacturer; read the manual in the box', 'Nobody; there are no rules'], answer: 1, why: 'SHGM sets the rules for civil aircraft and they are updated over time; for certain information check the current source.' },
        { q: 'Why are propellers removed when you test motors on the bench?', options: ['The battery lasts longer', 'A wrong throttle command spins the propeller at full speed and can injure you', 'The motor stays cooler', 'The motor does not spin with propellers on'], answer: 1, why: 'On the bench the drone is not restrained; an accidental command makes a spinning propeller dangerous, and testing without propellers is safe.' },
        { q: 'A 0.65 kg drone hits something at 20 m/s. About how many joules is its kinetic energy (E = ½ m v²)?', options: ['6.5 J', '13 J', '65 J', '130 J'], answer: 3, why: 'E = 0.5 × 0.65 × 400 = 130 J. Double the speed and the energy is four times larger.' },
      ],
    },
  },
  {
    n: 3, pillars: ['sim', 'yazilim'], sims: [], parts: ['rc', 'fc'], labHref: '/muhendislik/drone/lab?asama=ucus',
    tr: {
      title: 'Kumanda ve modlar: Angle, Horizon, Acro; ilk hover ve çember',
      summary: 'Mode 2 kumanda düzeni, çubuktan eksene eşleme ve Angle ile Acro farkı; simülatörde ilk askıda kalış ve çember.',
      goals: ['Mode 2 kumandada hangi çubuğun hangi ekseni sürdüğünü söylemek', 'Angle ve Acro modunda çubuğun ne anlama geldiğini ayırt etmek', 'Horizon modunun Angle ile Acro arasındaki yerini açıklamak', 'Simülatörde askıda kalıp bir çember uçmak'],
      notes: `<p>Kumanda iki çubuktan ve birkaç anahtardan oluşur. Çubuklar dört komut verir: gaz, yuvarlanma (roll), yunuslama (pitch) ve sapma (yaw). Dört motorun bunlardan nasıl çıktığını 2. ünitede gördün; burada çubuğun ne istediğine bakıyoruz.</p>
<h3>Mode 2 düzeni</h3>
<ul><li><b>Sol çubuk</b>: yukarı-aşağı gaz, sağa-sola sapma (burun yönü).</li><li><b>Sağ çubuk</b>: ileri-geri yunuslama, sağa-sola yuvarlanma.</li><li><b>Gaz çubuğu yaydan geri dönmez</b> (tutulur); diğerleri bırakınca ortaya döner.</li><li><b>Klavyede</b> (simülatör): W/S gaz, A/D sapma, yön okları yunuslama ve yuvarlanma; M mod, C kamera, R ya da Space sıfırla, X gazı keser.</li></ul>
<h3>Modlar: çubuk ne anlama gelir?</h3>
<ul><li><b>Angle</b>: çubuk bir <i>eğim açısıdır</i>. Bırakınca drone düzelir. Simülatörde azami eğim 40°, Angle'da sapma hızı 120 °/s. Gaz çubuğunun ortası irtifayı sabit tutar; yukarısı tırmandırır, aşağısı indirir.</li><li><b>Acro</b>: çubuk bir <i>dönüş hızıdır</i>. Bırakınca drone dönmeyi bırakır ama düzelmez; yatık kalır. Simülatörde tam çubukta 650 °/s (sapma 450 °/s). Takla ve freestyle bununla yapılır.</li><li><b>Horizon</b>: Betaflight'te çubuk ortada Angle gibi düzelir, çubuk uçlarında Acro gibi dönmeye izin verir. Bu simülatörde yalnız Angle ve Acro vardır, Horizon yoktur.</li></ul>
<p>Gamepad kullanıyorsan sol çubuk gaz ve sapma, sağ çubuk yunuslama ve yuvarlanma sürer; A düğmesi mod, Y kamera, Start ya da Back sıfırlar. USB radyo kumanda için "AETR" eşlemesini seç.</p>
<h3>İlk hover ve çember</h3>
<p>Gaz yerdeyken motorlar durur. W'ya basılı tutunca gaz kademeli artar; Angle modunda gazın ortasına yaklaşınca drone yükselmeye başlar. Çubuğu ortada bırakırsan irtifa sabit kalır. Çember için ileri yunuslamayı hafif tut ve aynı anda sapmayı (A ya da D) ver: drone eğrisel bir yol çizer.</p>
<details class="dr-deep"><summary>Derinleş</summary><p>Çubuk eğrisi doğrusal olsaydı, merkezde küçük bir hareket ani tepki verirdi. Simülatör merkezi yumuşatan bir expo eğrisi kullanır (expo = 0,45):</p>
<div class="eq">çıkış = (1 − e) · x + e · x³</div>
<p>x yarı çubuk olan 0,5'te çıkış 0,331 olur; Acro'da bu 650 °/s tavanın yaklaşık 215 °/s'sine denk gelir. Tam çubukta (x = 1) çıkış 1'dir, yani 650 °/s. Merkezde hassas, uçlarda tam güç: yeni başlayan için ince ayar kolaydır.</p></details>`,
      code: [modesPy('tr')],
      lab: '/muhendislik/drone/ucus sayfasını aç, Angle modunda başla. W ile gazı artır, yaklaşık 2 m irtifada bırak ve 10 saniye askıda kal; HUD İrtifa değeri 0,5 m\'den fazla oynamasın. Sonra hafif ileri yunuslama (yukarı ok) ile A ya da D\'yi birlikte vererek yaklaşık bir çember uç; son kapı pada yakın olduğu için kapı çerçevesine çarpma. M ile Acro\'ya geç ve aynı hover\'ı dene: neden daha zor olduğunu bir cümleyle yaz.',
      pitfalls: ['Gaz çubuğunun tutulduğunu (yaylı olmadığını) unutmak: W\'yu bırakınca gaz sıfırlanmaz, drone yükselmeye devam eder.', 'Acro\'da çubuğu bırakınca drone düzelir sanmak: yatık kalır, düzeltmek senin işindir.', 'Yunuslamada ileriyi burun yukarı sanmak: ileri çubuk burun aşağı yatırır.', 'Çemberi kapı parkurunun üstünde açmak: bir kapı çerçevesine değmek tüm turu sıfırlar.'],
      se: `<p>Kumanda eşlemesi bir <b>girdi katmanıdır</b>: ham tuş ya da eksen değerini yazılımın anladığı komuta çevirir.</p>
<ul><li>Dönüşümü (ölü bölge, expo, ölçek) saf fonksiyon olarak yaz; klavye ve gamepad aynı fonksiyondan geçsin, test tek yerde yapılsın.</li><li>Eşleme tablosunu (hangi eksen hangi komut) koddan ayır: Mode 1 ve Mode 2 yalnız bir tablo farkıdır.</li></ul>`,
      quiz: [
        { q: 'Mode 2 kumandada sol çubuk hangi iki komutu sürer?', options: ['Yunuslama ve yuvarlanma', 'Gaz ve sapma', 'Gaz ve yunuslama', 'Sapma ve yuvarlanma'], answer: 1, why: 'Mode 2: sol çubuk gaz (yukarı-aşağı) ve sapma (sağ-sol), sağ çubuk yunuslama ve yuvarlanma.' },
        { q: 'Angle modunda sağ çubuğu bıraktığında ne olur?', options: ['Drone yatık kalır', 'Drone düzelir', 'Gaz sıfırlanır', 'Drone sapma yapar'], answer: 1, why: 'Angle modunda çubuk bir eğim açısıdır; bırakınca hedef 0°, yani düz olur ve drone kendini düzeltir.' },
        { q: 'Simülatörde Acro modunda x = 0,5 yarı çubuk, expo 0,45 ve 650 °/s tavanla dönüş hızı yaklaşık kaçtır?', options: ['650 °/s', '325 °/s', '40 °/s', '215 °/s'], answer: 3, why: 'çıkış = 0,55 × 0,5 + 0,45 × 0,125 = 0,331; × 650 ≈ 215 °/s.' },
        { q: 'Betaflight\'teki Horizon modu için hangisi doğrudur?', options: ['Yalnız Angle gibi, takla yok', 'Yalnız Acro gibi, hiç düzeltmez', 'Çubuk ortada Angle gibi düzelir, uçlarda Acro gibi döner', 'Yalnız GPS ile çalışır'], answer: 2, why: 'Horizon, merkezde kendini düzelten, çubuk uçlarında dönmeye izin veren bir karışımdır. Bu simülatörde yoktur.' },
      ],
    },
    en: {
      title: 'The radio and modes: Angle, Horizon, Acro; first hover and circle',
      summary: 'Mode 2 stick layout, mapping sticks to axes and the Angle vs Acro difference; the first hover and a circle in the simulator.',
      goals: ['Say which stick drives which axis on a Mode 2 radio', 'Tell what the stick means in Angle and in Acro mode', 'Explain where Horizon sits between Angle and Acro', 'Hover in the simulator and fly a circle'],
      notes: `<p>A radio has two sticks and a few switches. The sticks give four commands: throttle, roll, pitch and yaw. You saw in unit 2 how four motors produce them; here we look at what a stick asks for.</p>
<h3>Mode 2 layout</h3>
<ul><li><b>Left stick</b>: up and down is throttle, left and right is yaw (nose direction).</li><li><b>Right stick</b>: forward and back is pitch, left and right is roll.</li><li><b>The throttle stick does not spring back</b> (it stays where you leave it); the others return to centre.</li><li><b>On the keyboard</b> (simulator): W/S throttle, A/D yaw, arrow keys pitch and roll; M mode, C camera, R or Space reset, X cuts throttle.</li></ul>
<h3>Modes: what does the stick mean?</h3>
<ul><li><b>Angle</b>: the stick is a <i>tilt angle</i>. Let go and the drone levels out. In the simulator the maximum tilt is 40° and the Angle yaw rate is 120 deg/s. The middle of the throttle stick holds altitude; above it climbs, below it descends.</li><li><b>Acro</b>: the stick is a <i>rotation rate</i>. Let go and the drone stops rotating but does not level; it stays tilted. In the simulator full stick is 650 deg/s (yaw 450 deg/s). Flips and freestyle are done this way.</li><li><b>Horizon</b>: in Betaflight it levels like Angle with the stick near centre and allows rotation like Acro at the stick ends. This simulator has only Angle and Acro, no Horizon.</li></ul>
<p>With a gamepad the left stick drives throttle and yaw, the right stick pitch and roll; button A is mode, Y camera, Start or Back reset. For a USB radio pick the "AETR" mapping.</p>
<h3>First hover and circle</h3>
<p>With throttle on the ground the motors stay off. Hold W and throttle rises gradually; in Angle mode the drone starts to climb as you near the middle of the throttle. Leave the stick in the middle and altitude stays constant. For a circle keep a light forward pitch and add yaw (A or D) at the same time: the drone traces a curved path.</p>
<details class="dr-deep"><summary>Go deeper</summary><p>With a linear stick curve a small move near centre would give an abrupt reaction. The simulator uses an expo curve that softens the centre (expo = 0.45):</p>
<div class="eq">output = (1 − e) · x + e · x³</div>
<p>At half stick x = 0.5 the output is 0.331; in Acro that is about 215 deg/s of the 650 deg/s ceiling. At full stick (x = 1) the output is 1, that is 650 deg/s. Gentle at centre, full power at the ends: fine control is easy for a beginner.</p></details>`,
      code: [modesPy('en')],
      lab: 'Open the /muhendislik/drone/ucus page and start in Angle mode. Raise throttle with W, release at about 2 m altitude and hover for 10 seconds; the Alt value on the HUD must not wander more than 0.5 m. Then fly roughly a circle with light forward pitch (up arrow) and A or D together; the last gate is close to the pad, so do not hit the gate frame. Switch to Acro with M and try the same hover: write one sentence on why it is harder.',
      pitfalls: ['Forgetting that the throttle stick stays put (it is not spring loaded): releasing W does not zero the throttle and the drone keeps climbing.', 'Thinking the drone levels itself in Acro: it stays tilted and fixing it is your job.', 'Mixing up forward pitch with nose up: forward stick tips the nose down.', 'Flying the circle over the gate course: touching one gate frame resets the whole run.'],
      se: `<p>Radio mapping is an <b>input layer</b>: it turns a raw key or axis value into a command the software understands.</p>
<ul><li>Write the transform (dead zone, expo, scale) as a pure function; keyboard and gamepad pass through the same function, so the test lives in one place.</li><li>Keep the mapping table (which axis is which command) out of the code: Mode 1 versus Mode 2 is only a table difference.</li></ul>`,
      quiz: [
        { q: 'On a Mode 2 radio, which two commands does the left stick drive?', options: ['Pitch and roll', 'Throttle and yaw', 'Throttle and pitch', 'Yaw and roll'], answer: 1, why: 'Mode 2: the left stick is throttle (up and down) and yaw (left and right), the right stick is pitch and roll.' },
        { q: 'In Angle mode, what happens when you release the right stick?', options: ['The drone stays tilted', 'The drone levels out', 'Throttle drops to zero', 'The drone yaws'], answer: 1, why: 'In Angle mode the stick is a tilt angle; released, the target is 0 degrees, level, and the drone corrects itself.' },
        { q: 'In the simulator in Acro, half stick x = 0.5, expo 0.45 and a 650 deg/s ceiling give about what rotation rate?', options: ['650 deg/s', '325 deg/s', '40 deg/s', '215 deg/s'], answer: 3, why: 'output = 0.55 × 0.5 + 0.45 × 0.125 = 0.331; × 650 ≈ 215 deg/s.' },
        { q: 'Which statement about Horizon mode in Betaflight is correct?', options: ['Like Angle only, no flips', 'Like Acro only, never levels', 'It levels like Angle near centre and rotates like Acro at the stick ends', 'It works only with GPS'], answer: 2, why: 'Horizon is a blend that self-levels near centre and allows rotation at the stick ends. It is not in this simulator.' },
      ],
    },
  },
  {
    n: 4, pillars: ['sim', 'yazilim'], sims: [], parts: ['fc'], labHref: '/muhendislik/drone/lab?asama=ucus',
    tr: {
      title: 'Uçuş eğitimi parkuru: kapılardan geçme ve iniş pisti',
      summary: 'On kapılı parkurun gerçek kuralları: geçiş, çarpma, süre; yumuşak iniş ölçütü ve kendi puanlama formülünü yazmak.',
      goals: ['Bir kapıdan geçişin ve kapı çarpmasının simülatörde nasıl sayıldığını açıklamak', 'Çarpma ve sıfırlama koşullarını (kapı, yer, alan dışı) saymak', 'Yumuşak iniş ölçütünü sayılarla söylemek', 'Süre, kapı ve çarpma sayısından kendi puanlama formülünü yazmak'],
      notes: `<p>Parkur on kare kapıdan oluşur ve başlangıç pistinden (pad) çıkıp yaklaşık 130 m'lik bir halka çizer. Amaç kapıları sırayla geçmek ve süreyi düşürmektir. <b>Simülatörde puan yoktur</b>: ölçütler süre, geçilen kapı sayısı ve çarpma sayısıdır. Puanlamayı sen tasarlarsın (kod bloğu).</p>
<h3>Kapı kuralları</h3>
<ul><li><b>Boyut</b>: kare açıklığın yarı genişliği 1,0 m (2 m × 2 m), çerçeve kalınlığı 0,12 m. Drone yarıçapı 0,12 m payla hesaplanır: merkezden yaklaşık 0,88 m içinden geçen sayılır.</li><li><b>Sıra</b>: yalnız sıradaki kapıdan <i>ileri yönde</i> geçiş sayılır. Ters yönden geçiş ya da başka bir kapıdan geçiş sayılmaz.</li><li><b>Çarpma</b>: herhangi bir kapının çerçevesine değmek, sıradaki olmasa bile, çarpmadır; tur sıfırlanır.</li><li><b>Süre</b>: ilk kalkıştan (irtifa 5 cm'yi geçince) başlar, yumuşak inişte durmaz, son kapıda biter. "En iyi" süre oturum boyunca saklanır.</li></ul>
<h3>Çarpma ve sıfırlama</h3>
<ul><li><b>Kapıya çarpmak</b>: "Kapıya çarptın: sıfırlandı".</li><li><b>Sert iniş</b>: yere temas anında dikey hız 3,5 m/s'den, yatay hız 6 m/s'den büyükse ya da eğim 1,0 rad'dan (yaklaşık 57°) fazlaysa.</li><li><b>Alan dışı</b>: başlangıçtan 150 m'den uzağa ya da 100 m'den yükseğe çıkmak.</li></ul>
<p>Her çarpmada drone pada döner, parkur ve süre sıfırlanır, çarpma sayacı artar. Yumuşak iniş çarpma değildir: drone tekrar kalkabilir.</p>
<h3>İniş pisti</h3>
<p>Pad, başlangıçta sahnede görünen sarı halkalı, ArUco işaretli bir görsel hedeftir. Simülatör pad'e inişi ayrıca puanlamaz ya da algılamaz; yumuşak iniş ölçütü her yerde aynıdır. Pad'e gerçekten inip inmediğini sen değerlendirirsin.</p>
<details class="dr-deep"><summary>Derinleş</summary><p>Yumuşak iniş sınırı olan 3,5 m/s, serbest düşmeyle yaklaşık hangi yükseklikten düşmeye denk gelir?</p>
<div class="eq">h = v² / (2 g) = 3,5² / (2 · 9,81) ≈ 0,62 m</div>
<p>Yani çıtayı yarım metreden bırakılan bir drone'un hızı bile aşabilir; yavaş inmek zorunludur. Viraj için de bir sınır vardır: Angle'da azami eğim 40° ise yatay ivme en çok yaklaşık g · tan 40° ≈ 8,2 m/s² olur (sürtünme yok sayılarak).</p>
<div class="eq">r = v² / a &nbsp;→&nbsp; 10² / 8,2 ≈ 12 m (v = 10 m/s varsayılan örnek)</div>
<p>10 m/s hızla dönmek en az yaklaşık 12 m yarıçap ister; dar virajı hızlı almak için önce yavaşlamalısın.</p></details>`,
      code: [scorePy('tr')],
      lab: '/muhendislik/drone/ucus sayfasında kapı parkurunu bitir: 10/10 kapı ve en çok 3 çarpma hedefle (varsayılan hedef). HUD\'daki Süre, alttaki çarpma sayısı ve "en iyi" değerini yaz. Bu üç değeri koddaki score() fonksiyonuna ver ve puanını hesapla. Sonra pad\'e dön ve Angle modunda yavaşça alçalarak sert iniş olmadan in; HUD\'daki Hız değerinin iniş anında düşük olduğunu doğrula.',
      pitfalls: ['Kapıyı ters yönden geçmek: sayılmaz, hatta yön yanlışsa çerçeveye çarpma riski artar.', 'Sıradaki kapıyı atlayıp sonrakine gitmek: kapı sırayla sayılır; atlanan kapı geri dönmeden ilerleme sağlamaz.', 'Alçalmaya hızlı başlamak: yere 3,5 m/s\'nin üstünde çarpmak turu sıfırlar.', 'Simülatörde puan olduğunu varsaymak: puan yoktur, ölçütler süre, kapı ve çarpmadır.'],
      se: `<p>Parkurun kuralları bir <b>değerlendirici</b> (grader) gibidir: girdi bir uçuş kaydı, çıktı bir sonuçtur.</p>
<ul><li>Puanlama formülünü uçuş kodundan ayır: aynı kayıtla farklı formülleri deneyebilir ve her birini birim testiyle doğrulayabilirsin.</li><li>Eşikleri (3,5 m/s, 6 m/s, 1,0 rad) adlandırılmış sabitler yap; sihirli sayı yerine anlamlı ad testlerde ve incelemede işe yarar.</li></ul>`,
      quiz: [
        { q: 'Hangisi simülatörde çarpma sayılır ve turu sıfırlar?', options: ['Sıradaki kapıdan ileri geçmek', 'Sıradaki olmayan bir kapının çerçevesine değmek', 'Yumuşak inip tekrar kalkmak', 'Süreyi uzatmak'], answer: 1, why: 'Herhangi bir kapının çerçevesine değmek, sıradaki olmasa bile, çarpmadır ve tur sıfırlanır.' },
        { q: 'Parkur süresi ne zaman başlar?', options: ['R tuşuna basınca', 'Sayfa açılınca', 'İlk kalkıştan sonra, irtifa 5 cm\'yi geçince', 'İlk kapıdan geçince'], answer: 2, why: 'Süre ilk kalkışla (irtifa 5 cm üstü) başlar, yumuşak inişte durmaz ve son kapıda biter.' },
        { q: 'Yumuşak iniş ölçütü hangisi (sert iniş sınırının altında kalmak)?', options: ['Dikey hız en çok 3,5 m/s, yatay hız en çok 6 m/s, eğim en çok 1,0 rad', 'Dikey hız en çok 10 m/s', 'Yalnız pad\'in üstüne inmek', 'Gaz sıfırken inmek'], answer: 0, why: 'Dikey hız 3,5 m/s\'yi, yatay hız 6 m/s\'yi ya da eğim 1,0 rad\'ı aşarsa sert iniş sayılır. Pad\'e iniş ayrıca sayılmaz.' },
        { q: 'Koddaki varsayılan formülle 10 kapı, 1 çarpma ve 52 s için score() kaç verir (hedef süre 60 s)?', options: ['100', '90', '108', '98'], answer: 3, why: 'base = 100 + (60 − 52) = 108; çarpma cezası 10 olduğundan 108 − 10 = 98.' },
      ],
    },
    en: {
      title: 'Flight training course: flying through gates and the landing pad',
      summary: 'The real rules of the ten-gate course: passing, crashing, time; the soft-landing criterion and writing your own scoring formula.',
      goals: ['Explain how passing a gate and hitting a gate frame are counted in the simulator', 'List the crash and reset conditions (gate, ground, out of bounds)', 'State the soft-landing criterion with numbers', 'Write your own scoring formula from time, gates and crashes'],
      notes: `<p>The course has ten square gates and makes a loop of about 130 m starting from the start pad. The goal is to pass the gates in order and bring the time down. <b>The simulator has no points</b>: the measures are time, the number of gates passed and the number of crashes. You design the scoring yourself (the code block).</p>
<h3>Gate rules</h3>
<ul><li><b>Size</b>: the square opening has a half width of 1.0 m (2 m × 2 m) and the frame is 0.12 m thick. The drone radius of 0.12 m is allowed for: passing within about 0.88 m of the centre counts.</li><li><b>Order</b>: only a pass through the next gate in the <i>forward direction</i> counts. A pass from behind or through another gate does not count.</li><li><b>Crash</b>: touching the frame of any gate, even one that is not next, is a crash; the run resets.</li><li><b>Time</b>: it starts at the first take-off (when altitude passes 5 cm), does not stop on a soft landing and ends at the last gate. The "best" time is kept for the session.</li></ul>
<h3>Crash and reset</h3>
<ul><li><b>Hitting a gate</b>: "Hit a gate: reset".</li><li><b>Hard landing</b>: at ground contact the sink rate is above 3.5 m/s, the horizontal speed above 6 m/s, or the tilt above 1.0 rad (about 57°).</li><li><b>Out of bounds</b>: going farther than 150 m from the start or higher than 100 m.</li></ul>
<p>On every crash the drone returns to the pad, the course and time reset and the crash counter goes up. A soft landing is not a crash: the drone can take off again.</p>
<h3>The landing pad</h3>
<p>The pad is a visual target in the scene at the start, with a yellow ring and an ArUco marker. The simulator neither scores nor detects a landing on the pad; the soft-landing criterion is the same everywhere. You judge whether you really landed on the pad.</p>
<details class="dr-deep"><summary>Go deeper</summary><p>The soft-landing limit of 3.5 m/s corresponds to a free fall from roughly what height?</p>
<div class="eq">h = v² / (2 g) = 3.5² / (2 · 9.81) ≈ 0.62 m</div>
<p>So even a drone dropped from half a metre can exceed the bar; landing slowly is a must. Turns have a limit too: if the maximum tilt in Angle is 40°, the horizontal acceleration is at most about g · tan 40° ≈ 8.2 m/s² (ignoring drag).</p>
<div class="eq">r = v² / a &nbsp;→&nbsp; 10² / 8.2 ≈ 12 m (v = 10 m/s default example)</div>
<p>Turning at 10 m/s needs at least about a 12 m radius; to take a tight corner you must slow down first.</p></details>`,
      code: [scorePy('en')],
      lab: 'On the /muhendislik/drone/ucus page finish the gate course: aim for 10/10 gates and at most 3 crashes (a default target). Write down the Time on the HUD, the crash count at the bottom and the "best" value. Give these three values to the score() function in the code and compute your score. Then return to the pad and descend slowly in Angle mode to land without a hard landing; check that the Speed value on the HUD is low at touchdown.',
      pitfalls: ['Passing a gate from behind: it does not count, and flying the wrong direction raises the risk of hitting the frame.', 'Skipping the next gate and going on to the one after: gates count in order; a skipped gate gives no progress until you go back.', 'Starting the descent fast: hitting the ground above 3.5 m/s resets the run.', 'Assuming the simulator has points: it does not; the measures are time, gates and crashes.'],
      se: `<p>The course rules work like a <b>grader</b>: the input is a flight log, the output is a result.</p>
<ul><li>Keep the scoring formula apart from the flight code: with the same log you can try different formulas and check each with a unit test.</li><li>Make the thresholds (3.5 m/s, 6 m/s, 1.0 rad) named constants; a meaningful name instead of a magic number pays off in tests and in review.</li></ul>`,
      quiz: [
        { q: 'Which of these counts as a crash in the simulator and resets the run?', options: ['Passing the next gate forward', 'Touching the frame of a gate that is not the next one', 'Landing softly and taking off again', 'Taking a long time'], answer: 1, why: 'Touching the frame of any gate, even one that is not next, is a crash and the run resets.' },
        { q: 'When does the course time start?', options: ['When you press R', 'When the page opens', 'After the first take-off, when altitude passes 5 cm', 'When you pass the first gate'], answer: 2, why: 'The time starts at the first take-off (altitude above 5 cm), does not stop on a soft landing and ends at the last gate.' },
        { q: 'Which is the soft-landing criterion (staying below the hard-landing limit)?', options: ['Sink rate at most 3.5 m/s, horizontal speed at most 6 m/s, tilt at most 1.0 rad', 'Sink rate at most 10 m/s', 'Only landing on top of the pad', 'Landing with zero throttle'], answer: 0, why: 'A sink rate above 3.5 m/s, a horizontal speed above 6 m/s or a tilt above 1.0 rad is a hard landing. Landing on the pad is not counted separately.' },
        { q: 'With the default formula in the code, what does score() give for 10 gates, 1 crash and 52 s (target time 60 s)?', options: ['100', '90', '108', '98'], answer: 3, why: 'base = 100 + (60 − 52) = 108; the crash penalty is 10, so 108 − 10 = 98.' },
      ],
    },
  },
]
