'use client'
// Ortak "Lab kabuğu" (UX-PLAN §3, U4): solda görev adımları (otomatik işaretlenir), ortada büyük sahne/uygulama, uzman ayarları
// "Gelişmiş" kutusunda kapalı, mobilde Görev / Uygulama sekmeleri. Araç bileşenlerine dokunmaz: adımlar, panel içindeki
// kullanıcı etkileşimlerinden (tıklama/kaydırma/seçim) ve DOM durumundan (probe) otomatik işaretlenir. Düzen lab.css'i (lab-*) paylaşır.
// İlerleme 'drone:shell:v1:<araç>' (localStorage). Drone Lab (drone-lab.tsx) kendi kabuğunu kullanır; bu bileşen araç sayfaları içindir.
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import './lab.css'
import './lab-shell.css'

type Lang = 'tr' | 'en'
export interface Bi { tr: string; en: string }

export interface ShellStep {
  id: string
  title: Bi
  hint?: Bi
  /** Panelde bu öğeye (en yakın kontrole) etkileşim olunca sayılır. */
  touch?: (el: Element) => boolean
  /** touch için gereken etkileşim sayısı (varsayılan 1). */
  times?: number
  /** Her etkileşimden sonra ve ~0,7 sn'de bir çalışır; true olunca adım tamamdır. */
  probe?: (root: HTMLElement) => boolean
}
export interface ShellSection {
  id: string
  title: Bi
  short: Bi
  intro: Bi
  steps: ShellStep[]
  /** Kapalıyken gizlenecek uzman denetimlerinin CSS seçicileri (panel içinde). */
  advanced?: string[]
  /** Konu anlatımı (kapalı kutu). */
  learn?: ReactNode
  children: ReactNode
}

/** Yardımcılar: etkileşim hedefini tanıyan koşullar. */
export const closestCtl = (el: Element) => el.closest('button, input, select, textarea, canvas, svg, [role="button"]') ?? el
export const tid = (id: string) => (el: Element) => !!el.closest(`[data-testid="${id}"]`)
export const ctlText = (re: RegExp) => (el: Element) => {
  const c = closestCtl(el)
  return re.test(`${c.closest('label')?.textContent ?? ''} ${c.textContent ?? ''} ${c.getAttribute('aria-label') ?? ''}`)
}
export const isRange = (el: Element) => el instanceof HTMLInputElement && el.type === 'range'
export const isBtn = (re: RegExp) => (el: Element) => { const b = el.closest('button'); return !!b && re.test(b.textContent ?? '') }
export const textOf = (root: HTMLElement, id: string) => root.querySelector(`[data-testid="${id}"]`)?.textContent ?? ''

type Done = Record<string, true | undefined>
const KEY = (tool: string) => `drone:shell:v1:${tool}`
function load(tool: string): Done {
  try { const r = window.localStorage.getItem(KEY(tool)); const p = r ? JSON.parse(r) : null; return p && typeof p === 'object' ? p : {} } catch { return {} }
}

