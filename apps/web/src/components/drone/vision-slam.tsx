'use client'
// SLAM sezgisi: önceden üretilmiş yapay iz verisi (tohumlu). Odometri kayması, işaret eşleme (tanımlayıcı Hamming uzaklığı),
// loop closure anı ve poz grafiği gevşetmesi. Gerçek SLAM değildir; ORB-SLAM3 / OpenVINS yalnızca kavram olarak anılır.
import { useEffect, useMemo, useRef, useState } from 'react'
import { DEFAULT_SLAM, landmarkRms, makeDataset, poseErrors, relax, runSlam, type Pose } from '@/lib/drone/vision'
import { mkT, nf, type Lang } from './vision-ui'

const S = 50, X0 = 6.6, Y0 = 4.4, W = 13.2 * S, H = 8.8 * S
const px = (x: number) => (x + X0) * S, py = (y: number) => (Y0 - y) * S
const QUALITY = [{ k: 0.5, tr: 'İyi odometri (×0,5)', en: 'Good odometry (×0.5)' }, { k: 1, tr: 'Orta (×1, varsayılan)', en: 'Medium (×1, default)' }, { k: 1.5, tr: 'Kötü (×1,5)', en: 'Poor (×1.5)' }]

export function VisionSlam({ lang }: { lang: Lang }) {
  const t = mkT(lang)
  const [q, setQ] = useState(1)
  const ds = useMemo(() => makeDataset({ scaleErr: DEFAULT_SLAM.scaleErr * q, headBias: DEFAULT_SLAM.headBias * q }), [q])
  const res = useMemo(() => runSlam(ds), [ds])
  const N = ds.truth.length - 1
  const [step, setStep] = useState(0)
  const [alpha, setAlpha] = useState(1)
  const [playing, setPlaying] = useState(false)
  const [anim, setAnim] = useState(false)
  const cv = useRef<HTMLCanvasElement>(null)

  useEffect(() => { setStep(0); setAlpha(1); setPlaying(false) }, [ds])
  useEffect(() => {
    if (!playing) return
    const id = setInterval(() => setStep((s) => {
      const n = Math.min(N, s + 2)
      if (res.loop && s < res.loop.k && n >= res.loop.k) { setPlaying(false); setAlpha(0); return res.loop.k } // kapanışta dur: düzeltmeyi göstermek için
      if (n >= N) setPlaying(false)
      return n
    }), 40)
    return () => clearInterval(id)
  }, [playing, N, res.loop])
  useEffect(() => {
    if (!anim) return
    const id = setInterval(() => setAlpha((a) => { if (a >= 1) { setAnim(false); return 1 } return Math.min(1, a + 0.04) }), 40)
    return () => clearInterval(id)
  }, [anim])

  const closed = !!res.loop && step >= res.loop.k
  const fixed: Pose[] = useMemo(() => (res.loop ? relax(ds, res.dr, res.loop, alpha) : res.dr), [ds, res, alpha])

  useEffect(() => {
    const c = cv.current, ctx = c?.getContext('2d')
    if (!c || !ctx) return
    c.width = W; c.height = H
    ctx.fillStyle = '#f4f4f0'; ctx.fillRect(0, 0, W, H)
    ctx.strokeStyle = 'rgba(0,0,0,.07)'
    for (let x = -6; x <= 6; x++) { ctx.beginPath(); ctx.moveTo(px(x), 0); ctx.lineTo(px(x), H); ctx.stroke() }
    for (let y = -4; y <= 4; y++) { ctx.beginPath(); ctx.moveTo(0, py(y)); ctx.lineTo(W, py(y)); ctx.stroke() }
    const line = (pts: Pose[], to: number, color: string, w: number, dash: number[] = []) => {
      ctx.strokeStyle = color; ctx.lineWidth = w; ctx.setLineDash(dash); ctx.beginPath()
      for (let i = 0; i <= to; i++) (i ? ctx.lineTo(px(pts[i].x), py(pts[i].y)) : ctx.moveTo(px(pts[i].x), py(pts[i].y)))
      ctx.stroke(); ctx.setLineDash([])
    }
    line(ds.truth, N, 'rgba(26,152,80,.55)', 2, [6, 4]) // gerçek yol (tam, soluk)
    // gerçek işaretler
    ds.landmarks.forEach((L) => { ctx.fillStyle = '#9ca3af'; ctx.save(); ctx.translate(px(L.x), py(L.y)); ctx.rotate(Math.PI / 4); ctx.fillRect(-4, -4, 8, 8); ctx.restore() })
    // haritadaki (eşlenmiş) işaretler: ilk görüldüğü adımdan sonra
    res.map.forEach((m) => { if (m.first <= step) { ctx.strokeStyle = '#e8590c'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(px(m.x), py(m.y), 6, 0, 7); ctx.stroke() } })
    line(res.dr, step, '#d73027', 2.5)
    if (closed) line(fixed, step, '#1f6feb', 3)
    const cur = closed ? fixed[step] : res.dr[step]
    if (closed && res.loop) { // kapanış çizgisi: şimdiki poz ↔ ilk poz
      ctx.strokeStyle = '#7c3aed'; ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(px(cur.x), py(cur.y)); ctx.lineTo(px(fixed[res.loop.anchor].x), py(fixed[res.loop.anchor].y)); ctx.stroke(); ctx.setLineDash([])
    }
    // anlık gözlemler: gerçek konumdan işaretlere ince çizgiler (sensörün gördüğü)
    ctx.strokeStyle = 'rgba(232,89,12,.45)'; ctx.lineWidth = 1
    for (const o of ds.obs[step]) { const L = ds.landmarks[o.lm]; ctx.beginPath(); ctx.moveTo(px(ds.truth[step].x), py(ds.truth[step].y)); ctx.lineTo(px(L.x), py(L.y)); ctx.stroke() }
    ctx.fillStyle = '#16a34a'; ctx.beginPath(); ctx.arc(px(ds.truth[step].x), py(ds.truth[step].y), 5, 0, 7); ctx.fill()
    ctx.fillStyle = closed ? '#1f6feb' : '#d73027'; ctx.beginPath(); ctx.arc(px(cur.x), py(cur.y), 5, 0, 7); ctx.fill()
    ctx.fillStyle = '#0f172a'; ctx.font = 'bold 12px sans-serif'; ctx.fillText(t('BAŞLANGIÇ', 'START'), px(ds.truth[0].x) + 8, py(ds.truth[0].y) - 8)
  }, [ds, res, step, fixed, closed, N, t])

  const dr = poseErrors(ds.truth.slice(0, step + 1), res.dr.slice(0, step + 1))
  const fx = closed ? poseErrors(ds.truth.slice(0, step + 1), fixed.slice(0, step + 1)) : null
  const finalDr = poseErrors(ds.truth, res.dr), finalFx = poseErrors(ds.truth, relax(ds, res.dr, res.loop ?? { k: 1, anchor: 0, matched: [], dTh: 0, dx: 0, dy: 0 }, res.loop ? 1 : 0))
  const lmDr = landmarkRms(ds, res, res.dr), lmFx = landmarkRms(ds, res, relax(ds, res.dr, res.loop ?? { k: 1, anchor: 0, matched: [], dTh: 0, dx: 0, dy: 0 }, res.loop ? 1 : 0))

  return (
    <div className="vs-lab">
      <figure className="vs-fig vs-fig-slam">
        <canvas ref={cv} aria-label={t('SLAM izi', 'SLAM trace')} data-testid="vs-slam-canvas" />
        <figcaption className="vs-legend">
          <span><i style={{ background: '#16a34a' }} />{t('gerçek yol', 'true path')}</span>
          <span><i style={{ background: '#d73027' }} />{t('odometri (ölü hesap)', 'odometry (dead reckoning)')}</span>
          <span><i style={{ background: '#1f6feb' }} />{t('loop closure sonrası', 'after loop closure')}</span>
          <span><i style={{ background: '#9ca3af' }} />{t('gerçek işaretler', 'true landmarks')}</span>
          <span><i style={{ background: 'transparent', border: '2px solid #e8590c', borderRadius: '50%' }} />{t('haritadaki işaretler', 'mapped landmarks')}</span>
        </figcaption>
      </figure>

      <div className="vs-panel vs-ctl">
        <button type="button" className="btn btn-primary" onClick={() => { if (step >= N) { setStep(0); setAlpha(1) } setPlaying((p) => !p) }} data-testid="vs-slam-play">{playing ? t('Duraklat', 'Pause') : step >= N ? t('Baştan oynat', 'Replay') : t('Oynat', 'Play')}</button>
        <label>{t('Adım', 'Step')} <input type="range" min={0} max={N} value={step} onChange={(e) => { setPlaying(false); setStep(+e.target.value) }} /><output>{step} / {N}</output></label>
        <label>{t('Gevşetme (düzeltme oranı)', 'Relaxation (correction amount)')} <input type="range" min={0} max={1} step={0.01} value={alpha} disabled={!res.loop} onChange={(e) => { setAnim(false); setAlpha(+e.target.value) }} /><output>{nf(lang, alpha)}</output></label>
        <button type="button" className="btn btn-ghost" disabled={!closed} onClick={() => { setAlpha(0); setAnim(true) }}>{t('Düzeltmeyi canlandır', 'Animate the correction')}</button>
        <label>{t('Odometri kalitesi', 'Odometry quality')} <select value={q} onChange={(e) => setQ(+e.target.value)}>{QUALITY.map((o) => <option key={o.k} value={o.k}>{t(o.tr, o.en)}</option>)}</select></label>
      </div>

      <p className="vs-note" role="status">{res.loop
        ? (closed
          ? t(`Loop closure: ${res.loop.k}. adımda başlangıç bölgesindeki ${res.loop.matched.length} işaret yeniden görüldü (uzun aradan sonra). Haritadaki eski konumlarıyla şimdiki gözlemler hizalanınca ${nf(lang, (res.loop.dTh * 180) / Math.PI, 1)}° dönme hatası bulundu; hata adım ${res.loop.anchor}–${res.loop.k} zincirine dağıtıldı.`,
              `Loop closure: at step ${res.loop.k}, ${res.loop.matched.length} landmarks from the start region were seen again (after a long gap). Aligning today's observations with their old map positions revealed a ${nf(lang, (res.loop.dTh * 180) / Math.PI, 1)}° rotation error; it was spread over the chain from step ${res.loop.anchor} to ${res.loop.k}.`)
          : t('Odometri adım adım birikir; kırmızı iz gerçek yoldan uzaklaşıyor. Başlangıca dönülünce eski işaretler yeniden görülecek.', 'Odometry accumulates step by step; the red trace drifts from the true path. When the start area is revisited, old landmarks will be seen again.'))
        : t('Bu odometri kalitesinde loop closure bulunamadı.', 'No loop closure was found at this odometry quality.')}</p>

      <div className="vs-stats" data-testid="vs-slam-stats">
        <div><small>{t('ODOMETRİ HATASI (m)', 'ODOMETRY ERROR (m)')}</small><b>{nf(lang, dr.final)}</b></div>
        <div><small>{t('DÜZELTİLMİŞ HATA (m)', 'CORRECTED ERROR (m)')}</small><b>{fx ? nf(lang, fx.final) : '–'}</b></div>
        <div><small>{t('HARİTADAKİ İŞARET', 'MAPPED LANDMARKS')}</small><b>{res.map.filter((m) => m.first <= step).length} / {ds.landmarks.length}</b></div>
        <div><small>{t('EŞLEŞEN GÖZLEM', 'MATCHED OBSERVATIONS')}</small><b>{res.assoc.slice(0, step + 1).reduce((s, a, k) => s + a.filter((m) => res.map[m].first < k).length, 0)}</b></div>
        <div><small>{t('YOL SONU HATASI: ÖNCE → SONRA (m)', 'END-OF-PATH ERROR: BEFORE → AFTER (m)')}</small><b>{nf(lang, finalDr.final)} → {nf(lang, finalFx.final)}</b></div>
        <div><small>{t('İŞARET HARİTASI RMS: ÖNCE → SONRA (m)', 'LANDMARK MAP RMS: BEFORE → AFTER (m)')}</small><b>{nf(lang, lmDr)} → {nf(lang, lmFx)}</b></div>
      </div>
    </div>
  )
}
