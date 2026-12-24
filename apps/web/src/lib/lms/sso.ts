// Tek giriş: doğrulanmış jeton → (tek kullanım denetimi) → kullanıcı, kurum üyeliği, sınıf ve sınıf üyeliği.
// Kullanıcı yalnız dış kimlikle (lms_links) eşleşir; e-postayla eşleşme yoktur. Öğretmen rolü yalnız jetondan gelir.
import { createHash, randomBytes } from 'node:crypto'
import { and, classes, classMembers, eq, lmsClasses, lmsLinks, lmsSsoNonces, organizationMembers, organizations, sql, users, type Db } from '@ask/db'
import { uniqueJoinCode } from '@/lib/classroom'
import type { LmsClaims, LmsCourse } from './token'

import { LMS_ORG_PREFIX, LMS_PROVIDER } from './constants'
export { LMS_ORG_PREFIX, LMS_PROVIDER }
const COURSE_NAMES: Record<LmsCourse, string> = { esof323: 'ESOF 323 Robotik', esof301: 'ESOF 301 İşletim Sistemleri' }

export function lmsNext(course: LmsCourse, role: LmsClaims['role'], classId: string): string {
  if (role === 'teacher') return `/ogretmen/sinif/${classId}/${course === 'esof323' ? 'rover' : 'esof301'}`
  return course === 'esof323' ? `/rover?robot=rover&sinif=${classId}` : `/esof301/final?sinif=${classId}`
}

type Out = { ok: true; userId: string; classId: string; next: string } | { ok: false; error: string }

