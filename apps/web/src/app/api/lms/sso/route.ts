import { getDb } from '@/lib/db'
import { createSession } from '@/lib/auth/session'
import { clientIpFrom, setSessionCookie } from '@/lib/auth/http'
import { rateLimited } from '@/lib/auth/rate-limit'
import { consumeSso } from '@/lib/lms/sso'
import { verifyLmsToken } from '@/lib/lms/token'
import { and, eq, lmsLinks } from '@ask/db'
import { getCurrentUser } from '@/lib/auth/current'
import { LMS_PROVIDER } from '@/lib/lms/constants'

export const dynamic = 'force-dynamic'

const fail = (msg: string, status = 400) => new Response(
  `<!doctype html><meta charset="utf-8"><title>Giriş yapılamadı</title><p style="font-family:sans-serif;padding:2rem">${msg}. Çevrimiçi üniversite sayfasına dönüp “Final projesi” düğmesine yeniden bas.</p>`,
  { status, headers: { 'content-type': 'text/html; charset=utf-8', 'referrer-policy': 'no-referrer', 'cache-control': 'no-store' } },
)

const esc = (x: string) => x.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
const confirmSwitch = (from: string, to: string, href: string) => new Response(
  `<!doctype html><meta charset="utf-8"><title>Hesap değişikliği</title><div style="font-family:sans-serif;padding:2rem;max-width:36rem">`
  + `<p>Bu tarayıcıda şu an <b>${esc(from)}</b> hesabı açık. Devam edersen <b>${esc(to)}</b> hesabıyla giriş yapılacak.</p>`
  + `<p>Bu bağlantıyı kendin açmadıysan (biri sana gönderdiyse) devam etme.</p>`
  + `<p><a href="${esc(href)}" style="display:inline-block;padding:.6rem 1rem;background:#1f4fd8;color:#fff;border-radius:8px;text-decoration:none">${esc(to)} olarak devam et</a></p></div>`,
  { status: 200, headers: { 'content-type': 'text/html; charset=utf-8', 'referrer-policy': 'no-referrer', 'cache-control': 'no-store' } },
)

// GET ?t=<jeton>: çevrimiçi üniversite (Lovable/Supabase Edge Function) giriş yapmış kullanıcıyı buraya imzalı, 5 dakikalık,
// tek kullanımlık jetonla yollar. Doğrulanırsa oturum açılır ve ilgili final projesine yönlendirilir.
export async function GET(req: Request) {
  const ip = clientIpFrom(req.headers.get('x-forwarded-for'))
  // Aynı ağdan (kampüs, yurt) bir sınıf birlikte girebilir; imza zaten tahmin edilemez, sınır yalnız yükü keser.
  if (rateLimited(`lms-sso:${ip}`, 200, 10 * 60 * 1000)) return fail('Çok fazla deneme, biraz sonra yeniden dene', 429)
  const url = new URL(req.url)
  const token = url.searchParams.get('t') ?? ''
  const v = verifyLmsToken(token, process.env.LMS_SSO_SECRET ?? '')
  if (!v.ok) return fail(v.error, 401)
  const db = getDb()
  // Tarayıcıda başka bir hesap açıksa sessizce değiştirme: önce sor (jeton bu adımda tüketilmez).
  const current = await getCurrentUser().catch(() => null)
  if (current && url.searchParams.get('onay') !== '1') {
    const [mine] = await db.select({ userId: lmsLinks.userId }).from(lmsLinks)
      .where(and(eq(lmsLinks.provider, LMS_PROVIDER), eq(lmsLinks.externalId, v.claims.sub))).limit(1)
    if (mine?.userId !== current.id) return confirmSwitch(current.name, v.claims.name, `/api/lms/sso?t=${encodeURIComponent(token)}&onay=1`)
  }
  const r = await consumeSso(db, v.claims)
  if (!r.ok) return fail(r.error, 409)
  const s = await createSession(db, r.userId)
  await setSessionCookie(s.token, s.expiresAt)
  return new Response(null, { status: 303, headers: { location: r.next, 'referrer-policy': 'no-referrer', 'cache-control': 'no-store' } })
}
