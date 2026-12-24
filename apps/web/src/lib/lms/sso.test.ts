import { describe, expect, it } from 'vitest'
import { classes, classMembers, eq, lmsLinks, organizationMembers, users } from '@ask/db'
import { createTestDb } from '../test-db'
import { requireClassStaff } from '../class-access'
import { listTeacherClasses } from '../classroom'
import { gradeProject, openProject, submitProject } from '../rover/projects'
import { consumeSso } from './sso'
import { listLmsGrades } from './grades'
import type { LmsClaims } from './token'

let n = 0
const claims = (over: Partial<LmsClaims> = {}): LmsClaims => {
  const now = Math.floor(Date.now() / 1000)
  return { v: 1, sub: 'sb-ogr-1', name: 'Ayşe Öğrenci', role: 'student', course: 'esof323', section: '2026-guz-1', iat: now, exp: now + 120, jti: `j${++n}`, ...over }
}

describe('LMS tek giriş (PGlite)', () => {
  it('öğrenciyi hesap, kurum ve sınıfla açar; rover final projesine yönlendirir', async () => {
    const db = await createTestDb()
    const r = await consumeSso(db, claims())
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.next).toBe(`/rover?robot=rover&sinif=${r.classId}`)
    const [u] = await db.select().from(users).where(eq(users.id, r.userId))
    expect(u.role).toBe('student')
    expect(u.email ?? null).toBeNull()
    const [m] = await db.select().from(classMembers).where(eq(classMembers.userId, r.userId))
    expect(m.classId).toBe(r.classId)
    expect(m.role).toBe('student')
    // öğrenci sınıfın personeli değildir
    expect((await requireClassStaff(db, r.userId, r.classId)).ok).toBe(false)
  })

  it('aynı jeton ikinci kez kullanılamaz', async () => {
    const db = await createTestDb()
    const c = claims()
    expect((await consumeSso(db, c)).ok).toBe(true)
    const again = await consumeSso(db, c)
    expect(again.ok).toBe(false)
  })

  it('aynı kişi yeniden girince aynı hesap, aynı şube aynı sınıf; başka şube başka sınıf', async () => {
    const db = await createTestDb()
    const a1 = await consumeSso(db, claims())
    const a2 = await consumeSso(db, claims())
    const b = await consumeSso(db, claims({ sub: 'sb-ogr-2', name: 'Bora' }))
    const c = await consumeSso(db, claims({ sub: 'sb-ogr-3', name: 'Can', section: '2026-guz-2' }))
    if (!a1.ok || !a2.ok || !b.ok || !c.ok) throw new Error('giriş başarısız')
    expect(a2.userId).toBe(a1.userId)
    expect(b.userId).not.toBe(a1.userId)
    expect(b.classId).toBe(a1.classId)
    expect(c.classId).not.toBe(a1.classId)
    expect((await db.select().from(lmsLinks)).length).toBe(3)
  })

  it('aynı adlı mevcut (LMS dışı) hesaba bağlanmaz ve ona dokunmaz', async () => {
    const db = await createTestDb()
    const [old] = await db.insert(users).values({ name: 'Ayşe Öğrenci', username: 'ayse', role: 'admin' }).returning()
    const r = await consumeSso(db, claims())
    if (!r.ok) throw new Error('giriş başarısız')
    expect(r.userId).not.toBe(old.id)
    const [still] = await db.select().from(users).where(eq(users.id, old.id))
    expect(still.role).toBe('admin')
  })

  it('öğretmen yalnız kendi şubesinin sınıfını yönetir', async () => {
    const db = await createTestDb()
    const t1 = await consumeSso(db, claims({ sub: 'sb-hoca-1', name: 'Hoca Bir', role: 'teacher' }))
    const t2 = await consumeSso(db, claims({ sub: 'sb-hoca-2', name: 'Hoca İki', role: 'teacher', section: '2026-guz-2' }))
    if (!t1.ok || !t2.ok) throw new Error('giriş başarısız')
    expect(t1.next).toBe(`/ogretmen/sinif/${t1.classId}/rover`)
    expect((await requireClassStaff(db, t1.userId, t1.classId)).ok).toBe(true)
    expect((await requireClassStaff(db, t2.userId, t2.classId)).ok).toBe(true)
    expect((await requireClassStaff(db, t2.userId, t1.classId)).ok).toBe(false)
    expect((await requireClassStaff(db, t1.userId, t2.classId)).ok).toBe(false)
    const [cls] = await db.select().from(classes).where(eq(classes.id, t1.classId))
    expect(cls.teacherId).toBe(t1.userId)
  })

  it('öğretmen panelindeki sınıf listesi başka şubeyi (sınıf kodu, öğrenciler) göstermez', async () => {
    const db = await createTestDb()
    const t1 = await consumeSso(db, claims({ sub: 'sb-hoca-1', role: 'teacher' }))
    const t2 = await consumeSso(db, claims({ sub: 'sb-hoca-2', role: 'teacher', section: '2026-guz-2' }))
    const t3 = await consumeSso(db, claims({ sub: 'sb-hoca-3', role: 'teacher', course: 'esof301' }))
    await consumeSso(db, claims({ sub: 'sb-ogr-9', section: '2026-guz-2' }))
    if (!t1.ok || !t2.ok || !t3.ok) throw new Error('giriş başarısız')
    expect((await listTeacherClasses(db, t1.userId)).map((c) => c.id)).toEqual([t1.classId])
    expect((await listTeacherClasses(db, t2.userId)).map((c) => c.id)).toEqual([t2.classId])
    expect((await listTeacherClasses(db, t3.userId)).map((c) => c.id)).toEqual([t3.classId])
    const [c1] = await db.select().from(classes).where(eq(classes.id, t1.classId))
    const [c2] = await db.select().from(classes).where(eq(classes.id, t2.classId))
    expect(c1.organizationId).not.toBe(c2.organizationId)
    // iki şubede ders veren öğretmen ikisini de görür
    const both = await consumeSso(db, claims({ sub: 'sb-hoca-1', role: 'teacher', section: '2026-guz-2' }))
    if (!both.ok) throw new Error('giriş başarısız')
    expect((await listTeacherClasses(db, t1.userId)).map((c) => c.id).sort()).toEqual([t1.classId, t2.classId].sort())
    // öğrenciye düşünce her iki şubede de yetki biter
    await consumeSso(db, claims({ sub: 'sb-hoca-1', role: 'student' }))
    expect(await listTeacherClasses(db, t1.userId)).toEqual([])
    expect((await requireClassStaff(db, t1.userId, t2.classId)).ok).toBe(false)
    expect((await requireClassStaff(db, t2.userId, t2.classId)).ok).toBe(true)
  })

  it('öğretmenlikten çıkarılan kişi sonraki girişte yetkisini kaybeder', async () => {
    const db = await createTestDb()
    const t = await consumeSso(db, claims({ sub: 'sb-hoca-1', role: 'teacher' }))
    if (!t.ok) throw new Error('giriş başarısız')
    expect((await requireClassStaff(db, t.userId, t.classId)).ok).toBe(true)
    const s = await consumeSso(db, claims({ sub: 'sb-hoca-1', role: 'student' }))
    if (!s.ok) throw new Error('giriş başarısız')
    expect(s.userId).toBe(t.userId)
    expect((await requireClassStaff(db, t.userId, t.classId)).ok).toBe(false)
    const [om] = await db.select().from(organizationMembers).where(eq(organizationMembers.userId, t.userId))
    expect(om.role).toBe('student')
    const [cls] = await db.select().from(classes).where(eq(classes.id, t.classId))
    expect(cls.teacherId).toBeNull()
  })

  it('ESOF 323 sınıfında robot seçimi rover\'a kilitli', async () => {
    const db = await createTestDb()
    const a = await consumeSso(db, claims())
    const b = await consumeSso(db, claims({ sub: 'sb-ogr-2', name: 'İkinci' }))
    if (!a.ok || !b.ok) throw new Error('giriş başarısız')
    const none = await openProject(db, a.userId, a.classId)
    expect(none.ok && none.project?.task).toMatchObject({ robot: 'rover' })
    const dog = await openProject(db, b.userId, b.classId, Math.random, 'kopek')
    expect(dog.ok && dog.project?.task).toMatchObject({ robot: 'rover' })
  })

  it('rover notu dış kimlik ve şubeyle geri döner', async () => {
    const db = await createTestDb()
    const s = await consumeSso(db, claims())
    const t = await consumeSso(db, claims({ sub: 'sb-hoca-1', name: 'Hoca', role: 'teacher' }))
    if (!s.ok || !t.ok) throw new Error('giriş başarısız')
    const p = await openProject(db, s.userId, s.classId, Math.random, 'rover')
    if (!p.ok || !p.project) throw new Error('proje açılamadı')
    expect((await listLmsGrades(db, 'esof323'))[0]).toMatchObject({ externalId: 'sb-ogr-1', section: '2026-guz-1', status: 'taslak', grade: null })
    const sub = await submitProject(db, s.userId, p.project.id)
    if (sub.ok) {
      const g = await gradeProject(db, s.classId, p.project.id, t.userId, { rubric: { mekanik: 80, elektronik: 80, yazilim: 80, senaryo: 80, rapor: 80 } })
      expect(g.ok).toBe(true)
      const [row] = await listLmsGrades(db, 'esof323', { userId: s.userId, classId: s.classId })
      expect(row).toMatchObject({ externalId: 'sb-ogr-1', course: 'esof323', status: 'notlandi', grade: 80 })
    }
    expect(await listLmsGrades(db, 'esof301')).toEqual([])
  })
})
