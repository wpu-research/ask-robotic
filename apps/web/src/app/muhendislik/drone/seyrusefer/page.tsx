import type { Metadata } from 'next'
import Link from 'next/link'
import { NavFusion } from '@/components/drone/nav-fusion'
import { NavKalman } from '@/components/drone/nav-kalman'
import { NavLink } from '@/components/drone/nav-link'
import { NavMission } from '@/components/drone/nav-mission'
import { DroneToolsNav } from '@/components/drone/drone-tools-nav'
import { Icon } from '@/components/shell/icons'
import { getLocale } from '@/i18n/server'
import { DRONE_COURSE } from '@/lib/drone/course'

export const metadata: Metadata = { title: 'Seyrüsefer ve haberleşme laboratuvarı' }

export default async function DroneSeyrusefer() {
  const lang = await getLocale()
  const en = lang === 'en'
  const t = (tr: string, e: string) => (en ? e : tr)
  return (
    <div className="page eng rb">
      <nav aria-label={en ? 'Breadcrumb' : 'Konum'} className="crumbs">
        <Link href="/muhendislik">{en ? 'Engineering path' : 'Mühendislik yolu'}</Link><Icon name="chevronRight" size={14} />
        <Link href="/muhendislik/drone">{DRONE_COURSE[lang].title}</Link><Icon name="chevronRight" size={14} />
        <span aria-current="page">{en ? 'Navigation and links' : 'Seyrüsefer ve haberleşme'}</span>
      </nav>
      <header className="page-title">
        <h1>{t('Seyrüsefer ve haberleşme laboratuvarı', 'Navigation and communication lab')}</h1>
        <p className="lead">{t('Drone nerede olduğunu nasıl bilir, nereye gider ve yer istasyonuyla nasıl konuşur? Dört deney: Kalman süzgeci, GPS + IMU füzyonu, ara nokta görevi ile güvenli dönüş, CRSF ve MAVLink paketleri. Sayılar ders için seçilmiş varsayımsal değerlerdir; mantık gerçek sistemlerle aynıdır.', 'How does a drone know where it is, where does it go, and how does it talk to the ground station? Four experiments: the Kalman filter, GPS + IMU fusion, a waypoint mission with return-to-launch, and CRSF and MAVLink packets. Numbers are assumed teaching values; the logic matches real systems.')}</p>
      </header>
      <nav className="nv-jump" aria-label={t('Bu sayfadaki bölümler', 'Sections on this page')} data-testid="nv-jump">
        <a className="btn btn-ghost" href="#kalman">{t('1. Kalman', '1. Kalman')}</a>
        <a className="btn btn-ghost" href="#fuzyon">{t('2. GPS + IMU', '2. GPS + IMU')}</a>
        <a className="btn btn-ghost" href="#gorev">{t('3. Ara nokta görevi', '3. Waypoint mission')}</a>
        <a className="btn btn-ghost" href="#haberlesme">{t('4. Haberleşme', '4. Communication')}</a>
        <a className="btn btn-ghost" href="#crsf">CRSF</a>
        <a className="btn btn-ghost" href="#mavlink">MAVLink</a>
        <a className="btn btn-ghost" href="#menzil">{t('Menzil', 'Range')}</a>
      </nav>

      <section id="kalman" className="nv-sec" aria-labelledby="nv-h-kalman">
        <h2 id="nv-h-kalman">{t('1. Kalman süzgeci (tek boyut)', '1. The Kalman filter (one dimension)')}</h2>
        <p>{t('Barometre yüksekliği ±1 m oynatır. Süzgeç iki bilgiyi karıştırır: "yükseklik hemen hemen aynı kalır" modeli ve gürültülü ölçüm. Hangisine ne kadar güveneceğini Q (modele güvensizlik) ve R (ölçüme güvensizlik) belirler.', 'The barometer jitters the altitude by ±1 m. The filter blends two pieces of information: the model "altitude stays about the same" and the noisy measurement. Q (distrust of the model) and R (distrust of the measurement) decide how much each counts.')}</p>
        <NavKalman lang={lang} />
      </section>

      <section id="fuzyon" className="nv-sec" aria-labelledby="nv-h-fuzyon">
        <h2 id="nv-h-fuzyon">{t('2. GPS + IMU füzyonu', '2. GPS + IMU fusion')}</h2>
        <p>{t('GPS yavaş (5-10 Hz) ve gürültülü ama kaymaz. IMU hızlı (100 Hz) ve pürüzsüz ama kayar. İkisinin güçlü yanları birleşince tek başlarına olandan çok daha iyi bir konum çıkar.', 'GPS is slow (5-10 Hz) and noisy but does not drift. The IMU is fast (100 Hz) and smooth but drifts. Combined, their strengths give a far better position than either alone.')}</p>
        <NavFusion lang={lang} />
      </section>

      <section id="gorev" className="nv-sec" aria-labelledby="nv-h-gorev">
        <h2 id="nv-h-gorev">{t('3. Ara nokta görevi, geofence ve RTL', '3. Waypoint mission, geofence and RTL')}</h2>
        <p>{t('Ara noktaları haritaya tıklayarak koy, görevi başlat. Pil düşünce, bağlantı kopunca ya da drone geofence dışına çıkınca otopilot görevi bırakıp eve döner (RTL) ve iner.', 'Click waypoints onto the map and start the mission. When the battery runs low, the link drops or the drone leaves the geofence, the autopilot abandons the mission, returns home (RTL) and lands.')}</p>
        <NavMission lang={lang} />
      </section>

      <section id="haberlesme" className="nv-sec" aria-labelledby="nv-h-haberlesme">
        <h2 id="nv-h-haberlesme">{t('4. Haberleşme: CRSF, MAVLink, menzil', '4. Communication: CRSF, MAVLink, range')}</h2>
        <p>{t('Kumanda ile drone arasında hızlı ve küçük paketler (CRSF), otopilot ile yer istasyonu arasında zengin ve doğrulanmış mesajlar (MAVLink) akar. İkisi de her paketin sonunda bir sağlama değeri taşır: bozulan paket sessizce atılır.', 'Small, fast packets (CRSF) flow between the transmitter and the drone; richer, verified messages (MAVLink) flow between the autopilot and the ground station. Both end each packet with a checksum: a corrupted packet is silently dropped.')}</p>
        <NavLink lang={lang} />
      </section>
      <DroneToolsNav lang={lang} current="seyrusefer" />
    </div>
  )
}
