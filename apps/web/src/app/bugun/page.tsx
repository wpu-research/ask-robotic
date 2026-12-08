import type { Metadata } from 'next'
import { TodayView, type BankItem } from '@/components/bugun/today-view'
import { getLocale } from '@/i18n/server'
import { UNITS } from '@/lib/drone/course'
import { droneItemId } from '@/lib/learning/items'
import { itemTags } from '@/lib/learning/items/index'
import { allModules } from '@ask/db'
import { moduleQuizBank } from '@/lib/learning/bank'
import { Odevlerim } from '@/components/bugun/odevlerim'
import { tutorEnabled } from '@/lib/tutor/claude'

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getLocale()) === 'en' ? 'Study today' : 'Bugün çalış' }
}

/** Bugün çalış: görevler tarayıcıdaki öğrenme durumundan seçilir; sunucu yalnız soru metnini verir; cevap anahtarı istemciye GİTMEZ (/api/learning/check sunucuda değerlendirir). */
export const dynamic = 'force-dynamic'

export default async function Bugun() {
  const lang = await getLocale()
  const bank: Record<string, BankItem> = {}
  const units: Record<number, string> = {}
  for (const u of UNITS) {
    units[u.n] = u[lang].title
    u[lang].quiz.forEach((q, i) => { bank[droneItemId(u.n, i)] = { q: q.q, options: q.options, unit: u.n } })
  }
  // Kazanım etiketli bütün modül soruları (çoktan seçmeli + sayısal); doğruluğu yine sunucu söyler
  for (const [id, item] of Object.entries(moduleQuizBank(allModules, lang, (id) => !!itemTags.get(id)))) {
    if (!bank[id]) bank[id] = item
  }
  // AI koç yalnız sunucuda anahtar varsa görünür (anahtar yoksa özellik gizli)
  return <TodayView bank={bank} units={units} coach={tutorEnabled()} assignments={<Odevlerim />} />
}
