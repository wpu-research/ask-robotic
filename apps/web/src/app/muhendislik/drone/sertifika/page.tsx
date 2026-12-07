import type { Metadata } from 'next'
import Link from 'next/link'
import { Certificate } from '@/components/drone/certificate'
import { Icon } from '@/components/shell/icons'
import { getLocale } from '@/i18n/server'
import { DRONE_COURSE, UNITS } from '@/lib/drone/course'
import './sertifika.css'

export const metadata: Metadata = { title: 'Drone sertifikası', description: 'Drone Akademisi 24 ünitesini bitirince yazdırabileceğin katılım sertifikası. Resmî bir belge değildir.' }

export default async function DroneSertifika() {
  const lang = await getLocale()
  const en = lang === 'en'
  const titles = UNITS.map((u) => ({ n: u.n, title: u[lang].title }))
  return (
    <div className="page eng rb">
      <nav aria-label={en ? 'Breadcrumb' : 'Konum'} className="crumbs">
        <Link href="/muhendislik">{en ? 'Engineering path' : 'Mühendislik yolu'}</Link><Icon name="chevronRight" size={14} />
        <Link href="/muhendislik/drone">{DRONE_COURSE[lang].title}</Link><Icon name="chevronRight" size={14} />
        <span aria-current="page">{en ? 'Certificate' : 'Sertifika'}</span>
      </nav>
      <header className="page-title">
        <h1>{en ? 'Course certificate' : 'Ders sertifikası'}</h1>
        <p className="lead">{en ? 'Pass the "Check yourself" quiz of every unit (at least 3 of 4) and a printable certificate unlocks here. Progress is kept only in this browser.' : 'Her ünitenin "Kendini sına" sorularında en az 3/4 doğru yap; 24 ünite bitince yazdırılabilir sertifika burada açılır. İlerleme yalnız bu tarayıcıda tutulur.'}</p>
      </header>
      <Certificate lang={lang} titles={titles} />
    </div>
  )
}
