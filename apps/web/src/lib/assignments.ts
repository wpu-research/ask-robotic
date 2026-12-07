// Ödev hedefi: ders, hafta, modül ya da kod içi ders ünitesinden (courseSlug + unitNo) TAM OLARAK biri.
// DB'de de CHECK (assignments_tek_hedef, assignments_unite_cifti) var; burada kullanıcıya anlamlı hata vermek için önceden doğrulanır.
export type AssignmentTarget = { lessonId: number } | { weekId: number } | { moduleId: number } | { courseSlug: string; unitNo: number }

export interface AssignmentTargetInput {
  lessonId?: number | null
  weekId?: number | null
  moduleId?: number | null
  courseSlug?: string | null
  unitNo?: number | null
}

export function assignmentTarget(input: AssignmentTargetInput): AssignmentTarget | null {
  const hasUnit = input.courseSlug != null || input.unitNo != null
  const set = (['lessonId', 'weekId', 'moduleId'] as const).filter((k) => input[k] != null)
  if (hasUnit) {
    if (set.length || typeof input.courseSlug !== 'string' || !/^[a-z0-9-]{1,40}$/.test(input.courseSlug)) return null
    if (!Number.isInteger(input.unitNo) || (input.unitNo as number) <= 0) return null
    return { courseSlug: input.courseSlug, unitNo: input.unitNo as number }
  }
  if (set.length !== 1) return null
  const k = set[0]
  const v = input[k]!
  if (!Number.isInteger(v) || v <= 0) return null
  return { [k]: v } as AssignmentTarget
}

export const PLAN_MAX_EVERY_WEEKS = 4
const WEEK_MS = 7 * 24 * 60 * 60 * 1000

/**
 * Haftalık ödev planı: haftalar sırayla, ilk teslimden başlayıp `everyWeeks` haftada bir teslim edilir.
 * `skip` içindeki (zaten ödevlendirilmiş) haftalar takvimde yer tutmadan atlanır.
 */
export function weeklyPlan(weekIds: readonly number[], firstDue: Date, everyWeeks: number, skip: ReadonlySet<number> = new Set()) {
  return weekIds
    .filter((id) => !skip.has(id))
    .map((weekId, i) => ({ weekId, dueAt: new Date(firstDue.getTime() + i * everyWeeks * WEEK_MS) }))
}

/** Satıra yazılacak kolonlar (diğer ikisi null). */
export const assignmentColumns = (t: AssignmentTarget) => ({
  lessonId: 'lessonId' in t ? t.lessonId : null,
  weekId: 'weekId' in t ? t.weekId : null,
  moduleId: 'moduleId' in t ? t.moduleId : null,
  courseSlug: 'courseSlug' in t ? t.courseSlug : null,
  unitNo: 'courseSlug' in t ? t.unitNo : null,
})
