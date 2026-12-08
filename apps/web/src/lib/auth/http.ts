import { cookies } from 'next/headers'
import { SESSION_COOKIE } from './session'

export async function setSessionCookie(token: string, expiresAt: Date) {
  const jar = await cookies()
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires: expiresAt,
  })
}

export async function clearSessionCookie() {
  const jar = await cookies()
  jar.delete(SESSION_COOKIE)
}

export async function readSessionToken() {
  return (await cookies()).get(SESSION_COOKIE)?.value
}

/**
 * İstemci IP'si (hız sınırı anahtarı). x-forwarded-for'un SOLDAKİ değerleri istemci tarafından sahtelenebilir;
 * güvenilir olan, bizim önümüzdeki vekilin (Railway edge) kendi gördüğü bağlantı adresini SAĞA eklediği değerdir.
 * Bu yüzden listenin sondan TRUSTED_PROXY_HOPS'uncu (varsayılan 1) elemanı alınır.
 * Kaynak: Railway belgeleri (docs.railway.com, Public Networking / Specs) bu başlık davranışını ayrıntılı vermiyor;
 * varsayım "Railway X-Forwarded-For'a bağlanan istemci adresini ekler"dir. Önünde ek bir vekil (ör. Cloudflare) varsa
 * TRUSTED_PROXY_HOPS=2 yapılmalı. Tek tek istemci ayrımı gerekmeyen yerlerde bu yalnız bir emniyet tavanı anahtarıdır.
 */
export function clientIpFrom(xff: string | null | undefined, hops = Number(process.env.TRUSTED_PROXY_HOPS) || 1): string {
  const parts = (xff ?? '').split(',').map((s) => s.trim()).filter(Boolean)
  if (!parts.length) return 'unknown'
  return parts[Math.max(0, parts.length - Math.max(1, hops))]
}

export const ipOf = (req: Request) => clientIpFrom(req.headers.get('x-forwarded-for'))

export const clientKey = (req: Request, email: string) => `${ipOf(req)}|${email.toLowerCase()}`

// SameSite=lax + yalnız JSON kabulü: form tabanlı çapraz site POST'ları reddedilir
export function isJson(req: Request) {
  return req.headers.get('content-type')?.includes('application/json') ?? false
}
