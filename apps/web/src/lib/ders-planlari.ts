// Öğretmen için hazır ders planları: ders (drone, robot kolu, makine öğrenmesi, DB modülleri) → 14 haftalık program.
// Plan, ders verisinden (kazanımlar, etkinlik, ünite quizi) ÜRETİLİR; böylece müfredat değişince plan kendiliğinden güncel kalır.
// Haftada 40 dk (1 ders saati) ve 80 dk (2 ders saati) seçeneği vardır. Sığmayan üniteler "ev çalışması" olarak ödeve kayar.
import { UNITS as DRONE_UNITS } from './drone/course'
import { UNITS as ROBOT_KOLU_UNITS } from './robot-kolu/course'
import { LESSONS as ML_LESSONS } from './ml/lessons'
import type { CatalogModule } from './catalog'
import { UNIT_PASS_RATIO } from './outcome-insights'

export const PLAN_WEEKS = 14
export const SESSION_OPTIONS = [40, 80] as const
export type SessionMinutes = (typeof SESSION_OPTIONS)[number]

/** "Ödev olarak ata" düğmesinin mevcut ödev akışına (POST /api/ogretmen/sinif/:id/odevler) gönderdiği hedef. */
export type PlanAssignTarget = { courseSlug: string; unitNo: number } | { weekId: number }

export interface PlanUnitSrc {
  n: number
  title: string
  goals: string[]
  /** Etkinlik açıklaması (labdaki görev). */
  activity: string
  /** Platformdaki lab/araç/ders sayfası. */
  href: string
  quizItems: number
  assign: PlanAssignTarget
}
export interface PlanCourse { slug: string; title: string; kind: 'kod' | 'modul'; units: PlanUnitSrc[] }

export interface PlanLesson {
  unit: number
  title: string
  goals: string[]
  warmup: { minutes: number; text: string }
  activity: { minutes: number; text: string; href: string }
  assessment: { minutes: number; text: string; quizItems: number }
  closing: { minutes: number; text: string } | null
  homework: { text: string; assign: PlanAssignTarget }
}
export interface PlanTakeHome { unit: number; title: string; href: string; text: string; assign: PlanAssignTarget }
export interface PlanWeek {
  week: number
  kind: 'ders' | 'tekrar'
  title: string
  lessons: PlanLesson[]
  /** Derse sığmayan üniteler: öğrenci kendi hızında, ödev olarak. */
  takeHome: PlanTakeHome[]
  note?: string
}
export interface CoursePlan { slug: string; title: string; minutes: SessionMinutes; weeks: PlanWeek[]; unitCount: number; inClassUnits: number }

// ---- Kaynak adaptörleri ----

const trim = (s: string, max = 280) => (s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s)
const plain = (s: string) => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()

const droneCourse = (): PlanCourse => ({
  slug: 'drone', title: 'Drone mühendisliği', kind: 'kod',
  units: DRONE_UNITS.map((u) => ({
    n: u.n, title: u.tr.title, goals: u.tr.goals.map(plain), activity: plain(u.tr.lab), href: u.labHref ?? `/muhendislik/drone/ders/${u.n}`,
    quizItems: u.tr.quiz.length, assign: { courseSlug: 'drone', unitNo: u.n },
  })),
})

const robotKoluCourse = (): PlanCourse => ({
  slug: 'robot-kolu', title: 'Robot kolu', kind: 'kod',
  units: ROBOT_KOLU_UNITS.map((u) => ({
    n: u.n, title: u.tr.title, goals: u.tr.goals.map(plain), activity: plain(u.tr.lab), href: `/muhendislik/robot-kolu/unite/${u.n}`,
    quizItems: u.tr.quiz.length, assign: { courseSlug: 'robot-kolu', unitNo: u.n },
  })),
})

const mlCourse = (): PlanCourse => ({
  slug: 'makine-ogrenmesi', title: 'Makine öğrenmesi', kind: 'kod',
  units: ML_LESSONS.map((l) => ({
    n: l.n, title: l.title.tr, goals: l.how.slice(0, 3).map((h) => plain(h.tr)),
    activity: `Etkileşimli sahnede ${l.params.length ? `“${l.params.slice(0, 3).map((p) => p.label.tr).join('”, “')}” ayarlarını değiştirip` : 'adımları izleyip'} sonucu gözlemle. ${plain(l.story.tr)}`,
    href: `/makine-ogrenmesi/${l.slug}`, quizItems: 1, assign: { courseSlug: 'makine-ogrenmesi', unitNo: l.n },
  })),
})

/** DB modülü: her hafta bir plan birimi (ödev hedefi: weekId). */
export const moduleCourse = (m: CatalogModule): PlanCourse => ({
  slug: m.slug, title: m.title, kind: 'modul',
  units: m.weeks.map((w) => ({
    n: w.position, title: w.title,
    goals: w.lessons.slice(0, 4).map((l) => `Tamamla: ${l.title}`),
    activity: `Derslerin sırayla yapılması (${w.lessons.reduce((s, l) => s + l.durationMin, 0)} dk).${w.project ? ` Hafta projesi: ${w.project}.` : ''}`,
    href: `/moduller/${m.slug}`, quizItems: 0, assign: { weekId: w.id },
  })),
})

