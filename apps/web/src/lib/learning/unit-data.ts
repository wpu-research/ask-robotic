// SADECE SUNUCU: kod içi derslerin ünite verisi (quiz cevap anahtarı + ders notu). İstemci paketine ASLA alınmaz:
// yalnız api/* ve lib/learning/server.ts import eder (testte denetlenir). Kaynak: lib/<ders>/course.ts (course-targets.ts ile aynı küme).
import { UNITS as DRONE_UNITS } from '../drone/course'
import { UNITS as LLM_UNITS } from '../llm/course'
import { UNITS as ROBOT_KOLU_UNITS } from '../robot-kolu/course'
import { RPI_COURSE } from '../rpi/course'
import { STM32_COURSE } from '../stm32/course'
import { IOT_UNITS } from '../iot/course'
import { SML_UNITS } from '../sensor-ml/course'
import { CV_UNITS } from '../opencv/course'
import { PT_UNITS } from '../pytorch/course'

export interface QuizLike { q: string; options: readonly string[]; answer: number; why: string }
export interface UnitTextLike { title: string; summary?: string; goals?: readonly string[]; notes?: string; pitfalls?: readonly string[]; quiz?: readonly QuizLike[] }
export interface UnitLike { n: number; tr: UnitTextLike; en: UnitTextLike }

/** Ders kimliği → üniteler. Makine öğrenmesi yok: onda quiz yok (yalnız "Bitirdim" tamamlama olayı). */
export const COURSE_UNITS: Readonly<Record<string, readonly UnitLike[]>> = {
  drone: DRONE_UNITS,
  llm: LLM_UNITS,
  'robot-kolu': ROBOT_KOLU_UNITS,
  'sensor-ml': SML_UNITS,
  pytorch: PT_UNITS,
  opencv: CV_UNITS,
  'raspberry-pi': RPI_COURSE.units,
  'arm-stm32': STM32_COURSE.units,
  iot: IOT_UNITS,
}

/** Ünite sayfası bağlantısı (course-targets.ts ile aynı desen). */
export function unitHref(slug: string, n: number): string | undefined {
  if (!COURSE_UNITS[slug]?.some((u) => u.n === n)) return undefined
  return slug === 'drone' ? `/muhendislik/drone/ders/${n}` : `/muhendislik/${slug}/unite/${n}`
}
