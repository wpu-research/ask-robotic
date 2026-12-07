import type { Metadata } from 'next'
import Link from 'next/link'
import { WhoopShell } from '@/components/drone/lab/lab-shell-tools'
import { DroneToolsNav } from '@/components/drone/drone-tools-nav'
import { Icon } from '@/components/shell/icons'
import { getLocale } from '@/i18n/server'
import { DRONE_COURSE } from '@/lib/drone/course'

export const metadata: Metadata = { title: 'Otonom whoop kapı simülasyonu' }

export default async function DroneWhoop({ searchParams }: { searchParams: Promise<{ gorev?: string }> }) {
  const sp = await searchParams
  const lang = await getLocale()
  const en = lang === 'en'
  return (
    <div className="page eng rb">
      <nav aria-label={en ? 'Breadcrumb' : 'Konum'} className="crumbs">
        <Link href="/muhendislik">{en ? 'Engineering path' : 'Mühendislik yolu'}</Link><Icon name="chevronRight" size={14} />
        <Link href="/muhendislik/drone">{DRONE_COURSE[lang].title}</Link><Icon name="chevronRight" size={14} />
        <span aria-current="page">{en ? 'Autonomous whoop gates' : 'Otonom whoop kapıları'}</span>
      </nav>
      <header className="page-title">
        <h1>{en ? 'An autonomous whoop flies the gates' : 'Otonom whoop kapılardan geçiyor'}</h1>
        <p className="lead">{en
          ? 'A tiny indoor drone finds its own position from what its camera sees: it detects the four corners of each magenta gate, estimates where it is, and follows the track at 100 Hz. Move the gates and watch it adapt, then write the controller yourself in Python.'
          : 'Kapalı alandaki küçük drone konumunu yalnızca kamerasının gördüğünden bulur: macenta kapıların dört köşesini algılar, nerede olduğunu kestirir ve 100 Hz ile pisti izler. Kapıları kaydır, uyumunu izle; sonra denetleyiciyi kendin Python ile yaz.'}</p>
      </header>
      <WhoopShell lang={lang} gorev={sp.gorev} />
      <DroneToolsNav lang={lang} current="whoop" />
    </div>
  )
}
