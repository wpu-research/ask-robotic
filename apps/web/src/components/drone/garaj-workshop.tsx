'use client'
// Garaj: sanal montaj atölyesi. Parça seçimi + 3B önizleme (three.js yalnız istemcide, dinamik import) + uyumluluk paneli + TWR göstergesi.
// Hesap lib/drone/garaj (DOM'suz); burada yalnız görünüm. 3B sahne: scene3d/garaj.ts, aşama: ml/projeler/stage3d.
import { useEffect, useMemo, useRef, useState } from 'react'
import { CATALOG, CATEGORY_LABEL, PART_CATEGORIES, createBuild, serializeBuild, buildToQuadParams, saveForFlight, type PartCategory, type Selection } from '@/lib/drone/garaj'
import { GarajTray } from './garaj-tray'
import { GarajWiring } from './garaj-wiring'

const PRESETS: Array<{ tr: string; en: string; sel: Selection }> = [
  { tr: '5" freestyle 6S', en: '5" freestyle 6S', sel: { frame: 'frame-5in-225', motor: 'motor-2207-1750', esc: 'esc-45a-305', prop: 'prop-5143', battery: 'bat-6s-1300', fc: 'fc-f7-305', rx: 'rx-elrs-24', vtx: 'vtx-analog-800' } },
  { tr: '7" uzun menzil', en: '7" long range', sel: { frame: 'frame-7in-315', motor: 'motor-2806-1300', esc: 'esc-45a-305', prop: 'prop-7040', battery: 'bat-6s-2200', fc: 'fc-f7-305', rx: 'rx-elrs-900', vtx: 'vtx-walksnail' } },
  { tr: 'X500 görüntüleme', en: 'X500 camera', sel: { frame: 'frame-x500', motor: 'motor-2216-920', esc: 'esc-30a-305-4s', prop: 'prop-1045', battery: 'bat-4s-5000', fc: 'fc-h7-305', rx: 'rx-elrs-900', vtx: 'vtx-dji-o3' } },
  { tr: 'Hatalı örnek (dene, düzelt)', en: 'Broken example (fix it)', sel: { frame: 'frame-5in-210', motor: 'motor-2306-2450', esc: 'esc-35a-20', prop: 'prop-7040', battery: 'bat-6s-1300', fc: 'fc-f4-305', rx: 'rx-elrs-24', vtx: 'vtx-dji-o3' } },
]

