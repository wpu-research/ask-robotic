import { isJson } from '@/lib/auth/http'
import { rateLimited } from '@/lib/auth/rate-limit'
import { getCurrentUser } from '@/lib/auth/current'
import { resolveItemKey } from '@/lib/learning/answer-key'
import { checkRequestSchema, type CheckResponse } from '@/lib/learning/api-types'

export const dynamic = 'force-dynamic'

const ipOf = (req: Request) => req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || 'unknown'

// Quiz cevabını sunucuda değerlendirir: cevap anahtarı tarayıcı paketine girmez. Misafir de çağırabilir (yerel çalışma;
// o olaylar sunucuya zaten senkronlanmaz). Cevap, bir şık seçildikten SONRA açıklanır (arayüz de zaten gösterir); tarama yavaşlatılır.
export async function POST(req: Request) {
  if (!isJson(req)) return Response.json({ error: 'JSON bekleniyor' }, { status: 415 })
  const user = await getCurrentUser().catch(() => null)
  const who = user ? `u|${user.id}` : `ip|${ipOf(req)}`
  if (rateLimited(`learning-check|${who}`, 60, 60_000)) return Response.json({ error: 'Çok sık istek' }, { status: 429, headers: { 'retry-after': '20' } })
  const parsed = checkRequestSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return Response.json({ error: 'Geçersiz istek' }, { status: 400 })
  const { itemId, chosen, lang } = parsed.data
  const key = resolveItemKey(itemId)
  if (!key || chosen >= key.optionCount) return Response.json({ error: 'Madde bulunamadı' }, { status: 404 })
  return Response.json({ correct: chosen === key.answer, answer: key.answer, why: key.quiz[lang ?? 'tr'].why } satisfies CheckResponse, { headers: { 'cache-control': 'no-store' } })
}
