'use client'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useMemo } from 'react'
import type { CatalogModule } from '@/lib/catalog'
import { localizeCatalog } from '@/lib/catalog-en'
import { countDone, moduleLessonIds } from '@/lib/dashboard'
import { useLocale, useT } from '@/i18n/client'
import { useProfile } from '@/lib/profile'
import { useDoneIds } from '@/lib/progress-store'
import { ALANLAR, isAlan, isKademe, katalogHref, suzUrunler, TUM_GRUPLAR, TUR_ADI, URUNLER, type Alan, type Kademe } from '@/lib/urunler'
import { boyutText, type Boyut } from '@/lib/urunler-boyut-metin'

/**
 * Bütün ürünlerin tek kataloğu (lib/urunler.ts): yaş kademesi başlıklarıyla kartlar; kademe ve alan filtresi adres
 * çubuğunda (?kademe=, ?alan=) durur, paylaşılabilir. Modül kurslarında ders sayısı ve ilerleme katalogdan gelir.
 */
export function TopicsView({ catalog: catalogTr, sizes }: { catalog: CatalogModule[]; sizes: Record<string, Boyut> }) {
  const profile = useProfile()
  const t = useT()
  const locale = useLocale()
  // Modül adı/tanıtımı ve ders başlıkları dile göre (lib/catalog-en.ts)
  const catalog = useMemo(() => localizeCatalog(catalogTr, locale), [catalogTr, locale])
  const done = useDoneIds()
  const params = useSearchParams()
  const qk = params?.get('kademe')
  const qa = params?.get('alan')
  const kademe: Kademe | null = isKademe(qk) ? qk : null
  const alan: Alan | null = isAlan(qa) ? qa : null
  // Next yönlendiricisi replaceState'i useSearchParams ile eşitler; sunucuya yeni istek gitmez
  const go = (f: { kademe: Kademe | null; alan: Alan | null }) => window.history.replaceState(null, '', katalogHref(f))
  const list = suzUrunler(URUNLER, { kademe, alan })

  return (
    <div className="page topics">
      <header className="page-title">
        <p className="eyebrow">{t('shell.mnav.programs')}</p>
        <h1>{t('topics.title')}</h1>
        <p className="muted">{t('topics.intro')}</p>
      </header>

      <div className="tp-bands" role="group" aria-label={t('topics.bandGroup')}>
        <button type="button" aria-pressed={!kademe} onClick={() => go({ kademe: null, alan })}>{t('topics.all')}</button>
        {TUM_GRUPLAR.map((k) => (
          <button key={k.key} type="button" aria-pressed={kademe === k.key} onClick={() => go({ kademe: k.key, alan: k.key === 'universite' ? alan : null })}>
            <b>{k.title[locale]}</b><small>{k.yas[locale]}</small>
          </button>
        ))}
      </div>
      <div className="tp-bands tp-fields" role="group" aria-label={t('topics.fieldGroup')}>
        {ALANLAR.map((a) => (
          <button key={a.key} type="button" aria-pressed={alan === a.key} onClick={() => go({ kademe: alan === a.key ? kademe : 'universite', alan: alan === a.key ? null : a.key })}>{a.title[locale]}</button>
        ))}
      </div>

      {TUM_GRUPLAR.map((g) => {
        const items = list.filter((x) => x.kademe === g.key)
        if (!items.length) return null
        return (
          <section key={g.key} aria-labelledby={`sec-${g.key}`}>
            <h2 id={`sec-${g.key}`} className="tp-section">{g.title[locale]} <small>{g.yas[locale]}</small></h2>
            <ul className="ur-grid">
              {items.map((x) => {
                const m = x.modul ? catalog.find((c) => c.slug === x.modul) : undefined
                const ids = m ? moduleLessonIds(m) : []
                const c = m ? countDone(ids, done) : null
                const first = m?.weeks[0]?.lessons[0]
                const v2 = m?.weeks.reduce((n, w) => n + w.lessons.filter((l) => l.steps).length, 0)
                const size = sizes[x.key]
                const field = ALANLAR.find((a) => a.key === x.alan)
                return (
                  <li key={x.key} className="ur-card" data-urun={x.key}>
                    <small className="ur-meta">
                      {TUR_ADI[x.tur][locale]} · {x.yas[locale]}{field ? ` · ${field.title[locale]}` : ''}
                      {profile && x.modul === profile.course && <span className="tp-mine">{t('topics.yourPlan')}</span>}
                    </small>
                    <h3><Link href={x.href}>{x.title[locale]}</Link></h3>
                    <p className="muted">{x.text[locale]}{x.ek && <> <Link href={x.ek.href}>{x.ek[locale]} →</Link></>}</p>
                    {m && c ? (
                      <small>{t('topics.lessons', { n: ids.length })} · {t('topics.weeks', { n: m.weeks.length })}{v2 ? ` · ${t('topics.interactive', { n: v2 })}` : ''}{c.done ? ` · ${t('topics.donePct', { n: c.pct })}` : ''}</small>
                    ) : size && <small>{boyutText(size, locale)}</small>}
                    <div className="tp-go">
                      {m && first ? (
                        <>
                          <Link className="v2-btn ghost" href={x.href.startsWith('/moduller/') ? x.href : `/moduller/${m.slug}`}>{t('topics.map')}</Link>
                          {!x.href.startsWith('/moduller/') && <Link className="v2-btn ghost" href={x.href}>{t('topics.open')}</Link>}
                          <Link className="v2-btn accent" href={`/ders/${first.id}`}>{c?.done ? t('topics.continue') : t('topics.start')}</Link>
                        </>
                      ) : <Link className="v2-btn accent" href={x.href}>{t('topics.open')}</Link>}
                    </div>
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
      {!profile && profile !== undefined && (
        <p className="tp-cta">{t('topics.ctaQuestion')} <Link href="/basla">{t('topics.ctaLink')}</Link></p>
      )}
    </div>
  )
}
