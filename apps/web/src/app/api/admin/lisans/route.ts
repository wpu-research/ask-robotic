import { getDb } from '@/lib/db'
import { isJson } from '@/lib/auth/http'
import { getAdminUser } from '@/lib/auth/admin'
import { createLicense, validateLicenseInput } from '@/lib/license-admin'

export const dynamic = 'force-dynamic'

/** Pilot okul lisansı: { organizationId, seats, startsAt, endsAt } (yalnız admin). */
export async function POST(req: Request) {
  if (!isJson(req)) return Response.json({ error: 'JSON bekleniyor' }, { status: 415 })
  if (!(await getAdminUser())) return Response.json({ error: 'Yetki yok' }, { status: 403 })
  const v = validateLicenseInput(await req.json().catch(() => null))
  if (!v.ok) return Response.json({ error: v.error }, { status: 400 })
  const lic = await createLicense(getDb(), v.value)
  return lic ? Response.json({ ok: true, id: lic.id }) : Response.json({ error: 'Okul bulunamadı' }, { status: 404 })
}
