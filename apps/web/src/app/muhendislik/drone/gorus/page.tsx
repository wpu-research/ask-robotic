import type { Metadata } from 'next'
import Link from 'next/link'
import { VisionShell } from '@/components/drone/lab/lab-shell-tools'
import { DroneToolsNav } from '@/components/drone/drone-tools-nav'
import { Icon } from '@/components/shell/icons'
import { getLocale } from '@/i18n/server'
import { DRONE_COURSE } from '@/lib/drone/course'

export const metadata: Metadata = { title: 'Gören drone: kamera, lidar, SLAM, nesne tanıma' }

export default async function DroneGorus({ searchParams }: { searchParams: Promise<{ asama?: string; gorev?: string }> }) {
  const sp = await searchParams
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

      <VisionShell lang={lang} asama={sp.asama} gorev={sp.gorev} />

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
