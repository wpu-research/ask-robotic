// Kod içi derslerin (drone dışı) quiz maddesi etiketleri için yardımcılar. Madde kimliği: 'ders.uNN.qK' (K 1'den; courseItemId ile aynı).
// Her madde: 1-2 konu kazanımı ('uNN.kisa-ad', ders öneki otomatik) + ünite düzeyi üst kazanım ('ders.uNN', otomatik).
// Çeldirici notu yalnız öğretici yanlış anlamalar için; bariz saçma şıklar etiketsiz kalır (o zaman maddenin kendi 'why' metni gösterilir).
import type { DistractorTag, ItemTag } from '../items'

export const d = (id: string, mTr: string, mEn: string, wTr: string, wEn: string): DistractorTag => ({ id, misconception: { tr: mTr, en: mEn }, why: { tr: wTr, en: wEn } })
export type Dist = Record<number, DistractorTag>

/** Ders için madde etiketi üreticisi: const tag = courseTagger('iot'); tag(2, 1, ['u02.wifi-yeniden-baglanma'], { 0: d(...) }). */
export const courseTagger = (course: string) => (u: number, i: number, refs: string[], distractors: Dist): ItemTag => ({
  itemId: `${course}.u${String(u).padStart(2, '0')}.q${i}`,
  outcomeIds: [...refs.map((r) => `${course}.${r}`), `${course}.u${String(u).padStart(2, '0')}`],
  distractors,
})
