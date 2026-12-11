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

// ---- Dönem çekirdeği: kademe başına "14 hafta × 40 dk" ----
// Amaç: öğretmen "bu dönem ne yaparım?" sorusuna tek tıkla cevap bulsun. Her kademede 13 öğretim haftası = en çok 13 öğe;
// HAFTA BAŞINA TEK DERS, ve yalnız `durationMin` ≤ CORE_MAX_LESSON_MIN olan dersler girer (kalan ~5 dk sınıf geçişi/kurulum).
// Böylece hiçbir öğe ev çalışmasına taşmaz. Çekirdek dışındaki dersler "zenginleştirme" sayılır (hızlı sınıf, kulüp, ikinci dönem).
// Seçim kuralları (gerekçe her kademenin `rationale` alanında):
//  1) Ön koşul sırası: kurs içi sıra korunur, baştan ardışık alınır; atlanan tek tür ders "Proje" derslerdir
//     (uygulama dersi, sonraki dersin ön koşulu değildir). Kurslar kolaydan zora dizilir.
//  2) Kazanım kapsamı: kazanım eşlemesi (lib/meb-kazanim.ts KURS_ESLEME) ile uyumlu kurslar seçilir.
//  3) Güvenlik payı: tek ders tahtada/ekranda 40 dk'yı doldurmaz.
export const CORE_MAX_LESSON_MIN = 35

export type KademeKey = 'ilkokul-1-2' | 'ilkokul-3-4' | 'ortaokul-5-6' | 'ortaokul-7-8' | 'lise'
export interface CoreSegment { course: string; /** [hafta, ders] (1 tabanlı). */ picks: ReadonlyArray<readonly [number, number]> }
export interface CoreKademe { key: KademeKey; label: string; grades: string; segments: CoreSegment[]; rationale: string }

const run = (week: number, lessons: number[]): Array<readonly [number, number]> => lessons.map((l) => [week, l] as const)

export const CORE_KADEMELER: readonly CoreKademe[] = [
  {
    key: 'ilkokul-1-2', label: '1-2. sınıf', grades: '1-2. sınıf (5-7 yaş)',
    segments: [
      { course: 'robot-gibi-dusun', picks: run(1, [1, 2, 3, 4]) },
      { course: 'scratchjr', picks: [...run(1, [1, 2]), ...run(2, [1, 2]), ...run(3, [1, 2]), ...run(4, [1, 2]), ...run(5, [1])] },
    ],
    rationale: 'Önce kitsiz, kâğıt ve beden etkinlikli Robot Gibi Düşün (4 ders: sıra, örüntü, yön komutları, makine örnekten öğrenir) ekransız temeli kurar; sonra Blokla Kodlamaya İlk Adım (ScratchJr) sıra, tekrar, olay, sahne kavramlarını ekranda verir. 4 + 9 = 13 ders çekirdek; ScratchJr\'nin haftanın 5. dersi olan final projesi (40 dk) sığmadığı için zenginleştirmede. MEB BTY programı 5. sınıftan başladığı için bu kademede kazanım eşlemesi yoktur.',
  },
  {
    key: 'ilkokul-3-4', label: '3-4. sınıf', grades: '3-4. sınıf (8-10 yaş)',
    segments: [
      { course: 'scratch', picks: [...run(1, [1, 2]), ...run(2, [1, 2]), ...run(3, [1, 2]), ...run(4, [1, 2]), ...run(5, [1])] },
      { course: 'mikro-kart', picks: [...run(1, [1, 2]), ...run(2, [1, 3])] },
    ],
    rationale: 'Önce blokla kodlama (Scratch: animasyon, olay, hikâye, ilk oyun), sonra ilk fiziksel kart (Mikro Kart: LED, düğme). Algoritma ve olay kavramı kart derslerinin ön koşuludur. Scratch 9 ders, Mikro Kart 4 ders; Scratch 5. hafta 2. ders ve sonrası ile Mikro Kart 3-6. haftalar zenginleştirmedir.',
  },
  {
    key: 'ortaokul-5-6', label: '5-6. sınıf', grades: '5-6. sınıf (BTY dersi)',
    segments: [
      { course: 'oyun-atolyesi', picks: [...run(1, [1, 2, 3, 4]), ...run(2, [1, 2, 3, 4])] },
      { course: 'mikro-kart', picks: [...run(1, [1, 2, 3, 4]), ...run(2, [1])] },
    ],
    rationale: 'MEB BTY 5-6 kazanımları (algoritmik düşünme, hata ayıklama, blok tabanlı yazılım) Oyun Atölyesi ile örtüşür; 8 ders çekirdek. Fen 5-6 elektrik kazanımlarına yakın olan Mikro Kart 5 ders ile eklenir. BTY\'nin yapay zekâ teması (5. tema) için 5-6. sınıf kursu henüz yok; bu boşluk bilinerek çekirdekte bırakıldı. Oyun Atölyesi 3-6. haftalar (harita, düşman, platform) ve Mikro Kart 2. haftadan sonrası zenginleştirmedir.',
  },
  {
    key: 'ortaokul-7-8', label: '7-8. sınıf', grades: '7-8. sınıf (12-14 yaş)',
    segments: [{ course: 'arduino-temelleri', picks: [...run(1, [1, 2, 3, 4]), ...run(2, [1, 2, 3, 4]), ...run(3, [1, 2, 3, 4]), ...run(4, [1])] }],
    rationale: 'Elektrik ve devre kazanımları (Fen 8. sınıf elektrik: akım, gerilim, Ohm yasası; MEB eşlemesi kurs bazında) ile ilk metin tabanlı program (Blink) tek kursta toplanır. Ön koşul sırası: mikrodenetleyici, Ohm yasası, ilk program, girdi, analog okuma, PWM. Her hafta sonundaki proje dersleri (30-35 dk) ve 4. haftadan sonrası zenginleştirmedir; ikinci dönemde Sensörler ve Projeler kursuna geçilir.',
  },
  {
    key: 'lise', label: 'Lise', grades: 'Lise (14-18 yaş)',
    segments: [
      { course: 'arduino-temelleri', picks: run(1, [1, 2, 3]) },
      { course: 'robotik', picks: [...run(1, [1, 2, 3, 4]), ...run(2, [1, 2, 3, 4]), ...run(3, [1, 2])] },
    ],
    rationale: 'Bilgisayar Bilimi Kur 2 (eğitsel robot: motor, sensör, kontrol) kazanımlarına doğrudan bağlanan Robotik kursu çekirdektir; Arduino Temelleri 1. hafta (3 ders) donanım ön koşulu için yalnız girişte alınır (Arduino\'yu daha önce görmüş sınıf bu 3 haftayı atlayıp Robotik 3. haftayı sürdürebilir). Drone, Makine öğrenmesi, Robot kolu ve YZ Mühendisliği zenginleştirmedir; bunların ünite süreleri 40 dk\'ya sığmadığı için çekirdeğe girmedi.',
  },
]

