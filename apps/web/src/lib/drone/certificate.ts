// Drone dersi tamamlama sertifikası: saf mantık (tarayıcıya, depoya ve ağa bağlı değil).
// İlerleme kaynağı: her ünitenin "Kendini sına" sorularında alınan en iyi sonuç. Anahtar ve biçim PROGRESS_KEY altında, tarayıcıda (localStorage) tutulur.
// Sertifika resmî bir belge değildir; öğrenme kaydıdır. Sunucuya hiçbir şey gönderilmez.
import { DRONE_UNIT_TOTAL } from './course'

/** Sürümlü anahtar: biçim değişirse v2 kullan. Platformun genel ders ilerlemesinden (ask:progress:v1) ayrıdır. */
export const PROGRESS_KEY = 'drone:quiz:v1'
export const NAME_KEY = 'drone:cert-name:v1'
/** Bir üniteyi geçmek için doğru oranı: 4 sorunun en az 3'ü. */
export const QUIZ_PASS_RATIO = 0.75
export const NAME_MAX = 60

export interface QuizRecord { right: number; total: number; /** ISO 8601 */ at: string }
export type QuizProgress = Record<number, QuizRecord>

const isInt = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v)

/** localStorage metnini doğrulayarak çözer; bozuk ya da yabancı biçimde boş döner, geçerli kayıtları korur. */
export function parseProgress(raw: string | null | undefined, total = DRONE_UNIT_TOTAL): QuizProgress {
  if (!raw) return {}
  let v: unknown
  try { v = JSON.parse(raw) } catch { return {} }
  if (!v || typeof v !== 'object' || Array.isArray(v)) return {}
  const out: QuizProgress = {}
  for (const [k, r] of Object.entries(v as Record<string, unknown>)) {
    const n = Number(k)
    if (!isInt(n) || n < 1 || n > total || !r || typeof r !== 'object') continue
    const { right, total: t, at } = r as Record<string, unknown>
    if (!isInt(right) || !isInt(t) || t < 1 || right < 0 || right > t || typeof at !== 'string' || Number.isNaN(Date.parse(at))) continue
    out[n] = { right, total: t, at }
  }
  return out
}

export const serializeProgress = (p: QuizProgress): string => JSON.stringify(p)

export const isPassed = (r: QuizRecord | undefined): boolean => !!r && r.total > 0 && r.right / r.total >= QUIZ_PASS_RATIO

/** Bir quiz sonucu ekler. Her ünite için en iyi sonuç tutulur; geçilmiş bir ünite sonradan kötü bir denemeyle bozulmaz. */
export function recordQuiz(p: QuizProgress, n: number, right: number, total: number, now: Date, units = DRONE_UNIT_TOTAL): QuizProgress {
  if (!isInt(n) || n < 1 || n > units || !isInt(right) || !isInt(total) || total < 1 || right < 0 || right > total) return p
  const prev = p[n]
  const better = !prev || right / total > prev.right / prev.total
  return better ? { ...p, [n]: { right, total, at: now.toISOString() } } : p
}

export function passedUnits(p: QuizProgress, units = DRONE_UNIT_TOTAL): number[] {
  const out: number[] = []
  for (let n = 1; n <= units; n++) if (isPassed(p[n])) out.push(n)
  return out
}

export function missingUnits(p: QuizProgress, units = DRONE_UNIT_TOTAL): number[] {
  const done = new Set(passedUnits(p, units))
  return [...Array(units)].map((_, i) => i + 1).filter((n) => !done.has(n))
}

export const certificateReady = (p: QuizProgress, units = DRONE_UNIT_TOTAL): boolean => missingUnits(p, units).length === 0

/** Sertifikadaki tamamlanma tarihi: son geçilen ünitenin kaydı (en geç tarih). Hazır değilse null. */
export function completionDate(p: QuizProgress, units = DRONE_UNIT_TOTAL): Date | null {
  if (!certificateReady(p, units)) return null
  return new Date(Math.max(...passedUnits(p, units).map((n) => Date.parse(p[n].at))))
}

/** Ad: kontrol karakterlerini at, boşlukları sadeleştir, uzunluğu sınırla. */
export function normalizeName(s: string): string {
  // eslint-disable-next-line no-control-regex
  return s.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX).trim()
}

export const formatDate = (d: Date, lang: 'tr' | 'en'): string => d.toLocaleDateString(lang === 'en' ? 'en-GB' : 'tr-TR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

export interface CertificateData { name: string; date: string; units: { n: number; title: string }[]; total: number }

/** Yazdırılacak sertifikanın içeriği. Hazır değilse null. Tarih UTC gününe göre biçimlenir (zaman dilimi kaymasız, testlenebilir). */
export function buildCertificate(p: QuizProgress, name: string, titles: { n: number; title: string }[], lang: 'tr' | 'en', units = DRONE_UNIT_TOTAL): CertificateData | null {
  const d = completionDate(p, units)
  if (!d) return null
  return { name: normalizeName(name), date: formatDate(d, lang), units: titles, total: units }
}
