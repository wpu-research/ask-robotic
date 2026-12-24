// Rover projesi veri katmanı. Yetki: öğrenci yalnız kendi projesini; öğretmen sınıf yetkisini API'de (requireClassStaff) geçtikten sonra
// yalnız o sınıfın projelerini görür. Bu modül sınıf yetkisini değil, satırın sınıfa ve kullanıcıya aitliğini denetler.
import { and, asc, classes, classMembers, eq, isNull, lmsClasses, roverProjects, sql, users, type Db } from '@ask/db'
import {
  canEdit, canGrade, canSubmit, gradeOf, levelFor, MAX_DATA_BYTES, MAX_REPORT_BYTES, newSeed, pickKind,
  type TaskKind,
} from './task'
import type { KitTask, RobotId } from './kit'
import { isKitTask } from './task-check'
export { isKitTask }
import { kitOf } from './kits'

/** Kitin türleri arasından sınıfta en az atananı (dengeli dağılım). */
function pickKitKind(robot: RobotId, counts: Record<string, number>, rand: () => number, exclude?: string): string {
  const pool = kitOf(robot).taskKinds.filter((k) => k !== exclude)
  const min = Math.min(...pool.map((k) => counts[k] ?? 0))
  const least = pool.filter((k) => (counts[k] ?? 0) === min)
  return least[Math.floor(rand() * least.length) % least.length]
}

export type RoverRow = typeof roverProjects.$inferSelect
type Result<T = object> = ({ ok: true } & T) | { ok: false; status: 400 | 403 | 404 | 409; error: string }
const fail = (status: 400 | 403 | 404 | 409, error: string) => ({ ok: false as const, status, error })

/** Öğrencinin üye olduğu (arşivlenmemiş) sınıflar. */
export async function studentClasses(db: Db, userId: string) {
  return db.select({ id: classes.id, name: classes.name, gradeLevel: classes.gradeLevel }).from(classMembers)
    .innerJoin(classes, eq(classes.id, classMembers.classId))
    .where(and(eq(classMembers.userId, userId), eq(classMembers.role, 'student'), eq(classes.archived, false)))
    .orderBy(asc(classes.name))
}

async function findOwn(db: Db, userId: string, classId: string | null) {
  const [row] = await db.select().from(roverProjects)
    .where(and(eq(roverProjects.userId, userId), classId ? eq(roverProjects.classId, classId) : isNull(roverProjects.classId))).limit(1)
  return row ?? null
}

async function kindCounts(db: Db, classId: string, robot: RobotId) {
  const robotExpr = sql`coalesce(${roverProjects.task}->>'robot', 'rover')`
  const rows = await db.select({ kind: sql<string>`${roverProjects.task}->>'kind'`, n: sql<number>`count(*)::int` })
    .from(roverProjects).where(and(eq(roverProjects.classId, classId), sql`${robotExpr} = ${robot}`)).groupBy(sql`${roverProjects.task}->>'kind'`)
  return Object.fromEntries(rows.map((r) => [r.kind, Number(r.n)]))
}

/** Sınıf, çevrimiçi üniversitenin verilen dersine bağlı bir şube mi. */
export async function isLmsCourseClass(db: Db, classId: string, course: 'esof323' | 'esof301'): Promise<boolean> {
  const [r] = await db.select({ classId: lmsClasses.classId }).from(lmsClasses)
    .where(and(eq(lmsClasses.classId, classId), eq(lmsClasses.course, course))).limit(1)
  return !!r
}

/** Projeyi açar; yoksa seçilen robot için görev atayarak oluşturur. Proje yoksa ve robot seçilmemişse `project: null` döner
 *  (arayüz robot seçtirir). Sınıf verilirse öğrenci o sınıfın üyesi olmalı. */
