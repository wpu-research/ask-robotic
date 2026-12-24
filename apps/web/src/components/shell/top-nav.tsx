'use client'
import Link from 'next/link'
import { Fragment, useEffect, useRef, useState } from 'react'
import { useGame } from '@/lib/gamification'
import { streak } from '@/lib/gamification-core'
import { useT } from '@/i18n/client'
import { useBrand } from './brand-context'
import { isActive, MACADEMIA_PROGRAMS, MAIN_NAV, NAV } from './nav-items'

const Chevron = () => <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>

/**
 * Ana menü: Anasayfa · Hakkımızda · Yöntemimiz · Eğitimler ▾ · İletişim
 * + "Ücretsiz Seviye Tespit" (/basla: robotik başlangıç seviyesi, yaş ve ilgiyle). Eğitimler mega menüsü: yaş kademeleri (16+ alan alt başlıklarıyla), araçlar, yol bulma, hesap (lib/urunler.ts).
 * Geniş ekranda üzerine gelince, dar ekranda dokununca açılır. `open`: dar ekranda menünün açık olup olmadığı (hamburger).
 */
export function MainNav({ pathname, open, actions }: { pathname: string; open: boolean; actions?: React.ReactNode }) {
  const t = useT()
  const brand = useBrand()
  // Hakkımızda ve İletişim markanın kendi adresine gider; Yöntemimiz yalnız Macademia'da var
  const mainNav = MAIN_NAV.filter((it) => brand.id === 'macademiax' || it.key !== 'shell.mnav.method')
    .map((it) => (it.key === 'shell.mnav.about' ? { ...it, href: brand.aboutHref, external: /^https?:/.test(brand.aboutHref) } : it.key === 'shell.mnav.contact' ? { ...it, href: brand.contactHref, external: /^https?:/.test(brand.contactHref) } : it))
  const [mega, setMega] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => { setMega(false) }, [pathname])
  useEffect(() => {
    if (!mega) return
    const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setMega(false) }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMega(false) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
  }, [mega])
  const wide = () => typeof window !== 'undefined' && window.innerWidth > 960
  const groups = NAV
  const columns = [...new Set(groups.map((g) => g.column))].map((c) => groups.filter((g) => g.column === c))
  const programsActive = groups.some((g) => g.items.some((i) => isActive(i.href, pathname)))
  return (
    <nav className={`main-nav${open ? ' open' : ''}`} id="main-nav" aria-label={t('shell.mainMenu')}>
      {mainNav.map((it) => {
        if (it.drop) {
          return (
            <div key={it.key} className="nav-drop" ref={ref} onMouseEnter={() => wide() && setMega(true)} onMouseLeave={() => wide() && setMega(false)}>
              <button type="button" aria-expanded={mega} aria-controls="mega" className={programsActive ? 'active' : undefined} onClick={() => setMega((m) => !m)}>
                {t(it.key)} <Chevron />
              </button>
              <div className="mega" id="mega" hidden={!mega}>
                {columns.map((col) => (
                  <div key={col[0]!.key} className="mega-col">
                    {col.map((g) => (
                      <div key={g.key}>
                        <h4>{t(g.key)}</h4>
                        {g.items.map((i) => (
                          <Fragment key={i.href}>
                            {i.heading && <h5>{t(i.heading)}</h5>}
                            <Link href={i.href} className={[i.sub ? 'sub' : '', i.featured ? 'feat' : ''].filter(Boolean).join(' ') || undefined} aria-current={isActive(i.href, pathname) ? 'page' : undefined}>{t(i.key)}</Link>
                          </Fragment>
                        ))}
                      </div>
                    ))}
                  </div>
                ))}
                {brand.macademiaPrograms && (
                  <div>
                    <h4>{t('shell.groups.macademia')}</h4>
                    {MACADEMIA_PROGRAMS.map((p) => <a key={p.href} href={p.href}>{t(p.key)}</a>)}
                  </div>
                )}
              </div>
            </div>
          )
        }
        const active = !it.external && (it.href === '/' ? pathname === '/' : isActive(it.href, pathname))
        return it.external
          ? <a key={it.key} href={it.href}>{t(it.key)}</a>
          : <Link key={it.key} href={it.href} className={active ? 'active' : undefined} aria-current={active ? 'page' : undefined}>{t(it.key)}</Link>
      })}
      {actions}
      <Link className="btn btn-primary btn-small nav-cta" href="/basla">{t('shell.mnav.cta')}</Link>
    </nav>
  )
}

/** Seri göstergesi (⚡ gün sayısı); panele götürür. */
export function StreakPill() {
  const t = useT()
  const { state, today } = useGame()
  const n = today ? streak(state, today) : 0
  return (
    <Link href="/panel" className="streak-pill" aria-label={t('shell.streakAria', { n })} title={t('shell.streakTitle')}>
      <span aria-hidden="true">⚡</span><b>{n}</b>
    </Link>
  )
}
