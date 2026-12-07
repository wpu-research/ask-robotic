// Okul yöneticisi raporu: sınıf ilerlemesi, kazanım özeti ve ödev tamamlama. Mevcut veriden (ilerleme matrisi + kazanım ısı haritası,
// yani karne ve CSV ile aynı kaynak) hesaplanır; sayfa yazdırma CSS'iyle tarayıcıdan PDF olarak kaydedilir. Saf fonksiyonlar, testli.
import type { ProgressMatrix } from './class-insights'
import type { OutcomeColumn, OutcomeHeatmap } from './outcome-insights'

/** Her sayfada ve her çıktıda gösterilecek not. */
export const REPORT_NOTE = 'Biçimlendirici değerlendirmedir, not yerine geçmez. Sayılar öğrencilerin platformdaki etkinliğinden ve quiz doğruluğundan gelir; quiz doğruluğu öğrenci cihazından bildirilir.'

const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0)

export interface ReportAssignment { id: string; label: string; dueAt: Date | null; completed: number; students: number; pct: number }
export interface ReportStudent { id: string; name: string; completed: number; assignments: number; pct: number; lastActive: Date | null }
export interface ReportCourseOutcome { course: string; outcomes: number; mastered: number; developing: number; starting: number; masteredPct: number }
export interface ClassReport {
  className: string
  generatedAt: Date
  studentCount: number
  assignments: ReportAssignment[]
  /** Tüm öğrenci × ödev hücrelerinde tamamlanan oran (%). Ödev yoksa 0. */
  completionPct: number
  students: ReportStudent[]
  activeLast7Days: number
  outcomes: {
    tracked: number
    mastered: number
    developing: number
    starting: number
    masteredPct: number
    byCourse: ReportCourseOutcome[]
    weakest: OutcomeColumn[]
    strongest: OutcomeColumn[]
  }
}

export interface ClassReportInput { className: string; matrix: ProgressMatrix; heat: OutcomeHeatmap; now?: Date }

const isDone = (c: { done: number; total: number } | undefined) => !!c && c.total > 0 && c.done >= c.total

export function buildClassReport({ className, matrix, heat, now = new Date() }: ClassReportInput): ClassReport {
  const { students, assignments, cells, lastActivity } = matrix
  const asg: ReportAssignment[] = assignments.map((a) => {
    const completed = students.filter((s) => isDone(cells[s.id]?.[a.id])).length
    return { id: a.id, label: a.label, dueAt: a.dueAt, completed, students: students.length, pct: pct(completed, students.length) }
  })
  const rows: ReportStudent[] = students.map((s) => {
    const completed = assignments.filter((a) => isDone(cells[s.id]?.[a.id])).length
    return { id: s.id, name: s.name, completed, assignments: assignments.length, pct: pct(completed, assignments.length), lastActive: lastActivity[s.id] ?? null }
  })
  const cellTotal = students.length * assignments.length
  const cellDone = asg.reduce((s, a) => s + a.completed, 0)
  const weekAgo = now.getTime() - 7 * 864e5

  const cols = heat.columns
  const sum = (k: 'mastered' | 'developing' | 'starting') => cols.reduce((s, c) => s + c[k], 0)
  const mastered = sum('mastered'), developing = sum('developing'), starting = sum('starting')
  const courses = new Map<string, OutcomeColumn[]>()
  for (const c of cols) courses.set(c.course, [...(courses.get(c.course) ?? []), c])
  const byCourse: ReportCourseOutcome[] = [...courses].map(([course, cs]) => {
    const m = cs.reduce((s, c) => s + c.mastered, 0), d = cs.reduce((s, c) => s + c.developing, 0), st = cs.reduce((s, c) => s + c.starting, 0)
    return { course, outcomes: cs.length, mastered: m, developing: d, starting: st, masteredPct: pct(m, m + d + st) }
  })
  const sorted = [...cols].sort((a, b) => a.meanAvg - b.meanAvg || a.id.localeCompare(b.id))
  return {
    className, generatedAt: now, studentCount: students.length,
    assignments: asg, completionPct: pct(cellDone, cellTotal), students: rows,
    activeLast7Days: students.filter((s) => (lastActivity[s.id]?.getTime() ?? 0) >= weekAgo).length,
    outcomes: {
      tracked: cols.length, mastered, developing, starting, masteredPct: pct(mastered, mastered + developing + starting),
      byCourse, weakest: sorted.slice(0, 5), strongest: sorted.slice(-5).reverse().filter((c) => !sorted.slice(0, 5).includes(c)),
    },
  }
}
