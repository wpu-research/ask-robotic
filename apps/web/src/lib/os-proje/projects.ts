// ESOF 301 final projesi veri katmanı. Yetki: öğrenci yalnız kendi projesi; öğretmen sınıf yetkisini API'de geçtikten sonra o sınıfın projeleri.
import { and, asc, classMembers, eq, isNull, osProjects, sql, users, type Db } from '@ask/db'
import { MAX_OS_DATA_BYTES, MAX_OS_REPORT_BYTES, type OsTask } from './contract'
import { canEdit, canGrade, isOsTask, newSeed, osGradeOf, pickOsKind } from './task'

export type OsRow = typeof osProjects.$inferSelect
type Result<T = object> = ({ ok: true } & T) | { ok: false; status: 400 | 403 | 404 | 409; error: string }
const fail = (status: 400 | 403 | 404 | 409, error: string) => ({ ok: false as const, status, error })
const sizeOf = (v: unknown) => new TextEncoder().encode(JSON.stringify(v)).length
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)

async function findOwn(db: Db, userId: string, classId: string | null) {
  const [row] = await db.select().from(osProjects)
    .where(and(eq(osProjects.userId, userId), classId ? eq(osProjects.classId, classId) : isNull(osProjects.classId))).limit(1)
  return row ?? null
}
async function kindCounts(db: Db, classId: string) {
  const rows = await db.select({ kind: sql<string>`${osProjects.task}->>'kind'`, n: sql<number>`count(*)::int` })
    .from(osProjects).where(eq(osProjects.classId, classId)).groupBy(sql`${osProjects.task}->>'kind'`)
  return Object.fromEntries(rows.map((r) => [r.kind, Number(r.n)]))
}

/** Projeyi açar; yoksa 10 başlıktan birini (sınıfta dengeli) ve kişisel tohumu atayarak oluşturur. */
export async function openOsProject(db: Db, userId: string, classId: string | null, rand: () => number = Math.random): Promise<Result<{ project: OsRow }>> {
  if (classId) {
    const [m] = await db.select({ id: classMembers.userId }).from(classMembers)
      .where(and(eq(classMembers.classId, classId), eq(classMembers.userId, userId))).limit(1)
    if (!m) return fail(404, 'Sınıf bulunamadı')
  }
  const existing = await findOwn(db, userId, classId)
  if (existing) return { ok: true, project: existing }
  const task: OsTask = { kind: pickOsKind(classId ? await kindCounts(db, classId) : {}, rand), seed: newSeed(rand) }
  await db.insert(osProjects).values({ userId, classId, task }).onConflictDoNothing()
  const row = await findOwn(db, userId, classId)
  return row ? { ok: true, project: row } : fail(409, 'Proje açılamadı, yeniden dene')
}

export async function saveOsProject(db: Db, userId: string, id: string, patch: { data?: unknown; report?: unknown }): Promise<Result<{ updatedAt: Date }>> {
  const [row] = await db.select().from(osProjects).where(and(eq(osProjects.id, id), eq(osProjects.userId, userId))).limit(1)
  if (!row) return fail(404, 'Proje bulunamadı')
  if (!canEdit(row.status)) return fail(409, 'Teslim edilen proje değiştirilemez')
  const set: Partial<OsRow> = { updatedAt: new Date() }
  if (patch.data !== undefined) {
    if (!isObj(patch.data)) return fail(400, 'Geçersiz proje verisi')
    if (sizeOf(patch.data) > MAX_OS_DATA_BYTES) return fail(400, 'Proje dosyaları çok büyük')
    set.data = patch.data
  }
  if (patch.report !== undefined) {
    if (!isObj(patch.report)) return fail(400, 'Geçersiz rapor')
    if (sizeOf(patch.report) > MAX_OS_REPORT_BYTES) return fail(400, 'Rapor çok büyük')
    set.report = patch.report
  }
  await db.update(osProjects).set(set).where(eq(osProjects.id, id))
  return { ok: true, updatedAt: set.updatedAt! }
}

