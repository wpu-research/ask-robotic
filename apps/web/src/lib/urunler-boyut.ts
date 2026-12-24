// Ürün büyüklükleri (ders, ünite, hafta…): veri modüllerinden hesaplanır. Ağır içerik yüklediği için yalnız sunucuda
// (ve testlerde) içe aktarılır; istemciye sonuç nesnesi prop olarak geçer.
import type { CatalogModule } from './catalog'
import { DEMOS } from './cv-demolar'
import { UNITS as DRONE_UNITS } from './drone/course'
import { GAME_META } from './games/meta'
import { IOT_UNITS } from './iot/course'
import { UNITS as LLM_UNITS } from './llm/course'
import { SEASONS } from './mikro/sezon'
import { LESSONS as ML_LESSONS } from './ml/lessons'
import { LEVELS as ENG_LEVELS } from './muhendislik/catalog'
import { CV_UNITS } from './opencv/course'
import { PART_GUIDES } from './parca-rehberi'
import { PT_UNITS } from './pytorch/course'
import { WEEKS } from './robotik/course'
import { UNITS as ARM_UNITS } from './robot-kolu/course'
import { LESSONS as VISION_LESSONS } from './robotun-gozleri'
import { RPI_COURSE } from './rpi/course'
import { SML_UNITS } from './sensor-ml/course'
import { STM32_COURSE } from './stm32/course'
import { URUNLER } from './urunler'
import type { Boyut } from './urunler-boyut-metin'

const SABIT: Record<string, Boyut> = {
  oyunlar: { n: GAME_META.length, birim: 'oyun' },
  sezonlar: { n: SEASONS.length, birim: 'sezon' },
  'robotun-gozleri': { n: VISION_LESSONS.length, birim: 'ders' },
  muhendislik: { n: ENG_LEVELS.length, birim: 'seviye' },
  stm32: { n: STM32_COURSE.units.length, birim: 'unite' },
  'raspberry-pi': { n: RPI_COURSE.units.length, birim: 'unite' },
  iot: { n: IOT_UNITS.length, birim: 'unite' },
  drone: { n: DRONE_UNITS.length, birim: 'unite' },
  'robot-kolu': { n: ARM_UNITS.length, birim: 'unite' },
  'robotik-dersi': { n: WEEKS.length, birim: 'hafta' },
  'makine-ogrenmesi': { n: ML_LESSONS.length, birim: 'ders' },
  pytorch: { n: PT_UNITS.length, birim: 'unite' },
  opencv: { n: CV_UNITS.length, birim: 'unite' },
  llm: { n: LLM_UNITS.length, birim: 'unite' },
  'sensor-ml': { n: SML_UNITS.length, birim: 'unite' },
  'cv-demolar': { n: DEMOS.length, birim: 'demo' },
  parcalar: { n: PART_GUIDES.length, birim: 'parca' },
}

/** Ürün anahtarı → büyüklük. Modüle bağlı ürünlerde ders sayısı katalogdan gelir (katalog boşsa yazılmaz). */
export function urunBoyutlari(catalog: CatalogModule[]): Record<string, Boyut> {
  const out: Record<string, Boyut> = { ...SABIT }
  for (const x of URUNLER) {
    const m = x.modul ? catalog.find((c) => c.slug === x.modul) : undefined
    const n = m?.weeks.reduce((k, w) => k + w.lessons.length, 0)
    if (n) out[x.key] = { n, birim: 'ders' }
  }
  return out
}
