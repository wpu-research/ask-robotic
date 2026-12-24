import type { Metadata } from 'next'
import Link from 'next/link'
import { OgretmenOs } from '@/components/os-proje/ogretmen-os'
import { getLocale } from '@/i18n/server'
import { classStudents } from '@/lib/classroom'
import { getDb } from '@/lib/db'
import { requireClassPage } from '@/lib/teacher-page'
import '../../../../ogretmen.css'

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getLocale()) === 'en' ? 'ESOF 301 final projects' : 'ESOF 301 final projeleri' }
}
export const dynamic = 'force-dynamic'

export default async function Esof301Projeleri({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { cls } = await requireClassPage(id, `/ogretmen/sinif/${id}/esof301`)
  const en = (await getLocale()) === 'en'
  const students = await classStudents(getDb(), id)
  return (
    <div className="page og">
      <div className="og-head">
        <div>
          <p className="v2-eyebrow"><Link href={`/ogretmen/sinif/${id}`}>{cls.name}</Link></p>
          <h1>{en ? 'ESOF 301 final projects' : 'ESOF 301 final projeleri'}</h1>
        </div>
      </div>
      <OgretmenOs classId={id} en={en} students={students.map((s) => ({ id: s.id, name: s.name }))} />
    </div>
  )
}
