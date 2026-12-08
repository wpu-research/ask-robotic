// Sınıf yönetimi: öğrenci adı düzenleme, sınıftan çıkarma, sınıf değiştirme, arşivleme.
// Yetki kontrolü çağıranın işi (requireClassStaff); burada her işlem yine sınıf/kurum kapsamıyla sınırlıdır.
import { and, classes, classMembers, eq, organizationMembers, sql, users, type Db } from '@ask/db'
import { fullName, parseRoster } from './roster'

export type OpResult = { ok: true } | { ok: false; status: 400 | 404 | 409; error: string }

/** Sınıfın öğretmen-oluşturduğu (QR/resimli giriş) öğrencisi; e-postayla kendi hesabını açmış öğrencinin adına dokunulmaz. */
async function ownStudent(db: Db, classId: string, studentId: string) {
  const [r] = await db.select({ id: users.id, loginMode: users.loginMode }).from(classMembers)
    .innerJoin(users, eq(users.id, classMembers.userId))
    .where(and(eq(classMembers.classId, classId), eq(classMembers.userId, studentId), eq(classMembers.role, 'student'))).limit(1)
  return r ?? null
}

export async function renameStudent(db: Db, classId: string, studentId: string, rawName: unknown): Promise<OpResult> {
  const names = typeof rawName === 'string' ? parseRoster(rawName.replace(/\n/g, ' ')) : []
  const name = names.length === 1 ? fullName(names[0]) : ''
  if (name.length < 1 || name.length > 80) return { ok: false, status: 400, error: 'Ad 1-80 karakter olmalı' }
  const s = await ownStudent(db, classId, studentId)
  if (!s) return { ok: false, status: 404, error: 'Öğrenci bu sınıfta değil' }
  if (s.loginMode === 'email') return { ok: false, status: 409, error: 'E-postayla giriş yapan öğrencinin adını yalnız kendisi değiştirebilir' }
  await db.update(users).set({ name }).where(eq(users.id, studentId))
  return { ok: true }
}

/** Öğrenciyi sınıftan çıkarır. Okulda başka sınıfı kalmadıysa okul üyeliği de kalkar (lisans koltuğu boşalır); hesap silinmez. */
export async function removeStudent(db: Db, cls: { id: string; organizationId: string }, studentId: string): Promise<OpResult> {
  const s = await ownStudent(db, cls.id, studentId)
  if (!s) return { ok: false, status: 404, error: 'Öğrenci bu sınıfta değil' }
  await db.transaction(async (tx) => {
    const t = tx as unknown as Db
    await t.delete(classMembers).where(and(eq(classMembers.classId, cls.id), eq(classMembers.userId, studentId), eq(classMembers.role, 'student')))
    const others = await t.select({ c: classMembers.classId }).from(classMembers)
      .innerJoin(classes, eq(classes.id, classMembers.classId))
      .where(and(eq(classMembers.userId, studentId), eq(classes.organizationId, cls.organizationId), sql`${classMembers.classId} <> ${cls.id}`)).limit(1)
    if (!others.length) {
      await t.delete(organizationMembers).where(and(
        eq(organizationMembers.organizationId, cls.organizationId), eq(organizationMembers.userId, studentId), eq(organizationMembers.role, 'student')))
    }
  })
  return { ok: true }
}

/** Öğrenciyi aynı okulun başka (arşivlenmemiş) sınıfına taşır. Başka okulun sınıfı 404. */
export async function moveStudent(db: Db, cls: { id: string; organizationId: string }, studentId: string, targetClassId: string): Promise<OpResult> {
  if (targetClassId === cls.id) return { ok: false, status: 400, error: 'Öğrenci zaten bu sınıfta' }
  const [target] = await db.select().from(classes)
    .where(and(eq(classes.id, targetClassId), eq(classes.organizationId, cls.organizationId))).limit(1)
  if (!target) return { ok: false, status: 404, error: 'Hedef sınıf bu okulda bulunamadı' }
  if (target.archived) return { ok: false, status: 409, error: 'Arşivlenmiş sınıfa öğrenci taşınamaz' }
  const s = await ownStudent(db, cls.id, studentId)
  if (!s) return { ok: false, status: 404, error: 'Öğrenci bu sınıfta değil' }
  await db.transaction(async (tx) => {
    const t = tx as unknown as Db
    await t.insert(classMembers).values({ classId: target.id, userId: studentId, role: 'student' }).onConflictDoNothing()
    await t.delete(classMembers).where(and(eq(classMembers.classId, cls.id), eq(classMembers.userId, studentId), eq(classMembers.role, 'student')))
  })
  return { ok: true }
}

export async function setClassArchived(db: Db, classId: string, archived: boolean) {
  await db.update(classes).set({ archived }).where(eq(classes.id, classId))
}
