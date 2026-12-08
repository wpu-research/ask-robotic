import { getDb } from '@/lib/db'
import { guardResponse, isUuid, requireClassStaff } from '@/lib/class-access'
import { moveStudent, removeStudent, renameStudent } from '@/lib/class-manage'
import { bad, currentUserId, readJson } from '@/lib/teacher-page'

export const dynamic = 'force-dynamic'
type Ctx = { params: Promise<{ id: string; sid: string }> }

// Öğrenciyi düzenler: { name } adı değiştirir, { classId } aynı okulun başka sınıfına taşır.
export async function PATCH(req: Request, { params }: Ctx) {
  const { id, sid } = await params
  const db = getDb()
  const g = await requireClassStaff(db, await currentUserId(), id)
  if (!g.ok) return guardResponse(g)
  if (!isUuid(sid)) return bad('Öğrenci bulunamadı', 404)
  const body = await readJson(req)
  if (!body) return bad('JSON bekleniyor', 415)
  let r
  if ('name' in body) r = await renameStudent(db, id, sid, body.name)
  else if (typeof body.classId === 'string') r = isUuid(body.classId) ? await moveStudent(db, g.cls, sid, body.classId) : { ok: false as const, status: 404 as const, error: 'Hedef sınıf bu okulda bulunamadı' }
  else return bad('name ya da classId bekleniyor')
  return r.ok ? Response.json({ ok: true }) : bad(r.error, r.status)
}

// Öğrenciyi sınıftan çıkarır (hesap silinmez).
export async function DELETE(_req: Request, { params }: Ctx) {
  const { id, sid } = await params
  const db = getDb()
  const g = await requireClassStaff(db, await currentUserId(), id)
  if (!g.ok) return guardResponse(g)
  if (!isUuid(sid)) return bad('Öğrenci bulunamadı', 404)
  const r = await removeStudent(db, g.cls, sid)
  return r.ok ? Response.json({ ok: true }) : bad(r.error, r.status)
}
