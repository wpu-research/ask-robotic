// Kazanım (öğrenme çıktısı) tipi ve kayıt defteri. Ders başına dosyalar (outcomes/*.ts) birleşir.
// Mevcut kavramla ilişki: lib/kazanim-deger.ts hafta başına TYMM değeri ve gözlenebilir çıktıyı tutar (öğretmen karnesi);
// burada ise ÖLÇÜLEBİLİR kazanım vardır (quiz maddeleriyle etiketlenir, ustalık hesaplanır). İkisi birbirini tamamlar,
// MEB kodları gerekirse `meb` alanına okulun eşlemesiyle girilir (tahmin edilmez).
import { BLOOM, ID_RE, type Bloom, type LText } from './types'

export interface Outcome {
  /** ör. 'drone.s1.kuvvet-dengesi' (ders.seviye.konu) ya da ünite düzeyi varsayım için 'drone.u05'. */
  id: string
  /** Ders kimliği: 'drone'. */
  course: string
  /** Seviye/kademe numarası (drone: 1-6). */
  level: number
  /** Ders içi sıra (küçük önce); "sıradaki ünite" seçimi bunu kullanır. */
  order: number
  /** İlgili ünite (varsa). */
  unit?: number
  title: LText
  bloom: Bloom
  /** Kademe: 'lise' (temel) ya da 'ileri'. İsteğe bağlı. */
  stage?: 'lise' | 'ileri'
  /** Bu kazanıma başlamadan önce gereken kazanımlar (kimlik). */
  prereqs: string[]
  /** Öğrenme sayfasına bağlantı (kazanımı anlatan bölüm). */
  href?: string
  /** Okulun müfredat eşlemesi için isteğe bağlı MEB kodu. */
  meb?: string
}

export interface OutcomeRegistry {
  all(): readonly Outcome[]
  get(id: string): Outcome | undefined
  byCourse(course: string): Outcome[]
}

/** Doğrular (tekrar eden kimlik, bilinmeyen önkoşul, döngü, geçersiz Bloom) ve kayıt defteri üretir. Hata durumunda atar: içerik hatası derleme/test zamanında yakalanmalı. */
export function createRegistry(outcomes: readonly Outcome[]): OutcomeRegistry {
  const map = new Map<string, Outcome>()
  for (const o of outcomes) {
    if (!ID_RE.test(o.id)) throw new Error(`Geçersiz kazanım kimliği: ${o.id}`)
    if (map.has(o.id)) throw new Error(`Tekrarlanan kazanım kimliği: ${o.id}`)
    if (!BLOOM.includes(o.bloom)) throw new Error(`Geçersiz Bloom düzeyi (${o.id}): ${o.bloom}`)
    map.set(o.id, o)
  }
  for (const o of outcomes) {
    for (const p of o.prereqs) if (!map.has(p)) throw new Error(`Bilinmeyen önkoşul: ${o.id} -> ${p}`)
  }
  // Döngü denetimi (DFS)
  const state = new Map<string, 1 | 2>()
  const visit = (id: string, path: string[]) => {
    const s = state.get(id)
    if (s === 2) return
    if (s === 1) throw new Error(`Önkoşul döngüsü: ${[...path, id].join(' -> ')}`)
    state.set(id, 1)
    for (const p of map.get(id)!.prereqs) visit(p, [...path, id])
    state.set(id, 2)
  }
  for (const id of map.keys()) visit(id, [])
  const list = [...outcomes].sort((x, y) => x.course.localeCompare(y.course) || x.order - y.order)
  return {
    all: () => list,
    get: (id) => map.get(id),
    byCourse: (course) => list.filter((o) => o.course === course),
  }
}
