import type { Metadata } from 'next'
import Link from 'next/link'
import { VisionCam } from '@/components/drone/vision-cam'
import { VisionDetect } from '@/components/drone/vision-detect'
import { VisionLidar } from '@/components/drone/vision-lidar'
import { VisionSlam } from '@/components/drone/vision-slam'
import { DroneToolsNav } from '@/components/drone/drone-tools-nav'
import { Icon } from '@/components/shell/icons'
import { getLocale } from '@/i18n/server'
import { DRONE_COURSE } from '@/lib/drone/course'

export const metadata: Metadata = { title: 'Gören drone: kamera, lidar, SLAM, nesne tanıma' }

export default async function DroneGorus() {
  const lang = await getLocale()
  const en = lang === 'en'
  const t = (tr: string, e: string) => (en ? e : tr)
  return (
    <div className="page eng rb">
      <nav aria-label={en ? 'Breadcrumb' : 'Konum'} className="crumbs">
        <Link href="/muhendislik">{en ? 'Engineering path' : 'Mühendislik yolu'}</Link><Icon name="chevronRight" size={14} />
        <Link href="/muhendislik/drone">{DRONE_COURSE[lang].title}</Link><Icon name="chevronRight" size={14} />
        <span aria-current="page">{en ? 'Seeing drone' : 'Gören drone'}</span>
      </nav>
      <header className="page-title">
        <h1>{t('Gören drone', 'The seeing drone')}</h1>
        <p className="lead">{t(
          'Seviye 5: drone dünyayı sensörlerle algılar. Sanal kameradan renk ve işaretleyici bulur, lidar ile engelden kaçar, odometrinin neden kaydığını ve loop closure\'ın bunu nasıl düzelttiğini görür, nesne tanıma çıktısını IoU ve NMS ile süzersin. Hepsi tarayıcıda çalışır; hiçbir model indirilmez.',
          'Level 5: the drone senses the world. Find colours and markers in a virtual camera, dodge obstacles with lidar, see why odometry drifts and how loop closure fixes it, and filter object-detection output with IoU and NMS. Everything runs in the browser; no model is downloaded.')}</p>
      </header>

      <nav className="vs-jump" aria-label={t('Bölümler', 'Sections')}>
        <a className="btn btn-ghost" href="#kamera">{t('1 · Kamera', '1 · Camera')}</a>
        <a className="btn btn-ghost" href="#lidar">{t('2 · Lidar ve kaçınma', '2 · Lidar and avoidance')}</a>
        <a className="btn btn-ghost" href="#slam">{t('3 · SLAM sezgisi', '3 · SLAM intuition')}</a>
        <a className="btn btn-ghost" href="#nesne">{t('4 · Nesne tanıma', '4 · Object detection')}</a>
      </nav>

      <section id="kamera" className="vs-sec" aria-labelledby="vs-h-kamera">
        <h2 id="vs-h-kamera">{t('1. Sanal kamera: renk, kenar, işaretleyici, hassas iniş', '1. Virtual camera: colour, edges, marker, precision landing')}</h2>
        <p>{t(
          'Aşağı bakan kamera, yer düzlemine ışın atarak her piksel için rengi hesaplar (yazılım render). Önce renk: her piksel RGB\'den HSV\'ye çevrilir, ton/doygunluk/parlaklık aralığına girenler maske olur, en büyük bağlı parçanın merkezi hedeftir. Kenar için Sobel çekirdeği yatay ve düşey gradyanı hesaplar. İniş işareti, 6×6 hücreli (4×4 bit) bir ArUco benzeridir: koyu bölgeyi bulur, 4 köşesini çıkarır, ızgarayı örnekler ve bitleri sözlükte arar.',
          'The downward camera computes each pixel\'s colour by casting a ray to the ground plane (software render). Colour first: every pixel goes from RGB to HSV, those inside the hue/saturation/value range form the mask, and the centre of the largest connected blob is the target. For edges the Sobel kernel computes horizontal and vertical gradients. The landing marker is an ArUco-like 6×6-cell (4×4 bit) tag: find the dark region, extract its 4 corners, sample the grid and look the bits up in a dictionary.')}</p>
        <VisionCam lang={lang} />
        <details className="dr-deep"><summary>{t('Derinleş: pikselden metreye', 'Go deeper: from pixels to metres')}</summary>
          <p>{t('Kamera odak uzaklığı piksel cinsinden f = (W/2) / tan(FOV/2) (160 px, 90° için 80 px). Yerdeki bir noktanın görüntü hatası e_px ise gerçek ofseti = e_px × z / f. Bu yüzden aynı piksel hatası yüksekte metre olarak büyüktür; denetleyici hatayı metreye çevirip kazançla çarpar.',
            'The focal length in pixels is f = (W/2) / tan(FOV/2) (80 px for 160 px and 90°). If a ground point is e_px pixels off-centre, its real offset is e_px × z / f. So the same pixel error means more metres at altitude; the controller converts the error to metres before applying the gain.')}</p>
        </details>
      </section>

      <section id="lidar" className="vs-sec" aria-labelledby="vs-h-lidar">
        <h2 id="vs-h-lidar">{t('2. Sanal lidar ve engelden kaçınma', '2. Virtual lidar and obstacle avoidance')}</h2>
        <p>{t(
          'Lidar, çevreye 360° ışın yollayıp her yönde en yakın engele uzaklığı ölçer. Burada 72 ışın, 6 m menzil (varsayılan). Planlayıcı hedefin yönü etrafında 36 aday yön dener; her adayın boşluğu (yol üzerinde engele yarıçaptan yakınlaşmadan gidilebilen uzaklık) tarama noktalarından hesaplanır. Puan = boşluk + hedefe yakınlık + önceki yöne bağlılık; en iyi aday seçilir. Fikir ArduPilot BendyRuler kaçınmasına benzer.',
          'A lidar sends rays in all directions and measures the distance to the nearest obstacle in each. Here: 72 rays, 6 m range (default). The planner tries 36 candidate headings around the goal direction; each candidate\'s margin (how far one can go along it without coming closer to an obstacle than the radius) is computed from the scan points. Score = margin + closeness to the goal + loyalty to the previous heading; the best candidate wins. The idea resembles ArduPilot\'s BendyRuler avoidance.')}</p>
        <VisionLidar lang={lang} />
      </section>

      <section id="slam" className="vs-sec" aria-labelledby="vs-h-slam">
        <h2 id="vs-h-slam">{t('3. SLAM sezgisi: kayma, eşleme, loop closure', '3. SLAM intuition: drift, matching, loop closure')}</h2>
        <p>{t(
          'Drone yalnız odometriye (kendi hareket ölçümüne) güvenirse küçük hatalar birikir ve iz gerçek yoldan uzaklaşır. SLAM, çevredeki işaretleri (landmark) haritaya yazıp aynı yeri tekrar görünce kendi konumunu düzeltir. Aşağıdaki veri önceden üretilmiş yapay bir izdir (tohumlu, varsayılan kayma değerleri); özellik eşleme 32 bitlik tanımlayıcıların Hamming uzaklığıyla yapılır. ORB-SLAM3 ve OpenVINS gibi sistemler bu fikrin gerçek, çok daha gelişmiş hâlleridir; burada onların kodu yok, yalnız kavramı var.',
          'If the drone trusts only odometry (its own motion measurement) small errors accumulate and the trace walks away from the true path. SLAM writes the landmarks it sees into a map and, on seeing the same place again, corrects its own position. The data below is a pre-generated synthetic trace (seeded, default drift values); feature matching uses the Hamming distance between 32-bit descriptors. Systems such as ORB-SLAM3 and OpenVINS are real, far more advanced versions of this idea; none of their code is here, only the concept.')}</p>
        <VisionSlam lang={lang} />
      </section>

      <section id="nesne" className="vs-sec" aria-labelledby="vs-h-nesne">
        <h2 id="vs-h-nesne">{t('4. Nesne tanıma: kutu, IoU, NMS, güven eşiği', '4. Object detection: boxes, IoU, NMS, confidence threshold')}</h2>
        <p>{t(
          'YOLO gibi ağlar bir karede kişi/araç için çok sayıda aday kutu ve her birine bir güven skoru üretir. İki adım gerekir: güven eşiğinin altını at; aynı nesneyi gösteren yinelenen kutuları NMS ile ele (en yüksek skoru tut, IoU\'su eşikten büyük olanları bastır). IoU = kesişim alanı ÷ birleşim alanı. Burada model yok; kutular sentetik üretilir, ama süzme mantığı gerçekle aynıdır.',
          'Networks like YOLO produce many candidate boxes per frame, each with a confidence score. Two steps follow: drop everything below the confidence threshold; remove duplicate boxes of the same object with NMS (keep the highest score, suppress those whose IoU exceeds the threshold). IoU = intersection area ÷ union area. There is no model here; the boxes are synthetic, but the filtering logic is the real one.')}</p>
        <VisionDetect lang={lang} />
      </section>

      <nav className="dr-tools-nav" aria-label={t('Drone araçları', 'Drone tools')}>
        <Link className="btn btn-ghost" href="/muhendislik/drone/garaj">{t('Garaj', 'Garage')}</Link>
        <Link className="btn btn-ghost" href="/muhendislik/drone/ucus">{t('Uçuş', 'Flight')}</Link>
        <Link className="btn btn-ghost" href="/muhendislik/drone/kod">{t('Kod', 'Code')}</Link>
        <Link className="btn btn-ghost" href="/muhendislik/drone/whoop">Whoop</Link>
        <Link className="btn btn-ghost" href="/muhendislik/drone/teknofest">TEKNOFEST</Link>
      </nav>
      <DroneToolsNav lang={lang} current="gorus" />
    </div>
  )
}