export async function submitOsProject(db: Db, userId: string, id: string): Promise<Result> {
  const [row] = await db.select().from(osProjects).where(and(eq(osProjects.id, id), eq(osProjects.userId, userId))).limit(1)
  if (!row) return fail(404, 'Proje bulunamadı')
  if (!row.classId) return fail(400, 'Teslim etmek için bir sınıfa katılmalısın')
  if (!canEdit(row.status)) return fail(409, 'Proje zaten teslim edildi')
  await db.update(osProjects).set({ status: 'teslim', submittedAt: new Date(), updatedAt: new Date() }).where(eq(osProjects.id, id))
  return { ok: true }
}

export async function classOsProjects(db: Db, classId: string) {
  return db.select({
    id: osProjects.id, userId: osProjects.userId, name: users.name, task: osProjects.task, status: osProjects.status,
    submittedAt: osProjects.submittedAt, grade: osProjects.grade, gradedAt: osProjects.gradedAt, updatedAt: osProjects.updatedAt,
  }).from(osProjects).innerJoin(users, eq(users.id, osProjects.userId)).where(eq(osProjects.classId, classId)).orderBy(asc(users.name))
}

export async function classOsProject(db: Db, classId: string, id: string) {
  const [row] = await db.select().from(osProjects).where(and(eq(osProjects.id, id), eq(osProjects.classId, classId))).limit(1)
  return row ?? null
}

export async function gradeOsProject(db: Db, classId: string, id: string, teacherId: string, input: { rubric: unknown; feedback?: unknown }): Promise<Result<{ grade: number }>> {
  const row = await classOsProject(db, classId, id)
  if (!row) return fail(404, 'Proje bulunamadı')
  if (!canGrade(row.status)) return fail(409, 'Yalnız teslim edilen proje notlanır')
  const g = osGradeOf(input.rubric)
  if (!g) return fail(400, 'Her ölçüt 0-100 arasında olmalı')
  const feedback = typeof input.feedback === 'string' ? input.feedback.slice(0, 4000) : row.feedback
  await db.update(osProjects).set({ status: 'notlandi', grade: g.grade, rubric: g.rubric, feedback, gradedBy: teacherId, gradedAt: new Date(), updatedAt: new Date() })
    .where(eq(osProjects.id, id))
  return { ok: true, grade: g.grade }
}

export async function returnOsProject(db: Db, classId: string, id: string, feedback: unknown): Promise<Result> {
  const row = await classOsProject(db, classId, id)
  if (!row) return fail(404, 'Proje bulunamadı')
  if (!canGrade(row.status)) return fail(409, 'Yalnız teslim edilen proje iade edilir')
  const fb = typeof feedback === 'string' && feedback.trim() ? feedback.slice(0, 4000) : null
  if (!fb) return fail(400, 'İade için ne düzeltilmesi gerektiğini yaz')
  await db.update(osProjects).set({ status: 'iade', feedback: fb, updatedAt: new Date() }).where(eq(osProjects.id, id))
  return { ok: true }
}

/** Öğretmen tek öğrencinin başlığını yeniden çeker. Notlanmış projede yapılmaz; dosyalar korunur. */
export async function rerollOsTask(db: Db, classId: string, id: string, rand: () => number = Math.random): Promise<Result<{ task: OsTask }>> {
  const row = await classOsProject(db, classId, id)
  if (!row) return fail(404, 'Proje bulunamadı')
  if (row.status === 'notlandi') return fail(409, 'Notlanmış projenin görevi değiştirilemez')
  const cur = isOsTask(row.task) ? row.task : null
  const counts = await kindCounts(db, classId)
  if (cur) counts[cur.kind] = Math.max(0, (counts[cur.kind] ?? 1) - 1)
  const task: OsTask = { kind: pickOsKind(counts, rand, cur?.kind), seed: newSeed(rand) }
  await db.update(osProjects).set({ task, updatedAt: new Date() }).where(eq(osProjects.id, id))
  return { ok: true, task }
}
