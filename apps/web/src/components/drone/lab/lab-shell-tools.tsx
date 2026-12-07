'use client'
// Seyrüsefer, Görüş, Whoop ve TEKNOFEST sayfalarının Lab kabuğu tanımları (görev adımları, otomatik işaretleme, Gelişmiş seçicileri).
// Araç bileşenleri değişmez; kabuk onları sarar. Adımlar panel içindeki etkileşimden ya da DOM durumundan işaretlenir.
import { COMPETITIONS, type CompId } from '@/lib/drone/teknofest/catalog'
import { NavFusion } from '../nav-fusion'
import { NavKalman } from '../nav-kalman'
import { NavLink } from '../nav-link'
import { NavMission } from '../nav-mission'
import { TeknofestHub } from '../teknofest-hub'
import { VisionCam } from '../vision-cam'
import { VisionDetect } from '../vision-detect'
import { VisionLidar } from '../vision-lidar'
import { VisionSlam } from '../vision-slam'
import { WhoopScene } from '../whoop-scene'
import { LabShell, ctlText, isBtn, isRange, textOf, tid, type Bi, type ShellSection, type ShellStep } from './lab-shell'

type Lang = 'tr' | 'en'
const bi = (tr: string, en: string): Bi => ({ tr, en })
const step = (id: string, tr: string, en: string, hint: [string, string], rest: Partial<ShellStep> = {}): ShellStep => ({ id, title: bi(tr, en), hint: bi(hint[0], hint[1]), ...rest })
const val = (root: HTMLElement, sel: string) => Number((root.querySelector(sel) as HTMLInputElement | null)?.value ?? NaN)
const P = (tr: string, en: string, lang: Lang) => <p>{lang === 'en' ? en : tr}</p>
const isCheck = (e: Element) => e instanceof HTMLInputElement && e.type === 'checkbox'
/** Lidar/kamera haritasında hangi tıklama kipinin seçili olduğu. */
const pressedMode = (re: RegExp) => re.test(document.querySelector('.vs-ctl button[aria-pressed="true"]')?.textContent ?? '')

