// Hata-odaklı geri bildirim: yanlış cevapta "neden yanlış" notu. Çeldirici etiketi varsa o yanlış kavrama özel not,
// yoksa maddenin kendi açıklaması (why). Bağlantı: çeldiricinin bölümü, yoksa kazanımın sayfası.
import type { ItemTag } from './items'
import type { OutcomeRegistry } from './outcomes'
import type { Lang } from './types'

export interface WrongFeedback {
  /** Etiketli çeldiriciden mi geldi? (istatistik ve arayüz ipucu için) */
  tagged: boolean
  /** Muhtemel yanlış anlama (etiketliyse). */
  misconception?: string
  /** "Neden yanlış" notu. */
  why: string
  /** İlgili ünite/bölüm bağlantısı. */
  href?: string
  distractorId?: string
}

export function explainWrong(opts: {
  tag?: ItemTag
  chosen: number
  /** Maddenin kendi açıklaması (QuizItem.why) */
  fallbackWhy: string
  lang: Lang
  registry: OutcomeRegistry
}): WrongFeedback {
  const { tag, chosen, fallbackWhy, lang, registry } = opts
  const d = tag?.distractors?.[chosen]
  const outcomeHref = tag?.outcomeIds.map((id) => registry.get(id)?.href).find(Boolean)
  if (d) return { tagged: true, misconception: d.misconception[lang], why: d.why[lang], href: d.href ?? outcomeHref, distractorId: d.id }
  return { tagged: false, why: fallbackWhy, href: outcomeHref }
}
