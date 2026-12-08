import { getDb } from '@/lib/db'
import { ADMIN_ROLES, guardResponse, isUuid, requireOrgStaff } from '@/lib/class-access'
import { removeStaff } from '@/lib/org-staff'
import { bad, currentUserId, readJson } from '@/lib/teacher-page'

export const dynamic = 'force-dynamic'

// Personeli okuldan çıkarır (yalnız sahip/yönetici): { userId }
export async function DELETE(req: Request, { params }: { params: Promise<{ orgId: string }> }) {
  const { orgId } = await params
  const db = getDb()
  const userId = await currentUserId()
  const g = await requireOrgStaff(db, userId, orgId, ADMIN_ROLES)
  if (!g.ok) return guardResponse(g)
  const body = await readJson(req)
  const target = typeof body?.userId === 'string' ? body.userId : ''
  if (!isUuid(target)) return bad('Personel bulunamadı', 404)
  const r = await removeStaff(db, orgId, userId!, g.role, target)
  return r.ok ? Response.json({ ok: true }) : bad(r.error, r.status)
}
