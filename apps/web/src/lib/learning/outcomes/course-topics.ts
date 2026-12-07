// Kod içi derslerin (drone dışı) KONU DÜZEYİ kazanımları: 'ders.uNN.<kisa-ad>' (ünite başına 2-4). Ünite düzeyi üst kazanım 'ders.uNN' courses.ts'te.
// Satır: [kısa ad, TR ifade (ölçülebilir fiil), EN ifade, Bloom, önkoşullar ('uNN.kisa-ad', aynı ders)]. Veri: outcomes/topics/<ders>.ts.
// Başlıklar için units-*.ts içe aktarılmaz (istemci paketini şişirmemek için); metinler elle tutulur.
import type { Bloom } from '../types'
import type { Outcome } from '../outcomes'

export type TopicRow = readonly [string, string, string, Bloom, readonly string[]]
export type TopicRows = Record<number, readonly TopicRow[]>

export const courseTopicOutcomes = (course: string, stage: 'lise' | 'ileri', rows: TopicRows, levelOf: (n: number) => number = () => 1): Outcome[] =>
  Object.entries(rows).flatMap(([nStr, list]) => {
    const n = Number(nStr)
    return list.map(([short, tr, en, bloom, pre], i): Outcome => ({
      id: `${course}.u${String(n).padStart(2, '0')}.${short}`, course, level: levelOf(n), order: n + (i + 1) / 10, unit: n,
      title: { tr, en }, bloom, stage, prereqs: pre.map((p) => `${course}.${p}`),
    }))
  })