export function NavShell({ lang, asama, gorev }: { lang: Lang; asama?: string | null; gorev?: string | null }) {
  const t = (tr: string, en: string) => (lang === 'en' ? en : tr)
  const sections: ShellSection[] = [
    {
      id: 'kalman', title: bi('Kalman süzgeci', 'Kalman filter'), short: bi('Kalman', 'Kalman'),
      intro: bi('Gürültülü barometreyi süz: modele mi, ölçüme mi güvenmeli?', 'Filter a noisy barometer: trust the model or the measurement?'),
      advanced: ["label:has(input[min='0.2'][max='2.5'])"],
      learn: P('Barometre yüksekliği ±1 m oynatır. Süzgeç iki bilgiyi karıştırır: "yükseklik hemen hemen aynı kalır" modeli ve gürültülü ölçüm. Q (modele güvensizlik) ve R (ölçüme güvensizlik) hangisine ne kadar güveneceğini belirler.', 'The barometer jitters the altitude by ±1 m. The filter blends the model "altitude stays about the same" with the noisy measurement. Q (distrust of the model) and R (distrust of the measurement) decide how much each counts.', lang),
      steps: [
        step('r', 'R kaydırıcısını oynat', 'Move the R slider', ['R büyüdükçe ölçüme güven azalır; süzgeç çizgisi pürüzsüzleşir.', 'A larger R trusts the measurement less; the filter line gets smoother.'], { touch: tid('nv-r') }),
        step('q', 'Q kaydırıcısını oynat', 'Move the Q slider', ['Q büyüdükçe modele güven azalır; süzgeç ölçümü izler.', 'A larger Q trusts the model less; the filter follows the measurement.'], { touch: tid('nv-q') }),
        step('qhi', 'Q\'yu çok büyüt: süzgeç ölçümü olduğu gibi izler', 'Push Q high: the filter just follows the measurement', ['Q kaydırıcısını sağa çek (0\'ın üstüne).', 'Drag Q to the right (above 0).'], { probe: (r) => val(r, '[data-testid=nv-q]') >= 0.3 }),
        step('qlo', 'Q\'yu çok küçült: pürüzsüz ama gecikir', 'Push Q low: smooth but lagging', ['Q kaydırıcısını sola çek (-3\'ün altına), basamakta gecikmeyi izle.', 'Drag Q to the left (below -3) and watch the lag on the step.'], { probe: (r) => val(r, '[data-testid=nv-q]') <= -3 }),
      ],
      children: <NavKalman lang={lang} />,
    },
    {
      id: 'fuzyon', title: bi('GPS + IMU füzyonu', 'GPS + IMU fusion'), short: bi('Füzyon', 'Fusion'),
      intro: bi('GPS yavaş ama kaymaz, IMU hızlı ama kayar: ikisini birleştir.', 'GPS is slow but steady, the IMU is fast but drifts: combine them.'),
      advanced: ['label:has(select)', "label:has(input[min='0.3'][max='5'])"],
      learn: P('GPS yavaş (5-10 Hz) ve gürültülü ama kaymaz. IMU hızlı (100 Hz) ve pürüzsüz ama kayar. İkisi birleşince tek başlarına olandan çok daha iyi konum çıkar.', 'GPS is slow (5-10 Hz) and noisy but does not drift. The IMU is fast (100 Hz) and smooth but drifts. Combined they beat either alone.', lang),
      steps: [
        step('outage', 'GPS kesintisini aç', 'Switch the GPS outage on', ['"GPS kesintisi" düğmesine bas: IMU tek başına nereye sürüklenir?', 'Press the GPS outage button: where does the IMU alone drift?'], { touch: tid('nv-outage') }),
        step('bias', 'IMU sapmasını artır', 'Raise the IMU bias', ['IMU sapması kaydırıcısını sağa çek.', 'Drag the IMU bias slider to the right.'], { touch: (e) => isRange(e) && ctlText(/IMU/)(e) }),
        step('est', 'Süzgeç sapmayı kestirsin', 'Let the filter estimate the bias', ['"Süzgeç IMU sapmasını kestirsin" kutusunu işaretle, hatayı karşılaştır.', 'Tick "Filter estimates IMU bias" and compare the error.'], { touch: isCheck }),
        step('noise', 'Yeni gürültü üret', 'Generate new noise', ['"Yeni gürültü" ile aynı düzeni başka bir tohumla dene.', 'Use "New noise" to test the same setup with another seed.'], { touch: isBtn(/Yeni gürültü|New noise/) }),
      ],
      children: <NavFusion lang={lang} />,
    },
    {
      id: 'gorev', title: bi('Ara nokta görevi ve RTL', 'Waypoint mission and RTL'), short: bi('Görev', 'Mission'),
      intro: bi('Noktaları koy, görevi başlat, bağlantıyı kes: otopilot eve dönsün.', 'Place waypoints, start, cut the link: the autopilot flies home.'),
      advanced: ['.nv-ctl label:nth-of-type(n+3)'],
      learn: P('Pil düşünce, bağlantı kopunca ya da drone geofence dışına çıkınca otopilot görevi bırakıp eve döner (RTL) ve iner.', 'When the battery runs low, the link drops or the drone leaves the geofence, the autopilot abandons the mission, returns home (RTL) and lands.', lang),
      steps: [
        step('wps', 'Haritaya 2 ara nokta koy', 'Place 2 waypoints on the map', ['Haritadaki çitin içine iki kez tıkla.', 'Click twice inside the fence on the map.'], { touch: (e) => !!e.closest('svg.nv-map'), times: 2 }),
        step('start', 'Görevi başlat', 'Start the mission', ['"Görevi başlat" düğmesine bas.', 'Press the start button.'], { touch: tid('nv-start') }),
        step('rtl', 'Bağlantıyı kes: RTL\'yi gör', 'Cut the link: watch RTL', ['Görev sürerken "Bağlantıyı kes"e bas.', 'While the mission runs, press "Cut link".'], { probe: (r) => /RTL/.test(textOf(r, 'nv-mode')) }),
        step('landed', 'Drone eve dönüp insin', 'Let the drone return and land', ['Birkaç saniye bekle ya da benzetim hızını Gelişmiş\'ten artır.', 'Wait a few seconds or raise the sim speed under Advanced.'], { probe: (r) => /İndi|Landed/.test(textOf(r, 'nv-mode')) }),
      ],
      children: <NavMission lang={lang} />,
    },
    {
      id: 'haberlesme', title: bi('Haberleşme: CRSF, MAVLink', 'Links: CRSF, MAVLink'), short: bi('Haberleşme', 'Links'),
      intro: bi('Paketin sağlama değeri bozulmayı yakalar: bir bayt çevir, sonucu gör.', 'The checksum catches corruption: flip a byte and see.'),
      advanced: ["#menzil label:has(input[min='0'][max='10'])", "#menzil label:has(input[min='0'][max='25'])", '.nv-chs label:nth-of-type(n+3)'],
      learn: P('Kumanda ile drone arasında küçük, hızlı paketler (CRSF), otopilot ile yer istasyonu arasında zengin ve doğrulanmış mesajlar (MAVLink) akar. İkisi de sonunda bir sağlama değeri taşır: bozulan paket sessizce atılır.', 'Small fast packets (CRSF) flow from transmitter to drone; richer verified messages (MAVLink) between autopilot and ground station. Both end with a checksum: a corrupted packet is silently dropped.', lang),
      steps: [
        step('ch', 'Bir RC kanalını oynat', 'Move an RC channel', ['Kanal kaydırıcılarından birini oynat; paket baytları değişir.', 'Move one of the channel sliders; the packet bytes change.'], { touch: (e) => !!e.closest('.nv-chs') && isRange(e) }),
        step('flip', 'Bir bayt çevir: paket reddedilsin', 'Flip a byte: the packet gets rejected', ['Renkli baytlardan birine tıkla; kırmızı "geçersiz" kutusunu gör.', 'Click one of the coloured bytes and look for the red "invalid" box.'], { touch: (e) => !!e.closest('.nv-byte'), probe: (r) => !!r.querySelector('[data-testid=nv-crsf-status].bad') }),
        step('undo', 'Bozulmayı geri al', 'Undo the corruption', ['"Bozulmayı geri al" düğmesine bas.', 'Press the undo-corruption button.'], { touch: isBtn(/Bozulmayı geri al|Undo corruption/) }),
        step('rate', 'Paket hızını değiştir', 'Change the packet rate', ['Menzil bölümünde paket hızı listesinden başka bir değer seç.', 'Pick another value from the packet rate list in the range section.'], { touch: tid('nv-rate') }),
      ],
      children: <NavLink lang={lang} />,
    },
  ]
  return <LabShell lang={lang} tool="seyrusefer" title={t('Seyrüsefer ve haberleşme', 'Navigation and links')} sections={sections} initialSection={asama} focusStep={gorev} />
}