export async function openProject(db: Db, userId: string, classId: string | null, rand: () => number = Math.random, robot?: RobotId): Promise<Result<{ project: RoverRow | null }>> {
  let level = levelFor(null)
  if (classId) {
    const [m] = await db.select({ gradeLevel: classes.gradeLevel }).from(classMembers)
      .innerJoin(classes, eq(classes.id, classMembers.classId))
      .where(and(eq(classMembers.classId, classId), eq(classMembers.userId, userId))).limit(1)
    if (!m) return fail(404, 'Sınıf bulunamadı')
    level = levelFor(m.gradeLevel)
  } else {
    const [u] = await db.select({ birthYear: users.birthYear }).from(users).where(eq(users.id, userId)).limit(1)
    if (u?.birthYear && new Date().getFullYear() - u.birthYear >= 15) level = 'lise'
  }
  const existing = await findOwn(db, userId, classId)
  if (existing) return { ok: true, project: existing }
  // ESOF 323 (çevrimiçi üniversite) sınıfında final yalnız rover: seçim ekranı çıkmaz, başka robot isteği de rover'a döner (yoksa not aktarılmaz).
  if (classId && (await isLmsCourseClass(db, classId, 'esof323'))) robot = 'rover'
  if (!robot) return { ok: true, project: null }
  const kind = robot === 'rover' ? pickKind(classId ? await kindCounts(db, classId, robot) : {}, rand) : pickKitKind(robot, classId ? await kindCounts(db, classId, robot) : {}, rand)
  const task: KitTask = { robot, kind, seed: newSeed(rand), level }
  await db.insert(roverProjects).values({ userId, classId, task }).onConflictDoNothing()
  const row = await findOwn(db, userId, classId)
  return row ? { ok: true, project: row } : fail(409, 'Proje açılamadı, yeniden dene')
}

const sizeOf = (v: unknown) => new TextEncoder().encode(JSON.stringify(v)).length
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)

/** Öğrencinin taslağını kaydeder (yalnız düzenlenebilir durumda). */
export async function saveProject(db: Db, userId: string, id: string, patch: { data?: unknown; report?: unknown }): Promise<Result<{ updatedAt: Date }>> {
  const [row] = await db.select().from(roverProjects).where(and(eq(roverProjects.id, id), eq(roverProjects.userId, userId))).limit(1)
  if (!row) return fail(404, 'Proje bulunamadı')
  if (!canEdit(row.status)) return fail(409, 'Teslim edilen proje değiştirilemez')
  const set: Partial<RoverRow> = { updatedAt: new Date() }
  if (patch.data !== undefined) {
    if (!isObj(patch.data)) return fail(400, 'Geçersiz proje verisi')
    if (sizeOf(patch.data) > MAX_DATA_BYTES) return fail(400, 'Proje verisi çok büyük')
    set.data = patch.data
  }
  if (patch.report !== undefined) {
    if (!isObj(patch.report)) return fail(400, 'Geçersiz rapor')
    if (sizeOf(patch.report) > MAX_REPORT_BYTES) return fail(400, 'Rapor çok büyük (görselleri küçült)')
    set.report = patch.report
  }
  await db.update(roverProjects).set(set).where(eq(roverProjects.id, id))
  return { ok: true, updatedAt: set.updatedAt! }
}

/** Teslim: sınıfa bağlı ve düzenlenebilir proje kilitlenir. */
export async function submitProject(db: Db, userId: string, id: string): Promise<Result> {
  const [row] = await db.select().from(roverProjects).where(and(eq(roverProjects.id, id), eq(roverProjects.userId, userId))).limit(1)
  if (!row) return fail(404, 'Proje bulunamadı')
  if (!row.classId) return fail(400, 'Teslim etmek için bir sınıfa katılmalısın')
  if (!canSubmit(row.status)) return fail(409, 'Proje zaten teslim edildi')
  await db.update(roverProjects).set({ status: 'teslim', submittedAt: new Date(), updatedAt: new Date() }).where(eq(roverProjects.id, id))
  return { ok: true }
}

