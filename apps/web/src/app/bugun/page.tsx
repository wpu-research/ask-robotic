import type { Metadata } from 'next'
import { TodayView, type BankItem } from '@/components/bugun/today-view'
import { getLocale } from '@/i18n/server'
import { UNITS } from '@/lib/drone/course'
import { droneItemId } from '@/lib/learning/items'

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getLocale()) === 'en' ? 'Study today' : 'Bugün çalış' }
}

/** Bugün çalış: görevler tarayıcıdaki öğrenme durumundan seçilir; sunucu yalnız soru bankasını (dile göre) verir. */
export default async function Bugun() {
  const lang = await getLocale()
  const bank: Record<string, BankItem> = {}
  const units: Record<number, string> = {}
  for (const u of UNITS) {
    units[u.n] = u[lang].title
    u[lang].quiz.forEach((q, i) => { bank[droneItemId(u.n, i)] = { q: q.q, options: q.options, answer: q.answer, why: q.why, unit: u.n } })
  }
  return <TodayView bank={bank} units={units} />
}
