import { getDb } from '@/lib/db'
import { ipOf } from '@/lib/auth/http'
import { rateLimited } from '@/lib/auth/rate-limit'
import { KINDS, normalizePath, recordEvent, sourceOf, type Kind } from '@/lib/analytics'

// Çerezsiz ölçüm (sayfa görüntüleme ve form olayları). Gövde: { k: 'view'|'quote_open', p: yol, r?: yönlendiren }.
// IP yalnız hız sınırı anahtarıdır (bellek içi), hiçbir yere yazılmaz. 'quote_sent' istemciden kabul edilmez: sunucu kendisi yazar.
const CLIENT_KINDS: readonly Kind[] = ['view', 'quote_open']

export async function POST(req: Request) {
  if (rateLimited(`event|${ipOf(req)}`, 120, 60_000)) return new Response(null, { status: 429 })
  const text = await req.text().catch(() => '')
  if (!text || text.length > 1000) return new Response(null, { status: 400 })
  let b: Record<string, unknown>
  try { b = JSON.parse(text) } catch { return new Response(null, { status: 400 }) }
  if (!b || typeof b !== 'object') return new Response(null, { status: 400 })
  const kind = KINDS.find((k) => k === b.k)
  const path = normalizePath(b.p)
  if (!kind || !CLIENT_KINDS.includes(kind) || !path) return new Response(null, { status: 204 }) // ölçülmeyecek yol: sessizce yut
  try {
    await recordEvent(getDb(), kind, path, sourceOf(b.r, req.headers.get('x-forwarded-host') ?? req.headers.get('host')))
  } catch { /* ölçüm hatası kullanıcıyı etkilemesin */ }
  return new Response(null, { status: 204 })
}
