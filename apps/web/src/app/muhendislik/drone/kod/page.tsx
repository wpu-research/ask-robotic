import type { Metadata } from 'next'
import Link from 'next/link'
import { DroneCodeLab } from '@/components/drone/drone-code-lab'
import { Icon } from '@/components/shell/icons'
import { getLocale } from '@/i18n/server'
import { DRONE_COURSE } from '@/lib/drone/course'
import { DroneToolsNav } from '@/components/drone/drone-tools-nav'

export const metadata: Metadata = { title: 'Drone kod laboratuvarı' }

export default async function DroneKod() {
  const lang = await getLocale()
  const en = lang === 'en'
  return (
    <div className="page eng rb">
      <nav aria-label={en ? 'Breadcrumb' : 'Konum'} className="crumbs">
        <Link href="/muhendislik">{en ? 'Engineering path' : 'Mühendislik yolu'}</Link><Icon name="chevronRight" size={14} />
        <Link href="/muhendislik/drone">{DRONE_COURSE[lang].title}</Link><Icon name="chevronRight" size={14} />
        <span aria-current="page">{en ? 'Code lab' : 'Kod laboratuvarı'}</span>
      </nav>
      <header className="page-title">
        <h1>{en ? 'Drone code lab' : 'Drone kod laboratuvarı'}</h1>
        <p className="lead">{en ? 'Write Python in the browser and fly a virtual drone. The same physics as the simulations runs next to your code; your flight is replayed in 3D and scored.' : 'Tarayıcıda Python yaz, sanal drone’u uçur. Simülasyonlardaki fizik kodunun yanında çalışır; uçuşun 3B oynatılır ve puanlanır.'}</p>
      </header>
      <DroneCodeLab lang={lang} />
      <DroneToolsNav lang={lang} current="kod" />
    </div>
  )
}
