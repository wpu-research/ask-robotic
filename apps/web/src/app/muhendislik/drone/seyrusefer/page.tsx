import type { Metadata } from 'next'
import Link from 'next/link'
import { NavShell } from '@/components/drone/lab/lab-shell-tools'
import { DroneToolsNav } from '@/components/drone/drone-tools-nav'
import { Icon } from '@/components/shell/icons'
import { getLocale } from '@/i18n/server'
import { DRONE_COURSE } from '@/lib/drone/course'

export const metadata: Metadata = { title: 'Seyrüsefer ve haberleşme laboratuvarı' }

export default async function DroneSeyrusefer({ searchParams }: { searchParams: Promise<{ asama?: string; gorev?: string }> }) {
  const sp = await searchParams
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
      <NavShell lang={lang} asama={sp.asama} gorev={sp.gorev} />
      <DroneToolsNav lang={lang} current="seyrusefer" />
    </div>
  )
}
