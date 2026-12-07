import type { Metadata } from 'next'
import Link from 'next/link'
import { TeknofestShell } from '@/components/drone/lab/lab-shell-tools'
import { Icon } from '@/components/shell/icons'
import { getLocale } from '@/i18n/server'
import '../ucus/fpv.css'
import './teknofest.css'
import { DRONE_COURSE } from '@/lib/drone/course'
import { DroneToolsNav } from '@/components/drone/drone-tools-nav'

export const metadata: Metadata = { title: 'TEKNOFEST parkurları', description: 'TEKNOFEST drone ve İHA yarışma parkurlarını simülatörde uç: Liseler Arası İHA, Avcı Drone, Drone Şampiyonası, Sürü İHA.' }

export default async function DroneTeknofest({ searchParams }: { searchParams: Promise<{ asama?: string; gorev?: string }> }) {
  const sp = await searchParams
  const lang = await getLocale()
  const en = lang === 'en'
  return (
    <div className="page eng rb">
      <nav aria-label={en ? 'Breadcrumb' : 'Konum'} className="crumbs">
        <Link href="/muhendislik">{en ? 'Engineering path' : 'Mühendislik yolu'}</Link><Icon name="chevronRight" size={14} />
        <Link href="/muhendislik/drone">{DRONE_COURSE[lang].title}</Link><Icon name="chevronRight" size={14} />
        <span aria-current="page">{en ? 'TEKNOFEST courses' : 'TEKNOFEST parkurları'}</span>
      </nav>
      <header className="page-title">
        <h1>{en ? 'TEKNOFEST courses' : 'TEKNOFEST parkurları'}</h1>
        <p className="lead">{en ? 'Pick a competition, read its tasks and scoring, then fly its course in the simulator or solve its autonomous task in Python. Dimensions come from the 2026 rulebooks; anything the rulebook does not specify is a labelled default.' : 'Bir yarışma seç, görevlerini ve puanlamasını oku; sonra parkurunu simülatörde uç ya da otonom görevini Python ile çöz. Ölçüler 2026 şartnamelerinden alındı; şartnamede olmayan her değer etiketli bir varsayılandır.'}</p>
      </header>
      <TeknofestShell lang={lang} asama={sp.asama} gorev={sp.gorev} />
      <DroneToolsNav lang={lang} current="teknofest" />
    </div>
  )
}
