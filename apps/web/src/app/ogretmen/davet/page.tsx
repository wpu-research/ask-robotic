import type { Metadata } from 'next'
import { getDb } from '@/lib/db'
import { previewInvite } from '@/lib/org-staff'
import { requireUserPage } from '@/lib/teacher-page'
import { AcceptInvite } from '@/components/teacher/staff'
import { getT } from '@/i18n/server'
import '../../ogretmen.css'

export const metadata: Metadata = { title: 'Öğretmen daveti', robots: { index: false } }
export const dynamic = 'force-dynamic'

export default async function Davet({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams
  const kod = typeof sp.kod === 'string' ? sp.kod.slice(0, 100) : ''
  await requireUserPage(`/ogretmen/davet?kod=${encodeURIComponent(kod)}`)
  const t = await getT()
  const inv = kod ? await previewInvite(getDb(), kod) : null
  return (
    <div className="page og">
      <div className="panel" style={{ maxWidth: 520, margin: '24px auto', width: '100%' }}>
        <h1 style={{ marginTop: 4 }}>{t('teacher.manage.acceptTitle')}</h1>
        {inv ? (
          <>
            <p className="muted">{t('teacher.manage.acceptLead', { school: inv.orgName })}</p>
            <AcceptInvite token={kod} school={inv.orgName} />
          </>
        ) : <p className="muted">{t('teacher.manage.acceptInvalid')}</p>}
      </div>
    </div>
  )
}
