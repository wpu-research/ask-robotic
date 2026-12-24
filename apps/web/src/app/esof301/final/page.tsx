import type { Metadata } from 'next'
import { OsFinal } from '@/components/os-proje/os-final'
import { getLocale } from '@/i18n/server'
import { isUuid } from '@/lib/class-access'
import { requireUserPage } from '@/lib/teacher-page'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'ESOF 301 final projesi' }

type SP = Promise<{ ogretmen?: string | string[]; proje?: string | string[]; sinif?: string | string[] }>

export default async function Esof301Final({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams
  const o = typeof sp.ogretmen === 'string' ? sp.ogretmen : '', p = typeof sp.proje === 'string' ? sp.proje : ''
  const teacher = isUuid(o) && isUuid(p) ? { classId: o, projectId: p } : undefined
  const sinif = typeof sp.sinif === 'string' && isUuid(sp.sinif) ? sp.sinif : undefined
  await requireUserPage(teacher ? `/esof301/final?ogretmen=${o}&proje=${p}` : sinif ? `/esof301/final?sinif=${sinif}` : '/esof301/final')
  const en = (await getLocale()) === 'en'
  return (
    <div className="page page-tool">
      <header className="page-title">
        <p className="eyebrow">ESOF 301 · {en ? 'Operating Systems' : 'İşletim Sistemleri'}</p>
        <h1>{en ? 'Final project' : 'Final projesi'}</h1>
        <p className="muted">{en
          ? 'You get one of ten operating-systems problems with your own input. Solve it in Python in the Pi terminal, check it, write your report and submit.'
          : 'On işletim sistemi probleminden biri sana özel girdisiyle atanır. Pi terminalinde Python ile çöz, denetle, raporunu yaz ve teslim et.'}</p>
      </header>
      <div className="tool-body"><OsFinal en={en} teacher={teacher} classId={sinif} /></div>
    </div>
  )
}
