import { beforeAll, describe, expect, it } from 'vitest'
import { assignments, classes, classMembers, learningEvents, organizations, users, type Db } from '@ask/db'
import { dueState, listStudentAssignments, sortAssignments, statusOf, type StudentAssignment } from './student-assignments'
import { shouldSendToBasla } from './profile-gate'
import { createTestDb } from './test-db'

const now = new Date('2026-12-08T10:00:00Z')
const gun = 24 * 60 * 60 * 1000

describe('saf yardımcılar', () => {
  it('teslim durumu: gecikti / ≤2 gün / normal / tarihsiz; tamam olan vurgulanmaz', () => {
    expect(dueState(null, now)).toBe('yok')
    expect(dueState(new Date(now.getTime() - 1), now)).toBe('gecikti')
    expect(dueState(new Date(now.getTime() + 2 * gun), now)).toBe('yaklasiyor')
    expect(dueState(new Date(now.getTime() + 2 * gun + 1), now)).toBe('normal')
    expect(dueState(new Date(now.getTime() + gun), now, 'tamam')).toBe('normal')
  })
  it('durum ve sıralama', () => {
    expect(statusOf(0, 3)).toBe('baslanmadi')
    expect(statusOf(1, 3)).toBe('devam')
    expect(statusOf(3, 3)).toBe('tamam')
    expect(statusOf(1, 3, true)).toBe('tamam')
    const mk = (id: string, status: StudentAssignment['status'], d: number | null) =>
      ({ id, title: id, className: 'x', dueAt: d == null ? null : new Date(now.getTime() + d * gun), status, due: 'normal', href: null, done: 0, total: 1 }) as StudentAssignment
    expect(sortAssignments([mk('c', 'tamam', 1), mk('b', 'devam', null), mk('a', 'baslanmadi', 3), mk('z', 'baslanmadi', 1)]).map((x) => x.id)).toEqual(['z', 'a', 'b', 'c'])
  })
  it('/bugun kapısı: yalnız misafir ve profilsiz', () => {
    expect(shouldSendToBasla('guest', null)).toBe(true)
    expect(shouldSendToBasla('guest', undefined)).toBe(false)
    expect(shouldSendToBasla('guest', { age: 8 })).toBe(false)
    expect(shouldSendToBasla('user', null)).toBe(false)
    expect(shouldSendToBasla('loading', null)).toBe(false)
  })
})

describe('listStudentAssignments (yetki + ilerleme)', () => {
  let db: Db
  beforeAll(async () => { db = await createTestDb() })
  const user = async () => (await db.insert(users).values({ name: 'K', email: `${crypto.randomUUID()}@t.co` }).returning())[0]

  it('yalnız üyesi olunan sınıfın ödevleri; ilerleme learning_events\'ten', async () => {
    const [org] = await db.insert(organizations).values({ name: 'Okul', slug: 'okul-odevlerim' }).returning()
    const [benim] = await db.insert(classes).values({ organizationId: org.id, name: '6-A', joinCode: 'OVL001' }).returning()
    const [baska] = await db.insert(classes).values({ organizationId: org.id, name: '6-B', joinCode: 'OVL002' }).returning()
    const ogr = await user(); const diger = await user()
    await db.insert(classMembers).values([{ classId: benim.id, userId: ogr.id }, { classId: baska.id, userId: diger.id }])
    await db.insert(assignments).values([
      { classId: benim.id, courseSlug: 'drone', unitNo: 1, dueAt: new Date(now.getTime() + gun) },
      { classId: baska.id, courseSlug: 'drone', unitNo: 2 },
    ])
    expect(await listStudentAssignments(db, (await user()).id, now)).toEqual([])
    const r = await listStudentAssignments(db, ogr.id, now)
    expect(r).toHaveLength(1)
    expect(r[0]).toMatchObject({ className: '6-A', status: 'baslanmadi', due: 'yaklasiyor' })
    expect(r[0].href).toContain('/drone/')
    await db.insert(learningEvents).values({ userId: ogr.id, clientId: 'c1', itemId: 'drone.u01.q1', outcomeIds: ['drone.u01'], correct: true, verified: true, source: 'drone-quiz', at: now })
    expect((await listStudentAssignments(db, ogr.id, now))[0].status).toBe('devam')
  })

  it('öğretmen üyeliği öğrenci ödevi sayılmaz', async () => {
    const [org] = await db.insert(organizations).values({ name: 'Okul2', slug: 'okul-odevlerim2' }).returning()
    const [c] = await db.insert(classes).values({ organizationId: org.id, name: '7-A', joinCode: 'OVL003' }).returning()
    const t = await user()
    await db.insert(classMembers).values({ classId: c.id, userId: t.id, role: 'teacher' })
    await db.insert(assignments).values({ classId: c.id, courseSlug: 'drone', unitNo: 1 })
    expect(await listStudentAssignments(db, t.id, now)).toEqual([])
  })
})
