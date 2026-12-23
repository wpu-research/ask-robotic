import { describe, expect, it } from 'vitest'
import { classes, classMembers, organizations, users } from '@ask/db'
import { createTestDb } from '../test-db'
import { classProjects, gradeProject, openProject, rerollTask, returnProject, saveProject, submitProject } from './projects'
import { gradeOf, pickKind, TASK_KINDS } from './task'

async function setup() {
  const db = await createTestDb()
  const [org] = await db.insert(organizations).values({ name: 'Okul', slug: 'okul' }).returning()
  const [cls] = await db.insert(classes).values({ organizationId: org.id, name: '7-A', gradeLevel: 7, joinCode: 'KOD123' }).returning()
  const [other] = await db.insert(classes).values({ organizationId: org.id, name: '10-B', gradeLevel: 10, joinCode: 'KOD456' }).returning()
  const studs = await db.insert(users).values(Array.from({ length: 12 }, (_, i) => ({ name: `Ö${i}`, username: `o${i}` }))).returning()
  const [teacher] = await db.insert(users).values({ name: 'Öğretmen', username: 'ogr', role: 'teacher' }).returning()
  await db.insert(classMembers).values(studs.map((s) => ({ classId: cls.id, userId: s.id })))
  return { db, cls, other, studs, teacher }
}

describe('görev ve rubrik (saf)', () => {
  it('pickKind en az atanmış türü seçer', () => {
    expect(pickKind({ kasif: 2, cizgi: 2, labirent: 2, park: 2, isik: 1, kurtarma: 2 })).toBe('isik')
    expect(pickKind({}, () => 0, 'kasif')).not.toBe('kasif')
  })
  it('gradeOf ağırlıklı ortalama, geçersizde null', () => {
    expect(gradeOf({ mekanik: 100, elektronik: 100, yazilim: 100, senaryo: 100, rapor: 100 })?.grade).toBe(100)
    expect(gradeOf({ mekanik: 80, elektronik: 70, yazilim: 60, senaryo: 50, rapor: 90 })?.grade).toBe(Math.round((80 * 15 + 70 * 20 + 60 * 25 + 50 * 25 + 90 * 15) / 100))
    expect(gradeOf({ mekanik: 101, elektronik: 1, yazilim: 1, senaryo: 1, rapor: 1 })).toBeNull()
    expect(gradeOf({ mekanik: 50 })).toBeNull()
  })
})

describe('rover projesi (PGlite)', () => {
  it('sınıfta türler dengeli dağılır, tekrar açınca aynı görev gelir', async () => {
    const { db, cls, studs } = await setup()
    const tasks = []
    for (const s of studs) {
      const r = await openProject(db, s.id, cls.id, Math.random, 'rover')
      expect(r.ok).toBe(true)
      if (r.ok) tasks.push(r.project!.task)
    }
    for (const k of TASK_KINDS) expect(tasks.filter((t) => t.kind === k).length).toBe(2)
    expect(tasks.every((t) => t.level === 'orta')).toBe(true)
    const again = await openProject(db, studs[0].id, cls.id, Math.random, 'rover')
    expect(again.ok && again.project!.task).toEqual(tasks[0])
  })

  it('üye olmadığı sınıfta proje açamaz', async () => {
    const { db, other, studs } = await setup()
    const r = await openProject(db, studs[0].id, other.id, Math.random, 'rover')
    expect(r.ok).toBe(false)
  })

  it('kaydet → teslim → kilit → iade → yeniden teslim → not', async () => {
    const { db, cls, studs, teacher } = await setup()
    const o = await openProject(db, studs[0].id, cls.id, Math.random, 'rover')
    if (!o.ok) throw new Error('açılmadı')
    const id = o.project!.id
    expect((await saveProject(db, studs[1].id, id, { data: { a: 1 } })).ok).toBe(false)
    expect((await saveProject(db, studs[0].id, id, { data: { a: 1 }, report: { amac: 'x' } })).ok).toBe(true)
    expect((await saveProject(db, studs[0].id, id, { data: [] as unknown })).ok).toBe(false)
    expect((await submitProject(db, studs[0].id, id)).ok).toBe(true)
    expect((await saveProject(db, studs[0].id, id, { data: { a: 2 } })).ok).toBe(false)
    expect((await returnProject(db, cls.id, id, '')).ok).toBe(false)
    expect((await returnProject(db, cls.id, id, 'Raporu tamamla')).ok).toBe(true)
    expect((await saveProject(db, studs[0].id, id, { report: { amac: 'y' } })).ok).toBe(true)
    expect((await submitProject(db, studs[0].id, id)).ok).toBe(true)
    const rubric = { mekanik: 90, elektronik: 80, yazilim: 70, senaryo: 100, rapor: 60 }
    const g = await gradeProject(db, cls.id, id, teacher.id, { rubric, feedback: 'Güzel' })
    expect(g.ok && g.grade).toBe(gradeOf(rubric)!.grade)
    const list = await classProjects(db, cls.id)
    expect(list[0]).toMatchObject({ status: 'notlandi', name: 'Ö0' })
    expect((await rerollTask(db, cls.id, id)).ok).toBe(false)
  })

  it('başka sınıfın projesi notlanamaz; sınıfsız proje teslim edilemez', async () => {
    const { db, cls, other, studs, teacher } = await setup()
    const o = await openProject(db, studs[0].id, cls.id, Math.random, 'rover')
    if (!o.ok) throw new Error()
    await submitProject(db, studs[0].id, o.project!.id)
    const rubric = { mekanik: 1, elektronik: 1, yazilim: 1, senaryo: 1, rapor: 1 }
    expect((await gradeProject(db, other.id, o.project!.id, teacher.id, { rubric })).ok).toBe(false)
    const solo = await openProject(db, studs[1].id, null, Math.random, 'rover')
    if (!solo.ok) throw new Error()
    expect(solo.project!.classId).toBeNull()
    expect((await submitProject(db, studs[1].id, solo.project!.id)).ok).toBe(false)
  })

  it('görev yeniden çekilince tür değişir', async () => {
    const { db, cls, studs } = await setup()
    const o = await openProject(db, studs[0].id, cls.id, Math.random, 'rover')
    if (!o.ok) throw new Error()
    const r = await rerollTask(db, cls.id, o.project!.id)
    expect(r.ok && r.task.kind).not.toBe(o.project!.task.kind)
  })
})