export async function consumeSso(db: Db, c: LmsClaims, now = new Date()): Promise<Out> {
  await db.delete(lmsSsoNonces).where(sql`${lmsSsoNonces.expiresAt} < ${now.toISOString()}`)
  return db.transaction(async (tx): Promise<Out> => {
    // 1) tek kullanım (aynı işlem içinde: sonraki adım hata verirse jeton tüketilmez)
    const ins = await tx.insert(lmsSsoNonces).values({ jti: `${LMS_PROVIDER}:${c.jti}`, expiresAt: new Date(c.exp * 1000 + 120_000) })
      .onConflictDoNothing().returning({ jti: lmsSsoNonces.jti })
    if (!ins.length) return { ok: false, error: 'Bu giriş bağlantısı zaten kullanılmış' }
    // 2) kullanıcı
    let [link] = await tx.select().from(lmsLinks).where(and(eq(lmsLinks.provider, LMS_PROVIDER), eq(lmsLinks.externalId, c.sub))).limit(1)
    let userId: string
    if (link) {
      userId = link.userId
      // LMS hesabının rolü her girişte jetona eşitlenir (öğretmenlikten çıkarılan kişi yetkisini kaybeder)
      await tx.update(users).set({ name: c.name, role: c.role }).where(eq(users.id, userId))
    } else {
      // Kullanıcı adı sahiplik kanıtı değildir: çakışırsa mevcut hesaba bağlanmaz, yeni ad üretilir.
      const base = `lms-${createHash('sha256').update(`${LMS_PROVIDER}:${c.sub}`).digest('hex').slice(0, 20)}`
      let created: string | null = null
      for (let i = 0; i < 4 && !created; i++) {
        const username = i === 0 ? base : `${base}-${randomBytes(3).toString('hex')}`
        const [u] = await tx.insert(users).values({ name: c.name, username, role: c.role }).onConflictDoNothing().returning({ id: users.id })
        created = u?.id ?? null
      }
      if (!created) return { ok: false, error: 'Hesap açılamadı, yeniden dene' }
      const linked = await tx.insert(lmsLinks).values({ provider: LMS_PROVIDER, externalId: c.sub, userId: created }).onConflictDoNothing().returning({ userId: lmsLinks.userId })
      if (!linked.length) {
        // eşzamanlı başka giriş bağladı: onun hesabını kullan, bizimkini sil
        await tx.delete(users).where(eq(users.id, created))
        ;[link] = await tx.select().from(lmsLinks).where(and(eq(lmsLinks.provider, LMS_PROVIDER), eq(lmsLinks.externalId, c.sub))).limit(1)
        userId = link.userId
      } else userId = created
    }
    // 3) sınıf (ders + şube) ve şubenin kendi kurumu
    const orgRole = c.role === 'teacher' ? 'teacher' as const : 'student' as const
    const findMap = () => tx.select({ classId: lmsClasses.classId, orgId: classes.organizationId }).from(lmsClasses)
      .innerJoin(classes, eq(classes.id, lmsClasses.classId))
      .where(and(eq(lmsClasses.provider, LMS_PROVIDER), eq(lmsClasses.course, c.course), eq(lmsClasses.section, c.section))).limit(1)
    let [map] = await findMap()
    if (!map) {
      const slug = `${LMS_ORG_PREFIX}${createHash('sha256').update(`${c.course}:${c.section}`).digest('hex').slice(0, 32)}`
      await tx.insert(organizations).values({ name: `Çevrimiçi Üniversite · ${COURSE_NAMES[c.course]} · ${c.section}`, slug }).onConflictDoNothing()
      const [org] = await tx.select({ id: organizations.id }).from(organizations).where(eq(organizations.slug, slug)).limit(1)
      const [cls] = await tx.insert(classes).values({
        organizationId: org.id, name: `${COURSE_NAMES[c.course]} · ${c.section}`, joinCode: await uniqueJoinCode(tx as unknown as Db),
        teacherId: c.role === 'teacher' ? userId : null,
      }).returning({ id: classes.id })
      await tx.insert(lmsClasses).values({ provider: LMS_PROVIDER, course: c.course, section: c.section, classId: cls.id }).onConflictDoNothing()
      ;[map] = await findMap()
      if (map.classId !== cls.id) await tx.delete(classes).where(eq(classes.id, cls.id))
    }
    const classId = map.classId
    // kurum rolü jetona eşitlenir (sahip/yönetici rolüne dokunulmaz)
    await tx.insert(organizationMembers).values({ organizationId: map.orgId, userId, role: orgRole })
      .onConflictDoUpdate({ target: [organizationMembers.organizationId, organizationMembers.userId], set: { role: orgRole }, setWhere: sql`${organizationMembers.role} IN ('teacher','student')` })
    if (c.role === 'teacher') await tx.update(classes).set({ teacherId: userId }).where(and(eq(classes.id, classId), sql`${classes.teacherId} IS NULL`))
    await tx.insert(classMembers).values({ classId, userId, role: orgRole })
      .onConflictDoUpdate({ target: [classMembers.classId, classMembers.userId], set: { role: orgRole } })
    if (c.role === 'student') {
      // Öğretmenlikten çıkarılan kişi bütün LMS şubelerindeki öğretmen yetkisini kaybeder (yalnız bu şubede değil).
      const lmsClassIds = sql`(SELECT ${lmsClasses.classId} FROM ${lmsClasses} WHERE ${lmsClasses.provider} = ${LMS_PROVIDER})`
      await tx.update(organizationMembers).set({ role: 'student' }).where(and(eq(organizationMembers.userId, userId), eq(organizationMembers.role, 'teacher'),
        sql`${organizationMembers.organizationId} IN (SELECT ${classes.organizationId} FROM ${classes} WHERE ${classes.id} IN ${lmsClassIds})`))
      await tx.update(classMembers).set({ role: 'student' }).where(and(eq(classMembers.userId, userId), eq(classMembers.role, 'teacher'), sql`${classMembers.classId} IN ${lmsClassIds}`))
      await tx.update(classes).set({ teacherId: null }).where(and(eq(classes.teacherId, userId), sql`${classes.id} IN ${lmsClassIds}`))
    }
    return { ok: true as const, userId, classId, next: lmsNext(c.course, c.role, classId) }
  })
}
