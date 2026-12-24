// Büyüklük tipleri ve metni (istemci de kullanır; veri modülü içe aktarmaz). Hesap: ./urunler-boyut.ts
import type { Lang } from './urunler'

export type Birim = 'ders' | 'unite' | 'hafta' | 'seviye' | 'oyun' | 'demo' | 'sezon' | 'parca'
export interface Boyut { n: number; birim: Birim }

const BIRIM: Record<Birim, { tr: string; en: [string, string] }> = {
  ders: { tr: 'ders', en: ['lesson', 'lessons'] },
  unite: { tr: 'ünite', en: ['unit', 'units'] },
  hafta: { tr: 'hafta', en: ['week', 'weeks'] },
  seviye: { tr: 'seviye', en: ['level', 'levels'] },
  oyun: { tr: 'oyun', en: ['game', 'games'] },
  demo: { tr: 'demo', en: ['demo', 'demos'] },
  sezon: { tr: 'sezon', en: ['season', 'seasons'] },
  parca: { tr: 'parça rehberi', en: ['part guide', 'part guides'] },
}

export const boyutText = (b: Boyut, locale: Lang): string => `${b.n} ${locale === 'en' ? BIRIM[b.birim].en[b.n === 1 ? 0 : 1] : BIRIM[b.birim].tr}`
