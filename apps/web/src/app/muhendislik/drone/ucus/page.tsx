import type { Metadata } from 'next'
import Link from 'next/link'
import { FpvFlight } from '@/components/drone/fpv-flight'
import { Icon } from '@/components/shell/icons'
import { getLocale } from '@/i18n/server'
import './fpv.css'
import { DRONE_COURSE } from '@/lib/drone/course'
import { DroneToolsNav } from '@/components/drone/drone-tools-nav'

export const metadata: Metadata = { title: 'FPV uçuş simülatörü' }

export default async function DroneUcus() {
  const lang = await getLocale()
  const en = lang === 'en'
  return (
    <div className="page eng rb">
      <nav aria-label={en ? 'Breadcrumb' : 'Konum'} className="crumbs">
        <Link href="/muhendislik">{en ? 'Engineering path' : 'Mühendislik yolu'}</Link><Icon name="chevronRight" size={14} />
        <Link href="/muhendislik/drone">{DRONE_COURSE[lang].title}</Link><Icon name="chevronRight" size={14} />
        <span aria-current="page">{en ? 'Flight simulator' : 'Uçuş simülatörü'}</span>
      </nav>
      <header className="page-title">
        <h1>{en ? 'Fly a 5" FPV drone' : '5" FPV drone uçur'}</h1>
        <p className="lead">{en ? 'Fly the gate course with the keyboard or a gamepad. Angle mode levels the drone when you let go; Acro gives you direct rate control like a real freestyle quad. Hit a gate or the ground and the run resets.' : 'Kapı parkurunu klavye ya da gamepad ile uç. Angle kipinde bıraktığında drone düzelir; Acro kipinde gerçek freestyle drone gibi dönüş hızını doğrudan sen belirlersin. Kapıya ya da yere çarparsan tur sıfırlanır.'}</p>
      </header>
      <FpvFlight lang={lang} />
      <DroneToolsNav lang={lang} current="ucus" />
    </div>
  )
}
