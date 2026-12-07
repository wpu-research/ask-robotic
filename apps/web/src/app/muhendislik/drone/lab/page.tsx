import type { Metadata } from 'next'
import '../ucus/fpv.css'
import Link from 'next/link'
import { DroneLab } from '@/components/drone/lab/drone-lab'
import { DroneToolsNav } from '@/components/drone/drone-tools-nav'
import { Icon } from '@/components/shell/icons'
import { getLocale } from '@/i18n/server'
import { DRONE_COURSE } from '@/lib/drone/course'
import { parseLabQuery } from '@/lib/drone/lab/stages'

export const metadata: Metadata = {
  title: 'Drone Lab: kur, ayarla, uçur',
  description: 'Tek ekranda drone: mekanik montaj, elektronik, ayar ve test, blokla uçuş, Python ve serbest uçuş. Aynı drone, baştan sona.',
}

export default async function DroneLabPage({ searchParams }: { searchParams: Promise<{ asama?: string; gorev?: string }> }) {
  const lang = await getLocale()
  const en = lang === 'en'
  const sp = await searchParams
  const q = parseLabQuery(sp.asama, sp.gorev)
  return (
    <div className="page page-tool eng rb">
      <nav aria-label={en ? 'Breadcrumb' : 'Konum'} className="crumbs">
        <Link href="/muhendislik">{en ? 'Engineering path' : 'Mühendislik yolu'}</Link><Icon name="chevronRight" size={14} />
        <Link href="/muhendislik/drone">{DRONE_COURSE[lang].title}</Link><Icon name="chevronRight" size={14} />
        <span aria-current="page">Drone Lab</span>
      </nav>
      <header className="page-title">
        <h1>Drone Lab</h1>
        <p>{en ? 'One screen, one drone: assemble it, wire it, set it up, then fly it with blocks, Python and the sticks.' : 'Tek ekran, tek drone: önce topla, kablola, ayarla; sonra bloklarla, Python ile ve kumandayla uçur.'}</p>
      </header>
      <DroneLab lang={lang} initialStage={q.stage} gorev={q.gorev} />
      <DroneToolsNav lang={lang} current="lab" />
    </div>
  )
}
