import { beforeAll, describe, expect, it } from 'vitest'
import { classMembers, eq, and, licenses, organizationMembers, users, classes, type Db } from '@ask/db'
import { createTestDb } from './test-db'
import { ADMIN_ROLES, requireClassStaff, requireOrgStaff } from './class-access'
import { addStudents, createClass, createSchool, freeSeats } from './classroom'
import { acceptInvite, createInvite, listInvites, listStaff, previewInvite, removeStaff, revokeInvite } from './org-staff'
import { moveStudent, removeStudent, renameStudent, setClassArchived } from './class-manage'
import { createLicense, validateLicenseInput } from './license-admin'

let db: Db
const user = async (o: Partial<typeof users.$inferInsert> = {}) =>
  (await db.insert(users).values({ name: 'Öğretmen', email: `${crypto.randomUUID()}@t.co`, ...o }).returning())[0]
const school = async (name: string) => {
  const owner = await user({ role: 'teacher' })
  const { org, cls } = await createSchool(db, owner.id, { schoolName: name, name: '7-A', gradeLevel: 7 })
  return { owner, org, cls }
}

beforeAll(async () => { db = await createTestDb() })

describe('öğretmen daveti', () => {
  it('davet kabul edilince teacher üyeliği oluşur; tek kullanımlık; kullanıcı rolü teacher olur', async () => {
    const { owner, org } = await school('Davet Okulu')
    const inv = await createInvite(db, org.id, owner.id)
    expect(await listInvites(db, org.id)).toHaveLength(1)
    expect((await previewInvite(db, inv.token))?.orgId).toBe(org.id)
    const t2 = await user({ role: 'parent' })
    const r = await acceptInvite(db, t2.id, inv.token)
    expect(r).toMatchObject({ ok: true, already: false })
    const [m] = await db.select().from(organizationMembers).where(and(eq(organizationMembers.userId, t2.id), eq(organizationMembers.organizationId, org.id)))
    expect(m.role).toBe('teacher')
    expect((await db.select().from(users).where(eq(users.id, t2.id)))[0].role).toBe('teacher')
    expect((await requireOrgStaff(db, t2.id, org.id)).ok).toBe(true)
    expect((await requireOrgStaff(db, t2.id, org.id, ADMIN_ROLES)).ok).toBe(false) // davetli öğretmen davet üretemez
    // ikinci kullanım
    const t3 = await user()
    expect(await acceptInvite(db, t3.id, inv.token)).toMatchObject({ ok: false, status: 400 })
    expect(await previewInvite(db, inv.token)).toBeNull()
    expect(await listInvites(db, org.id)).toHaveLength(0)
  })
  it('süresi dolmuş, iptal edilmiş ve uydurma kod reddedilir; QR hesabı kabul edemez', async () => {
    const { owner, org } = await school('Davet 2')
    const old = await createInvite(db, org.id, owner.id, new Date('2020-01-01'))
    const u = await user()
    expect((await acceptInvite(db, u.id, old.token)).ok).toBe(false)
    const inv = await createInvite(db, org.id, owner.id)
    expect(await revokeInvite(db, org.id, inv.id)).toBe(true)
    expect((await acceptInvite(db, u.id, inv.token)).ok).toBe(false)
    expect((await acceptInvite(db, u.id, 'uydurma')).ok).toBe(false)
    const inv2 = await createInvite(db, org.id, owner.id)
    const qr = await user({ email: null, username: 'q-1', loginMode: 'qr', role: 'student' })
    expect(await acceptInvite(db, qr.id, inv2.token)).toMatchObject({ ok: false, status: 403 })
    expect(await previewInvite(db, inv2.token)).not.toBeNull() // reddedilen kabul daveti yakmaz
  })
  it('başka okulun daveti iptal edilemez', async () => {
    const a = await school('A Okulu'); const b = await school('B Okulu')
    const inv = await createInvite(db, a.org.id, a.owner.id)
    expect(await revokeInvite(db, b.org.id, inv.id)).toBe(false)
  })
})

describe('personel çıkarma', () => {
  it('sahip çıkarılamaz, kendini çıkaramaz, yönetici yalnız öğretmeni çıkarır; sınıf üyelikleri temizlenir', async () => {
    const { owner, org, cls } = await school('Personel Okulu')
    const t = await user(); const adm = await user()
    await db.insert(organizationMembers).values([{ organizationId: org.id, userId: t.id, role: 'teacher' }, { organizationId: org.id, userId: adm.id, role: 'admin' }])
    const c2 = await createClass(db, org.id, t.id, { name: '8-B', gradeLevel: 8 })
    expect((await removeStaff(db, org.id, owner.id, 'owner', owner.id)).ok).toBe(false) // kendini
    expect((await removeStaff(db, org.id, adm.id, 'admin', owner.id)).ok).toBe(false) // sahip
    const adm2 = await user()
    await db.insert(organizationMembers).values({ organizationId: org.id, userId: adm2.id, role: 'admin' })
    expect((await removeStaff(db, org.id, adm.id, 'admin', adm2.id)).ok).toBe(false) // yönetici yöneticiyi
    expect((await removeStaff(db, org.id, adm.id, 'admin', t.id)).ok).toBe(true) // yönetici öğretmeni
    const [row] = await db.select().from(classes).where(eq(classes.id, c2.id))
    expect(row.teacherId).toBeNull()
    expect(await db.select().from(classMembers).where(and(eq(classMembers.classId, c2.id), eq(classMembers.userId, t.id)))).toHaveLength(0)
    expect((await removeStaff(db, org.id, adm.id, 'admin', t.id)).ok).toBe(false) // artık üye değil
    expect((await removeStaff(db, org.id, owner.id, 'owner', adm2.id)).ok).toBe(true) // sahip yöneticiyi
    expect((await listStaff(db, org.id)).map((s) => s.role).sort()).toEqual(['admin', 'owner'])
    expect((await requireClassStaff(db, t.id, cls.id)).ok).toBe(false)
  })
})

