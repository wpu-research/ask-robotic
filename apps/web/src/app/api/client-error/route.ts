import { ipOf } from '@/lib/auth/http'
import { rateLimited } from '@/lib/auth/rate-limit'
import { cleanPath, reportError } from '@/lib/obs/log'

// İstemci hata bildirimi (instrumentation-client.ts). Oturum gerekmez; IP başına dakikada 10, yük sınırlı.
// sendBeacon içerik türünü text/plain yapabilir; bu yüzden gövde metin olarak okunup elle ayrıştırılır.
const MAX = 8_000

export async function POST(req: Request) {
  if (rateLimited(`client-error|${ipOf(req)}`, 10, 60_000)) return new Response(null, { status: 429 })
  const text = await req.text().catch(() => '')
  if (!text || text.length > MAX) return new Response(null, { status: text ? 413 : 400 })
  let b: unknown
  try { b = JSON.parse(text) } catch { return new Response(null, { status: 400 }) }
  if (!b || typeof b !== 'object') return new Response(null, { status: 400 })
  const o = b as Record<string, unknown>
  if (typeof o.message !== 'string' || !o.message) return new Response(null, { status: 400 })
  await reportError({
    source: 'client', message: o.message.slice(0, 500), name: typeof o.name === 'string' ? o.name.slice(0, 80) : undefined,
    stack: typeof o.stack === 'string' ? o.stack.slice(0, 4000) : undefined, path: cleanPath(o.path),
    extra: { ua: (req.headers.get('user-agent') ?? '').slice(0, 160) },
  })
  return new Response(null, { status: 204 })
}
