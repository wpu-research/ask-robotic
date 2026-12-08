// Çerezsiz, kişisel veri tutmayan ölçüm. Saklanan: gün (İstanbul) + yol + tür + kaynak türü + sayaç.
// Saklanmayan: IP, kullanıcı/cihaz kimliği, çerez, tam yönlendiren adres, sorgu dizgesi, tarayıcı bilgisi.
import { analyticsDaily, sql, type Db } from '@ask/db'

export const KINDS = ['view', 'quote_open', 'quote_sent'] as const
export type Kind = (typeof KINDS)[number]
export const SOURCES = ['direct', 'search', 'social', 'internal', 'other'] as const
export type Source = (typeof SOURCES)[number]

// Belirteç ya da kimlik içeren yollar ölçülmez
const SKIP = /^\/(admin|api|hesap|sifre-sifirla|eposta-dogrula|sinav|giris|kayit|odeme)(\/|$)/
const ID_SEG = /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|\d{5,}|[0-9a-zA-Z_-]{20,})$/
const SAFE = /^\/[a-zA-Z0-9\-_./]*$/

/** Yolu ölçüm anahtarına çevirir: sorgu/parça atılır, en çok 3 parça, kimliğe benzeyen parça ':id' olur. Ölçülmeyecekse null. */
export function normalizePath(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const p = raw.split(/[?#]/)[0]
  if (!p.startsWith('/') || p.length > 120 || !SAFE.test(p) || SKIP.test(p)) return null
  const segs = p.split('/').filter(Boolean).slice(0, 3).map((s) => (ID_SEG.test(s) ? ':id' : s.toLowerCase()))
  return '/' + segs.join('/')
}

const SEARCH = /(^|\.)(google|bing|yandex|duckduckgo|yahoo|ecosia|baidu)\./
const SOCIAL = /(^|\.)(facebook|instagram|twitter|linkedin|youtube|tiktok|whatsapp|pinterest|reddit)\.|(^|\.)(t\.co|x\.com|lnkd\.in|youtu\.be|wa\.me)$/

/** Yönlendireni 5 türden birine çevirir; adres saklanmaz. 'internal' istemcinin uygulama içi geçiş işaretidir. */
export function sourceOf(ref: unknown, ownHost?: string | null): Source {
  if (ref === 'internal') return 'internal'
  if (typeof ref !== 'string' || !ref) return 'direct'
  let host: string
  try { host = new URL(ref).hostname.toLowerCase() } catch { return 'other' }
  if (ownHost && host === ownHost.split(':')[0].toLowerCase()) return 'internal'
  if (SEARCH.test(host)) return 'search'
  if (SOCIAL.test(host)) return 'social'
  return 'other'
}

/** İstanbul takvim günü (YYYY-MM-DD). */
export const dayOf = (d = new Date()) => d.toLocaleDateString('en-CA', { timeZone: 'Europe/Istanbul' })

export async function recordEvent(db: Db, kind: Kind, path: string, source: Source, now = new Date()) {
  await db.insert(analyticsDaily).values({ day: dayOf(now), path, kind, source, count: 1 })
    .onConflictDoUpdate({ target: [analyticsDaily.day, analyticsDaily.path, analyticsDaily.kind, analyticsDaily.source], set: { count: sql`${analyticsDaily.count} + 1` } })
}

export interface Funnel {
  days: number
  steps: { key: string; label: string; count: number }[]
  bySource: { source: string; views: number }[]
  topPaths: { path: string; views: number }[]
}

/** Son `days` günün hunisi: ana sayfa → /okullar → teklif formu açıldı → gönderildi. */
export async function funnel(db: Db, days = 30, now = new Date()): Promise<Funnel> {
  const from = dayOf(new Date(now.getTime() - (days - 1) * 86_400_000))
  const rows = await db.select().from(analyticsDaily).where(sql`${analyticsDaily.day} >= ${from}`)
  const sum = (f: (r: (typeof rows)[number]) => boolean) => rows.filter(f).reduce((n, r) => n + r.count, 0)
  const bySrc = new Map<string, number>()
  const byPath = new Map<string, number>()
  for (const r of rows) if (r.kind === 'view') {
    bySrc.set(r.source, (bySrc.get(r.source) ?? 0) + r.count)
    byPath.set(r.path, (byPath.get(r.path) ?? 0) + r.count)
  }
  return {
    days,
    steps: [
      { key: 'home', label: 'Ana sayfa', count: sum((r) => r.kind === 'view' && r.path === '/') },
      { key: 'okullar', label: '/okullar', count: sum((r) => r.kind === 'view' && r.path === '/okullar') },
      { key: 'open', label: 'Teklif formu açıldı', count: sum((r) => r.kind === 'quote_open') },
      { key: 'sent', label: 'Teklif gönderildi', count: sum((r) => r.kind === 'quote_sent') },
    ],
    bySource: [...bySrc].map(([source, views]) => ({ source, views })).sort((a, b) => b.views - a.views),
    topPaths: [...byPath].map(([path, views]) => ({ path, views })).sort((a, b) => b.views - a.views).slice(0, 15),
  }
}
