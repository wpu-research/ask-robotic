import { getDb } from '@/lib/db'
import { isJson } from '@/lib/auth/http'
import { rateLimited } from '@/lib/auth/rate-limit'
import { getCurrentUser } from '@/lib/auth/current'
import { syncRequestSchema, type SyncResponse } from '@/lib/learning/api-types'
import { syncEvents } from '@/lib/learning/server'

// Öğrenme olaylarını kaydeder ve güncel durumu döner. Misafir: 401. Veritabanı yoksa 200 {status:'disabled'} (istemci yerelde sürer).
export async function POST(req: Request) {
  if (!process.env.DATABASE_URL) return Response.json({ status: 'disabled' } satisfies SyncResponse)
  if (!isJson(req)) return Response.json({ error: 'JSON bekleniyor' }, { status: 415 })
  const user = await getCurrentUser().catch(() => null)
  if (!user) return Response.json({ status: 'guest' } satisfies SyncResponse, { status: 401 })
  if (rateLimited(`learning|${user.id}`, 30, 60_000)) return Response.json({ error: 'Çok sık istek' }, { status: 429, headers: { 'retry-after': '30' } })
  const parsed = syncRequestSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return Response.json({ error: 'Geçersiz istek' }, { status: 400 })
  try {
    const r = await syncEvents(getDb(), user.id, parsed.data.events)
    return Response.json({ status: 'ok', ...r } satisfies SyncResponse)
  } catch {
    return Response.json({ error: 'Kaydedilemedi' }, { status: 503 })
  }
}