export const DEFAULT_KADEME: KademeKey = 'ortaokul-5-6'
export const kademeOf = (key: string | undefined): CoreKademe => CORE_KADEMELER.find((k) => k.key === key) ?? CORE_KADEMELER.find((k) => k.key === DEFAULT_KADEME)!

export interface EnrichmentGroup { course: string; title: string; items: Array<{ week: number; lesson: number; title: string; minutes: number }> }
export interface CoreResolved { course: PlanCourse; enrichment: EnrichmentGroup[]; missing: string[] }

/** Çekirdek seçimini katalogla birleştirir: sıralı PlanCourse (öğe başına bir ders) + çekirdek dışı (zenginleştirme) dersler. */
export function resolveCore(kademe: CoreKademe, catalog: CatalogModule[]): CoreResolved {
  const units: PlanUnitSrc[] = []
  const enrichment: EnrichmentGroup[] = []
  const missing: string[] = []
  for (const seg of kademe.segments) {
    const mod = catalog.find((m) => m.slug === seg.course)
    if (!mod) { missing.push(seg.course); continue }
    for (const [wp, lp] of seg.picks) {
      const week = mod.weeks.find((w) => w.position === wp)
      const lesson = week?.lessons.find((l) => l.position === lp)
      if (!week || !lesson) { missing.push(`${seg.course} ${wp}.${lp}`); continue }
      units.push({
        n: units.length + 1, title: lesson.title, goals: [`${mod.title}, ${week.title}: ${lesson.title}`],
        activity: `${mod.title} · ${week.title}: “${lesson.title}” dersini platformda birlikte yapın (öğrenci hızıyla ${lesson.durationMin} dk).`,
        href: `/moduller/${mod.slug}`, quizItems: 0, assign: { weekId: week.id },
      })
    }
    const taken = new Set(seg.picks.map(([w, l]) => `${w}.${l}`))
    enrichment.push({
      course: mod.slug, title: mod.title,
      items: mod.weeks.flatMap((w) => w.lessons.filter((l) => !taken.has(`${w.position}.${l.position}`)).map((l) => ({ week: w.position, lesson: l.position, title: l.title, minutes: l.durationMin }))),
    })
  }
  return { course: { slug: `cekirdek-${kademe.key}`, title: `${kademe.label} dönem çekirdeği`, kind: 'modul', units }, enrichment, missing }
}
