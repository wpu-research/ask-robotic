// Not aktarımı: çevrimiçi üniversite sınıflarındaki final projelerinin durumu ve notu, dış kullanıcı kimliğiyle.
// İki yol: (1) öğretmen notlayınca/iade edince LMS_GRADE_WEBHOOK_URL'e imzalı POST; (2) GET /api/lms/notlar (imzalı) ile çekme.
import { and, classes, eq, lmsClasses, lmsLinks, osProjects, roverProjects, sql, type Db } from '@ask/db'
import { LMS_PROVIDER } from './sso'
import { signRequest, type LmsCourse } from './token'

export interface LmsGrade {
  externalId: string; course: LmsCourse; section: string; status: string
  grade: number | null; rubric: Record<string, number> | null; submittedAt: string | null; gradedAt: string | null; feedback: string | null
  /** Kaynak sürümü: projedeki her değişiklikte ilerler. Alıcı yalnız daha yeni sürümü yazar (iade ve notlama sırası buna göre). */
  updatedAt: string
}

export async function listLmsGrades(db: Db, course: LmsCourse, opts: { since?: Date; userId?: string; classId?: string } = {}): Promise<LmsGrade[]> {
  const t = course === 'esof323' ? roverProjects : osProjects
  const conds = [eq(lmsClasses.provider, LMS_PROVIDER), eq(lmsClasses.course, course)]
  if (course === 'esof323') conds.push(sql`coalesce(${roverProjects.task}->>'robot', 'rover') = 'rover'`)
  if (opts.since) conds.push(sql`${t.updatedAt} >= ${opts.since.toISOString()}`)
  if (opts.userId) conds.push(eq(t.userId, opts.userId))
  if (opts.classId) conds.push(eq(t.classId, opts.classId))
  const rows = await db.select({
    externalId: lmsLinks.externalId, section: lmsClasses.section, status: t.status, grade: t.grade, rubric: t.rubric,
    submittedAt: t.submittedAt, gradedAt: t.gradedAt, feedback: t.feedback, updatedAt: t.updatedAt,
  }).from(t)
    .innerJoin(lmsClasses, eq(lmsClasses.classId, t.classId))
    .innerJoin(classes, eq(classes.id, t.classId))
    .innerJoin(lmsLinks, and(eq(lmsLinks.userId, t.userId), eq(lmsLinks.provider, LMS_PROVIDER)))
    .where(and(...conds))
  return rows.map((r) => ({ ...r, course, submittedAt: r.submittedAt?.toISOString() ?? null, gradedAt: r.gradedAt?.toISOString() ?? null, updatedAt: r.updatedAt.toISOString() }))
}

/** Notlama/iade sonrası çağrılır. Webhook yapılandırılmamışsa ya da sınıf LMS sınıfı değilse hiçbir şey yapmaz; hata notlamayı bozmaz. */
export async function pushLmsGrade(db: Db, course: LmsCourse, classId: string, projectId: string): Promise<'gonderildi' | 'atlandi' | 'hata'> {
  const url = process.env.LMS_GRADE_WEBHOOK_URL, secret = process.env.LMS_SSO_SECRET
  if (!url || !secret || secret.length < 32) return 'atlandi'
  try {
    const t = course === 'esof323' ? roverProjects : osProjects
    const [p] = await db.select({ userId: t.userId }).from(t).where(and(eq(t.id, projectId), eq(t.classId, classId))).limit(1)
    if (!p) return 'atlandi'
    const [g] = await listLmsGrades(db, course, { userId: p.userId, classId })
    if (!g) return 'atlandi'
    const body = JSON.stringify({ type: 'final.grade', ...g })
    const { time, signature } = signRequest(secret, body)
    const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', 'x-lms-time': time, 'x-lms-signature': signature }, body, signal: AbortSignal.timeout(5000) })
    return r.ok ? 'gonderildi' : 'hata'
  } catch { return 'hata' }
}
