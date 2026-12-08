import { getDb } from '@/lib/db'
import { ADMIN_ROLES, guardResponse, isUuid, requireOrgStaff } from '@/lib/class-access'
import { createInvite, revokeInvite } from '@/lib/org-staff'
import { requestOrigin } from '@/lib/qr-svg'
import { bad, currentUserId, readJson } from '@/lib/teacher-page'

export const dynamic = 'force-dynamic'
type Ctx = { params: Promise<{ orgId: string }> }

// Öğretmen daveti oluşturur (yalnız sahip/yönetici). Bağlantı yalnız bu yanıtta görünür; e-posta gönderimi yok, kopyalanıp iletilir.
export async function POST(req: Request, { params }: Ctx) {
  const { orgId } = await params
  const db = getDb()
  const userId = await currentUserId()
  const g = await requireOrgStaff(db, userId, orgId, ADMIN_ROLES)
  if (!g.ok) return guardResponse(g)
  const inv = await createInvite(db, orgId, userId!)
  return Response.json({ ok: true, id: inv.id, url: `${requestOrigin(req)}/ogretmen/davet?kod=${inv.token}`, expiresAt: inv.expiresAt }, { headers: { 'cache-control': 'no-store' } })
}

// Daveti iptal eder: { inviteId }
export async function DELETE(req: Request, { params }: Ctx) {
  const { orgId } = await params
  const db = getDb()
  const g = await requireOrgStaff(db, await currentUserId(), orgId, ADMIN_ROLES)
  if (!g.ok) return guardResponse(g)
  const body = await readJson(req)
  const id = typeof body?.inviteId === 'string' ? body.inviteId : ''
  if (!isUuid(id)) return bad('Davet bulunamadı', 404)
  return (await revokeInvite(db, orgId, id)) ? Response.json({ ok: true }) : bad('Davet bulunamadı', 404)
}
