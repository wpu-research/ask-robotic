// Öğretmen paneli için SAF hesaplar: ünite ödevi ilerlemesi, sınıf × kazanım ısı haritası, öğrenci kazanım listesi, CSV.
// DB'ye dokunmaz (yükleyiciler: class-outcomes.ts). Ustalık matematiği lib/learning/mastery.ts'ten gelir (kopya yok).
// NOT: quiz doğruluğu sunucuda cevap anahtarıyla hesaplanır (learning/verify.ts); panel yalnız doğrulanmış olayları değerlendirme sayar.
// Yine de bu veriler biçimlendirici değerlendirmedir, not yerine geçmez.
import { levelOf, mean, uncertainty, type MasteryLevel } from './learning/mastery'
import type { OutcomeRegistry } from './learning/outcomes'
import type { MasteryCell } from './learning/types'
import { unitItemPrefix } from './course-targets'

// ---- Ünite ödevi ilerlemesi ----

export interface UnitAnswerRow { userId: string; itemId: string; correct: boolean; at: Date }
/** Ünite quiz'inin geçme oranı: son cevapların en az %60'ı doğru ve tüm maddeler yanıtlanmış. */
export const UNIT_PASS_RATIO = 0.6

export interface UnitCell {
  /** Yanıtlanan (farklı) madde sayısı */
  done: number
  /** Ünitedeki quiz maddesi sayısı (bilinmiyorsa 0) */
  total: number
  /** Son cevabı doğru olan madde sayısı */
  correct: number
  /** done === total ve doğru oranı ≥ UNIT_PASS_RATIO */
  passed: boolean
  lastAt: Date | null
}

/** Bir öğrencinin bir üniteye ait cevaplarından hücre: her madde için SON cevap sayılır. */
export function unitCell(rows: readonly UnitAnswerRow[], courseSlug: string, unitNo: number, quizItems: number): UnitCell {
  const prefix = unitItemPrefix(courseSlug, unitNo)
  const latest = new Map<string, UnitAnswerRow>()
  for (const r of rows) {
    if (!r.itemId.startsWith(prefix)) continue
    const cur = latest.get(r.itemId)
    if (!cur || r.at >= cur.at) latest.set(r.itemId, r)
  }
  const list = [...latest.values()]
  const correct = list.filter((r) => r.correct).length
  const total = Math.max(quizItems, list.length)
  const passed = total > 0 && list.length >= total && correct / total >= UNIT_PASS_RATIO
  const lastAt = list.reduce<Date | null>((m, r) => (!m || r.at > m ? r.at : m), null)
  return { done: list.length, total, correct, passed, lastAt }
}

export interface UnitAssignmentRef { id: string; courseSlug: string; unitNo: number; quizItems: number }

/** cells[studentId][assignmentId] — yalnız ünite ödevleri için. */
export function unitCells(studentIds: readonly string[], refs: readonly UnitAssignmentRef[], rows: readonly UnitAnswerRow[]) {
  const byUser = new Map<string, UnitAnswerRow[]>()
  for (const r of rows) { if (!byUser.has(r.userId)) byUser.set(r.userId, []); byUser.get(r.userId)!.push(r) }
  const out: Record<string, Record<string, UnitCell>> = {}
  for (const s of studentIds) {
    out[s] = {}
    for (const a of refs) out[s][a.id] = unitCell(byUser.get(s) ?? [], a.courseSlug, a.unitNo, a.quizItems)
  }
  return out
}

// ---- Sınıf × kazanım ısı haritası ----

export interface MasteryRow { userId: string; outcomeId: string; alpha: number; beta: number; attempts: number; lastAt: Date }

export interface OutcomeCell { level: MasteryLevel; mean: number; uncertainty: number; attempts: number; lastAt: Date }
export interface OutcomeColumn { id: string; title: string; course: string; href?: string; students: number; mastered: number; developing: number; starting: number; meanAvg: number }
export interface OutcomeHeatmap {
  /** Sınıfta en az bir öğrencinin kanıtı olan, kayıt defterinde bulunan kazanımlar (ders ve ders içi sıra). */
  columns: OutcomeColumn[]
  /** byUser[userId][outcomeId] — kanıtı olmayan hücre yok */
  byUser: Record<string, Record<string, OutcomeCell>>
}

export const cellOf = (r: Pick<MasteryRow, 'alpha' | 'beta' | 'attempts' | 'lastAt'>): OutcomeCell => {
  const c: MasteryCell = { a: r.alpha, b: r.beta, n: r.attempts, at: r.lastAt.toISOString() }
  return { level: levelOf(c), mean: mean(c), uncertainty: uncertainty(c), attempts: r.attempts, lastAt: r.lastAt }
}

