import type { Metadata } from 'next'
import Link from 'next/link'
import { DroneBlocksLab } from '@/components/drone/drone-blocks-lab'
import { Icon } from '@/components/shell/icons'
import { getLocale } from '@/i18n/server'
import { DRONE_COURSE } from '@/lib/drone/course'

export const metadata: Metadata = { title: 'Bloklarla drone uçur' }

// Geçici sayfa: bileşen ileride tek ekran (/muhendislik/drone/lab?asama=bloklar) içine gömülecek.
export default async function DroneBloklar() {
  const lang = await getLocale()
  const en = lang === 'en'
  return (
    <div className="page eng rb">
      <nav aria-label={en ? 'Breadcrumb' : 'Konum'} className="crumbs">
        <Link href="/muhendislik">{en ? 'Engineering path' : 'Mühendislik yolu'}</Link><Icon name="chevronRight" size={14} />
        <Link href="/muhendislik/drone">{DRONE_COURSE[lang].title}</Link><Icon name="chevronRight" size={14} />
        <span aria-current="page">{en ? 'Fly with blocks' : 'Bloklarla uç'}</span>
      </nav>
      <header className="page-title">
        <h1>{en ? 'Fly the drone with blocks' : 'Bloklarla drone uçur'}</h1>
        <p className="lead">{en ? 'Pick a ready-made program, watch it fly, then change it. Open “Show Python” to see the same program as code.' : 'Hazır bir program seç, uçuşunu izle, sonra değiştir. “Python’u göster” ile aynı programın kodunu gör.'}</p>
      </header>
      <DroneBlocksLab lang={lang} />
    </div>
  )
}