describe('öğrenci yönetimi', () => {
  it('ad düzenler, taşır, çıkarır; başka okulun sınıfına dokunamaz', async () => {
    const a = await school('Okul A'); const b = await school('Okul B')
    const a2 = await createClass(db, a.org.id, a.owner.id, { name: '7-B', gradeLevel: 7 })
    const [s] = await addStudents(db, a.cls, [{ first: 'Ada', last: 'Kaya' }])
    expect((await renameStudent(db, a.cls.id, s.id, 'Ada Yıldız')).ok).toBe(true)
    expect((await db.select().from(users).where(eq(users.id, s.id)))[0].name).toBe('Ada Yıldız')
    expect((await renameStudent(db, a.cls.id, s.id, '   ')).ok).toBe(false)
    // başka sınıf kimliğiyle öğrenciye ulaşılamaz
    expect(await renameStudent(db, a2.id, s.id, 'Hack')).toMatchObject({ ok: false, status: 404 })
    // başka okula taşıma reddedilir
    expect(await moveStudent(db, a.cls, s.id, b.cls.id)).toMatchObject({ ok: false, status: 404 })
    expect(await moveStudent(db, a.cls, s.id, a.cls.id)).toMatchObject({ ok: false, status: 400 })
    // B okulu öğretmeni A'nın sınıfına yetkisiz
    expect((await requireClassStaff(db, b.owner.id, a.cls.id)).ok).toBe(false)
    expect(await moveStudent(db, b.cls, s.id, a2.id)).toMatchObject({ ok: false, status: 404 }) // A sınıfı B'nin değil
    expect(await moveStudent(db, a.cls, s.id, a2.id)).toEqual({ ok: true })
    expect(await db.select().from(classMembers).where(and(eq(classMembers.classId, a.cls.id), eq(classMembers.userId, s.id)))).toHaveLength(0)
    expect(await db.select().from(classMembers).where(and(eq(classMembers.classId, a2.id), eq(classMembers.userId, s.id)))).toHaveLength(1)
    // arşivli sınıfa taşınamaz
    await setClassArchived(db, a.cls.id, true)
    expect(await moveStudent(db, a2, s.id, a.cls.id)).toMatchObject({ ok: false, status: 409 })
    await setClassArchived(db, a.cls.id, false)
    expect((await db.select().from(classes).where(eq(classes.id, a.cls.id)))[0].archived).toBe(false)
    // çıkarma: son sınıftan çıkınca okul üyeliği de kalkar, hesap durur
    expect(await removeStudent(db, a2, s.id)).toEqual({ ok: true })
    expect(await db.select().from(organizationMembers).where(and(eq(organizationMembers.userId, s.id), eq(organizationMembers.organizationId, a.org.id)))).toHaveLength(0)
    expect(await db.select().from(users).where(eq(users.id, s.id))).toHaveLength(1)
    expect(await removeStudent(db, a2, s.id)).toMatchObject({ ok: false, status: 404 })
  })
  it('başka sınıfta kalan öğrencinin okul üyeliği çıkarmada korunur; e-postalı öğrencinin adı değişmez', async () => {
    const a = await school('Okul C')
    const a2 = await createClass(db, a.org.id, a.owner.id, { name: '9-A', gradeLevel: 9 })
    const [s] = await addStudents(db, a.cls, [{ first: 'Can', last: 'Er' }])
    await db.insert(classMembers).values({ classId: a2.id, userId: s.id, role: 'student' })
    expect(await removeStudent(db, a.cls, s.id)).toEqual({ ok: true })
    expect(await db.select().from(organizationMembers).where(and(eq(organizationMembers.userId, s.id), eq(organizationMembers.organizationId, a.org.id)))).toHaveLength(1)
    const mail = await user({ role: 'student', name: 'Eposta Öğrenci' })
    await db.insert(classMembers).values({ classId: a.cls.id, userId: mail.id, role: 'student' })
    expect(await renameStudent(db, a.cls.id, mail.id, 'Yeni Ad')).toMatchObject({ ok: false, status: 409 })
  })
})

describe('pilot lisansı', () => {
  it('doğrulama ve oluşturma; koltuk sınırı devreye girer', async () => {
    const { org } = await school('Lisans Okulu')
    expect(await freeSeats(db, org.id)).toBeNull()
    const bad = (o: object) => validateLicenseInput({ organizationId: org.id, seats: 30, startsAt: '2026-09-01', endsAt: '2027-06-30', ...o })
    expect(bad({}).ok).toBe(true)
    expect(bad({ seats: 0 }).ok).toBe(false)
    expect(bad({ seats: 1.5 }).ok).toBe(false)
    expect(bad({ seats: 99999 }).ok).toBe(false)
    expect(bad({ endsAt: '2026-08-01' }).ok).toBe(false)
    expect(bad({ startsAt: 'x' }).ok).toBe(false)
    expect(bad({ organizationId: 'abc' }).ok).toBe(false)
    const v = bad({ startsAt: '2020-01-01', endsAt: '2099-01-01', seats: 5 })
    if (!v.ok) throw new Error('beklenmiyordu')
    const lic = await createLicense(db, v.value)
    expect(lic?.planId).toBe('school')
    expect(await freeSeats(db, org.id)).toBe(5)
    expect((await db.select().from(licenses).where(eq(licenses.organizationId, org.id)))).toHaveLength(1)
    expect(await createLicense(db, { ...v.value, organizationId: crypto.randomUUID() })).toBeNull()
  })
})
