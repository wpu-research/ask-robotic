// Öğrencinin kendi ödevleri (Ödevlerim): YALNIZ üyesi olduğu sınıfların ödevleri (class_members, role=student; sunucu tarafı).
// İlerleme: DB dersleri için progress, kod içi ünite ödevleri için learning_events (öğretmen matrisiyle aynı kaynaklar: class-insights).
import { and, asc, classes, classMembers, eq, inArray, progress, type Db } from '@ask/db'
import { listAssignments } from './classroom'
import { loadUnitAnswers } from './class-insights'
import { unitCell } from './outcome-insights'
import { unitTarget } from './course-targets'

export type AssignmentStatus = 'baslanmadi' | 'devam' | 'tamam'
/** Teslim durumu: gecikti / yaklaşıyor (≤ 2 gün) / normal / tarihsiz. */
export type DueState = 'gecikti' | 'yaklasiyor' | 'normal' | 'yok'
export const DUE_SOON_MS = 2 * 24 * 60 * 60 * 1000

export interface StudentAssignment {
  id: string
  title: string
  className: string
  dueAt: Date | null
  status: AssignmentStatus
  due: DueState
  /** Ödevin açılacağı sayfa (ünite ya da ilk bitmemiş ders) */
  href: string | null
  done: number
  total: number
}

export function dueState(dueAt: Date | null, now: Date, status: AssignmentStatus = 'baslanmadi'): DueState {
  if (!dueAt) return 'yok'
  if (status === 'tamam') return 'normal'
  const d = dueAt.getTime() - now.getTime()
  return d < 0 ? 'gecikti' : d <= DUE_SOON_MS ? 'yaklasiyor' : 'normal'
}

export function statusOf(done: number, total: number, passed = false): AssignmentStatus {
  if (passed || (total > 0 && done >= total)) return 'tamam'
  return done > 0 ? 'devam' : 'baslanmadi'
}

/** Bitmemişler önce (teslim tarihine göre, tarihsizler sonda), tamamlananlar en sonda. */
export function sortAssignments(list: StudentAssignment[]): StudentAssignment[] {
  const rank = (a: StudentAssignment) => (a.status === 'tamam' ? 1 : 0)
  const t = (a: StudentAssignment) => a.dueAt?.getTime() ?? Infinity
  return [...list].sort((a, b) => rank(a) - rank(b) || t(a) - t(b) || a.title.localeCompare(b.title, 'tr'))
}

export async function listStudentAssignments(db: Db, userId: string, now = new Date()): Promise<StudentAssignment[]> {
  const mine = await db.select({ id: classes.id, name: classes.name }).from(classMembers)
    .innerJoin(classes, eq(classes.id, classMembers.classId))
    .where(and(eq(classMembers.userId, userId), eq(classMembers.role, 'student'))).orderBy(asc(classes.name))
  if (!mine.length) return []
  const perClass = await Promise.all(mine.map(async (c) => ({ c, asg: await listAssignments(db, c.id) })))
  const all = perClass.flatMap((x) => x.asg)
  if (!all.length) return []
  const lessonIds = [...new Set(all.flatMap((a) => a.lessonIds))]
  const doneLessons = new Set(lessonIds.length
    ? (await db.select({ l: progress.lessonId }).from(progress)
      .where(and(eq(progress.userId, userId), inArray(progress.lessonId, lessonIds), eq(progress.status, 'completed')))).map((r) => r.l)
    : [])
  const answers = await loadUnitAnswers(db, [userId], all).catch((e) => { console.warn('[student-assignments] ünite cevapları okunamadı:', (e as Error).message); return [] })
  const out: StudentAssignment[] = []
  for (const { c, asg } of perClass) for (const a of asg) {
    let done: number, total: number, status: AssignmentStatus, href: string | null
    if (a.unit) {
      const ut = unitTarget(a.unit.courseSlug, a.unit.unitNo)
      const cell = unitCell(answers, a.unit.courseSlug, a.unit.unitNo, ut?.quizItems ?? 0)
      total = cell.total; done = cell.passed ? cell.total : cell.done
      status = statusOf(done, total, cell.passed)
      href = ut?.href ?? null
    } else {
      total = a.lessonIds.length; done = a.lessonIds.filter((l) => doneLessons.has(l)).length
      status = statusOf(done, total)
      const next = a.lessonIds.find((l) => !doneLessons.has(l)) ?? a.lessonIds[0]
      href = next ? `/ders/${next}` : null
    }
    out.push({ id: a.id, title: a.label, className: c.name, dueAt: a.dueAt, status, due: dueState(a.dueAt, now, status), href, done, total })
  }
  return sortAssignments(out)
}
