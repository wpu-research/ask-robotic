// Çevrimiçi üniversite (Lovable/Supabase Edge Function) ↔ bu site: HMAC-SHA256 imzalı kısa ömürlü jeton ve istek imzası.
// Jeton: base64url(JSON yük) + "." + base64url(HMAC(secret, yükB64)). Saf modül (yalnız node:crypto).
import { createHmac, timingSafeEqual } from 'node:crypto'

export const LMS_COURSES = ['esof323', 'esof301'] as const
export type LmsCourse = (typeof LMS_COURSES)[number]
export type LmsRole = 'student' | 'teacher'

export interface LmsClaims {
  v: 1
  /** Dış kullanıcı kimliği (Supabase auth.users.id). */
  sub: string
  name: string
  role: LmsRole
  course: LmsCourse
  /** Şube/dönem (ör. "2026-guz-1"); aynı ders + şube aynı sınıfa düşer. */
  section: string
  iat: number
  exp: number
  /** Tek kullanımlık rastgele kimlik. */
  jti: string
}

/** En uzun jeton ömrü ve saat kayması payı (sn). */
export const MAX_TTL_S = 300
export const SKEW_S = 60

const b64u = (b: Buffer) => b.toString('base64url')
export const hmac = (secret: string, data: string) => createHmac('sha256', secret).update(data).digest()

export function signLmsToken(claims: LmsClaims, secret: string): string {
  const body = b64u(Buffer.from(JSON.stringify(claims)))
  return `${body}.${b64u(hmac(secret, body))}`
}

export function safeEqual(a: Buffer, b: Buffer) {
  return a.length === b.length && timingSafeEqual(a, b)
}

const str = (v: unknown, max: number) => typeof v === 'string' && v.length > 0 && v.length <= max

export type VerifyResult = { ok: true; claims: LmsClaims } | { ok: false; error: string }

/** İmzayı (sabit zamanlı), biçimi ve süreyi denetler. Tek kullanımlık olması (jti) ayrıca DB'de denetlenir. */
export function verifyLmsToken(token: string, secret: string, nowS = Math.floor(Date.now() / 1000)): VerifyResult {
  if (!secret || secret.length < 32) return { ok: false, error: 'Tek giriş yapılandırılmamış' }
  if (typeof token !== 'string' || token.length > 4096) return { ok: false, error: 'Geçersiz jeton' }
  const parts = token.split('.')
  if (parts.length !== 2 || !parts[0] || !parts[1]) return { ok: false, error: 'Geçersiz jeton' }
  const [body, sig] = parts
  let given: Buffer
  try { given = Buffer.from(sig, 'base64url') } catch { return { ok: false, error: 'Geçersiz jeton' } }
  if (!safeEqual(given, hmac(secret, body))) return { ok: false, error: 'İmza geçersiz' }
  let c: Record<string, unknown>
  try { c = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) } catch { return { ok: false, error: 'Geçersiz jeton' } }
  if (!c || typeof c !== 'object' || c.v !== 1) return { ok: false, error: 'Geçersiz jeton sürümü' }
  if (!str(c.sub, 128) || !str(c.name, 120) || !str(c.section, 64) || !str(c.jti, 128)) return { ok: false, error: 'Eksik alan' }
  if (c.role !== 'student' && c.role !== 'teacher') return { ok: false, error: 'Geçersiz rol' }
  if (!(LMS_COURSES as readonly string[]).includes(c.course as string)) return { ok: false, error: 'Geçersiz ders' }
  if (!Number.isInteger(c.iat) || !Number.isInteger(c.exp)) return { ok: false, error: 'Geçersiz süre' }
  const iat = c.iat as number, exp = c.exp as number
  if (exp <= iat || exp - iat > MAX_TTL_S) return { ok: false, error: 'Jeton ömrü çok uzun' }
  if (iat > nowS + SKEW_S) return { ok: false, error: 'Jeton gelecekte' }
  if (exp < nowS - SKEW_S) return { ok: false, error: 'Jetonun süresi dolmuş' }
  return { ok: true, claims: c as unknown as LmsClaims }
}

/** Sunucu-sunucu istek imzası: HMAC(secret, `${zaman}.${gövde}`), başlıklar x-lms-time ve x-lms-signature (hex). */
export function signRequest(secret: string, body: string, timeS = Math.floor(Date.now() / 1000)) {
  return { time: String(timeS), signature: hmac(secret, `${timeS}.${body}`).toString('hex') }
}

export function verifyRequest(secret: string, body: string, time: string | null, signature: string | null, nowS = Math.floor(Date.now() / 1000)): boolean {
  if (!secret || secret.length < 32 || !time || !signature || !/^\d{1,12}$/.test(time) || !/^[0-9a-f]{64}$/.test(signature)) return false
  if (Math.abs(nowS - Number(time)) > MAX_TTL_S) return false
  return safeEqual(Buffer.from(signature, 'hex'), hmac(secret, `${time}.${body}`))
}