export function LabShell({ lang, tool, title, sections, initialSection, focusStep }: {
  lang: Lang; tool: string; title: string; sections: ShellSection[]; initialSection?: string | null; focusStep?: string | null
}) {
  const t = (tr: string, en: string) => (lang === 'en' ? en : tr)
  const [secId, setSecId] = useState(() => (sections.some((s) => s.id === initialSection) ? (initialSection as string) : sections[0].id))
  const [done, setDone] = useState<Done>({})
  const [hint, setHint] = useState<string | null>(null)
  const [mtab, setMtab] = useState<'gorev' | 'panel'>('panel')
  const [adv, setAdv] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const counts = useRef<Record<string, number>>({})
  const doneRef = useRef<Done>({})
  const sec = sections.find((s) => s.id === secId) ?? sections[0]
  const secRef = useRef(sec)
  secRef.current = sec

  const mark = useCallback((id: string) => {
    if (doneRef.current[id]) return
    doneRef.current = { ...doneRef.current, [id]: true }
    setDone(doneRef.current)
    try { window.localStorage.setItem(KEY(tool), JSON.stringify(doneRef.current)) } catch { /* depolama kapalı */ }
  }, [tool])

  useEffect(() => {
    const d = load(tool)
    doneRef.current = d
    setDone(d)
    // eski bağlantılar: #kalman, #slam ...
    const h = window.location.hash.slice(1)
    if (!initialSection && h && sections.some((s) => s.id === h)) setSecId(h)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tool])

  // etkileşim ve durum takibi (yalnız etkin bölümün paneli)
  useEffect(() => {
    const el = root.current
    if (!el) return
    const evalProbes = () => { for (const s of secRef.current.steps) if (!doneRef.current[s.id] && s.probe?.(el)) mark(s.id) }
    const onEv = (e: Event) => {
      const target = e.target instanceof Element ? e.target : null
      if (target) {
        for (const s of secRef.current.steps) {
          if (doneRef.current[s.id] || !s.touch) continue
          let hit = false
          try { hit = s.touch(target) } catch { hit = false }
          if (!hit) continue
          // 'input' ve 'change' aynı kaydırmayı iki kez saymasın
          if (e.type === 'input') continue
          counts.current[s.id] = (counts.current[s.id] ?? 0) + 1
          if (counts.current[s.id] >= (s.times ?? 1)) mark(s.id)
        }
      }
      window.setTimeout(evalProbes, 60)
    }
    const evs = ['click', 'change', 'pointerup', 'keyup'] as const
    for (const n of evs) el.addEventListener(n, onEv, true)
    const iv = window.setInterval(evalProbes, 700)
    return () => { for (const n of evs) el.removeEventListener(n, onEv, true); window.clearInterval(iv) }
  }, [secId, mark])

  const steps = sec.steps
  const nDone = steps.filter((s) => done[s.id]).length
  const first = steps.find((s) => !done[s.id])
  const cur = (focusStep && steps.find((s) => s.id === focusStep && !done[s.id])) || first
  const complete = nDone === steps.length
  const idx = sections.findIndex((s) => s.id === sec.id)
  const next = sections[idx + 1]
  const secDone = (s: ShellSection) => s.steps.every((x) => done[x.id])
  const suggested = sections.find((s) => !secDone(s))?.id
  const advCss = sec.advanced?.length
    ? `${sec.advanced.map((s) => `[data-ls-adv='closed'][data-ls='${sec.id}'] ${s}`).join(',')}{display:none!important}`
    : ''

  const go = (id: string) => { setSecId(id); setHint(null); setAdv(false); setMtab('panel') }

  return (
    <div className="lab ls" data-testid="lab-shell" data-tool={tool} data-section={sec.id}>
      {sections.length > 1 && (
        <nav className="lab-strip" aria-label={t('Bölümler', 'Sections')} data-testid="ls-strip">
          <ol style={{ gridTemplateColumns: `repeat(${sections.length}, minmax(0, 1fr))` }}>
            {sections.map((s, i) => (
              <li key={s.id}>
                <button type="button" className={`lab-st ${secDone(s) ? 'done' : ''} ${s.id === sec.id ? 'cur' : ''}`} aria-current={s.id === sec.id ? 'step' : undefined} onClick={() => go(s.id)} data-testid={`ls-sec-${s.id}`}>
                  <i aria-hidden="true">{secDone(s) ? '✓' : i + 1}</i>
                  <span><b>{s.short[lang]}</b><small className="lab-st-full">{s.title[lang]}</small></span>
                  {s.id === suggested && s.id !== sec.id && <em>{t('sıradaki', 'next')}</em>}
                </button>
              </li>
            ))}
          </ol>
        </nav>
      )}

      <div className="lab-now" data-testid="ls-now">
        <b>{title}</b>
        <span>{cur ? `${t('Şimdi', 'Now')}: ${cur.title[lang]}` : t('Tüm adımlar tamam.', 'All steps done.')}</span>
        <small>{nDone}/{steps.length}</small>
      </div>

      <div className="lab-mtabs" role="tablist" aria-label={t('Panel', 'Panel')}>
        <button type="button" role="tab" aria-selected={mtab === 'gorev'} onClick={() => setMtab('gorev')} data-testid="ls-tab-gorev">{t('Görev', 'Tasks')}</button>
        <button type="button" role="tab" aria-selected={mtab === 'panel'} onClick={() => setMtab('panel')} data-testid="ls-tab-panel">{t('Uygulama', 'Workspace')}</button>
      </div>

      <div className="lab-grid emb" data-mtab={mtab}>
        <aside className="lab-steps" aria-label={t('Görev adımları', 'Task steps')} data-testid="ls-steps">
          <h2>{t('Görev', 'Task')}: {sec.title[lang]}</h2>
          <p className="lab-sub">{sec.intro[lang]}</p>
          <ol>
            {steps.map((s) => {
              const isCur = cur?.id === s.id
              return (
                <li key={s.id} className={`${done[s.id] ? 'done' : ''} ${isCur ? 'cur' : ''}`} data-testid={`ls-step-${s.id}`} data-done={!!done[s.id]}>
                  <i aria-hidden="true">{done[s.id] ? '✓' : isCur ? '▶' : '○'}</i>
                  <div>
                    <span>{s.title[lang]}</span>
                    {isCur && s.hint && (
                      <div className="lab-hint">
                        {hint === s.id && <p data-testid="ls-hint">{s.hint[lang]}</p>}
                        {hint !== s.id && <button type="button" onClick={() => setHint(s.id)} data-testid="ls-hint-btn">{t('İpucu', 'Hint')}</button>}
                      </div>
                    )}
                  </div>
                </li>
              )
            })}
          </ol>
          {complete && (
            <div className="lab-done" role="status" data-testid="ls-done">
              <b>{t('Bölüm tamam!', 'Section complete!')}</b>
              {next ? <button type="button" className="dr-btn go" onClick={() => go(next.id)} data-testid="ls-next">{t('Sıradaki', 'Next')}: {next.title[lang]} →</button> : <p className="lab-sub">{t('Bu aracın tüm bölümleri tamam.', 'All sections of this tool are done.')}</p>}
            </div>
          )}
          {sec.learn && <details className="ls-learn"><summary>{t('Konu anlatımı', 'Background')}</summary>{sec.learn}</details>}
        </aside>

        <div className="lab-main ls-main" data-ls={sec.id} data-ls-adv={adv ? 'open' : 'closed'} data-testid="ls-main">
          {advCss && <style>{advCss}</style>}
          {advCss && (
            <div className="ls-advbar">
              <button type="button" className="ls-adv-btn" aria-expanded={adv} onClick={() => setAdv((a) => !a)} data-testid="ls-adv">
                {adv ? t('Gelişmiş ayarları gizle', 'Hide advanced settings') : t('Gelişmiş ayarlar', 'Advanced settings')}
              </button>
              <small>{adv ? t('Uzman kaydırıcıları açık', 'Expert sliders shown') : t('Uzman kaydırıcıları kapalı', 'Expert sliders hidden')}</small>
            </div>
          )}
          <div className="ls-panel" ref={root} data-testid="ls-panel">{sec.children}</div>
        </div>
      </div>
    </div>
  )
}
