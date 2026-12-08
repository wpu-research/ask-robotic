// Öğretmen hesabı doğrulama kapısı: e-postası doğrulanmamış YENİ öğretmen okul/sınıf/QR kartı açamaz.
// Kapalı varsayılan: TEACHER_VERIFY=1 değilse hiçbir şey değişmez (SMTP yokken mevcut öğretmenler kilitlenmesin).
// Açıkken yalnız TEACHER_VERIFY_FROM (ISO tarih) ve sonrasında kayıt olan öğretmenlere uygulanır; tarih verilmezse
// kimseye uygulanmaz (mevcut hesaplar asla kilitlenmez). SMTP yokken doğrulama gelmez: yönetici users.email_verified_at'i
// elle doldurarak onaylar ("doğrulama bekliyor" durumu o zamana dek sürer).
import { eq, users, type Db } from '@ask/db'

export type VerifyEnv = Record<string, string | undefined>

export function teacherBlocked(
  u: { role: string; emailVerifiedAt: Date | null; createdAt: Date },
  env: VerifyEnv = process.env,
): boolean {
  if (env.TEACHER_VERIFY !== '1' || u.role !== 'teacher' || u.emailVerifiedAt) return false
  const from = env.TEACHER_VERIFY_FROM ? new Date(env.TEACHER_VERIFY_FROM) : null
  if (!from || Number.isNaN(from.getTime())) return false
  return u.createdAt.getTime() >= from.getTime()
}

export const TEACHER_PENDING_MESSAGE = 'Öğretmen hesabın doğrulama bekliyor: e-postandaki bağlantıyı onayla ya da yönetici onayını bekle.'

/** Engelliyse 403 yanıtı döner, değilse null. */
export async function teacherVerifyGuard(db: Db, userId: string, env: VerifyEnv = process.env): Promise<Response | null> {
  if (env.TEACHER_VERIFY !== '1') return null
  const [u] = await db.select({ role: users.role, emailVerifiedAt: users.emailVerifiedAt, createdAt: users.createdAt }).from(users).where(eq(users.id, userId)).limit(1)
  if (u && teacherBlocked(u, env)) return Response.json({ error: TEACHER_PENDING_MESSAGE, code: 'teacher_unverified' }, { status: 403 })
  return null
}