export const CODE_PLAN_COURSES = (): PlanCourse[] => [droneCourse(), robotKoluCourse(), mlCourse()]

// ---- Plan üretimi ----

/** U birimi T haftaya olabildiğince eşit dağıtır (U<T ise bazı haftalar 0 alır). */
export function distribute(units: number, weeks: number): number[] {
  return Array.from({ length: weeks }, (_, i) => Math.floor(((i + 1) * units) / weeks) - Math.floor((i * units) / weeks))
}

/** Bir dersin süresini ısınma / etkinlik / değerlendirme / kapanış bloklarına böler (5 dk'lık adımlar, toplam = total). */
export function splitMinutes(total: number) {
  const step = (x: number) => Math.max(5, Math.round(x / 5) * 5)
  const warmup = step(total * 0.15)
  const assessment = step(total * 0.25)
  const closing = total >= 30 ? 5 : 0
  return { warmup, assessment, closing, activity: total - warmup - assessment - closing }
}

function lessonOf(u: PlanUnitSrc, prev: PlanUnitSrc | undefined, total: number): PlanLesson {
  const m = splitMinutes(total)
  const goals = u.goals.slice(0, 3)
  const warmup = prev
    ? `Geçen ünite “${prev.title}”: öğrenciler ikili gruplarda tek cümleyle ne öğrendiklerini anlatır; öğretmen 1-2 kişiyi dinler. Ardından bugünün sorusu: “${u.title}” ne işe yarar?`
    : `Dersin tanıtımı: öğrencilerden “${u.title}” konusunda ne bildiklerini tahmin etmelerini iste, tahminleri tahtaya yaz; ders sonunda geri dön.`
  const assessText = u.quizItems > 1
    ? `Ünite quizi (${u.quizItems} soru, geçme eşiği %${Math.round(UNIT_PASS_RATIO * 100)}). Yanlış yapılan soruları sınıfça tartış.`
    : u.quizItems === 1
      ? 'Üniteyi “Bitirdim” ile işaretle; her öğrenci bir cümleyle kazanımı sözlü açıklar.'
      : 'Haftanın derslerindeki sorular platformda otomatik kaydedilir; haftanın projesini 1 dakikada göstermelerini iste.'
  return {
    unit: u.n, title: u.title, goals,
    warmup: { minutes: m.warmup, text: warmup },
    activity: { minutes: m.activity, text: trim(u.activity), href: u.href },
    assessment: { minutes: m.assessment, text: assessText, quizItems: u.quizItems },
    closing: m.closing ? { minutes: m.closing, text: 'Kapanış: bir şey öğrendim, bir şey merak ediyorum (çıkış kartı).' } : null,
    homework: {
      text: u.quizItems > 1 ? 'Ünite quizini evde yeniden çöz; yanlış soruların açıklamasını oku.' : u.quizItems === 1 ? 'Üniteyi evde bir kez daha çalış ve “Bitirdim” ile işaretle.' : 'Haftanın derslerini tamamla.',
      assign: u.assign,
    },
  }
}

export function buildPlan(course: PlanCourse, minutes: SessionMinutes): CoursePlan {
  const teaching = PLAN_WEEKS - 1
  const slots = minutes / 40
  const counts = distribute(course.units.length, teaching)
  const weeks: PlanWeek[] = []
  let idx = 0
  let inClass = 0
  counts.forEach((k, i) => {
    const group = course.units.slice(idx, idx + k)
    idx += k
    if (!group.length) {
      weeks.push({ week: i + 1, kind: 'tekrar', title: 'Tekrar, proje ve telafi', lessons: [], takeHome: [],
        note: 'Bu hafta yeni ünite yok: önceki ünitelerin quizlerini tekrar çözdür, kazanım ısı haritasında zayıf kalanları ele al, yarım kalan etkinlikleri tamamlat.' })
      return
    }
    const here = group.slice(0, slots)
    const home = group.slice(slots)
    inClass += here.length
    const per = minutes / here.length
    weeks.push({
      week: i + 1, kind: 'ders', title: group.map((u) => u.title).join(' + '),
      lessons: here.map((u) => lessonOf(u, course.units[course.units.indexOf(u) - 1], per)),
      takeHome: home.map((u) => ({ unit: u.n, title: u.title, href: u.href, assign: u.assign,
        text: `Sınıfa sığmadı: öğrenci kendi hızında çalışır${u.quizItems > 1 ? ` ve ünite quizini (${u.quizItems} soru) çözer` : ''}.` })),
    })
  })
  weeks.push({
    week: PLAN_WEEKS, kind: 'tekrar', title: 'Genel tekrar ve değerlendirme', lessons: [], takeHome: [],
    note: 'Sınıf kazanım ısı haritasına (Öğretmen paneli → Kazanımlar) bak; en zayıf 3 kazanımı tekrar et. Sonuçlar biçimlendiricidir, not yerine geçmez.',
  })
  return { slug: course.slug, title: course.title, minutes, weeks, unitCount: course.units.length, inClassUnits: inClass }
}