export function VisionShell({ lang, asama, gorev }: { lang: Lang; asama?: string | null; gorev?: string | null }) {
  const t = (tr: string, en: string) => (lang === 'en' ? en : tr)
  const sections: ShellSection[] = [
    {
      id: 'kamera', title: bi('Sanal kamera', 'Virtual camera'), short: bi('Kamera', 'Camera'),
      intro: bi('Renkle hedefi bul, işaretleyiciye hassas in.', 'Find the target by colour, land precisely on the marker.'),
      advanced: ["label:has(input[min='-180'])", "label:has(input[min='0.05'][max='0.9'])", ".vs-ctl[role='group'] label"],
      learn: P('Aşağı bakan kamera her piksel için rengi hesaplar. Renk HSV aralığına girenler maske olur; en büyük bağlı parçanın merkezi hedeftir. İniş işareti ArUco benzeri bir etikettir.', 'The downward camera computes a colour per pixel. Pixels inside the HSV range form the mask; the centre of the largest blob is the target. The landing marker is an ArUco-like tag.', lang),
      steps: [
        step('move', 'Drone\'u kaydır', 'Move the drone', ['"Drone x" ya da "y" kaydırıcısını oynat; kamera karesi değişir.', 'Move the "Drone x" or "y" slider; the camera frame changes.'], { touch: (e) => isRange(e) && ctlText(/Drone x|y \(m\)|Altitude|Yükseklik/)(e) }),
        step('colour', 'Bir renk hazır ayarı seç', 'Pick a colour preset', ['Hazır renk düğmelerinden birine bas; maske değişir.', 'Press one of the preset buttons; the mask changes.'], { touch: (e) => !!e.closest('.vs-chips button') }),
        step('land', 'İnişi başlat', 'Start the landing', ['"İnişi başlat" düğmesine bas; drone işarete iner.', 'Press "Start landing"; the drone lands on the marker.'], { touch: tid('vs-land') }),
        step('landed', 'İşaretin üstüne in', 'Land on the marker', ['İnişin bitmesini bekle; kalan hata cm olarak yazılır.', 'Wait for the landing; the final error is shown in cm.'], { probe: (r) => /İndi:|Landed:/.test(r.querySelector('.vs-actions small')?.textContent ?? '') }),
      ],
      children: <VisionCam lang={lang} />,
    },
    {
      id: 'lidar', title: bi('Lidar ve kaçınma', 'Lidar and avoidance'), short: bi('Lidar', 'Lidar'),
      intro: bi('Engel koy, drone yolunu bulsun.', 'Add obstacles and let the drone find its way.'),
      advanced: [".vs-ctl[role='group']"],
      learn: P('Lidar 360° ışın yollayıp her yönde en yakın engele uzaklığı ölçer. Planlayıcı hedef yönü etrafında aday yönler dener; puanı en yüksek olanı seçer.', 'A lidar sends rays all around and measures the nearest obstacle in each direction. The planner tries candidate headings around the goal and picks the best score.', lang),
      steps: [
        step('go', 'Hedefe git', 'Go to the goal', ['"Hedefe git" düğmesine bas.', 'Press "Go to goal".'], { touch: tid('vs-lidar-run') }),
        step('obs', 'Haritaya engel ekle', 'Add an obstacle to the map', ['"Tıkla: engel ekle"yi seç, sonra haritaya tıkla.', 'Choose "Click: add obstacle", then click on the map.'], { touch: (e) => !!e.closest('[data-testid=vs-lidar-map]') && pressedMode(/engel ekle|add obstacle/i) }),
        step('goal', 'Hedefi taşı', 'Move the goal', ['"Tıkla: hedefi taşı"yı seç, haritaya tıkla.', 'Choose "Click: move goal" and click on the map.'], { touch: (e) => !!e.closest('[data-testid=vs-lidar-map]') && pressedMode(/hedefi taşı|move goal/i) }),
        step('rays', 'Işınları aç/kapat', 'Toggle the rays', ['"Işınları göster" kutusunu değiştir.', 'Toggle "Show rays".'], { touch: isCheck }),
      ],
      children: <VisionLidar lang={lang} />,
    },
    {
      id: 'slam', title: bi('SLAM sezgisi', 'SLAM intuition'), short: bi('SLAM', 'SLAM'),
      intro: bi('Odometri kayar; loop closure düzeltir.', 'Odometry drifts; loop closure corrects it.'),
      advanced: ["label:has(input[min='0'][max='1'][step='0.01'])"],
      learn: P('Drone yalnız odometriye güvenirse küçük hatalar birikir. SLAM, işaretleri haritaya yazıp aynı yeri tekrar görünce konumunu düzeltir.', 'If the drone trusts only odometry, small errors accumulate. SLAM stores landmarks and corrects its position when it sees the same place again.', lang),
      steps: [
        step('play', 'İzi oynat', 'Play the trace', ['"Oynat" düğmesine bas.', 'Press play.'], { touch: tid('vs-slam-play') }),
        step('step', 'Adım kaydırıcısıyla gez', 'Scrub with the step slider', ['"Adım" kaydırıcısını sürükle.', 'Drag the "Step" slider.'], { touch: (e) => isRange(e) && ctlText(/Adım|Step/)(e) }),
        step('quality', 'Odometri kalitesini değiştir', 'Change the odometry quality', ['Listeden başka bir odometri kalitesi seç.', 'Pick another odometry quality from the list.'], { touch: (e) => e instanceof HTMLSelectElement }),
        step('closure', 'Düzeltmeyi canlandır', 'Animate the correction', ['İz bir döngüyü kapatınca "Düzeltmeyi canlandır" açılır.', 'Once the trace closes a loop, "Animate the correction" unlocks.'], { touch: isBtn(/Düzeltmeyi canlandır|Animate the correction/) }),
      ],
      children: <VisionSlam lang={lang} />,
    },
    {
      id: 'nesne', title: bi('Nesne tanıma', 'Object detection'), short: bi('Nesne', 'Detection'),
      intro: bi('Güven eşiği ve NMS ile kutuları süz.', 'Filter boxes with a confidence threshold and NMS.'),
      advanced: ["label:has(input[min='0.05'][max='1'])", "label:has(input[min='0.02'][max='0.4'])"],
      learn: P('Ağlar bir karede çok sayıda aday kutu üretir. Güven eşiğinin altını at; yinelenenleri NMS ile ele. IoU = kesişim alanı ÷ birleşim alanı.', 'Networks produce many candidate boxes per frame. Drop those below the confidence threshold; remove duplicates with NMS. IoU = intersection ÷ union.', lang),
      steps: [
        step('thr', 'Güven eşiğini oynat', 'Move the confidence threshold', ['"Güven eşiği" kaydırıcısını sağa çek; kutular azalır.', 'Drag the confidence threshold right; boxes disappear.'], { touch: tid('vs-thr') }),
        step('raw', 'Elenen kutuları göster', 'Show discarded boxes', ['"Elenen kutuları göster" kutusunu işaretle.', 'Tick "Show discarded boxes".'], { touch: (e) => isCheck(e) && ctlText(/Elenen|discarded/)(e) }),
        step('scene', 'Yeni sahne üret', 'Generate a new scene', ['"Yeni sahne" düğmesine bas.', 'Press "New scene".'], { touch: isBtn(/Yeni sahne|New scene/) }),
        step('nms', 'NMS eşiğini dene (Gelişmiş)', 'Try the NMS threshold (Advanced)', ['"Gelişmiş ayarlar"ı aç, NMS IoU eşiğini oynat.', 'Open "Advanced settings" and move the NMS IoU threshold.'], { touch: (e) => isRange(e) && ctlText(/NMS/)(e) }),
      ],
      children: <VisionDetect lang={lang} />,
    },
  ]
  return <LabShell lang={lang} tool="gorus" title={t('Gören drone', 'The seeing drone')} sections={sections} initialSection={asama} focusStep={gorev} />
}

