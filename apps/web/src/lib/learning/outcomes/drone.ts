// Drone dersi kazanımları. Şimdilik ÜNİTE DÜZEYİ varsayım: her ünite bir kazanım ('drone.u05'); B3, konu bazlı
// kazanımları ('drone.s1.kuvvet-dengesi') ve madde etiketlerini ekler. Başlıklar için units-*.ts içe aktarılmaz (istemci paketini şişirmemek için);
// B3 gerçek başlıkları üretir. Seviye aralıkları lib/drone/course.ts LEVELS ile aynı olmalı (testte doğrulanır).
import type { Outcome } from '../outcomes'

export const DRONE_LEVEL_RANGES: readonly (readonly [number, number])[] = [[1, 4], [5, 9], [10, 14], [15, 18], [19, 22], [23, 24]]
const BLOOM_BY_LEVEL = ['anla', 'uygula', 'uygula', 'coz-analiz', 'coz-analiz', 'degerlendir'] as const

export const droneUnitOutcomeId = (n: number) => `drone.u${String(n).padStart(2, '0')}`
export const droneLevelOf = (n: number) => DRONE_LEVEL_RANGES.findIndex(([a, b]) => n >= a && n <= b) + 1

export const DRONE_OUTCOMES: Outcome[] = DRONE_LEVEL_RANGES.flatMap(([a, b], li) =>
  Array.from({ length: b - a + 1 }, (_, k): Outcome => {
    const n = a + k
    return {
      id: droneUnitOutcomeId(n),
      course: 'drone',
      level: li + 1,
      order: n,
      unit: n,
      title: { tr: `Drone ${n}. ünite`, en: `Drone unit ${n}` },
      bloom: BLOOM_BY_LEVEL[li],
      prereqs: n > a ? [droneUnitOutcomeId(n - 1)] : [],
      href: `/muhendislik/drone/ders/${n}`,
    }
  }),
)