/** Sınıfın projeleri (öğretmen görünümü); ağır alanlar (data, report) listede yok. */
export async function classProjects(db: Db, classId: string) {
  return db.select({
    id: roverProjects.id, userId: roverProjects.userId, name: users.name, task: roverProjects.task, status: roverProjects.status,
    submittedAt: roverProjects.submittedAt, grade: roverProjects.grade, gradedAt: roverProjects.gradedAt, updatedAt: roverProjects.updatedAt,
  }).from(roverProjects).innerJoin(users, eq(users.id, roverProjects.userId))
    .where(eq(roverProjects.classId, classId)).orderBy(asc(users.name))
}

/** Tek proje (öğretmen); başka sınıfın projesi 404. */
export async function classProject(db: Db, classId: string, id: string) {
  const [row] = await db.select().from(roverProjects).where(and(eq(roverProjects.id, id), eq(roverProjects.classId, classId))).limit(1)
  return row ?? null
}

export async function gradeProject(db: Db, classId: string, id: string, teacherId: string, input: { rubric: unknown; feedback?: unknown }): Promise<Result<{ grade: number }>> {
  const row = await classProject(db, classId, id)
  if (!row) return fail(404, 'Proje bulunamadı')
  if (!canGrade(row.status)) return fail(409, 'Yalnız teslim edilen proje notlanır')
  const g = gradeOf(input.rubric)
  if (!g) return fail(400, 'Her ölçüt 0-100 arasında olmalı')
  const feedback = typeof input.feedback === 'string' ? input.feedback.slice(0, 4000) : row.feedback
  await db.update(roverProjects).set({ status: 'notlandi', grade: g.grade, rubric: g.rubric, feedback, gradedBy: teacherId, gradedAt: new Date(), updatedAt: new Date() })
    .where(eq(roverProjects.id, id))
  return { ok: true, grade: g.grade }
}

/** Düzeltip yeniden teslim etmesi için öğrenciye geri gönderir; not silinmez, yeni notla değişir. */
export async function returnProject(db: Db, classId: string, id: string, feedback: unknown): Promise<Result> {
  const row = await classProject(db, classId, id)
  if (!row) return fail(404, 'Proje bulunamadı')
  if (!canGrade(row.status)) return fail(409, 'Yalnız teslim edilen proje iade edilir')
  const fb = typeof feedback === 'string' && feedback.trim() ? feedback.slice(0, 4000) : null
  if (!fb) return fail(400, 'İade için ne düzeltilmesi gerektiğini yaz')
  await db.update(roverProjects).set({ status: 'iade', feedback: fb, updatedAt: new Date() }).where(eq(roverProjects.id, id))
  return { ok: true }
}

/** Öğretmen tek öğrencinin görevini yeniden çeker (başka tür, yeni tohum). Notlanmış projede yapılmaz. */
export async function rerollTask(db: Db, classId: string, id: string, rand: () => number = Math.random): Promise<Result<{ task: KitTask }>> {
  const row = await classProject(db, classId, id)
  if (!row) return fail(404, 'Proje bulunamadı')
  if (row.status === 'notlandi') return fail(409, 'Notlanmış projenin görevi değiştirilemez')
  const cur = isKitTask(row.task) ? row.task : null
  const robot: RobotId = cur?.robot ?? 'rover'
  const counts = await kindCounts(db, classId, robot)
  if (cur) counts[cur.kind] = Math.max(0, (counts[cur.kind] ?? 1) - 1)
  const kind = robot === 'rover' ? pickKind(counts, rand, cur?.kind as TaskKind | undefined) : pickKitKind(robot, counts, rand, cur?.kind)
  const task: KitTask = { robot, kind, seed: newSeed(rand), level: cur?.level ?? 'orta' }
  await db.update(roverProjects).set({ task, updatedAt: new Date() }).where(eq(roverProjects.id, id))
  return { ok: true, task }
}