/** Yalnız `studentIds` öğrencileri; kayıt defterinde olmayan kazanım ve kanıtsız (0 deneme) satırlar atlanır. */
export function outcomeHeatmap(studentIds: readonly string[], rows: readonly MasteryRow[], reg: OutcomeRegistry, lang: 'tr' | 'en' = 'tr'): OutcomeHeatmap {
  const ids = new Set(studentIds)
  const byUser: OutcomeHeatmap['byUser'] = {}
  const seen = new Set<string>()
  for (const r of rows) {
    if (!ids.has(r.userId) || r.attempts <= 0 || !reg.get(r.outcomeId)) continue
    ;(byUser[r.userId] ??= {})[r.outcomeId] = cellOf(r)
    seen.add(r.outcomeId)
  }
  const columns: OutcomeColumn[] = reg.all().filter((o) => seen.has(o.id)).map((o) => {
    const cells = Object.values(byUser).map((u) => u[o.id]).filter((c): c is OutcomeCell => !!c)
    return {
      id: o.id, title: o.title[lang], course: o.course, href: o.href, students: cells.length,
      mastered: cells.filter((c) => c.level === 'ustalasti').length,
      developing: cells.filter((c) => c.level === 'gelisiyor').length,
      starting: cells.filter((c) => c.level === 'baslangic').length,
      meanAvg: cells.reduce((s, c) => s + c.mean, 0) / cells.length,
    }
  })
  return { columns, byUser }
}

/** Hücre rengi: seviyeye göre (kırmızı → sarı → yeşil); belirsizlik arttıkça soluk (0.55-1 saydamlık). */
export const LEVEL_HUE: Record<MasteryLevel, number> = { baslangic: 8, gelisiyor: 45, ustalasti: 130 }
export const UNCERTAINTY_MAX = 0.2887 // Beta(1,1) standart sapması: kanıtsız durumda en belirsiz
export const cellOpacity = (u: number) => Math.round((1 - 0.45 * Math.min(1, u / UNCERTAINTY_MAX)) * 100) / 100
export const cellColor = (c: Pick<OutcomeCell, 'level'>) => `hsl(${LEVEL_HUE[c.level]} 70% 72%)`

// ---- Öğrenci kazanım listesi + son denemeler ----

export interface StudentOutcomeRow { id: string; title: string; href?: string; level: MasteryLevel; mean: number; uncertainty: number; attempts: number; lastAt: Date }

/** Zayıf (düşük ortalama) önce. Kayıt defterinde olmayan kazanım atlanır. */
export function studentOutcomes(rows: readonly MasteryRow[], reg: OutcomeRegistry, lang: 'tr' | 'en' = 'tr'): StudentOutcomeRow[] {
  const out: StudentOutcomeRow[] = []
  for (const r of rows) {
    const o = reg.get(r.outcomeId)
    if (!o || r.attempts <= 0) continue
    const c = cellOf(r)
    out.push({ id: o.id, title: o.title[lang], href: o.href, level: c.level, mean: c.mean, uncertainty: c.uncertainty, attempts: c.attempts, lastAt: r.lastAt })
  }
  return out.sort((a, b) => a.mean - b.mean || a.id.localeCompare(b.id))
}

export interface AttemptRow { itemId: string; outcomeIds: string[]; correct: boolean; confidence: number | null; distractor: string | null; source: string; at: Date }
/** Son `limit` deneme, yeni önce. */
export const lastAttempts = (rows: readonly AttemptRow[], limit = 10) => [...rows].sort((a, b) => b.at.getTime() - a.at.getTime()).slice(0, limit)

// ---- CSV ----

/** Excel/Sheets formül enjeksiyonuna karşı: =, +, -, @, sekme ile başlayan hücrelerin başına ' konur. */
export function csvField(v: string | number): string {
  let s = String(v)
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}
export const csvLine = (cells: readonly (string | number)[]) => cells.map(csvField).join(';')
const pct = (x: number) => Math.round(x * 100)
const LEVEL_TR: Record<MasteryLevel, string> = { baslangic: 'Başlangıç', gelisiyor: 'Gelişiyor', ustalasti: 'Ustalaştı' }

/** Sınıf kazanım özeti: kazanım başına öğrenci sayıları ve ortalama ustalık. Ayraç ';' (Türkçe Excel), UTF-8 BOM. */
export function classOutcomeCsv(hm: OutcomeHeatmap, studentCount: number): string {
  const head = ['Kazanım kodu', 'Kazanım', 'Ders', 'Veri olan öğrenci', 'Sınıf öğrenci sayısı', 'Ustalaştı', 'Gelişiyor', 'Başlangıç', 'Ortalama ustalık %']
  const lines = [csvLine(head), ...hm.columns.map((c) => csvLine([c.id, c.title, c.course, c.students, studentCount, c.mastered, c.developing, c.starting, pct(c.meanAvg)]))]
  lines.push(csvLine(['Not: biçimlendirici değerlendirmedir; quiz doğruluğu öğrenci cihazından bildirilir, not yerine geçmez.']))
  return '\uFEFF' + lines.join('\r\n') + '\r\n'
}

/** Öğrenci × kazanım uzun biçim (her satır bir hücre). */
export function studentOutcomeCsv(hm: OutcomeHeatmap, students: readonly { id: string; name: string }[]): string {
  const head = ['Öğrenci', 'Kazanım kodu', 'Kazanım', 'Seviye', 'Ustalık %', 'Belirsizlik %', 'Deneme', 'Son kanıt']
  const lines = [csvLine(head)]
  for (const s of students) {
    for (const c of hm.columns) {
      const v = hm.byUser[s.id]?.[c.id]
      if (v) lines.push(csvLine([s.name, c.id, c.title, LEVEL_TR[v.level], pct(v.mean), pct(v.uncertainty), v.attempts, v.lastAt.toISOString()]))
    }
  }
  return '\uFEFF' + lines.join('\r\n') + '\r\n'
}