export function WhoopShell({ lang, gorev }: { lang: Lang; gorev?: string | null }) {
  const t = (tr: string, en: string) => (lang === 'en' ? en : tr)
  const gate = (r: HTMLElement) => parseInt(textOf(r, 'wh-gate'), 10)
  const sections: ShellSection[] = [{
    id: 'kapi', title: bi('Otonom kapı parkuru', 'Autonomous gate course'), short: bi('Whoop', 'Whoop'),
    intro: bi('Küçük drone kapıları kamerayla bulur. İzle, kapıyı kaydır, kodu kendin yaz.', 'The tiny drone finds gates by camera. Watch, move a gate, write the code yourself.'),
    advanced: ['.wh-ctl label'],
    learn: P('Drone konumunu yalnızca kameranın gördüğünden bulur: macenta kapıların dört köşesini algılar, nerede olduğunu kestirir ve 100 Hz ile pisti izler.', 'The drone finds its position only from what its camera sees: it detects the four corners of each magenta gate, estimates where it is and follows the track at 100 Hz.', lang),
    steps: [
      step('gate', 'İlk kapıdan geçmesini izle', 'Watch it pass the first gate', ['Sahne açılınca drone kendiliğinden uçar; kapı sayacına bak.', 'The drone flies by itself once the scene loads; watch the gate counter.'], { probe: (r) => gate(r) >= 1 }),
      step('move', 'Bir kapıyı sürükle', 'Drag a gate', ['3B sahnede bir kapıyı sürükle; drone yeni düzene uyar.', 'Drag a gate in the 3D scene; the drone adapts.'], { touch: (e) => e.tagName === 'CANVAS' && e.classList.contains('wh-view') }),
      step('restart', 'Yeniden başlat', 'Restart', ['"Yeniden başlat" ile parkuru baştan uçur.', 'Use "Restart" to fly the course again.'], { touch: tid('wh-restart') }),
      step('py', 'Python ile uç', 'Fly with Python', ['Aşağıdaki hazır kodla "Python ile uç" düğmesine bas.', 'Press "Fly with Python" with the ready-made code below.'], { touch: tid('wh-py-run') }),
    ],
    children: <WhoopScene lang={lang} />,
  }]
  return <LabShell lang={lang} tool="whoop" title={t('Otonom whoop kapıları', 'Autonomous whoop gates')} sections={sections} focusStep={gorev} />
}

