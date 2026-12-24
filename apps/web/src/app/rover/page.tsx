import type { Metadata } from 'next'
import { RoverProje } from '@/components/rover/rover-proje'
import { getLocale } from '@/i18n/server'
import { isUuid } from '@/lib/class-access'
import { requireUserPage } from '@/lib/teacher-page'
import { isRobotId } from '@/lib/rover/kit'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Robot dönem sonu projesi' }

type SP = Promise<{ ogretmen?: string | string[]; proje?: string | string[]; robot?: string | string[]; sinif?: string | string[] }>

export default async function RoverPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams
  const o = typeof sp.ogretmen === 'string' ? sp.ogretmen : '', p = typeof sp.proje === 'string' ? sp.proje : ''
  const teacher = isUuid(o) && isUuid(p) ? { classId: o, projectId: p } : undefined
  // ?robot=rover: ESOF 323 finali yalnız rover; seçim ekranı atlanır
  const robot = isRobotId(sp.robot) ? sp.robot : undefined
  const sinif = typeof sp.sinif === 'string' && isUuid(sp.sinif) ? sp.sinif : undefined
  const user = await requireUserPage(teacher ? `/rover?ogretmen=${o}&proje=${p}` : robot ? `/rover?robot=${robot}${sinif ? `&sinif=${sinif}` : ''}` : '/rover')
  const en = (await getLocale()) === 'en'
  return (
    <div className="page page-tool">
      <header className="page-title">
        <p className="eyebrow">{en ? 'Robotics' : 'Robotik'}</p>
        <h1>{en ? 'End-of-term robot project' : 'Dönem sonu robot projesi'}</h1>
        <p className="muted">{en
          ? 'Build your robot from scratch: assemble it, wire it, program it, test it in simulation, write your report and submit it.'
          : 'Robotunu sıfırdan kendin kur: monte et, kablola, programla, simülasyonda dene, raporunu yaz ve teslim et.'}</p>
      </header>
      <div className="tool-body">
        <RoverProje en={en} userName={user.name} teacher={teacher} robot={robot} initialClassId={sinif} />
      </div>
    </div>
  )
}
