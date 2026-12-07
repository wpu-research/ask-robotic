// Kod içi ders ünitelerini (lib/<ders>/course.ts) ödev hedefi yapan katalog: mühendislik dersleri + makine öğrenmesi.
// DB modülleri (lessons/weeks/modules) bu kataloğun dışındadır. ESOF Robotik ve sınav bilerek yok (lisans netleşene kadar).
// ML dersinde quiz yok: her ünitede tek "Bitirdim" maddesi (q1) sayılır (quizItems: 1).
// Madde kimliği sözleşmesi (ilerleme için): `<slug>.u<NN>.q<K>` (drone: lib/learning/items.ts droneItemId). Başka ders quiz'ine
// recordAttempt eklenirken `courseItemId` kullanılırsa sınıf ilerleme matrisi o üniteyi otomatik görür.
import { UNITS as DRONE_UNITS } from './drone/course'
import { UNITS as LLM_UNITS } from './llm/course'
import { UNITS as ROBOT_KOLU_UNITS } from './robot-kolu/course'
import { RPI_COURSE } from './rpi/course'
import { STM32_COURSE } from './stm32/course'
import { IOT_UNITS } from './iot/course'
import { SML_UNITS } from './sensor-ml/course'
import { CV_UNITS } from './opencv/course'
import { PT_UNITS } from './pytorch/course'
import { LESSONS as ML_LESSONS } from './ml/lessons'

export type Tier = 'ilkokul' | 'ortaokul' | 'lise' | 'ileri'
/** Kademe sırası ve Türkçe/İngilizce adı (SADELESTIRME.md: İlkokul / Ortaokul / Lise-kolej / İleri). */
export const TIERS: readonly { id: Tier; tr: string; en: string }[] = [
  { id: 'ilkokul', tr: 'İlkokul', en: 'Primary school' },
  { id: 'ortaokul', tr: 'Ortaokul', en: 'Middle school' },
  { id: 'lise', tr: 'Lise / kolej', en: 'High school' },
  { id: 'ileri', tr: 'İleri (mühendislik)', en: 'Advanced (engineering)' },
]

export interface CourseUnitTarget { n: number; title: { tr: string; en: string }; href: string; quizItems: number }
export interface CourseTarget { slug: string; tier: Tier; title: { tr: string; en: string }; units: CourseUnitTarget[] }

interface Raw { n: number; tr: { title: string; quiz?: readonly unknown[] }; en: { title: string } }
const fromUnits = (units: readonly Raw[], href: (n: number) => string): CourseUnitTarget[] =>
  units.map((u) => ({ n: u.n, title: { tr: u.tr.title, en: u.en.title }, href: href(u.n), quizItems: u.tr.quiz?.length ?? 0 }))
const under = (base: string) => (n: number) => `${base}/unite/${n}`

export const COURSE_TARGETS: readonly CourseTarget[] = [
  { slug: 'makine-ogrenmesi', tier: 'lise', title: { tr: 'Makine öğrenmesi', en: 'Machine learning' },
    units: ML_LESSONS.map((l) => ({ n: l.n, title: { tr: l.title.tr, en: l.title.en }, href: `/makine-ogrenmesi/${l.slug}`, quizItems: 1 })) },
  { slug: 'drone', tier: 'lise', title: { tr: 'Drone mühendisliği', en: 'Drone engineering' }, units: fromUnits(DRONE_UNITS, (n) => `/muhendislik/drone/ders/${n}`) },
  { slug: 'robot-kolu', tier: 'lise', title: { tr: 'Robot kolu', en: 'Robot arm' }, units: fromUnits(ROBOT_KOLU_UNITS, under('/muhendislik/robot-kolu')) },
  { slug: 'llm', tier: 'lise', title: { tr: 'Büyük dil modelleri (LLM)', en: 'Large language models (LLM)' }, units: fromUnits(LLM_UNITS, under('/muhendislik/llm')) },
  { slug: 'sensor-ml', tier: 'lise', title: { tr: 'Sensör verisiyle makine öğrenmesi', en: 'Sensor machine learning' }, units: fromUnits(SML_UNITS, under('/muhendislik/sensor-ml')) },
  { slug: 'pytorch', tier: 'lise', title: { tr: 'PyTorch ile derin öğrenme', en: 'Deep learning with PyTorch' }, units: fromUnits(PT_UNITS, under('/muhendislik/pytorch')) },
  { slug: 'opencv', tier: 'ileri', title: { tr: 'OpenCV ile görüntü işleme', en: 'Computer vision with OpenCV' }, units: fromUnits(CV_UNITS, under('/muhendislik/opencv')) },
  { slug: 'raspberry-pi', tier: 'ileri', title: { tr: 'Raspberry Pi ile robotik', en: 'Robotics with Raspberry Pi' }, units: fromUnits(RPI_COURSE.units, under('/muhendislik/raspberry-pi')) },
  { slug: 'arm-stm32', tier: 'ileri', title: { tr: 'ARM STM32 ile gömülü programlama', en: 'Embedded programming with ARM STM32' }, units: fromUnits(STM32_COURSE.units, under('/muhendislik/arm-stm32')) },
  { slug: 'iot', tier: 'ileri', title: { tr: 'ESP32 ile nesnelerin interneti', en: 'Internet of Things with ESP32' }, units: fromUnits(IOT_UNITS, under('/muhendislik/iot')) },
]

export const courseTarget = (slug: string) => COURSE_TARGETS.find((c) => c.slug === slug)
export const unitTarget = (slug: string, n: number) => courseTarget(slug)?.units.find((u) => u.n === n)

/** Kademe → ders listesi (boş kademeler atlanır). */
export function coursesByTier(courses: readonly CourseTarget[] = COURSE_TARGETS) {
  return TIERS.map((t) => ({ tier: t, courses: courses.filter((c) => c.tier === t.id) })).filter((g) => g.courses.length)
}

const pad = (n: number) => String(n).padStart(2, '0')
/** Ünite düzeyi kazanım kimliği ('drone.u05'). */
export const unitOutcomeId = (slug: string, n: number) => `${slug}.u${pad(n)}`
/** Ünite quiz maddesi kimliği ('drone.u05.q2'; i 0 tabanlı). */
export const courseItemId = (slug: string, n: number, i: number) => `${unitOutcomeId(slug, n)}.q${i + 1}`
/** Bir ünitenin madde kimliği öneki (LIKE için sonuna % eklenir). */
export const unitItemPrefix = (slug: string, n: number) => `${unitOutcomeId(slug, n)}.q`

/** İstemciye giden hafif katalog (başlıklar dil seçimine göre). */
export interface PickCourse { slug: string; title: string; units: { n: number; title: string }[] }
export interface PickTier { id: Tier; label: string; courses: PickCourse[] }
export function pickCatalog(lang: 'tr' | 'en' = 'tr'): PickTier[] {
  return coursesByTier().map(({ tier, courses }) => ({
    id: tier.id, label: tier[lang],
    courses: courses.map((c) => ({ slug: c.slug, title: c.title[lang], units: c.units.map((u) => ({ n: u.n, title: u.title[lang] })) })),
  }))
}
