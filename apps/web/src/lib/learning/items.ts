// Madde (quiz sorusu) etiketleme tipi: madde → kazanım(lar) ve her çeldiricinin hangi yanlış kavramı temsil ettiği.
// İçerik (units-*.ts) değişmez; etiketler ayrı dosyalarda (items/*.ts, B3) tutulur. Etiket yoksa ünite düzeyi kazanım varsayılır.
import type { LText } from './types'

export interface DistractorTag {
  /** Yanlış kavramın kısa kimliği: 'itki-agirlik-karisimi'. İstatistik (hangi yanlış anlama yaygın) bunun üstünden çıkar. */
  id: string
  /** Öğrencinin muhtemelen ne düşündüğü: "İtkinin ağırlıktan büyük olması gerektiğini düşünüyor." */
  misconception: LText
  /** Neden yanlış / doğrusu nedir. */
  why: LText
  /** İlgili bölüme bağlantı (yoksa kazanımın href'i kullanılır). */
  href?: string
}

export interface ItemTag {
  itemId: string
  outcomeIds: string[]
  /** Şık sırası → çeldirici etiketi. Doğru şık için girilmez. */
  distractors?: Record<number, DistractorTag>
}

export interface ItemTagRegistry {
  get(itemId: string): ItemTag | undefined
  size(): number
}

export function createItemTags(tags: readonly ItemTag[], knownOutcome: (id: string) => boolean): ItemTagRegistry {
  const map = new Map<string, ItemTag>()
  for (const t of tags) {
    if (map.has(t.itemId)) throw new Error(`Tekrarlanan madde etiketi: ${t.itemId}`)
    if (!t.outcomeIds.length) throw new Error(`Maddenin kazanımı yok: ${t.itemId}`)
    for (const o of t.outcomeIds) if (!knownOutcome(o)) throw new Error(`Bilinmeyen kazanım (${t.itemId}): ${o}`)
    map.set(t.itemId, t)
  }
  return { get: (id) => map.get(id), size: () => map.size }
}

/** Drone quiz maddesinin kimliği: ünite n, soru sırası i (0 tabanlı). İçerik sırası değişirse etiket de güncellenmeli. */
export const droneItemId = (unit: number, index: number) => `drone.u${String(unit).padStart(2, '0')}.q${index + 1}`
