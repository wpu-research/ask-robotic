import { getDb } from '@/lib/db'
import { guardResponse, requireClassStaff } from '@/lib/class-access'
import { setClassArchived } from '@/lib/class-manage'
import { bad, currentUserId, readJson } from '@/lib/teacher-page'

export const dynamic = 'force-dynamic'

// Sınıfı arşivler / geri alır: { archived: boolean }
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const db = getDb()
  const g = await requireClassStaff(db, await currentUserId(), id)
  if (!g.ok) return guardResponse(g)
  const body = await readJson(req)
  if (typeof body?.archived !== 'boolean') return bad('archived (true/false) bekleniyor')
  await setClassArchived(db, id, body.archived)
  return Response.json({ ok: true, archived: body.archived })
}
