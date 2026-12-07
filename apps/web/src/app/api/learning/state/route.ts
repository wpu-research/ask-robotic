import { getDb } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth/current'
import { loadState } from '@/lib/learning/server'
import type { SyncResponse } from '@/lib/learning/api-types'

export const dynamic = 'force-dynamic'

// Giriş yapmış öğrencinin öğrenme durumu (ustalık + tekrar kartları). Veritabanı yoksa 'disabled'.
export async function GET() {
  if (!process.env.DATABASE_URL) return Response.json({ status: 'disabled' } satisfies SyncResponse)
  const user = await getCurrentUser().catch(() => null)
  if (!user) return Response.json({ status: 'guest' } satisfies SyncResponse, { status: 401 })
  try {
    return Response.json({ status: 'ok', accepted: 0, duplicates: 0, state: await loadState(getDb(), user.id) } satisfies SyncResponse)
  } catch {
    return Response.json({ error: 'Okunamadı' }, { status: 503 })
  }
}
