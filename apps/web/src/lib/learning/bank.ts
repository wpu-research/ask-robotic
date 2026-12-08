// Tekrar bankası (Bugün çalış): vadesi gelen tekrar kartı için soru METNİ. Cevap anahtarı burada YOK (sunucuda, module-keys.ts).
// /bugun yalnız drone sorularını ve sayısal modül sorularını yüklüyordu; çoktan seçmeli DB modül soruları kartta çıkamıyordu.
// Bu fonksiyon DB modüllerinin (ScratchJr, Scratch, Mikro Kart, Oyun Atölyesi, Arduino, Sensörler, Robotik, AI, Yapay Zekâ ile Tanış)
// kazanım etiketli bütün sorularını (çoktan seçmeli + sayısal) aynı BankItem biçiminde verir. Saf fonksiyon: modüller dışarıdan gelir.
import type { ModuleContent } from '@ask/db'

export interface ModuleBankItem { q: string; options: string[]; unit: number; numeric?: { unit?: string } }

/**
 * `isTagged`: sorunun kazanım etiketi var mı (itemTags.get). Etiketsiz soru banka girmez (kazanımsız kart anlamsız).
 * `slugs`: verilirse yalnız bu modüller. Hafta numarası `unit` olur (today-view ünite adı için).
 */
export function moduleQuizBank(
  modules: readonly ModuleContent[], lang: 'tr' | 'en', isTagged: (id: string) => boolean, slugs?: readonly string[],
): Record<string, ModuleBankItem> {
  const bank: Record<string, ModuleBankItem> = {}
  for (const m of modules) {
    if (slugs && !slugs.includes(m.slug)) continue
    m.weeks.forEach((w, wi) => {
      for (const ls of w.lessons) {
        ls.quiz?.forEach((q, i) => {
          if (bank[q.id] || !isTagged(q.id)) return
          const src = (lang === 'en' ? ls.contentEn?.quiz?.[i] : undefined) ?? q
          bank[q.id] = q.kind === 'numeric'
            ? { q: src.prompt, options: [], unit: wi + 1, numeric: { unit: q.unit } }
            : { q: src.prompt, options: [...(src.options ?? [])], unit: wi + 1 }
        })
      }
    })
  }
  return bank
}