export function TeknofestShell({ lang, asama, gorev }: { lang: Lang; asama?: string | null; gorev?: string | null }) {
  const t = (tr: string, en: string) => (lang === 'en' ? en : tr)
  const ids: string[] = COMPETITIONS.map((c) => c.id)
  const initial = (ids.includes(asama ?? '') ? asama : 'lise') as CompId
  const sections: ShellSection[] = [{
    id: 'parkur', title: bi('Yarışma parkurları', 'Competition courses'), short: bi('TEKNOFEST', 'TEKNOFEST'),
    intro: bi('Bir yarışma seç, şartnameyi oku, parkuru uç.', 'Pick a competition, read the rules, fly the course.'),
    steps: [
      step('pick', 'Bir yarışma seç', 'Pick a competition', ['Üstteki yarışma düğmelerinden birine bas.', 'Press one of the competition buttons on top.'], { touch: (e) => !!e.closest('.tk-picker button') }),
      step('read', 'Şartname kaynağına ya da parametre tablosuna tıkla', 'Open a rulebook source or the parameter table', ['Açıklama kartındaki kaynak bağlantısına ya da tabloya tıkla.', 'Click a source link in the card or the parameter table.'], { touch: (e) => !!e.closest('.tk-src a, .tk-params') }),
      step('opt', 'Görev ya da parkur seçeneğini değiştir', 'Change the task or course option', ['Sahnenin üstündeki seçeneklerden birini değiştir.', 'Change one of the options above the scene.'], { touch: (e) => !!e.closest('.tk-opts button, .tk-opts input') }),
      step('fly', 'Parkuru uç', 'Fly the course', ['Sahneye tıkla, W ve ok tuşlarıyla uç.', 'Click the scene and fly with W and the arrow keys.'], { touch: (e) => e.tagName === 'CANVAS' }),
    ],
    children: <TeknofestHub lang={lang} initial={initial} />,
  }]
  return <LabShell lang={lang} tool="teknofest" title={t('TEKNOFEST parkurları', 'TEKNOFEST courses')} sections={sections} focusStep={gorev} />
}
