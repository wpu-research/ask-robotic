import { getDb } from '@/lib/db'
import { guardResponse, requireClassStaff } from '@/lib/class-access'
import { loadOutcomeHeatmap } from '@/lib/class-outcomes'
import { classOutcomeCsv, studentOutcomeCsv } from '@/lib/outcome-insights'
import { currentUserId } from '@/lib/teacher-page'

export const dynamic = 'force-dynamic'
type Ctx = { params: Promise<{ id: string }> }

// Sınıf kazanım raporu (CSV, ';' ayraçlı, UTF-8 BOM). ?tur=ogrenci → öğrenci × kazanım uzun biçim; varsayılan: kazanım özeti.
export async function GET(req: Request, { params }: Ctx) {
  const { id } = await params
  const db = getDb()
  const g = await requireClassStaff(db, await currentUserId(), id)
  if (!g.ok) return guardResponse(g)
  const { students, map } = await loadOutcomeHeatmap(db, id)
  const detail = new URL(req.url).searchParams.get('tur') === 'ogrenci'
  const body = detail ? studentOutcomeCsv(map, students) : classOutcomeCsv(map, students.length)
  return new Response(body, {
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': `attachment; filename="kazanim-${detail ? 'ogrenci' : 'ozet'}-${new Date().toISOString().slice(0, 10)}.csv"`,
      'cache-control': 'no-store',
    },
  })
}
