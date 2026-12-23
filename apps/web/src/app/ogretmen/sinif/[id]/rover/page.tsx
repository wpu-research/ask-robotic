import type { Metadata } from 'next'
import Link from 'next/link'
import { OgretmenRover } from '@/components/rover/ogretmen-rover'
import { getLocale } from '@/i18n/server'
import { classStudents } from '@/lib/classroom'
import { getDb } from '@/lib/db'
import { requireClassPage } from '@/lib/teacher-page'
import '../../../../ogretmen.css'

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getLocale()) === 'en' ? 'Rover term projects' : 'Rover dönem sonu projeleri' }
}
export const dynamic = 'force-dynamic'

export default async function RoverProjeleri({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { cls } = await requireClassPage(id, `/ogretmen/sinif/${id}/rover`)
  const en = (await getLocale()) === 'en'
  const students = await classStudents(getDb(), id)
  return (
    <div className="page og">
      <div className="og-head">
        <div>
          <p className="v2-eyebrow"><Link href={`/ogretmen/sinif/${id}`}>{cls.name}</Link></p>
          <h1>{en ? 'Rover term projects' : 'Rover dönem sonu projeleri'}</h1>
        </div>
      </div>
      <OgretmenRover classId={id} en={en} students={students.map((s) => ({ id: s.id, name: s.name }))} />
    </div>
  )
}