export function GarajWorkshop({ lang }: { lang: 'tr' | 'en' }) {
  const en = lang === 'en'
  const t = (tr: string, e: string) => (en ? e : tr)
  const [sel, setSel] = useState<Selection>(PRESETS[0].sel)
  const [preset, setPreset] = useState<number | null>(0)
  const build = useMemo(() => createBuild(sel, 'Garaj'), [sel])
  const m = build.metrics
  const host = useRef<HTMLDivElement>(null)
  const api = useRef<{ update(s: Selection): void } | null>(null)
  const [gl, setGl] = useState<'wait' | 'ok' | 'none'>('wait')
  const selRef = useRef(sel)
  selRef.current = sel

  useEffect(() => {
    let disposed = false, cleanup: (() => void) | null = null
    ;(async () => {
      const [{ createP3Stage, webglOk }, { buildGarajGroup, disposeGroup }, { applyLook }, { makeStudioFloor }] = await Promise.all([
        import('@/components/ml/projeler/stage3d'), import('./scene3d/garaj'), import('./scene3d/quad/mats'), import('./scene3d/quad/studio'),
      ])
      if (disposed || !host.current) return
      if (!webglOk()) { setGl('none'); return }
      const stage = createP3Stage(host.current, { shadows: false })
      stage.controls.autoRotate = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      stage.controls.autoRotateSpeed = 1.2
      stage.camera.near = 0.01; stage.camera.far = 30; stage.camera.updateProjectionMatrix()
      const floor = makeStudioFloor(0.2)
      stage.scene.add(floor.group)
      // gerçekçi ışık: HDRI ortam + ACES + yumuşak gölge; zayıf GPU'da kendiliğinden kapanır (?dq=low|high ile zorlanır)
      const look = applyLook({ renderer: stage.renderer, scene: stage.scene, shadowRadius: 0.4, ground: [floor.group] })
      host.current.dataset.quality = look.quality
      let cur: ReturnType<typeof buildGarajGroup> | null = null
      let framed = 0
      const update = (s: Selection) => {
        if (cur) { stage.scene.remove(cur.group); disposeGroup(cur.group) }
        cur = buildGarajGroup(s, look.mats)
        stage.scene.add(cur.group)
        floor.setY(cur.bottomY - 0.0002); floor.setRadius(cur.radius)
        if (host.current) { host.current.dataset.tris = String(cur.tris); host.current.dataset.parts = JSON.stringify(cur.model.partTris) }
        const r = cur.radius
        stage.controls.minDistance = r * 0.45; stage.controls.maxDistance = r * 6
        if (Math.abs(framed - r) > 0.01) { framed = r; stage.view([r * 1.35, r * 0.95, r * 1.35], [0, 0.012, 0]) }
      }
      update(selRef.current)
      api.current = { update }
      setGl('ok')
      cleanup = () => { api.current = null; if (cur) disposeGroup(cur.group); floor.dispose(); look.dispose(); stage.dispose() }
    })()
    return () => { disposed = true; cleanup?.() }
  }, [])
  useEffect(() => { api.current?.update(sel) }, [sel])

  const pick = (c: PartCategory, id: string) => { setPreset(null); setSel((s) => ({ ...s, [c]: id || null })) }
  const download = () => {
    const url = URL.createObjectURL(new Blob([serializeBuild(build)], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url; a.download = 'drone-build.json'; a.click()
    URL.revokeObjectURL(url)
  }
  const quad = useMemo(() => buildToQuadParams(build), [build])

  const twrPct = m ? Math.min(100, m.twr / 12 * 100) : 0
  const twrClass = !m ? '' : m.twr < 1.2 ? 'bad' : m.twr < 4 ? 'warn' : 'ok'
  const sevLabel = { error: t('Hata', 'Error'), warning: t('Uyarı', 'Warning'), info: t('Bilgi', 'Info') }

  return (
    <div className="gr-wrap" data-testid="garaj">
      <div className="gr-presets" role="group" aria-label={t('Hazır yapılar', 'Presets')}>
        {PRESETS.map((p, i) => <button key={p.tr} type="button" className="dr-btn ghost" aria-pressed={preset === i} onClick={() => { setSel(p.sel); setPreset(i) }}>{en ? p.en : p.tr}</button>)}
        <button type="button" className="dr-btn ghost" onClick={() => { setSel({}); setPreset(null) }}>{t('Temizle', 'Clear')}</button>
      </div>

      <div className="gr-grid">
        <div className="gr-left">
          <div className="dr-3d" data-gl={gl} data-testid="garaj-3d">
            <div className="dr-3d-view" ref={host}>
              {gl === 'wait' && <p className="dr-3d-msg">{t('3B sahne yükleniyor…', 'Loading the 3D scene…')}</p>}
              {gl === 'none' && <p className="dr-3d-msg">{t('3B önizleme için WebGL gerekli; seçim ve hesaplar yine de çalışır.', '3D preview needs WebGL; selection and calculations still work.')}</p>}
            </div>
          </div>
          <div className={`gr-twr ${twrClass}`} data-testid="garaj-twr">
            <div className="gr-twr-head"><b>TWR</b><span>{m ? `${m.twr.toFixed(1)} : 1` : '—'}</span></div>
            <div className="gr-bar" role="meter" aria-label="TWR" aria-valuemin={0} aria-valuemax={12} aria-valuenow={m ? Number(m.twr.toFixed(1)) : 0}><i style={{ width: `${twrPct}%` }} /><u style={{ left: `${8 / 12 * 100}%` }} title={t('Freestyle hedefi 8:1', 'Freestyle target 8:1')} /></div>
            <small>{t('TWR = 4 · itki / AUW (tablo itkisi −%15). Freestyle ≥ 8:1.', 'TWR = 4 · thrust / AUW (table thrust −15%). Freestyle ≥ 8:1.')}</small>
          </div>
          {m && (
            <dl className="gr-stats" data-testid="garaj-stats">
              <div><dt>AUW</dt><dd>{m.auwG.toFixed(0)} g</dd></div>
              <div><dt>{t('Askıda gaz', 'Hover throttle')}</dt><dd>%{(m.hoverThrottle * 100).toFixed(0)}</dd></div>
              <div><dt>{t('Uçuş süresi (askıda)', 'Flight time (hover)')}</dt><dd>{m.flightMin.toFixed(1)} {t('dk', 'min')}</dd></div>
              <div><dt>{t('Tepe akım', 'Peak current')}</dt><dd>{m.totalPeakA.toFixed(0)} A</dd></div>
              <div><dt>{t('Askıda güç', 'Hover power')}</dt><dd>{m.hoverW.toFixed(0)} W</dd></div>
              <div><dt>UART</dt><dd>{m.uartsNeeded} / {m.uartsFree}</dd></div>
            </dl>
          )}
        </div>

        <div className="gr-right">
          <GarajTray sel={sel} onPick={pick} lang={lang} />
          <details className="gr-pick-wrap">
            <summary>{t('Listeden seç', 'Pick from lists')}</summary>
          <div className="gr-pick">
            {PART_CATEGORIES.map((c) => (
              <label key={c} className="gr-field">
                <span>{CATEGORY_LABEL[c][lang]}</span>
                <select value={sel[c] ?? ''} onChange={(e) => pick(c, e.target.value)} data-testid={`garaj-sel-${c}`}>
                  <option value="">{t('— seç —', '— choose —')}</option>
                  {CATALOG[c].map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </label>
            ))}
          </div>
          </details>

          <section className="gr-compat" aria-labelledby="gr-compat-h" data-testid="garaj-compat" data-ok={build.ok}>
            <h2 id="gr-compat-h">{t('Uyumluluk', 'Compatibility')}
              <span className={`gr-badge ${build.ok ? 'ok' : build.complete ? 'bad' : 'warn'}`}>{build.ok ? t('Uçmaya hazır', 'Ready to fly') : build.complete ? t('Düzeltilmeli', 'Needs fixes') : t('Eksik', 'Incomplete')}</span>
            </h2>
            {build.issues.length === 0 && <p className="gr-none">{t('Sorun yok.', 'No problems.')}</p>}
            <ul>
              {build.issues.map((i, k) => <li key={`${i.rule}-${k}`} className={`gr-issue ${i.severity}`}><b>{sevLabel[i.severity]}</b> {en ? i.en : i.tr}</li>)}
            </ul>
          </section>

          <div className="gr-actions">
            <button type="button" className="dr-btn" onClick={download} disabled={!build.complete} data-testid="garaj-download">{t('DroneBuild JSON indir', 'Download DroneBuild JSON')}</button>
            {quad && build.ok && (
              <a className="dr-btn" href="/muhendislik/drone/ucus?garaj=1" data-testid="garaj-fly"
                onClick={() => { try { saveForFlight(build, window.localStorage) } catch { /* depolama kapalı */ } }}>
                {t('Uçuşta dene', 'Try in flight')}
              </a>
            )}
            {quad && <small>{t('Fizik modeli:', 'Physics model:')} {quad.massKg.toFixed(3)} kg · {quad.maxThrustN.toFixed(1)} N/{t('motor', 'motor')}</small>}
          </div>
        </div>
      </div>
      <GarajWiring sel={sel} lang={lang} />
    </div>
  )
}
