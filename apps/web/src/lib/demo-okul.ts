// Demo okul: DB'siz, tamamen SABİT örnek veri. Gerçek öğrenci, gerçek okul, gerçek ilerleme DEĞİLDİR; her ekranda "örnek" etiketi taşır.
// Hiçbir tabloya yazılmaz, göç gerektirmez. Sayılar sahte ve deterministiktir (aynı sayfa her açılışta aynı görünür).
import { csvLine } from './outcome-insights'
import { mebKazanim } from './meb-kazanim'

export type DemoLevel = 'baslangic' | 'gelisiyor' | 'ustalasti'

export const DEMO_SINIF = { ad: 'Örnek 6-A', kademe: '6. sınıf (Yapıcılar bandı)', ogretmen: 'Örnek Öğretmen', ders: 'Scratch ile kodlama + Mikro Kart' }

export interface DemoKazanim { id: string; baslik: string; meb: string }
/** Isı haritası sütunları: platform kazanımı + ilgili MEB kodu (eşleme taslak; bkz. meb-kazanim.ts). */
export const DEMO_KAZANIMLAR: readonly DemoKazanim[] = [
  { id: 'dizi', baslik: 'Adımları sıraya koyma', meb: 'BTY.5.6.1' },
  { id: 'dongu', baslik: 'Döngü kullanma', meb: 'BTY.5.6.4' },
  { id: 'hata', baslik: 'Hata ayıklama', meb: 'BTY.5.6.2' },
  { id: 'olay', baslik: 'Olaylarla etkileşim', meb: 'BTY.6.6.1' },
  { id: 'devre', baslik: 'Devre elemanlarını tanıma', meb: 'FB.5.6.1' },
  { id: 'parlaklik', baslik: 'Ampul parlaklığı deneyi', meb: 'FB.6.6.2' },
]

export interface DemoOgrenci {
  id: string
  ad: string
  biten: number
  hedef: number
  gun: number
  xp: number
  /** 0-1 ustalık; null = kanıt yok */
  puan: readonly (number | null)[]
  takildi?: string
}

// Elle yazılmış sabit tablo (12 öğrenci); rastgele üretim yok.
const P: readonly (readonly (number | null)[])[] = [
  [0.92, 0.88, 0.81, 0.76, 0.84, 0.7], [0.85, 0.79, 0.66, 0.72, 0.6, 0.55], [0.7, 0.62, 0.48, 0.55, 0.5, null],
  [0.95, 0.9, 0.86, 0.9, 0.88, 0.82], [0.55, 0.42, 0.3, 0.4, 0.35, null], [0.78, 0.7, 0.58, 0.64, 0.66, 0.52],
  [0.65, 0.5, 0.38, 0.46, null, null], [0.88, 0.84, 0.74, 0.8, 0.78, 0.68], [0.45, 0.33, 0.22, 0.3, null, null],
  [0.82, 0.76, 0.7, 0.68, 0.72, 0.6], [0.6, 0.58, 0.44, 0.5, 0.42, 0.35], [0.9, 0.82, 0.78, 0.84, 0.8, 0.74],
]
const BITEN = [14, 12, 9, 15, 6, 11, 7, 13, 4, 11, 8, 14]
const GUN = [11, 9, 6, 12, 3, 8, 5, 10, 2, 8, 5, 11]
const TAKILDI: Record<number, string> = { 4: 'Son 1 saatte aynı adımda 4 yanlış', 8: '20 dakikadır etkinlik yok' }

export const DEMO_OGRENCILER: readonly DemoOgrenci[] = P.map((puan, i) => ({
  id: `o${i + 1}`,
  ad: `Örnek öğrenci ${String(i + 1).padStart(2, '0')}`,
  biten: BITEN[i], hedef: 16, gun: GUN[i], xp: BITEN[i] * 42 + GUN[i] * 15, puan, takildi: TAKILDI[i],
}))

export const levelOf = (p: number): DemoLevel => (p < 0.45 ? 'baslangic' : p < 0.75 ? 'gelisiyor' : 'ustalasti')
export const LEVEL_TR: Record<DemoLevel, string> = { baslangic: 'Başlangıç', gelisiyor: 'Gelişiyor', ustalasti: 'Ustalaştı' }
const HUE: Record<DemoLevel, number> = { baslangic: 8, gelisiyor: 45, ustalasti: 130 }
export const levelColor = (l: DemoLevel) => `hsl(${HUE[l]} 70% 72%)`

export function demoOzet(ogrenciler: readonly DemoOgrenci[] = DEMO_OGRENCILER) {
  const n = ogrenciler.length
  return {
    ogrenci: n,
    ortBiten: Math.round(ogrenciler.reduce((s, o) => s + o.biten, 0) / n),
    takilan: ogrenciler.filter((o) => o.takildi).length,
    sutunOrt: DEMO_KAZANIMLAR.map((_, c) => {
      const v = ogrenciler.map((o) => o.puan[c]).filter((x): x is number => x != null)
      return { n: v.length, ort: v.length ? v.reduce((s, x) => s + x, 0) / v.length : null }
    }),
  }
}

export function demoKazanimCsv(): string {
  const lines = [csvLine(['Öğrenci', 'Kazanım', 'MEB kodu (taslak eşleme)', 'Seviye', 'Ustalık %']), ...DEMO_OGRENCILER.flatMap((o) =>
    DEMO_KAZANIMLAR.flatMap((k, c) => (o.puan[c] == null ? [] : [csvLine([o.ad, k.baslik, k.meb, LEVEL_TR[levelOf(o.puan[c]!)], Math.round(o.puan[c]! * 100)])])))]
  lines.push(csvLine(['ÖRNEK VERİ: gerçek öğrenci değildir.']))
  return '﻿' + lines.join('\r\n') + '\r\n'
}

/** Örnek karne: seçilen öğrencinin kazanım satırları (zayıf önce), MEB kodu metniyle. */
export function demoKarne(id: string) {
  const o = DEMO_OGRENCILER.find((x) => x.id === id) ?? DEMO_OGRENCILER[2]
  const satirlar = DEMO_KAZANIMLAR.flatMap((k, c) => (o.puan[c] == null ? [] : [{ ...k, puan: o.puan[c]!, seviye: levelOf(o.puan[c]!), mebMetin: mebKazanim(k.meb)?.metin ?? '' }]))
    .sort((a, b) => a.puan - b.puan)
  return { ogrenci: o, satirlar }
}
