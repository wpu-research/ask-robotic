import { getDb } from '@/lib/db'
import { isJson } from '@/lib/auth/http'
import { getAdminUser } from '@/lib/auth/admin'
import { leadUpdateSchema, updateLead } from '@/lib/okul-teklif-server'

export const dynamic = 'force-dynamic'

/** Admin: teklif talebinin takip alanlarını (durum, sahip, sonraki adım, tarih, not) günceller. */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!isJson(req)) return Response.json({ error: 'JSON bekleniyor' }, { status: 415 })
  if (!(await getAdminUser())) return Response.json({ error: 'Yetki yok' }, { status: 403 })
  const { id } = await params
  if (!/^[0-9a-f-]{36}$/i.test(id)) return Response.json({ error: 'Geçersiz kimlik' }, { status: 400 })
  const parsed = leadUpdateSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return Response.json({ error: 'Geçersiz bilgi' }, { status: 400 })
  if (!(await updateLead(getDb(), id, parsed.data))) return Response.json({ error: 'Bulunamadı' }, { status: 404 })
  return Response.json({ ok: true })
}
