import type { Metadata } from 'next'
import Link from 'next/link'
import { GarajWorkshop } from '@/components/drone/garaj-workshop'
import { Icon } from '@/components/shell/icons'
import { getLocale } from '@/i18n/server'
import { DRONE_COURSE } from '@/lib/drone/course'
import { DroneToolsNav } from '@/components/drone/drone-tools-nav'

export const metadata: Metadata = { title: 'Drone garajı: sanal montaj', description: 'Çerçeve, motor, ESC, pervane, batarya, uçuş kontrolcüsü, alıcı ve VTX seç; 3B önizlemede gör, uyumluluğu denetle, TWR ve uçuş süresini hesapla.' }

export default async function DroneGaraj() {
  const lang = await getLocale()
  const en = lang === 'en'
  return (
    <div className="page eng rb">
      <nav aria-label={en ? 'Breadcrumb' : 'Konum'} className="crumbs">
        <Link href="/muhendislik">{en ? 'Engineering path' : 'Mühendislik yolu'}</Link><Icon name="chevronRight" size={14} />
        <Link href="/muhendislik/drone">{DRONE_COURSE[lang].title}</Link><Icon name="chevronRight" size={14} />
        <span aria-current="page">{en ? 'Garage' : 'Garaj'}</span>
      </nav>
      <header className="eng-hero">
        <p className="eyebrow">{en ? 'Level 2 · virtual assembly' : '2. seviye · sanal montaj'}</p>
        <h1>{en ? 'Build your own drone' : 'Drone\'unu topla'}</h1>
        <p className="lead">{en ? 'Pick a part in each of eight categories. The 3D preview shows what you chose, the compatibility panel catches mistakes (stack holes, propeller fit, cell count, motor current, UARTs) and the gauge shows thrust-to-weight. Everything is virtual: no kit needed.' : 'Sekiz kategoride birer parça seç. 3B önizleme seçtiklerini gösterir, uyumluluk paneli hataları yakalar (stack deliği, pervane sığması, hücre sayısı, motor akımı, UART) ve gösterge itki/ağırlık oranını verir. Hepsi sanal: kit gerekmez.'}</p>
      </header>
      <GarajWorkshop lang={lang} />
      <DroneToolsNav lang={lang} current="garaj" />
    </div>
  )
}
